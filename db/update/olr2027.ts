// One-loft race list for the 2027 racing season, as sent by the owner on 8 Dec 2026, plus the
// table change it needs (olr_entries gains team, the bird's race name, strain, stocktake, open
// slots). Rows without a bird or name are open slots. Rings are "ZA 26 BORD 3942" (2-digit year);
// a ring that isn't in the loft book is kept as text and reported.
import { stableId } from '../seed/generate-seed.ts';
import type { Snapshot } from './sync.ts';

export const OLR_2027_ID = '2026-12-08-olr-2027';

/** Loft | Team | Bird | Name | Strain | StockTake — one line per row of the sheet, blank lines skipped. */
export const OLR_2027 = `
Diaz Challenge|Oudeluck - Wesley Phillips|ZA 26 BORD 3942|Pouakai|Cotton Candy x Grizzle Mia|
Diaz Challenge|Oudeluck - Wesley Phillips|ZA 26 BORD 3961|Wakinyan|BlouBull x 1527 SAIPR|
Diaz Challenge|Oudeluck - Wesley Phillips|ZA 26 BORD 3926|Jatayu|Mount Kittle 59 x 128 Oud|
Diaz Challenge|Oudeluck - Wesley Phillips|ZA 26 BORD 3950|Hugin|587 TNT Gaddin x 14097 TNT|
Diaz Challenge|Oudeluck - Wesley Phillips|ZA 26 BORD 3955|Munin|BlockBuster x 193 Glenn|
Diaz Challenge|Oudeluck - Wesley Phillips|ZA 26 BORD 3938|Anka|Wingman x Money Penny|
Diaz Challenge|Oudeluck - Wesley Phillips|ZA 26 BORD 3902|Tengu|Nibali Jade x 8770 Reon|
Diaz Challenge|Oudeluck - Wesley Phillips|ZA 26 BORD 3952|Strix|2223 Chris x 5429 Hilton|
Diaz Challenge|Oudeluck - Wesley Phillips||||
Diaz Challenge|Oudeluck - Wesley Phillips||||
Diaz Challenge|Oudeluck, Baard & Spammer|ZA 26 BORD 3925|Gamayun|05 OUD x Eggy|
Diaz Challenge|Oudeluck, Baard & Spammer|ZA 26 BORD 3924|Caladrius|05 OUD x Eggy|
Diaz Challenge|Oudeluck, Baard & Spammer|ZA 26 BORD 3951|Sirin|587 TNT Gaddin x 14097 TNT|
Diaz Challenge|Oudeluck, Baard & Spammer|ZA 26 BORD 3959|Alkonost|Namibia x Chris Summer Gomes|
Diaz Challenge|Oudeluck, Baard & Spammer|ZA 26 BORD 3928|Horus|Ahmet TNT Thomas slim x 9095 Kittel|
Diaz Challenge|Oudeluck, Baard & Spammer|ZA 26 BORD 3954|Venrik|BlockBuster x 193 Glenn|
Diaz Challenge|Oudeluck, Baard & Spammer|ZA 26 BORD 3956|Kethar|Race Grizzle x Phoenix|
Diaz Challenge|Oudeluck, Baard & Spammer||||
Diaz Challenge|Oudeluck, Baard & Spammer||||
Diaz Challenge|Oudeluck, Baard & Spammer||||

Karoo Million|Oudeluck - Wesley Phillips|ZA 26 BORD 2914|Griffin|Wingman x Money Penny|
Karoo Million|Oudeluck - Wesley Phillips|ZA 26 BORD 2913|Peryton|Wingman x Money Penny|
Karoo Million|Oudeluck - Wesley Phillips|ZA 26 BORD 2938|Pegasus|Mount Kittle 59 x 128 Oud|
Karoo Million|Oudeluck - Wesley Phillips|ZA 26 BORD 2930|Manticore|TNT x Princess|
Karoo Million|Oudeluck - Wesley Phillips|ZA 26 BORD 3932|Chimera|TNT x Princess|
Karoo Million|Oudeluck - Wesley Phillips||Lamassu|Kingpin x Hash|
Karoo Million|Oudeluck - Wesley Phillips|2027|Zilant|TNT x Miss Top Gun|
Karoo Million|Oudeluck - Wesley Phillips|2027|Kongamato||

SAIPR CPT|Oudeluck - Wesley Phillips||||
SAIPR CPT|Oudeluck - Wesley Phillips||||
SAIPR CPT|Oudeluck - Wesley Phillips||||
SAIPR CPT|Oudeluck - Wesley Phillips||||
SAIPR CPT|Oudeluck - Wesley Phillips||||

KAROO SPC Club|Oudeluck - Wesley Phillips|ZA 26 BORD 2925|Nyke|587 x TNT 14097|
KAROO SPC Club|Oudeluck - Wesley Phillips|ZA 26 BORD 2944|Seraph|Namibia x Chris Summer Gomes|
KAROO SPC Club|Oudeluck - Wesley Phillips|ZA 26 BORD 2918|Draxen|2125 Chris x 5429|
KAROO SPC Club|Oudeluck - Wesley Phillips|ZA 26 BORD 2939|Thanatos|Ahmet TNT Thomas slim x 9095 Kittel|
KAROO SPC Club|Oudeluck - Wesley Phillips|ZA 26 BORD 2935|Hermes|Cotton Cand x Grizzle 23|
KAROO SPC Club|Oudeluck - Wesley Phillips|ZA 26 BORD 2924|Iris|Race Grizzle x Phoenix|
KAROO SPC Club|Oudeluck - Wesley Phillips|ZA 26 BORD 2922|Harpy|GB x Chris Quatar|
KAROO SPC Club|Oudeluck - Wesley Phillips|2026|Fury|Kingpin x Hash|
KAROO SPC Club|Oudeluck - Wesley Phillips|2027|Azrael||
KAROO SPC Club|Oudeluck - Wesley Phillips|2027|Morrigan||
KAROO SPC Club|Oudeluck - Wesley Phillips|2027|Bruzak||
KAROO SPC Club|Oudeluck - Wesley Phillips|2027|Nemesis||

Blue Hills|Oudeluck - Wesley Phillips||||
Blue Hills|Oudeluck - Wesley Phillips||||
Blue Hills|Oudeluck - Wesley Phillips||||
Blue Hills|Oudeluck - Wesley Phillips||||
Blue Hills|Oudeluck - Wesley Phillips||||

AfrikaPro|Oudeluck, Baard & Spammer|ZA 26 BORD 2948|Velkor|Turbo x Delight|
AfrikaPro|Oudeluck, Baard & Spammer|ZA 26 BORD 3913|Thandrix|Ganus Kittel x Gaddin|
AfrikaPro|Oudeluck, Baard & Spammer|ZA 26 BORD 3979|Kaldrex|Ganus Kittel x Gaddin|
AfrikaPro|Oudeluck, Baard & Spammer|ZA 26 BORD 3904|Kovrax|Kingpin x Hash|
AfrikaPro|Oudeluck, Baard & Spammer||Zyphon|Kingpin x Gaddin|
AfrikaPro|Oudeluck, Baard & Spammer||Zultan|Kingpin x Gaddin|
AfrikaPro|Oudeluck, Baard & Spammer||Skyfall|Wingman x Princess|
AfrikaPro|Oudeluck, Baard & Spammer||Vandor|Ganus Kittel x VBK|
AfrikaPro|Oudeluck, Baard & Spammer|||Mount x Gomes|
AfrikaPro|Oudeluck, Baard & Spammer|||TNT x Miss Top Gun|
AfrikaPro|Oudeluck, Baard & Spammer|||Webster Mix (Wildcard)|

AfrikaPro|Oudeluck - Phillips Boys||Nic||
AfrikaPro|Oudeluck - Phillips Boys||James||

SAIPR JHB|Pigeon Tour||||
SAIPR JHB|Pigeon Tour||||

Marlbank|Oudeluck - Wesley Phillips|ZA 26 BORD 3983|Anzu|Wingman son x Pied Hen|
Marlbank|Oudeluck - Wesley Phillips|ZA 26 BORD 3912|Rarog|Ganus Kittel x Gaddin|
Marlbank|Oudeluck - Wesley Phillips|ZA 26 BORD 3948|Turul|Kingpin x Hash|
Marlbank|Oudeluck - Wesley Phillips|ZA 26 BORD 3980|Valkyrie|Ganus Kittel x Gaddin|
Marlbank|Oudeluck - Wesley Phillips||Eos|Goose x Delight|

Chris|Chris Addo|ZA 26 BORD 2929||TNT x Princess|
Chris|Chris Addo|ZA 26 BORD 2936||Cotton Candy x Grizzle Mia|
Chris|Chris Addo|ZA 26 BORD 2921||GB Cock x Chris Qatar|
Chris|Chris Addo|ZA 26 BORD 2932||BlockBuster x 193 Glenn|
Chris|Chris Addo|ZA 26 BORD 2940||JT x 9045 Winger|
Chris|Chris Addo|ZA 26 BORD 2943||Namibia x Gomes Summer Chris|
Chris|Chris Addo|ZA 26 BORD 2927||Grizzle x Mia|
Chris|Chris Addo|ZA 26 BORD 2942||BlouBull x 1527 SAIPR|
Chris|Chris Addo|ZA 26 BORD 2920||PFL MOOI WEN x Nic (Valk Kos)|
Chris|Chris Addo|ZA 26 BORD 2934||1371 Final Winner x 3333(Porsche/Princess)|
Chris|Chris Addo||||
Chris|Chris Addo||||
Chris|Chris Addo||||
Chris|Chris Addo||||
Chris|Chris Addo||||

CPL|Oudeluck - Wesley Phillips|ZA 26 BORD 3901|Anzu|Wingman son x Pied Hen|
CPL|Oudeluck - Wesley Phillips|ZA 26 BORD 2915|Varkon|Siebert Kittle x Miss Top Gun|
CPL|Oudeluck - Wesley Phillips|ZA 26 BORD 2950|Kazrak|Iceman x 554 Fred|
`;

/** Rebuilds olr_entries in the new shape, keeping existing rows (SQLite can't drop NOT NULL in place). */
export const OLR_TABLE_MIGRATION = [
  `CREATE TABLE olr_entries_v2 (
  id TEXT PRIMARY KEY, season INTEGER NOT NULL, name TEXT, team TEXT,
  bird_id TEXT REFERENCES birds(id) ON DELETE SET NULL, ring_text TEXT, bird_name TEXT, strain TEXT,
  stocktake TEXT, notes TEXT, sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')));`.replace(/\n\s*/g, ' '),
  `INSERT INTO olr_entries_v2 (id, season, name, bird_id, created_at) SELECT id, season, name, bird_id, created_at FROM olr_entries;`,
  `DROP TABLE olr_entries;`,
  `ALTER TABLE olr_entries_v2 RENAME TO olr_entries;`,
  `CREATE INDEX IF NOT EXISTS olr_entries_bird_idx ON olr_entries (bird_id);`,
];

export interface OlrRow {
  loft: string;
  team: string | null;
  ring: string | null;
  name: string | null;
  strain: string | null;
  stocktake: string | null;
}

export function parseOlrSheet(text: string): OlrRow[] {
  const blank = (s: string | undefined) => (s ?? '').trim() || null;
  return text
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => {
      const [loft, team, ring, name, strain, stocktake] = l.split('|');
      return { loft: loft.trim(), team: blank(team), ring: blank(ring), name: blank(name), strain: blank(strain), stocktake: blank(stocktake) };
    });
}

/** "ZA 26 BORD 3942" → parts (2-digit year = 20xx). */
export function parseSheetRing(s: string): { country: string; year: number; code: string; number: number } | null {
  const m = s.trim().match(/^([A-Za-z]{2,3})\s+(\d{2})\s+([A-Za-z]{1,8})\s+(\d{1,7})$/);
  return m ? { country: m[1].toUpperCase(), year: 2000 + Number(m[2]), code: m[3].toUpperCase(), number: Number(m[4]) } : null;
}

const q = (v: unknown) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);

export function planOlr2027(db: Snapshot, season = 2027, text = OLR_2027, idPrefix = 'olr2027'): { sql: string[]; report: string[] } {
  const rows = parseOlrSheet(text);
  const sql: string[] = [];
  const report: string[] = [];
  let linked = 0;
  let slots = 0;
  const unlinked: string[] = [];
  rows.forEach((r, i) => {
    let birdId: string | null = null;
    let ringText: string | null = r.ring;
    const parts = r.ring ? parseSheetRing(r.ring) : null;
    if (parts) {
      const b = db.birds.filter(
        (x) =>
          Number(x.ring_number) === parts.number &&
          Number(x.ring_year) === parts.year &&
          String(x.ring_code ?? '').toUpperCase() === parts.code &&
          String(x.ring_country ?? '').toUpperCase() === parts.country,
      );
      if (b.length === 1) {
        birdId = String(b[0].id);
        ringText = null;
        linked++;
      } else unlinked.push(`${r.ring} (${r.loft})`);
    }
    if (!r.ring && !r.name && !r.strain) slots++;
    sql.push(
      `insert into olr_entries (id, season, name, team, bird_id, ring_text, bird_name, strain, stocktake, sort_order) values (${[
        q(stableId(`${idPrefix}:${i}`)), season, q(r.loft), q(r.team), q(birdId), q(ringText), q(r.name), q(r.strain), q(r.stocktake), i + 1,
      ].join(', ')});`,
    );
  });
  const races = new Set(rows.map((r) => r.loft)).size;
  report.push(`${season}: ${rows.length} entries at ${races} races — ${linked} linked to the loft book, ${slots} open slots.`);
  if (unlinked.length) report.push(`Rings not found in the loft book (kept as text): ${unlinked.join(', ')}.`);
  return { sql, report };
}

export function planOlr2027WithTable(db: Snapshot) {
  const { sql, report } = planOlr2027(db);
  return { sql: [...OLR_TABLE_MIGRATION, ...sql], report: ['olr_entries table updated (team, name, strain, stocktake, open slots).', ...report] };
}
