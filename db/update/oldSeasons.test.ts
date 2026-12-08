import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { planSync, type Snapshot } from './sync.ts';
import { planSeason2025 } from './season2025.ts';
import { planConfirmedMerges } from './merges2025.ts';
import { planPlainZa294 } from './plainZa294.ts';
import { planOlr2027WithTable } from './olr2027.ts';
import { planOlr2026 } from './olr2026.ts';
import { cell2023, parse2023, planSeason2023 } from './season2023.ts';
import { parse2024, planSeason2024, ring2024 } from './season2024.ts';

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
function chain() {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(read('db/schema.sql'));
  db.exec(read('db/update/fixtures/seed-before-2026-12-04.sql'));
  for (const p of [planSync, planSeason2025, planConfirmedMerges, planPlainZa294, planOlr2027WithTable, planOlr2026]) apply(db, p);
  return db;
}
const one = (db: DatabaseSync, sql: string, ...a: (string | number)[]) => db.prepare(sql).get(...a) as Record<string, unknown> | undefined;

describe('2023 sheet', () => {
  it('reads ring cells by the 2023 rules', () => {
    expect(cell2023('486 BORD/ 16 OUD').rings).toMatchObject([{ number: 486, code: 'BORD', year: 2023 }, { number: 16, code: 'OUD', year: 2023 }]);
    expect(cell2023('556/146 DIAZ/1395/1396').rings).toMatchObject([
      { number: 556, code: 'BORD', year: 2023 },
      { kind: 'olr', text: '146', race: 'Diaz' },
      { number: 1395, year: 2024 },
      { number: 1396, year: 2024 },
    ]);
    expect(cell2023('561/562 Noodles/Willie')).toMatchObject({ words: ['Noodles', 'Willie'], rings: [{ number: 561, code: 'BORD' }, { number: 562, code: 'BORD' }] });
    expect(cell2023('498 BORD( Father could be PFL)')).toMatchObject({ words: ['Father could be PFL'], rings: [{ number: 498 }] });
    expect(cell2023('557/558 OUD').rings).toMatchObject([{ number: 557, code: 'BORD' }, { number: 558, code: 'BORD' }]);
    expect(cell2023('1236MASD').rings).toMatchObject([{ number: 1236, code: 'MASD', year: 2023 }]);
  });
  it('makes one pairing per block', () => {
    const { pairs } = parse2023();
    expect(pairs).toHaveLength(50);
    expect(pairs.reduce((n, p) => n + p.clutches.reduce((k, c) => k + c.rings.length, 0), 0)).toBe(175);
  });
});

describe('2023 and 2024 old-loft seasons', () => {
  it('loads both, inactive, linking the parents across years', () => {
    const db = chain();
    const active = one(db, 'select year from seasons where is_active = 1');
    const r23 = apply(db, planSeason2023);
    const r24 = apply(db, planSeason2024);
    expect(one(db, 'select year from seasons where is_active = 1')).toEqual(active);
    for (const y of [2023, 2024]) expect(one(db, 'select count(*) n from seasons where year = ? and is_active = 0', y)).toEqual({ n: 1 });
    expect(one(db, `select count(*) n from pairings p join seasons s on s.id = p.season_id where s.year = 2023`)).toEqual({ n: 50 });
    expect(one(db, `select count(*) n from pairings p join seasons s on s.id = p.season_id where s.year = 2024`)).toEqual({ n: parse2024().length });
    // 1364 BORD 2024 is in both sheets: stored once (2023 Goose × 845 Gaddin), noted on the 2024 pair.
    expect(one(db, `select count(*) n from birds where ring_number = 1364 and ring_code = 'BORD' and ring_year = 2024`)).toEqual({ n: 1 });
    expect(r24.report.join('\n')).toMatch(/1364 BORD 2024 is already in the book/);
    // 2023's new parents are reused in 2024, not created twice.
    expect(one(db, `select count(*) n from birds where name = 'Sun City Fred'`)).toEqual({ n: 1 });
    // OLR rings are name-only birds.
    expect(one(db, `select count(*) n from birds where name = '069 Karoo' and ring_number is null`)).toEqual({ n: 1 });
    expect(r23.report.join('\n')).not.toMatch(/"069 Karoo"/);
    // Running again changes nothing.
    expect(planSeason2023(snapshot(db)).sql).toEqual([]);
    expect(planSeason2024(snapshot(db)).sql).toEqual([]);
  });
  it('reads 2024 short rings as OUD and Reon rings as one-loft race rings', () => {
    expect(ring2024('128')).toMatchObject({ kind: 'ring', number: 128, code: 'OUD', year: 2024 });
    expect(ring2024('0758')).toMatchObject({ kind: 'olr', race: 'Reon' });
  });
});
