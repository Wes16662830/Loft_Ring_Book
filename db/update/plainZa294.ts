// The 294xx rings (first on the 4 Dec 2026 sheet) are plain ZA rings with no letters; they were
// loaded as "ZA ... BORD 2026" by mistake. Confirmed by the owner on 8 Dec 2026.
// Clears the letters on those birds and on the 29401–29500 ring sequence. A ring that would then
// clash with an existing plain ZA ring of the same number and year is skipped and reported.
import type { Snapshot } from './sync.ts';

export const PLAIN_ZA_294_ID = '2026-12-08-plain-za-294xx';

const FROM = 29400;
const TO = 29499 + 1; // 29400–29500 inclusive

const q = (v: unknown) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const in294 = (n: unknown) => n != null && Number(n) >= FROM && Number(n) <= TO;

export function planPlainZa294(db: Snapshot): { sql: string[]; report: string[] } {
  const sql: string[] = [];
  const report: string[] = [];
  const plainTaken = new Set(
    db.birds.filter((b) => b.ring_number != null && !String(b.ring_code ?? '').trim()).map((b) => `${String(b.ring_country ?? '').toUpperCase()}|${b.ring_number}|${b.ring_year ?? ''}`),
  );
  const fixed: number[] = [];
  for (const b of db.birds) {
    if (!in294(b.ring_number) || String(b.ring_code ?? '').toUpperCase() !== 'BORD') continue;
    const k = `${String(b.ring_country ?? '').toUpperCase()}|${b.ring_number}|${b.ring_year ?? ''}`;
    if (plainTaken.has(k)) {
      report.push(`Skipped ${b.ring_number}: a plain ZA ${b.ring_number} already exists — merge them in the app.`);
      continue;
    }
    plainTaken.add(k);
    sql.push(`update birds set ring_code = null where id = ${q(b.id)};`);
    fixed.push(Number(b.ring_number));
  }
  if (fixed.length) report.push(`Letters removed from ${fixed.length} ring(s): ${fixed.sort((a, b) => a - b).join(', ')}.`);
  for (const s of db.ring_sequences) {
    if (in294(s.start_no) && String(s.code).toUpperCase() === 'BORD') {
      // code is NOT NULL on sequences: blank means no letters.
      sql.push(`update ring_sequences set code = '', notes = 'Plain ZA rings (no letters)' where id = ${q(s.id)};`);
      report.push(`Ring sequence ${s.start_no}–${s.end_no} set to no letters.`);
    }
  }
  if (!sql.length) report.push('Nothing to change.');
  return { sql, report };
}
