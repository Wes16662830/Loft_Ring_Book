import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { planSync, type Snapshot } from './sync.ts';
import { planSeason2025 } from './season2025.ts';
import { planConfirmedMerges } from './merges2025.ts';
import { planPlainZa294 } from './plainZa294.ts';
import { planOlr2026 } from './olr2026.ts';
import { parseOlrSheet, parseSheetRing, planOlr2027WithTable, OLR_2027 } from './olr2027.ts';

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

// The olr_entries table as it is on the live database before this update.
const OLD_OLR = `CREATE TABLE IF NOT EXISTS olr_entries (
  id TEXT PRIMARY KEY, bird_id TEXT NOT NULL REFERENCES birds(id) ON DELETE CASCADE, season INTEGER NOT NULL, name TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')));
CREATE INDEX IF NOT EXISTS olr_entries_bird_idx ON olr_entries (bird_id);`;

function live() {
  const schema = read('db/schema.sql');
  const start = schema.indexOf('CREATE TABLE IF NOT EXISTS olr_entries');
  const end = schema.indexOf('CREATE INDEX IF NOT EXISTS olr_entries_bird_idx ON olr_entries (bird_id);') + 'CREATE INDEX IF NOT EXISTS olr_entries_bird_idx ON olr_entries (bird_id);'.length;
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(schema.slice(0, start) + OLD_OLR + schema.slice(end));
  db.exec(read('db/update/fixtures/seed-before-2026-12-04.sql'));
  for (const p of [planSync, planSeason2025, planConfirmedMerges, planPlainZa294]) apply(db, p);
  return db;
}

describe('2027 one-loft race list', () => {
  it('reads the sheet', () => {
    const rows = parseOlrSheet(OLR_2027);
    expect(rows).toHaveLength(88);
    expect(rows[0]).toEqual({ loft: 'Diaz Challenge', team: 'Oudeluck - Wesley Phillips', ring: 'ZA 26 BORD 3942', name: 'Pouakai', strain: 'Cotton Candy x Grizzle Mia', stocktake: null });
    expect(parseSheetRing('ZA 26 BORD 3942')).toEqual({ country: 'ZA', year: 2026, code: 'BORD', number: 3942 });
    expect(parseSheetRing('2027')).toBeNull();
  });

  it('rebuilds the table keeping old entries, and links every ring', () => {
    const db = live();
    const bird = db.prepare(`select id from birds where ring_number = 2925 and ring_year = 2026`).get() as { id: string };
    db.exec(`insert into olr_entries (id, bird_id, season, name) values ('old', '${bird.id}', 2026, 'Karoo')`);
    const r = apply(db, planOlr2027WithTable);
    expect(r.report.join(' ')).toContain('48 linked to the loft book');
    expect(r.report.join(' ')).not.toContain('not found');
    const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
    expect(n(`select count(*) n from olr_entries`)).toBe(89);
    expect(n(`select count(*) n from olr_entries where id = 'old' and season = 2026 and name = 'Karoo'`)).toBe(1);
    expect(n(`select count(*) n from olr_entries where season = 2027 and bird_id is null and ring_text is null and bird_name is null and strain is null`)).toBe(22);
    expect(n(`select count(*) n from olr_entries where ring_text = '2027'`)).toBe(6);
    // Open slots allowed; deleting a bird keeps its entry as a slot.
    db.exec(`delete from olr_entries where id = 'old'`);
    db.exec(`delete from birds where id = '${bird.id}'`);
    expect(n(`select count(*) n from olr_entries where bird_name = 'Nyke' and bird_id is null`)).toBe(1);
  });

  it('loads the 2026 list: every ring linked, KM years fixed, stocktake read', () => {
    const db = live();
    apply(db, planOlr2027WithTable);
    const r = apply(db, planOlr2026);
    const text = r.report.join(' ');
    expect(text).toContain('2026: 76 entries at 7 races — 51 linked to the loft book, 21 open slots');
    expect(text).not.toContain('not found');
    expect(text).toContain('624 KM: ring year corrected');
    const n = (sql: string) => (db.prepare(sql).get() as { n: number }).n;
    expect(n(`select count(*) n from olr_entries where season = 2026 and stocktake = 'In the loft'`)).toBe(31);
    expect(n(`select count(*) n from olr_entries where season = 2026 and stocktake = 'Lost'`)).toBe(13);
    expect(n(`select count(*) n from olr_entries where season = 2026 and notes = '3rd round'`)).toBe(3);
    // 3229 NRHU went to the 2026 bird (Slim Kittel x Grizzle Mia).
    expect(n(`select count(*) n from olr_entries e join birds b on b.id = e.bird_id where e.bird_name = 'ShadowDance' and b.ring_year = 2026`)).toBe(1);
  });
});
