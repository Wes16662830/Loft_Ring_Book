// Racing stats from the Benzing clockings. All birds are raced every weekend, so a bird that stops being
// clocked is lost (unless it went to a one-loft race). A late bird can still race the next week, so a bird
// only counts as lost when it isn't clocked in ANY later race of that season.
//
// Per clocking:
//   position %  = club position ÷ birds basketed in the club (lower is better)
//   score       = % of the club's basketed birds it beat (0–100, higher is better)
//   prize       = in the top 20 % of birds basketed (the club's prize list)
// Youngsters bred in breeding season Y race their first season in Y + 1.
import type { Bird, OlrEntry, Pairing, Race, RaceArrival } from './types.ts';
import { originOf, type Model } from './model.ts';

export const PRIZE_SHARE = 0.2;
/** A season counts as over two weeks after its last race. */
const SEASON_OVER_DAYS = 14;

export interface Clocking {
  race: Race;
  arrival: RaceArrival;
  /** Club position as a % of birds basketed (lower is better). */
  pct: number;
  /** % of basketed birds beaten (higher is better). */
  score: number;
  prize: boolean;
}

export type SeasonStatus = 'finished' | 'racing' | 'missing' | 'lost' | 'kept' | 'olr' | 'not-clocked' | 'not-raced-yet';

export interface SeasonRecord {
  season: number;
  status: SeasonStatus;
  clockings: Clocking[];
  /** The last race it was clocked in, when it stopped. */
  lastSeen: Race | null;
  /** Share of the season's races it stayed in (up to its last clocking), 0–1. */
  lasted: number;
  prizes: number;
  points: number;
  avgScore: number | null;
  best: Clocking | null;
  olr: OlrEntry | null;
}

export interface RingKey {
  country: string | null;
  year: number | null;
  code: string | null;
  number: number | null;
}
/** Race-result ring codes that stand for the loft's own codes (old loft, 2024 results). */
export const RING_CODE_ALIASES: Record<string, string[]> = { WKP: ['OUD', 'BORD'] };

export const ringKeyOf = (r: RingKey) => `${(r.country ?? '').toUpperCase()}|${r.number}|${(r.code ?? '').toUpperCase()}|${r.year ?? 0}`;

export interface Racing {
  /** Club races (not training tosses) by season, in date order, that have been flown. */
  seasons: Map<number, Race[]>;
  seasonOver: (season: number) => boolean;
  race: Map<number, Race>;
  arrivalsOf: Map<number, RaceArrival[]>;
  /** Clockings per bird id (club races only). */
  byBird: Map<string, Clocking[]>;
  /** Clocked rings that aren't in the loft book: ring → clockings. */
  unknown: Map<string, Clocking[]>;
  olr: Map<string, OlrEntry[]>;
  /** Birds known to be alive later: used in a pair. Not counted as lost. */
  kept: Set<string>;
  latestSeason: number | null;
}

export function buildRacing(m: Model, today = new Date().toISOString().slice(0, 10)): Racing {
  const races = (m.data.races ?? []).slice().sort((a, b) => a.race_date.localeCompare(b.race_date) || a.id - b.id);
  const race = new Map(races.map((r) => [r.id, r]));
  const arrivalsOf = new Map<number, RaceArrival[]>();
  for (const a of m.data.race_arrivals ?? []) arrivalsOf.set(a.race_id, [...(arrivalsOf.get(a.race_id) ?? []), a]);
  for (const list of arrivalsOf.values()) list.sort((a, b) => a.rank - b.rank);

  const seasons = new Map<number, Race[]>();
  for (const r of races) {
    if (r.kind !== 'race' || !r.arrivals_total) continue;
    seasons.set(r.season, [...(seasons.get(r.season) ?? []), r]);
  }
  const seasonOver = (s: number) => {
    const list = seasons.get(s);
    if (!list?.length) return false;
    const last = list[list.length - 1].race_date;
    return Date.parse(today) - Date.parse(last) > SEASON_OVER_DAYS * 86400000;
  };

  const birdByRing = new Map<string, Bird>();
  for (const b of m.data.birds) if (b.ring_number != null) birdByRing.set(ringKeyOf({ country: b.ring_country, year: b.ring_year, code: b.ring_code, number: b.ring_number }), b);

  // The 2024 results list the old loft's OUD and BORD rings under club code WKP ("ZA-2023-WKP-554" is 554 BORD 2023).
  // Link a WKP ring to the one bird with that number and year on one of those codes.
  const aliasBird = (a: RaceArrival): Bird | undefined => {
    const alias = RING_CODE_ALIASES[(a.ring_code ?? '').toUpperCase()];
    if (!alias) return undefined;
    const hits = alias.map((code) => birdByRing.get(ringKeyOf({ country: a.ring_country, year: a.ring_year, code, number: a.ring_number }))).filter((b): b is Bird => !!b);
    return hits.length === 1 ? hits[0] : undefined;
  };

  const byBird = new Map<string, Clocking[]>();
  const unknown = new Map<string, Clocking[]>();
  for (const a of m.data.race_arrivals ?? []) {
    const r = race.get(a.race_id);
    if (!r || r.kind !== 'race') continue;
    const field = r.birds_basketed || r.arrivals_total || a.rank;
    const c: Clocking = {
      race: r,
      arrival: a,
      pct: (a.rank / field) * 100,
      score: Math.max(0, (1 - (a.rank - 1) / field) * 100),
      prize: a.rank <= Math.ceil(field * PRIZE_SHARE),
    };
    const b = birdByRing.get(ringKeyOf({ country: a.ring_country, year: a.ring_year, code: a.ring_code, number: a.ring_number })) ?? aliasBird(a);
    const target = b ? byBird : unknown;
    const key = b ? b.id : a.ring;
    target.set(key, [...(target.get(key) ?? []), c]);
  }
  for (const list of [...byBird.values(), ...unknown.values()]) list.sort((x, y) => x.race.race_date.localeCompare(y.race.race_date));

  const olr = new Map<string, OlrEntry[]>();
  for (const e of m.data.olr_entries ?? []) if (e.bird_id) olr.set(e.bird_id, [...(olr.get(e.bird_id) ?? []), e]);
  const latest = [...seasons.keys()].sort((a, b) => b - a)[0] ?? null;
  const kept = new Set(m.data.pairings.flatMap((p) => [p.cock_id, p.hen_id]));
  return { seasons, seasonOver, race, arrivalsOf, byBird, unknown, olr, kept, latestSeason: latest };
}

/** The racing season a youngster first races in: the year after it was bred (null if not bred here). */
export function firstRacingSeason(m: Model, bird: Bird): number | null {
  const o = originOf(m, bird);
  const y = o ? m.season.get(o.pairing.season_id)?.year : undefined;
  return y ? y + 1 : null;
}

export function seasonRecord(rc: Racing, bird: Bird, season: number): SeasonRecord {
  const list = rc.seasons.get(season) ?? [];
  const clockings = (rc.byBird.get(bird.id) ?? []).filter((c) => c.race.season === season);
  const olr = (rc.olr.get(bird.id) ?? []).find((e) => e.season === season) ?? null;
  const points = clockings.reduce((a, c) => a + c.score, 0);
  const best = clockings.reduce<Clocking | null>((b, c) => (!b || c.pct < b.pct ? c : b), null);
  const last = clockings.length ? clockings[clockings.length - 1].race : null;
  const lastIdx = last ? list.findIndex((r) => r.id === last.id) : -1;
  const base = {
    season,
    clockings,
    prizes: clockings.filter((c) => c.prize).length,
    points,
    avgScore: clockings.length ? points / clockings.length : null,
    best,
    olr,
    lasted: list.length ? (lastIdx + 1) / list.length : 0,
  };
  const over = rc.seasonOver(season);
  if (!list.length) return { ...base, status: olr ? 'olr' : 'not-raced-yet', lastSeen: null };
  if (lastIdx === list.length - 1) return { ...base, status: over ? 'finished' : 'racing', lastSeen: null };
  if (olr) return { ...base, status: 'olr', lastSeen: last };
  // Still around (used in a pair later): stopped racing, not lost.
  if (rc.kept.has(bird.id)) return { ...base, status: 'kept', lastSeen: last };
  if (!clockings.length) return { ...base, status: 'not-clocked', lastSeen: null };
  return { ...base, status: over ? 'lost' : 'missing', lastSeen: last };
}

/** Every season a bird raced in, plus its first (youngster) season even if it was never clocked. */
export function birdSeasons(m: Model, rc: Racing, bird: Bird): SeasonRecord[] {
  const seasons = new Set((rc.byBird.get(bird.id) ?? []).map((c) => c.race.season));
  const first = firstRacingSeason(m, bird);
  if (first != null) seasons.add(first);
  for (const e of rc.olr.get(bird.id) ?? []) seasons.add(e.season);
  return [...seasons].sort((a, b) => a - b).map((s) => seasonRecord(rc, bird, s));
}

export const STATUS_LABEL: Record<SeasonStatus, string> = {
  finished: 'Finished the season',
  racing: 'Racing',
  missing: 'Missing',
  lost: 'Lost',
  kept: 'Stopped racing — kept',
  olr: 'One-loft race',
  'not-clocked': 'Never clocked',
  'not-raced-yet': 'Not raced yet',
};

// ---------------------------------------------------------------------------------------------
// Breeding value: how a pair's or a breeder's youngsters did in their first racing season.

export interface ProgenyStats {
  bred: number;
  /** Youngsters whose first season has been raced and that weren't at a one-loft race. */
  judged: number;
  clocked: number;
  finished: number;
  stillRacing: number;
  /** Average share of the season the judged youngsters stayed in (0–1). */
  lasted: number | null;
  prizes: number;
  points: number;
  /** Points per judged youngster: lost or never-clocked youngsters count with what they earned. */
  pointsPer: number | null;
  survival: number | null;
  best: { bird: Bird; c: Clocking } | null;
  youngsters: { bird: Bird; rec: SeasonRecord | null }[];
}

export function progenyStats(m: Model, rc: Racing, youngsters: Bird[]): ProgenyStats {
  const out: ProgenyStats = { bred: youngsters.length, judged: 0, clocked: 0, finished: 0, stillRacing: 0, lasted: null, prizes: 0, points: 0, pointsPer: null, survival: null, best: null, youngsters: [] };
  let lasted = 0;
  for (const b of youngsters) {
    const s = firstRacingSeason(m, b);
    const rec = s != null ? seasonRecord(rc, b, s) : null;
    out.youngsters.push({ bird: b, rec });
    // Not judged: no season raced yet, at a one-loft race, sold, or kept back without racing.
    if (!rec || rec.status === 'olr' || rec.status === 'not-raced-yet' || b.status === 'sold') continue;
    if (rec.status === 'kept' && !rec.clockings.length) continue;
    out.judged++;
    if (rec.clockings.length) out.clocked++;
    if (rec.status === 'finished') out.finished++;
    if (rec.status === 'racing' || rec.status === 'kept') out.stillRacing++;
    lasted += rec.status === 'kept' ? 1 : rec.lasted;
    out.prizes += rec.prizes;
    out.points += rec.points;
    if (rec.best && (!out.best || rec.best.pct < out.best.c.pct)) out.best = { bird: b, c: rec.best };
  }
  if (out.judged) {
    out.pointsPer = out.points / out.judged;
    out.survival = (out.finished + out.stillRacing) / out.judged;
    out.lasted = lasted / out.judged;
  }
  return out;
}

/** Youngsters judged in a racing season, or all seasons when `season` is null. */
const inSeason = (m: Model, season: number | null) => (b: Bird) => season == null || firstRacingSeason(m, b) === season;

export const pairYoungsters = (m: Model, p: Pairing) => (m.clutchesOf.get(p.id) ?? []).flatMap((c) => m.youngstersOf.get(c.id) ?? []);
export const breederYoungsters = (m: Model, b: Bird) => (m.offspringOf.get(b.id) ?? []).filter((k) => originOf(m, k));

export interface PairRanking {
  pairing: Pairing;
  stats: ProgenyStats;
}

/** Pairs ranked by points per youngster. `season` is a racing season (youngsters bred the year before). */
export function pairRankings(m: Model, rc: Racing, season: number | null = null, minJudged = 2): PairRanking[] {
  return m.data.pairings
    .map((p) => ({ pairing: p, stats: progenyStats(m, rc, pairYoungsters(m, p).filter(inSeason(m, season))) }))
    .filter((r) => r.stats.judged >= minJudged)
    .sort((a, b) => (b.stats.pointsPer ?? 0) - (a.stats.pointsPer ?? 0) || b.stats.prizes - a.stats.prizes);
}

export interface BreederRanking {
  bird: Bird;
  stats: ProgenyStats;
  mates: number;
}

export function breederStats(m: Model, rc: Racing, b: Bird, season: number | null = null): BreederRanking {
  const kids = breederYoungsters(m, b).filter(inSeason(m, season));
  const mates = new Set(kids.map((k) => (k.sire_id === b.id ? k.dam_id : k.sire_id)).filter(Boolean)).size;
  return { bird: b, stats: progenyStats(m, rc, kids), mates };
}

export function breederRankings(m: Model, rc: Racing, sex: 'cock' | 'hen', season: number | null = null, minJudged = 3): BreederRanking[] {
  return m.data.birds
    .filter((b) => b.sex === sex && m.offspringOf.has(b.id))
    .map((b) => breederStats(m, rc, b, season))
    .filter((r) => r.stats.judged >= minJudged)
    .sort((a, b) => (b.stats.pointsPer ?? 0) - (a.stats.pointsPer ?? 0) || b.stats.prizes - a.stats.prizes);
}

/** A bird's own racing, for one season or its whole career. Unknown rings are included by ring. */
export interface RacerRanking {
  bird: Bird | null;
  ring: string;
  races: number;
  prizes: number;
  points: number;
  avgScore: number;
  best: Clocking;
  /** Status in the latest season it raced. */
  status: SeasonStatus | null;
  seasons: number[];
}

export function racerRankings(m: Model, rc: Racing, season: number | null = null): RacerRanking[] {
  const rows: RacerRanking[] = [];
  const add = (bird: Bird | null, ring: string, all: Clocking[]) => {
    const cl = all.filter((c) => season == null || c.race.season === season);
    if (!cl.length) return;
    const points = cl.reduce((a, c) => a + c.score, 0);
    const seasons = [...new Set(cl.map((c) => c.race.season))].sort();
    rows.push({
      bird,
      ring,
      races: cl.length,
      prizes: cl.filter((c) => c.prize).length,
      points,
      avgScore: points / cl.length,
      best: cl.reduce((b, c) => (c.pct < b.pct ? c : b)),
      status: bird ? seasonRecord(rc, bird, seasons[seasons.length - 1]).status : null,
      seasons,
    });
  };
  for (const [id, cl] of rc.byBird) {
    const b = m.bird.get(id)!;
    add(b, cl[0].arrival.ring, cl);
  }
  for (const [ring, cl] of rc.unknown) add(null, ring, cl);
  return rows.sort((a, b) => b.points - a.points || b.prizes - a.prizes);
}

// ---------------------------------------------------------------------------------------------
// Cull review: suggestions to look at, never automatic.

export interface CullItem {
  bird: Bird;
  kind: 'breeder' | 'racer';
  reasons: string[];
}

export function cullReview(m: Model, rc: Racing, season: number | null = null): CullItem[] {
  const out: CullItem[] = [];
  // Breeders: bottom quarter of their sex for points per youngster, with at least 4 youngsters judged,
  // and little to show for it (at most one prize).
  for (const sex of ['cock', 'hen'] as const) {
    const list = breederRankings(m, rc, sex, season, 4);
    if (list.length < 4) continue;
    const sorted = list.map((r) => r.stats.pointsPer ?? 0).sort((a, b) => a - b);
    const quarter = sorted[Math.floor(sorted.length / 4)];
    const median = sorted[Math.floor(sorted.length / 2)];
    for (const r of list) {
      const p = r.stats.pointsPer ?? 0;
      if (p > quarter || r.stats.prizes > 1) continue;
      out.push({
        bird: r.bird,
        kind: 'breeder',
        reasons: [
          `${p.toFixed(0)} points per youngster (median ${sex} ${median.toFixed(0)})`,
          `${r.stats.prizes} prize${r.stats.prizes === 1 ? '' : 's'} from ${r.stats.judged} youngsters`,
          `youngsters lasted ${Math.round((r.stats.lasted ?? 0) * 100)}% of their season on average`,
        ],
      });
    }
  }
  // Racers this season: raced at least 4 times, never in the prizes, and usually in the back half.
  const racing = season ?? rc.latestSeason;
  if (racing != null) {
    for (const id of rc.byBird.keys()) {
      const b = m.bird.get(id);
      if (!b) continue;
      const rec = seasonRecord(rc, b, racing);
      if (!['finished', 'racing', 'kept'].includes(rec.status)) continue;
      if (rec.clockings.length >= 4 && rec.prizes === 0 && (rec.avgScore ?? 100) < 50) {
        out.push({ bird: b, kind: 'racer', reasons: [`${racing}: ${rec.clockings.length} races, no prizes, beat on average ${rec.avgScore!.toFixed(0)}% of the birds`] });
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Per race: how this loft did.

export interface RaceSummary {
  race: Race;
  sent: number | null;
  clocked: number;
  prizes: number;
  first: RaceArrival | null;
}

export function raceSummary(rc: Racing, r: Race): RaceSummary {
  const list = rc.arrivalsOf.get(r.id) ?? [];
  const field = r.birds_basketed || r.arrivals_total || 0;
  return {
    race: r,
    sent: r.loft_basketed || null,
    clocked: list.length,
    prizes: field ? list.filter((a) => a.rank <= Math.ceil(field * PRIZE_SHARE)).length : 0,
    first: list[0] ?? null,
  };
}
