import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { planSync, type Snapshot } from './sync.ts';
import { parseSheetRings, planSeason2025 } from './season2025.ts';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const snapshot = (db: DatabaseSync): Snapshot =>
  Object.fromEntries(
    ['seasons', 'boxes', 'birds', 'pairings', 'clutches', 'comments', 'ring_sequences'].map((t) => [t, db.prepare(`select * from ${t}`).all()]),
  ) as unknown as Snapshot;
function apply(db: DatabaseSync, plan: (s: Snapshot) => { sql: string[]; report: string[] }) {
  const r = plan(snapshot(db));
  db.exec('BEGIN');
  for (const s of r.sql) db.exec(s);
  db.exec('COMMIT');
  return r;
}
/** The live database as it is now: first seed, then the 4 Dec sheet update. */
function live() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(read('db/schema.sql'));
  db.exec(read('db/update/fixtures/seed-before-2026-12-04.sql'));
  apply(db, planSync);
  return db;
}
const n = (db: DatabaseSync, sql: string) => (db.prepare(sql).get() as { n: number }).n;

describe('2025 season', () => {
  it('reads mixed ring entries', () => {
    expect(parseSheetRings('3385/779 NRHU', 2025).rings).toEqual([
      { country: 'ZA', number: 3385, code: 'BORD', year: 2025 },
      { country: 'ZA', number: 779, code: 'NRHU', year: 2025 },
    ]);
    expect(parseSheetRings('2813/628KM', 2026).rings.map((r) => [r.number, r.code, r.year])).toEqual([[2813, 'BORD', 2026], [628, 'KM', 2026]]);
    expect(parseSheetRings('2866/', 2026).rings).toHaveLength(1);
    // 28xx rings are 2026 even in the 2025-ring block, and carry a mistyped mate with them.
    expect(parseSheetRings('2852/5853', 2025).rings.map((r) => r.year)).toEqual([2026, 2026]);
  });

  it('loads into the live database without touching 2026', () => {
    const db = live();
    const before = n(db, `select count(*) n from birds where clutch_id is not null`);
    const r = apply(db, planSeason2025);
    const season = `(select id from seasons where year = 2025)`;
    expect(n(db, `select count(*) n from seasons where year = 2025 and is_active = 0`)).toBe(1);
    expect(n(db, `select count(*) n from pairings where season_id = ${season} and pairing_no = 1`)).toBe(29);
    expect(n(db, `select count(*) n from pairings where season_id = ${season} and pairing_no = 2`)).toBe(30);
    const young = n(db, `select count(*) n from birds b join clutches c on c.id = b.clutch_id join pairings p on p.id = c.pairing_id where p.season_id = ${season}`);
    expect(n(db, `select count(*) n from birds where clutch_id is not null`)).toBe(before + young);
    // 2836 and 2869/2870 are on the sheet twice: stored once, noted on the second pair.
    expect(r.report.filter((l) => l.includes('not stored again'))).toHaveLength(3);
    expect(n(db, `select count(*) n from pairings where notes like '%2836%'`)).toBe(1);
    // Existing parents are reused.
    expect(n(db, `select count(*) n from birds where name = 'Grizzle'`)).toBe(1);
    expect(r.report.some((l) => l.startsWith('Possible same bird: "3322 (Baby Boss x Glenn)"'))).toBe(true);
    // A second run adds nothing.
    expect(planSeason2025(snapshot(db)).sql.filter((s) => s.startsWith('insert into birds') || s.startsWith('insert into pairings'))).toEqual([]);
  });
});
