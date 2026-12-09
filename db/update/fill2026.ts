// The 2026 breeding sheet as sent on 9 Dec 2026, checked against the live book. Everything else on the
// sheet was already in the app; this adds only what was missing:
//  - Pairing 1: L1 round 3 (3994), L3 round 3 (3993), and the pairs E8 (5410 × 5424) and Race 2 (3381 × 3362),
//    which have no rings yet.
//  - Pairing 2: E1 29401/29402, E3 3989, E8 29407, E9 29409, E10 3990/3991 (all round 1).
// E8 pairing 2 is written "29406/29407", but 29406 is already L10 round 2 (29405/29406). Only 29407 is
// added; the round carries a note until the owner says what the second ring is.
// 4-digit rings are BORD 2026; 294xx are plain ZA 2026 rings (no letters).
import { stableId } from '../seed/generate-seed.ts';
import { normaliseName } from '../../src/lib/rings.ts';
import type { Snapshot } from './sync.ts';

export const FILL_2026_ID = '2026-12-09-fill-2026';

interface Fill {
  pairingNo: 1 | 2;
  box: string;
  cock: string;
  hen: string;
  /** Create the pair if it isn't there (at this sort order). */
  create?: number;
  round?: number;
  rings?: number[];
  note?: string;
}

const FILLS: Fill[] = [
  { pairingNo: 1, box: 'L1', cock: 'Grizzle', hen: 'Mia D', round: 3, rings: [3994] },
  { pairingNo: 1, box: 'L3', cock: '1371 Race', hen: 'Race - 3333 (Porsche/Princess)', round: 3, rings: [3993] },
  { pairingNo: 1, box: 'E8', cock: 'Race - 5410 Gaddin City', hen: 'Race - 5424 Velocity Ace', create: 32 },
  { pairingNo: 1, box: 'Race 2', cock: '3381 (TNT Dan x MoneyPenny)', hen: '3362 (587 x Grizzle)', create: 34 },
  { pairingNo: 2, box: 'E1', cock: '3400 Marlbank Slipstream KP/Prin', hen: '295 (Breaking News x Grizzle Blizzard)', round: 1, rings: [29401, 29402] },
  { pairingNo: 2, box: 'E3', cock: '422 Webster (Full Thr/ Mel Yel x Kittel)', hen: '290 Webster (Wind Guru x Newboss/Maxi)', round: 1, rings: [3989] },
  {
    pairingNo: 2, box: 'E8', cock: '4563 Marlbank J&B', hen: 'Cosmic Rouge', round: 1, rings: [29407],
    note: 'Sheet says 29406/29407, but 29406 is L10 round 2’s ring. Second ring not added yet — check it.',
  },
  { pairingNo: 2, box: 'E9', cock: 'GB Cock', hen: 'Melt Hoykit SAIPR', round: 1, rings: [29409] },
  { pairingNo: 2, box: 'E10', cock: 'Race - 5410 Gaddin City', hen: 'Race - 5424 Velocity Ace', round: 1, rings: [3990, 3991] },
];

const q = (v: unknown) => (v == null ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

export function planFill2026(db: Snapshot): { sql: string[]; report: string[] } {
  const sql: string[] = [];
  const report: string[] = [];
  const season = db.seasons.find((s) => Number(s.year) === 2026);
  if (!season) return { sql, report: ['No 2026 season — nothing done.'] };
  const sid = String(season.id);
  const box = new Map(db.boxes.map((b) => [String(b.name), String(b.id)]));
  const byName = (n: string) => db.birds.filter((b) => b.name && normaliseName(String(b.name)) === normaliseName(n));
  const pairings = db.pairings.map((p) => ({ ...p }));
  const clutches = db.clutches.map((c) => ({ ...c }));
  const ringTaken = (n: number) => db.birds.some((b) => Number(b.ring_number) === n && Number(b.ring_year) === 2026);

  for (const f of FILLS) {
    const where = `2026 pairing ${f.pairingNo} ${f.box}`;
    const boxId = box.get(f.box);
    const [cock] = byName(f.cock);
    const [hen] = byName(f.hen);
    if (!boxId || !cock || !hen) {
      report.push(`${where}: box or bird not found (${!boxId ? f.box : !cock ? f.cock : f.hen}) — skipped.`);
      continue;
    }
    let p = pairings.find((x) => x.season_id === sid && Number(x.pairing_no) === f.pairingNo && x.box_id === boxId);
    if (p && (p.cock_id !== cock.id || p.hen_id !== hen.id)) {
      report.push(`${where}: the app has a different pair in this box — skipped.`);
      continue;
    }
    if (!p) {
      if (f.create == null) {
        report.push(`${where}: pair not in the app — skipped.`);
        continue;
      }
      const id = stableId(`fill2026:pair:${f.pairingNo}:${f.box}`);
      sql.push(
        `insert into pairings (id, season_id, pairing_no, box_id, block, cock_id, hen_id, sort_order, notes) values (${[
          q(id), q(sid), f.pairingNo, q(boxId), 'null', q(cock.id), q(hen.id), f.create, 'null',
        ].join(', ')});`,
      );
      p = { id, season_id: sid, pairing_no: f.pairingNo, box_id: boxId, cock_id: cock.id, hen_id: hen.id };
      pairings.push(p);
      report.push(`${where}: pair added (${f.cock} × ${f.hen}).`);
    }
    if (!f.round || !f.rings) continue;
    const rings = f.rings.filter((n) => {
      if (ringTaken(n)) report.push(`${where}: ring ${n} is already in the app — not added again.`);
      return !ringTaken(n);
    });
    if (!rings.length) continue;
    let c = clutches.find((x) => x.pairing_id === p.id && Number(x.round_no) === f.round);
    if (!c) {
      const id = stableId(`fill2026:clutch:${f.pairingNo}:${f.box}:${f.round}`);
      sql.push(`insert into clutches (id, pairing_id, round_no, notes) values (${q(id)}, ${q(p.id)}, ${f.round}, ${q(f.note ?? null)});`);
      c = { id, pairing_id: p.id, round_no: f.round };
      clutches.push(c);
    }
    for (const n of rings) {
      const code = n >= 29400 ? null : 'BORD';
      sql.push(
        `insert into birds (id, sex, ring_country, ring_number, ring_code, ring_year, sire_id, dam_id, clutch_id) values (${[
          q(stableId(`fill2026:ring:${n}`)), q('unknown'), q('ZA'), n, q(code), 2026, q(cock.id), q(hen.id), q(c.id),
        ].join(', ')});`,
      );
    }
    report.push(`${where} round ${f.round}: ${rings.map((n) => (n >= 29400 ? `ZA ${n}` : `${n} BORD`)).join(', ')} added.`);
  }
  return { sql, report };
}

// 9 Dec: the owner confirmed E8 pairing 2 is 29407/29408 (the sheet's 29406 was a typo).
export const FILL_2026_E8_ID = '2026-12-09-fill-2026-e8';

export function planFill2026E8(db: Snapshot): { sql: string[]; report: string[] } {
  const season = db.seasons.find((s) => Number(s.year) === 2026);
  const boxId = db.boxes.find((b) => b.name === 'E8')?.id;
  const p = db.pairings.find((x) => x.season_id === season?.id && Number(x.pairing_no) === 2 && x.box_id === boxId);
  const c = db.clutches.find((x) => x.pairing_id === p?.id && Number(x.round_no) === 1);
  if (!p || !c) return { sql: [], report: ['2026 pairing 2 E8 round 1 not found — nothing done.'] };
  if (db.birds.some((b) => Number(b.ring_number) === 29408 && Number(b.ring_year) === 2026)) return { sql: [], report: ['ZA 29408 is already in the app.'] };
  return {
    sql: [
      `insert into birds (id, sex, ring_country, ring_number, ring_code, ring_year, sire_id, dam_id, clutch_id) values (${[
        q(stableId('fill2026:ring:29408')), q('unknown'), q('ZA'), 29408, 'null', 2026, q(p.cock_id), q(p.hen_id), q(c.id),
      ].join(', ')});`,
      `update clutches set notes = null where id = ${q(c.id)} and notes like 'Sheet says 29406%';`,
    ],
    report: ['2026 pairing 2 E8 round 1: ZA 29408 added; the ring note cleared.'],
  };
}

// 9 Dec: R7 round 2 is 3986/3988 on purpose — ring 3987 was lost, so it was skipped.
export const NOTE_3987_ID = '2026-12-09-note-3987-lost';

export function planNote3987(db: Snapshot): { sql: string[]; report: string[] } {
  const b = db.birds.find((x) => Number(x.ring_number) === 3986 && Number(x.ring_year) === 2026);
  const c = b && db.clutches.find((x) => x.id === b.clutch_id);
  if (!c) return { sql: [], report: ['3986 BORD 2026 round not found — nothing done.'] };
  const note = 'Ring 3987 lost — skipped.';
  if (String(c.notes ?? '').includes('3987')) return { sql: [], report: ['R7 round 2 already notes 3987.'] };
  const notes = c.notes ? `${c.notes}\n${note}` : note;
  return { sql: [`update clutches set notes = ${q(notes)} where id = ${q(c.id)};`], report: [`R7 round 2: note "${note}" added.`] };
}
