// Birds sent to Chris (Chris Addo) for the 2027 season, as sent on 12 Dec 2026. All are 2026 BORD rings.
// BB / CH is the colour (blue bar / chequer): set on the bird when it has none. The "x" marks after some
// rings aren't explained yet, so they're kept as a note on the entry. The first birds fill the race's open
// slots; the rest are added after them.
import { stableId } from '../seed/generate-seed.ts';
import type { Snapshot } from './sync.ts';

export const OLR_CHRIS_2027_ID = '2026-12-12-olr-chris-2027';

export const OLR_CHRIS_2027 = `
3989 BORD BB x
3992 BORD BB x
3981 BORD CH
3990 BORD BB
3976 BORD BB
3957 BORD CH x x
3975 BORD CH
3916 BORD CH
3934 BORD CH
`;

const q = (v: unknown) => (v == null ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

type Row = Record<string, unknown>;

export function planOlrChris2027(db: Snapshot & { olr_entries?: Row[] }): { sql: string[]; report: string[] } {
  const sql: string[] = [];
  const report: string[] = [];
  const entries = (db.olr_entries ?? []).filter((e) => Number(e.season) === 2027 && e.name === 'Chris');
  const isSlot = (e: Row) => !e.bird_id && !e.ring_text && !e.bird_name && !e.strain;
  const slots = entries.filter(isSlot).sort((a, b) => Number(a.sort_order) - Number(b.sort_order));
  let next = Math.max(0, ...entries.map((e) => Number(e.sort_order))) + 1;
  const team = String(entries[0]?.team ?? 'Chris Addo');

  for (const line of OLR_CHRIS_2027.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const m = line.match(/^(\d+)\s+BORD\s+([A-Z]+)\s*((?:x\s*)*)$/i);
    if (!m) {
      report.push(`"${line}": not read — skipped.`);
      continue;
    }
    const n = Number(m[1]);
    const colour = m[2].toUpperCase();
    const marks = m[3].trim().split(/\s+/).filter(Boolean).length;
    const note = marks ? `Marked ${Array(marks).fill('x').join(' ')} on the list.` : null;
    const hits = db.birds.filter((b) => Number(b.ring_number) === n && String(b.ring_code ?? '').toUpperCase() === 'BORD' && Number(b.ring_year) === 2026);
    if (hits.length !== 1) {
      report.push(`${n} BORD 2026: ${hits.length ? 'more than one bird' : 'not in the loft book'} — skipped.`);
      continue;
    }
    const b = hits[0];
    if (entries.some((e) => e.bird_id === b.id)) {
      report.push(`${n} BORD 2026 is already on the Chris list.`);
      continue;
    }
    if (!b.colour) sql.push(`update birds set colour = ${q(colour)} where id = ${q(b.id)};`);
    else if (String(b.colour).toUpperCase() !== colour) report.push(`${n}: colour on the list is ${colour}, the book says ${b.colour} — book kept.`);
    const slot = slots.shift();
    if (slot) {
      sql.push(`update olr_entries set bird_id = ${q(b.id)}, notes = ${q(note)} where id = ${q(slot.id)};`);
    } else {
      sql.push(
        `insert into olr_entries (id, season, name, team, bird_id, notes, sort_order) values (${[
          q(stableId(`olrChris2027:${n}`)), 2027, q('Chris'), q(team), q(b.id), q(note), next++,
        ].join(', ')});`,
      );
    }
    report.push(`${n} BORD 2026 (${colour}) ${slot ? 'filled an open slot' : 'added'} at Chris.`);
  }
  return { sql, report };
}
