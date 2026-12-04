// Applies the sheet update to a copy of the database as it was first seeded, and checks the result
// matches a fresh seed of the new sheet — while keeping things entered in the app.
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { planSync, type Snapshot } from './sync.ts';

const root = new URL('../../', import.meta.url);
const read = (p: string) => readFileSync(new URL(p, root), 'utf8');
const schema = read('db/schema.sql');

function open(seedFile: string) {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(schema);
  db.exec(read(seedFile));
  return db;
}
const snapshot = (db: DatabaseSync): Snapshot =>
  Object.fromEntries(
    ['seasons', 'boxes', 'birds', 'pairings', 'clutches', 'comments', 'ring_sequences'].map((t) => [t, db.prepare(`select * from ${t}`).all()]),
  ) as unknown as Snapshot;
function apply(db: DatabaseSync) {
  const r = planSync(snapshot(db));
  db.exec('BEGIN');
  for (const s of r.sql) db.exec(s);
  db.exec('COMMIT');
  return r;
}

/** The meaning of the data, independent of ids. */
function state(db: DatabaseSync) {
  const pairs = db
    .prepare(
      `select p.pairing_no no, x.name box, c.name cock, h.name hen from pairings p
       join boxes x on x.id = p.box_id join birds c on c.id = p.cock_id join birds h on h.id = p.hen_id order by 1, 2`,
    )
    .all();
  const rings = db
    .prepare(
      `select b.ring_number ring, p.pairing_no no, x.name box, k.round_no round, s.name sire, d.name dam from birds b
       join clutches k on k.id = b.clutch_id join pairings p on p.id = k.pairing_id join boxes x on x.id = p.box_id
       join birds s on s.id = b.sire_id join birds d on d.id = b.dam_id order by 1`,
    )
    .all();
  const boxes = db.prepare('select name, section, sort_order from boxes order by sort_order').all();
  const empty = db.prepare('select count(*) n from clutches k where not exists (select 1 from birds b where b.clutch_id = k.id)').get();
  return { pairs, rings, boxes, empty };
}

const norm = (rows: unknown[]) => JSON.parse(JSON.stringify(rows).replace(/\( /g, '('));

describe('4 Dec 2026 sheet update', () => {
  it('turns the old database into the new sheet', () => {
    const db = open('db/update/fixtures/seed-before-2026-12-04.sql');
    const fresh = state(open('db/seed.sql'));
    const r = apply(db);
    const got = state(db);
    expect(norm(got.pairs)).toEqual(norm(fresh.pairs));
    expect(norm(got.rings)).toEqual(norm(fresh.rings));
    expect(got.boxes).toEqual(fresh.boxes);
    expect(got.empty).toEqual({ n: 0 });
    expect(got.rings).toHaveLength(137);
    expect(r.report).toContain('Box Q1 renamed to E1.');
    expect(r.report.some((l) => l.startsWith('Ring 3916 moved from Pairing 1, Race 2 round 1 to Pairing 1, Race 7 round 1'))).toBe(true);
    // Running again changes nothing.
    expect(planSync(snapshot(db)).sql).toEqual([]);
  });

  it('does nothing to a database seeded from the new sheet', () => {
    expect(planSync(snapshot(open('db/seed.sql'))).sql).toEqual([]);
  });

  it('keeps rings and comments entered in the app', () => {
    const db = open('db/update/fixtures/seed-before-2026-12-04.sql');
    const l4 = db.prepare(`select p.id from pairings p join boxes x on x.id = p.box_id where x.name = 'L4' and p.pairing_no = 1`).get() as { id: string };
    const r1 = db.prepare(`select p.id, p.cock_id, p.hen_id from pairings p join boxes x on x.id = p.box_id where x.name = 'R1' and p.pairing_no = 1`).get() as Record<string, string>;
    db.exec(`insert into clutches (id, pairing_id, round_no) values ('my-round', '${l4.id}', 3)`);
    db.exec(`insert into birds (id, ring_country, ring_number, ring_code, ring_year, clutch_id, notes) values ('my-ring', 'ZA', 3995, 'BORD', 2026, 'my-round', 'blue bar')`);
    db.exec(`insert into comments (id, pairing_id, body) values ('c1', '${r1.id}', 'good pair')`);
    apply(db);
    expect(db.prepare(`select notes, clutch_id from birds where ring_number = 3995`).all()).toEqual([{ notes: 'blue bar', clutch_id: 'my-round' }]);
    expect(db.prepare(`select count(*) n from birds where ring_number = 3996 and clutch_id = 'my-round'`).get()).toEqual({ n: 1 });
    expect(db.prepare(`select body from comments`).all()).toEqual([{ body: 'good pair' }]);
  });
});
