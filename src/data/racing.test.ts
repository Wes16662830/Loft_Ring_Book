import { describe, expect, it } from 'vitest';
import { buildModel } from './model.ts';
import {
  birdSeasons,
  breederRankings,
  breederStats,
  buildRacing,
  cullReview,
  pairRankings,
  racerRankings,
  raceSummary,
  seasonRecord,
} from './racing.ts';
import type { AllData, Bird, Race, RaceArrival } from './types.ts';

// A tiny loft: 2025 breeding season, two pairs, youngsters racing the 2026 season of 4 races
// (100 birds basketed in the club each week, so prize = top 20).
const bird = (id: string, extra: Partial<Bird> = {}): Bird => ({
  id, ring_country: null, ring_number: null, ring_code: null, ring_year: null, name: id, sex: 'unknown',
  colour: null, hatch_date: null, sire_id: null, dam_id: null, clutch_id: null, status: 'active', notes: null, ...extra,
});
const young = (n: number, clutch: string, sire: string, dam: string) =>
  bird(`y${n}`, { name: null, ring_country: 'ZA', ring_number: n, ring_code: 'BORD', ring_year: 2025, clutch_id: clutch, sire_id: sire, dam_id: dam });
const race = (id: number, season: number, date: string, kind: Race['kind'] = 'race'): Race => ({
  id, season, kind, name: `R${id}`, race_date: date, liberation_time: null, age_category: null, status: 'R',
  min_distance_km: null, max_distance_km: null, birds_basketed: 100, fanciers: 5, arrivals_total: 60, winner_speed: 1300, loft_basketed: 10, synced_at: null,
});
const clock = (race_id: number, n: number, rank: number, code = 'BORD', year = 2025): RaceArrival => ({
  race_id, ring: `ZA-${year}-${code}-${n}`, ring_country: 'ZA', ring_year: year, ring_code: code, ring_number: n,
  rank, speed: 1200, distance_km: 300, arrival_day: 1, arrival_time: '12:00:00', loft_order: 1,
});

function data(): AllData {
  return {
    seasons: [
      { id: 's25', name: '2025 breeding', year: 2025, is_active: false },
      { id: 's26', name: '2026 breeding', year: 2026, is_active: true },
    ],
    boxes: [],
    ring_sequences: [],
    comments: [],
    birds: [
      bird('cockA', { sex: 'cock' }), bird('henA', { sex: 'hen' }), bird('cockB', { sex: 'cock' }), bird('henB', { sex: 'hen' }),
      // Pair A: y1 finishes with prizes, y2 lost after race 2, y3 never clocked.
      young(1, 'cA', 'cockA', 'henA'), young(2, 'cA', 'cockA', 'henA'), young(3, 'cA2', 'cockA', 'henA'),
      // Pair B: y4 at a one-loft race, y5 stopped racing but kept as a breeder, y6 slow but finished.
      young(4, 'cB', 'cockB', 'henB'), young(5, 'cB', 'cockB', 'henB'), young(6, 'cB2', 'cockB', 'henB'),
    ],
    pairings: [
      { id: 'pA', season_id: 's25', pairing_no: 1, box_id: null, block: null, cock_id: 'cockA', hen_id: 'henA', sort_order: 1, notes: null },
      { id: 'pB', season_id: 's25', pairing_no: 1, box_id: null, block: null, cock_id: 'cockB', hen_id: 'henB', sort_order: 2, notes: null },
      // y5 is used as a cock in 2026: alive.
      { id: 'pC', season_id: 's26', pairing_no: 1, box_id: null, block: null, cock_id: 'y5', hen_id: 'henA', sort_order: 1, notes: null },
    ],
    clutches: [
      { id: 'cA', pairing_id: 'pA', round_no: 1, laid_date: null, notes: null },
      { id: 'cA2', pairing_id: 'pA', round_no: 2, laid_date: null, notes: null },
      { id: 'cB', pairing_id: 'pB', round_no: 1, laid_date: null, notes: null },
      { id: 'cB2', pairing_id: 'pB', round_no: 2, laid_date: null, notes: null },
    ],
    olr_entries: [
      { id: 'o1', bird_id: 'y4', season: 2026, name: 'Karoo', team: null, ring_text: null, bird_name: null, strain: null, stocktake: null, notes: null, sort_order: 1 },
      { id: 'o2', bird_id: null, season: 2026, name: 'Karoo', team: null, ring_text: null, bird_name: null, strain: null, stocktake: null, notes: null, sort_order: 2 }, // open slot
    ],
    races: [race(1, 2026, '2026-06-01'), race(2, 2026, '2026-06-08'), race(3, 2026, '2026-06-15'), race(4, 2026, '2026-06-22'), race(9, 2026, '2026-05-20', 'training')],
    race_arrivals: [
      clock(1, 1, 1), clock(2, 1, 10), clock(3, 1, 30), clock(4, 1, 2),
      clock(1, 2, 50), clock(2, 2, 60),
      clock(1, 5, 40),
      clock(1, 6, 80), clock(2, 6, 85), clock(3, 6, 90), clock(4, 6, 95),
      clock(9, 3, 1), // training toss: ignored
      clock(1, 777, 5, 'WP', 2024), // a bird not in the loft book
    ],
  };
}

const AFTER = '2026-12-01';
const DURING = '2026-06-23';

describe('racing stats', () => {
  const m = buildModel(data());
  const rc = buildRacing(m, AFTER);
  const b = (id: string) => m.bird.get(id)!;

  it('links old-loft WKP results to the OUD or BORD bird with that number, only when there is one', () => {
    const d = data();
    d.birds.push(
      bird('o554', { name: null, ring_country: 'ZA', ring_number: 554, ring_code: 'BORD', ring_year: 2023 }),
      bird('o12', { name: null, ring_country: 'ZA', ring_number: 12, ring_code: 'OUD', ring_year: 2023 }),
      bird('x7o', { name: null, ring_country: 'ZA', ring_number: 7, ring_code: 'OUD', ring_year: 2023 }),
      bird('x7b', { name: null, ring_country: 'ZA', ring_number: 7, ring_code: 'BORD', ring_year: 2023 }),
    );
    d.races!.push(race(20, 2024, '2024-06-01'));
    d.race_arrivals!.push(clock(20, 554, 3, 'WKP', 2023), clock(20, 12, 4, 'WKP', 2023), clock(20, 7, 5, 'WKP', 2023), clock(20, 99, 6, 'WKP', 2023));
    const r = buildRacing(buildModel(d), AFTER);
    expect(r.byBird.get('o554')).toHaveLength(1);
    expect(r.byBird.get('o12')).toHaveLength(1);
    expect(r.byBird.get('x7o')).toBeUndefined(); // 7 is both an OUD and a BORD ring: can't tell
    expect(r.unknown.has('ZA-2023-WKP-7')).toBe(true);
    expect(r.unknown.has('ZA-2023-WKP-99')).toBe(true);
  });

  it('scores clockings: position %, % beaten and prize (top 20 %)', () => {
    const c = rc.byBird.get('y1')!;
    expect(c.map((x) => x.prize)).toEqual([true, true, false, true]);
    expect(c[0].score).toBe(100);
    expect(c[2].pct).toBe(30);
    expect(rc.byBird.get('y3')).toBeUndefined(); // training only
    expect([...rc.unknown.keys()]).toEqual(['ZA-2024-WP-777']);
  });

  it('works out each youngster’s season', () => {
    expect(seasonRecord(rc, b('y1'), 2026)).toMatchObject({ status: 'finished', prizes: 3, lasted: 1 });
    expect(seasonRecord(rc, b('y2'), 2026)).toMatchObject({ status: 'lost', lasted: 0.5 });
    expect(seasonRecord(rc, b('y2'), 2026).lastSeen?.id).toBe(2);
    expect(seasonRecord(rc, b('y3'), 2026).status).toBe('not-clocked');
    expect(seasonRecord(rc, b('y4'), 2026).status).toBe('olr');
    expect(seasonRecord(rc, b('y5'), 2026).status).toBe('kept');
    expect(seasonRecord(rc, b('y1'), 2027).status).toBe('not-raced-yet');
    expect(birdSeasons(m, rc, b('y1')).map((s) => s.season)).toEqual([2026]);
  });

  it('calls a stopped bird missing, not lost, while the season is still on', () => {
    const live = buildRacing(m, DURING);
    expect(seasonRecord(live, b('y2'), 2026).status).toBe('missing');
    expect(seasonRecord(live, b('y1'), 2026).status).toBe('racing');
  });

  it('judges pairs on their youngsters; one-loft and kept-unraced birds are not held against them', () => {
    const [first, second] = pairRankings(m, rc, null, 1);
    expect(first.pairing.id).toBe('pA');
    // Pair A: y1 + y2 + y3 judged (never clocked counts as lost).
    expect(first.stats).toMatchObject({ bred: 3, judged: 3, clocked: 2, finished: 1, prizes: 3 });
    // Pair B: y4 (OLR) not judged; y5 raced then kept → judged and counted as still around; y6 finished.
    expect(second.stats).toMatchObject({ bred: 3, judged: 2, clocked: 2, finished: 1, stillRacing: 1, prizes: 0 });
    expect(first.stats.pointsPer! > second.stats.pointsPer!).toBe(true);
  });

  it('filters by racing season or all time', () => {
    expect(pairRankings(m, rc, 2026, 1)).toHaveLength(2);
    expect(pairRankings(m, rc, 2025, 1)).toHaveLength(0);
    expect(breederStats(m, rc, b('henA'), 2026).stats.judged).toBe(3);
    expect(breederStats(m, rc, b('henA'), null).stats.judged).toBe(3);
    expect(breederRankings(m, rc, 'hen', null, 1).map((r) => r.bird.id)).toEqual(['henA', 'henB']);
    expect(racerRankings(m, rc, 2026)[0].bird?.id).toBe('y1');
    expect(racerRankings(m, rc, 2025)).toEqual([]);
    expect(racerRankings(m, rc, null).some((r) => r.bird == null && r.ring === 'ZA-2024-WP-777')).toBe(true);
  });

  it('flags slow racers for review', () => {
    const c = cullReview(m, rc, 2026);
    expect(c.map((x) => [x.kind, x.bird.id])).toEqual([['racer', 'y6']]);
  });

  it('summarises a race for the loft', () => {
    expect(raceSummary(rc, rc.race.get(1)!)).toMatchObject({ sent: 10, clocked: 5, prizes: 2 });
  });
});
