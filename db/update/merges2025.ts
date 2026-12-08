// The "Same bird?" suggestions confirmed by the owner on 8 Dec 2026, applied as merges.
// Same effect as the app's Merge: pairs, offspring and comments move to the kept record, its empty
// fields are filled from the other, and the other is deleted. Birds are found by ring or exact name;
// a merge whose birds are missing (e.g. already merged in the app) is skipped and reported.
import { stableId } from '../seed/generate-seed.ts';
import type { Snapshot } from './sync.ts';

export const MERGES_2025_ID = '2026-12-08-confirmed-merges';

type Sel = { ring: number; year: number } | { name: string };
/** [keep, drop]. Ring matches keep the youngster; name variants keep the longer name. */
export const CONFIRMED: [Sel, Sel][] = [
  [{ ring: 3381, year: 2025 }, { name: '3381 (TNT Dan x MoneyPenny)' }],
  [{ ring: 3362, year: 2025 }, { name: '3362 (587 x Grizzle)' }],
  [{ ring: 3396, year: 2025 }, { name: '3396 (Blou Bull x Oil Can)' }],
  [{ ring: 3322, year: 2025 }, { name: '3322 (Baby Boss x Glenn)' }],
  [{ ring: 3321, year: 2025 }, { name: '3321 (Baby Boss x Glenn)' }],
  [{ ring: 3366, year: 2025 }, { name: '3366 (Moffie x JBM)' }],
  [{ ring: 3400, year: 2025 }, { name: '3400 Marlbank Slipstream KP/Prin' }],
  [{ name: 'Grizzle 21 (Grizzle x Mia)' }, { name: 'Grizzle 21' }],
  [{ name: 'Race - 128OUD24 (Wingman x 544)' }, { name: 'Race - 128OUD24' }],
  [{ name: 'Eggy hen' }, { name: 'Eggy' }],
  [{ name: "Nic's Hen" }, { name: 'NIC HEN' }],
  [{ name: '57 Kingpin x Money Penny' }, { name: '57 Money Penny' }],
  [{ name: 'Race Grizzle 23 (Grizzle x Mia)' }, { name: 'Race 23 (Grizzle x Mia)' }],
  [{ name: '5429 Hilton Short ace' }, { name: '5429' }],
  [{ name: 'Chris Quatar -2125' }, { name: '2125 Chris' }],
  [{ name: 'Race - 5424 Velocity Ace' }, { name: '5424' }],
  [{ name: '50 oud (Hung x Inbred Grz)' }, { name: 'Race - 050 Inbred Griz' }],
];

const q = (v: unknown) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const desc = (s: Sel) => ('ring' in s ? `ring ${s.ring} (${s.year})` : `"${s.name}"`);

export function planConfirmedMerges(db: Snapshot): { sql: string[]; report: string[] } {
  const sql: string[] = [];
  const report: string[] = [];
  const birds = new Map(db.birds.map((b) => [String(b.id), { ...b }]));
  const find = (s: Sel) =>
    [...birds.values()].filter((b) =>
      'ring' in s ? Number(b.ring_number) === s.ring && Number(b.ring_year) === s.year && String(b.ring_code).toUpperCase() === 'BORD' : b.name === s.name,
    );
  for (const [ks, ds] of CONFIRMED) {
    const what = `${desc(ds)} into ${desc(ks)}`;
    const [k, ...kMore] = find(ks);
    const [d, ...dMore] = find(ds);
    if (!k || !d || kMore.length || dMore.length) {
      report.push(`Skipped ${what}: ${!k || !d ? 'bird not found (already merged?)' : 'more than one bird matches'}.`);
      continue;
    }
    const kid = String(k.id);
    const did = String(d.id);
    if (kid === did) {
      report.push(`Already merged: ${what}.`);
      continue;
    }
    if (k.sex !== 'unknown' && d.sex !== 'unknown' && k.sex !== d.sex) {
      report.push(`Skipped ${what}: one is a cock and the other a hen.`);
      continue;
    }
    if (k.ring_number != null && d.ring_number != null) {
      report.push(`Skipped ${what}: both have rings.`);
      continue;
    }
    if (k.sire_id === did || k.dam_id === did || d.sire_id === kid || d.dam_id === kid) {
      report.push(`Skipped ${what}: one is a parent of the other.`);
      continue;
    }
    if (db.pairings.some((p) => (p.cock_id === kid && p.hen_id === did) || (p.cock_id === did && p.hen_id === kid))) {
      report.push(`Skipped ${what}: they are paired with each other.`);
      continue;
    }
    const fill = (f: string) => `${f} = coalesce(${f}, (select ${f} from birds where id = ${q(did)}))`;
    sql.push(
      `update birds set ${['ring_country', 'ring_number', 'ring_code', 'ring_year', 'name', 'colour', 'hatch_date', 'sire_id', 'dam_id', 'clutch_id'].map(fill).join(', ')}, ` +
        `sex = case when sex = 'unknown' then (select sex from birds where id = ${q(did)}) else sex end, ` +
        `notes = nullif(trim(coalesce(notes, '') || char(10) || coalesce((select notes from birds where id = ${q(did)}), ''), char(10)), '') where id = ${q(kid)};`,
      `update birds set sire_id = ${q(kid)} where sire_id = ${q(did)};`,
      `update birds set dam_id = ${q(kid)} where dam_id = ${q(did)};`,
      `update pairings set cock_id = ${q(kid)} where cock_id = ${q(did)};`,
      `update pairings set hen_id = ${q(kid)} where hen_id = ${q(did)};`,
      `update comments set bird_id = ${q(kid)} where bird_id = ${q(did)};`,
      `insert into comments (id, bird_id, body) values (${q(stableId(`merge:${kid}:${did}`))}, ${q(kid)}, ${q(`Merged with "${d.name ?? d.ring_number}".`)});`,
      `delete from birds where id = ${q(did)};`,
    );
    // Keep the in-memory copy current so later merges see the result.
    for (const f of ['ring_country', 'ring_number', 'ring_code', 'ring_year', 'name', 'sire_id', 'dam_id', 'clutch_id']) k[f] = k[f] ?? d[f];
    if (k.sex === 'unknown') k.sex = d.sex;
    birds.delete(did);
    report.push(`Merged ${what}${'ring' in ks ? ` — now ${ks.ring} "${d.name}"` : ''}.`);
  }
  return { sql, report };
}
