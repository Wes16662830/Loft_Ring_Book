// Benzing Live (mypigeons.benzing.live): public, read-only JSON, the same endpoints the QRPC results
// site uses. No sign-in. At most one request per second.
//   Race list:      GET /api/v2/za/smartclub/{club}/{season}/races | training-races
//   Arrivals:       GET /api/v2/za/club-races/{raceId}/on-the-fly/arrivals?page_number=N&limit=100
// Only this loft's clockings are stored; the club totals are kept per race for positions and percentages.
import type { Db, Stmt } from './api.ts';

export const BENZING = {
  base: 'https://mypigeons.benzing.live',
  country: 'za',
  club: 48, // Queenstown RPC
  fancierId: 1835, // this loft
  userAgent: 'LoftBook/0.1 (personal loft records; read-only)',
};
const PAGE_LIMIT = 100;

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

export class BenzingError extends Error {}

export function benzingClient(fetcher: Fetcher, minIntervalMs = 1000) {
  let last = 0;
  return async function getJson(path: string): Promise<Record<string, unknown>> {
    const wait = last + minIntervalMs - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    const url = BENZING.base + path;
    let res: Response;
    try {
      res = await fetcher(url, { method: 'GET', headers: { 'User-Agent': BENZING.userAgent, Accept: 'application/json' }, redirect: 'manual' });
    } catch (e) {
      throw new BenzingError(`Benzing could not be reached (${(e as Error).message}).`);
    }
    if (res.status !== 200) throw new BenzingError(`Benzing answered ${res.status} for ${path}.`);
    try {
      return (await res.json()) as Record<string, unknown>;
    } catch {
      throw new BenzingError(`Benzing sent something that isn't JSON for ${path}.`);
    }
  };
}

/** "ZA-2025-BORD-3404" → parts; null when it doesn't look like a ring. */
export function parseBenzingRing(s: string): { country: string; year: number; code: string; number: number } | null {
  const m = s.trim().match(/^([A-Z]{2,3})-(\d{4})-([A-Z0-9]+(?:-[A-Z0-9]+)*?)-(\d+)$/i);
  return m ? { country: m[1].toUpperCase(), year: Number(m[2]), code: m[3].toUpperCase(), number: Number(m[4]) } : null;
}

const numOrNull = (v: unknown) => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) && n !== 0 ? n : null;
};

export interface RaceRow {
  id: number;
  season: number;
  kind: 'race' | 'training';
  name: string;
  race_date: string;
  liberation_time: string | null;
  age_category: string | null;
  status: string | null;
  min_distance_km: number | null;
  max_distance_km: number | null;
  birds_basketed: number | null;
  fanciers: number | null;
}

export function parseRaceList(json: Record<string, unknown>, season: number, kind: 'race' | 'training'): RaceRow[] {
  if (!Array.isArray(json.clubRaces)) throw new BenzingError('Benzing race list has no clubRaces.');
  return json.clubRaces.map((raw) => {
    const r = raw as Record<string, unknown>;
    const date = String(r.rawDate ?? '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new BenzingError(`Unexpected race date "${date}".`);
    const lib = typeof r.liberationTime === 'string' && r.liberationTime !== '00:00:00' ? r.liberationTime : null;
    return {
      id: Number(r.id),
      season,
      kind,
      name: String(r.raceName ?? '').trim(),
      race_date: date,
      liberation_time: lib,
      age_category: typeof r.ageCategory === 'string' ? r.ageCategory : null,
      status: typeof r.raceStatus === 'string' ? r.raceStatus : null,
      min_distance_km: numOrNull(r.minimumDistance),
      max_distance_km: numOrNull(r.maximumDistance),
      birds_basketed: numOrNull(r.numberOfPigeons),
      fanciers: numOrNull(r.numberOfFanciers),
    };
  });
}

export interface ArrivalRow {
  ring: string;
  ring_country: string | null;
  ring_year: number | null;
  ring_code: string | null;
  ring_number: number | null;
  rank: number;
  speed: number;
  distance_km: number | null;
  arrival_day: number | null;
  arrival_time: string | null;
  loft_order: number | null;
}

export interface RaceArrivals {
  total: number;
  winnerSpeed: number | null;
  status: string | null;
  loftBasketed: number | null;
  mine: ArrivalRow[];
}

export function parseArrivalPages(pages: Record<string, unknown>[], fancierId = BENZING.fancierId): RaceArrivals {
  const all = pages.flatMap((p) => {
    if (!Array.isArray(p.arrivals)) throw new BenzingError('Benzing arrivals page has no arrivals.');
    return p.arrivals as Record<string, unknown>[];
  });
  const total = Number(pages[0]?.arrival_count ?? 0);
  if (pages.some((p) => Number(p.arrival_count) !== total)) throw new BenzingError('The race changed while it was being read — sync again.');
  if (all.length !== total) throw new BenzingError(`Read ${all.length} arrivals, Benzing says ${total} — sync again.`);
  const ranked = [...all].sort((a, b) => Number(a.rank_to_display) - Number(b.rank_to_display));
  const mineRaw = all.filter((a) => Number(a.fancier_id) === fancierId);
  return {
    total,
    winnerSpeed: ranked.length ? Number(ranked[0].speed) : null,
    status: typeof pages[0]?.race_status === 'string' ? (pages[0].race_status as string) : null,
    loftBasketed: mineRaw.length ? Number(mineRaw[0].basketed_pigeons) : null,
    mine: mineRaw.map((a) => {
      const ring = String(a.pigeon_string ?? '').trim();
      const p = parseBenzingRing(ring);
      return {
        ring,
        ring_country: p?.country ?? null,
        ring_year: p?.year ?? null,
        ring_code: p?.code ?? null,
        ring_number: p?.number ?? null,
        rank: Number(a.rank_to_display),
        speed: Number(a.speed),
        distance_km: typeof a.distance === 'number' ? a.distance : null,
        arrival_day: typeof a.day_of_arrival === 'number' ? a.day_of_arrival : null,
        arrival_time: typeof a.time_of_arrival === 'string' ? a.time_of_arrival : null,
        loft_order: typeof a.loft_position === 'number' ? a.loft_position : null,
      };
    }),
  };
}

const RACE_COLS = ['id', 'season', 'kind', 'name', 'race_date', 'liberation_time', 'age_category', 'status', 'min_distance_km', 'max_distance_km', 'birds_basketed', 'fanciers'] as const;
const ARRIVAL_COLS = ['ring', 'ring_country', 'ring_year', 'ring_code', 'ring_number', 'rank', 'speed', 'distance_km', 'arrival_day', 'arrival_time', 'loft_order'] as const;

/** Updates the season's race list. Returns the races whose arrivals should be (re)read. */
export async function syncSeason(db: Db, fetcher: Fetcher, season: number, today = new Date().toISOString().slice(0, 10), minIntervalMs = 1000) {
  const get = benzingClient(fetcher, minIntervalMs);
  const races = [
    ...parseRaceList(await get(`/api/v2/${BENZING.country}/smartclub/${BENZING.club}/${season}/races`), season, 'race'),
    ...parseRaceList(await get(`/api/v2/${BENZING.country}/smartclub/${BENZING.club}/${season}/training-races`), season, 'training'),
  ];
  const stmts: Stmt[] = races.map((r) =>
    db
      .prepare(
        `INSERT INTO races (${RACE_COLS.join(', ')}) VALUES (${RACE_COLS.map(() => '?').join(', ')})
         ON CONFLICT(id) DO UPDATE SET ${RACE_COLS.filter((c) => c !== 'id').map((c) => `${c} = excluded.${c}`).join(', ')}`,
      )
      .bind(...RACE_COLS.map((c) => r[c])),
  );
  // D1 caps queries per request: race lists are ~15 races a season, well inside it.
  if (stmts.length) await db.batch(stmts);
  const { results } = await db.prepare('SELECT id, name, race_date, synced_at FROM races WHERE season = ? ORDER BY race_date').bind(season).all<{ id: number; name: string; race_date: string; synced_at: string | null }>();
  const recent = new Date(Date.parse(today) - 14 * 86400000).toISOString().slice(0, 10);
  return results.map((r) => ({
    id: r.id,
    name: r.name,
    race_date: r.race_date,
    // Read again until two weeks after the race: late clockings and corrections arrive after race day.
    stale: r.race_date <= today && (!r.synced_at || r.race_date >= recent || r.synced_at.slice(0, 10) <= r.race_date),
  }));
}

/** Reads every arrival of one race and stores this loft's clockings (replacing earlier ones). */
export async function syncRace(db: Db, fetcher: Fetcher, raceId: number, minIntervalMs = 1000) {
  const exists = await db.prepare('SELECT id FROM races WHERE id = ?').bind(raceId).first();
  if (!exists) throw new BenzingError('Unknown race — sync its season first.');
  const get = benzingClient(fetcher, minIntervalMs);
  const path = (p: number) => `/api/v2/${BENZING.country}/club-races/${raceId}/on-the-fly/arrivals?page_number=${p}&limit=${PAGE_LIMIT}`;
  const first = await get(path(1));
  const pages = [first];
  const pageCount = Number(first.page_count ?? 1);
  if (pageCount > 20) throw new BenzingError('Race too big to read in one go.');
  for (let p = 2; p <= pageCount; p++) pages.push(await get(path(p)));
  const r = parseArrivalPages(pages);

  const per = Math.floor(99 / (ARRIVAL_COLS.length + 1)); // ≤ 99 bound parameters per statement
  const stmts: Stmt[] = [db.prepare('DELETE FROM race_arrivals WHERE race_id = ?').bind(raceId)];
  for (let i = 0; i < r.mine.length; i += per) {
    const chunk = r.mine.slice(i, i + per);
    stmts.push(
      db
        .prepare(`INSERT INTO race_arrivals (race_id, ${ARRIVAL_COLS.join(', ')}) VALUES ${chunk.map(() => `(?${', ?'.repeat(ARRIVAL_COLS.length)})`).join(', ')}`)
        .bind(...chunk.flatMap((a) => [raceId, ...ARRIVAL_COLS.map((c) => a[c])])),
    );
  }
  stmts.push(
    db
      .prepare(`UPDATE races SET arrivals_total = ?, winner_speed = ?, loft_basketed = ?, status = coalesce(?, status), synced_at = ? WHERE id = ?`)
      .bind(r.total, r.winnerSpeed, r.loftBasketed ?? 0, r.status, new Date().toISOString(), raceId),
  );
  await db.batch(stmts);
  return { raceId, arrivals: r.total, mine: r.mine.length };
}
