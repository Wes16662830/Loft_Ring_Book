import { stableId } from '../seed/generate-seed.ts';
import { normaliseName } from '../../src/lib/rings.ts';
import type { Snapshot } from './sync.ts';
import { CONFIRMED } from './merges2025.ts';

// The 2024 breeding season (the old loft), as supplied on 8 Dec 2026. Rules from the owner:
//  - Short rings (1–3 digits) are ZA OUD 2024. 13xx/1400 are BORD 2024; 33xx are BORD 2025.
//  - KM rings here are KM 2024.
//  - 4-digit Reon rings (0758, 0759, 0761, 5062–5064, 6241–6247) are Reon one-loft race rings:
//    the bird gets no club ring and is named "<ring> Reon" (like "155 Reon" already in the book).
//  - In the second block, a cell like "041/042(112/113)": the rings outside the brackets are more
//    youngsters of the cock's FIRST pairing; the bracketed rings are from the hen named in brackets
//    in the hen column ("Race 33 Oudeluck (42 Top Gun)" → 42 Top Gun).
//  - The Comment column (Strauss, Karoo, Home, Chris…) is a note, kept on the round.
// Old-loft boxes are not linked to today's boxes: the old box name is the pair's label (block).
// The second block (headed Round 3 / Round 4) is pairing 2, rounds 1 and 2 — as for 2025.

// box | cock | hen | r1 | c1 | r2 | c2 | r3 | c3 | cock 2 | hen 2 | r3 | c3 | r4 | c4
export const SEASON_2024 = `
L1|Grizzle|Mia D|1373/1374 BORD|Strauss|001/002|Karoo|023/024|AfrikaPro|Grizzle|Race 33 Oudeluck (42 Top Gun)|041/042(112/113)|Home|6241/084|Reon,Home
L2|Leut Dan|57 Money Penny|007/008 OUD|Karoo SPC|601/602|Karoo|||Leut Dan|2490 Miss Top Gun|114/415|Karoo|3301/3302 BORD|Diaz
L3|Wingman Son|Pied Hen|1383/1384 BORD|Strauss|005/006|OSH|045/046|Carnival|Wingman Son|845 Gaddin|0761/115|Reon/Home|3303/3304|Home
L4|Moffie|Princess|1353/1354|Strauss|003/004|Karoo|011/012|AfrikaPro|Moffie|4851 Webster (Mia)|047/048(116/117)|Carnival|086/087(3305/3306)|Diaz
L5|85 PFL|919||Moffie X Princess|051/052|Chris|||Sun City Hugary|5421 Phoenix|118/119|Home||Home
L6|Sun City Hugary|Inbred Grizzle 5516|||049/050|Karoo SPC|||PFL|Race - 5429 Short Ace|6247/120|Home|3309/3310|Home
L7|Hilton|42 Miss Top Gun|013/014|Home|053/054|Chris|||Hilton|Race - Lady Grizzle|||3337/|Home
L8|Herbie Jet|Race - Lady Grizzle (Mia/Grizzle)|1385/1394|Strauss|015/016|Home|044/|Chris|Herbie Jet|Inbred Grizzle 5516|6244/121|Reon||Home
L9|Blou Bull|1127 Oil Can Kingpin|017/018|Diaz|057/378|Karoo|||Blou Bull|Eggy hen|5063/|Reon|3313/416 KM|Home
L10|Race - 3677 Iceman|Race - 8770 Reon Ace|1398/1399|Strauss|019/020|Karoo SPC|058/059|Home|Race - 3677 Iceman|Race 193 Glenn|122/123|Home|3315/3316|Home
R1|Mia Bro|Race - 5424 Velocity Ace|021/022|Home|060/061|Karoo SPC|||Mia Bro|919|6242/124|Home|3317|Home
R2|Sun City SK Cock|2490 Miss Top Gun|10|Diaz|062/063|OSH|||Sun City SK Cock|Race - 3685 Delight|0759/125|Reon|3334|Home
R3|Baby Boss|4851 Webster|1364/1400|Strauss|025/026|Karoo SPC|||Baby Boss|Mia D (Pied Hen)|064/065(126/127)|Home|5062/085(3318)|Reon, Home
R4|Wingman|Race - 5473 Princess Ace|199/200|Strauss|027/028|Karoo|||Wingman|Princess (544)|066/067(128/096)|AfrikaPro|0758/069(3324/3325)|Reon, Diaz
R5|Race Grizzle Cock|Eggy hen|029/030|Diaz|068/072/110|Karoo SPC|||Race Grizzle Cock|57 Money Penny|5064/129|Reon|3323/3326|Home
R6|Race - 3696 Goose|845 Gaddin|031/032|Diaz|070/071|Home|||Race - 3696 Goose|Race - 8770 Reon Ace|5064/130|Reon|3314|Home
R7|Race 23 Oudeluck (Wing x Princess)|Race 489 (Mia B/Mia)|033/034|Karoo SPC|098/099|Chris|||Race 23 Oudeluck (Wing x Princess)|Race - 5424 Velocity Ace|131/132|Home|3329/3330|Home
R8|Race 5 Oudeluck|Race 554 (Fred x 2490)|035/036|Karoo SPC|100/101|Home|||48 JT ENG|Race - 5473 Princess Ace||Diaz|3331/3332|Home
R9|Race - 5410 Gaddin City|Race - 3685 Delight (Mia/Grizzle)|037/038|Karoo|092/093|OSH|||Race - 5410 Gaddin City|1127 Oil Can Kingpin|6243/133|Reon|3327/3328|Home
R10|318 Half wing Kingpin|Race - 5421 Phoenix|197/198|Strauss|040/|Home|074/075|Carnival|318 Half wing Kingpin|Hash 69 - Kittel Junior|134|Karoo|3335/3336|Home
Hens Left|Race 511 (Mia/Grizzle)|Race - 5473 Princess Ace|080/081|Karoo SPC|104/105|Home|6245/6246|Reon|Porsche|Princess|3333/413 KM|||Home
Hens Right|||||||||Hardy|Race 489 (Mia B/Mia)|108/109|Karoo SPC||Home
Race 1|Race - 5412 Jett 919|Race - 5429 Short Ace|009/039|Home|088/089|Glenn||||||||
Race 2|Race 558 (Kinpin 318 x 07040 hen)|Race 564 (King Wing x Inbred Griz)|082/083|Home|||||Race - 5412 Jett 919|3684 Race|143/144|Home||
Race 3|Race 587 Dan/845 Gadin|Race 544 - Iceman/1127|055/056|Home|090/091|Glenn|||Race 558 (Kinpin 318 x 07040 hen)|Race 564 (King Wing x Inbred Griz)|106/107/141/142|Home||
Race 4|Red|Race 513|078/079|Home|043/|Glenn|||Race 587 Dan/845 Gadin|08 Oudeluck WingxMia|073/140|Home||
Race 5|Race 189|Race 193|076/077|Home|102/103|Glenn|||Red|Race 513  (5412x5429)|137/138|Home||
`;

/** Reon one-loft race rings as written on the sheet. */
const REON = new Set(['0758', '0759', '0761', '5062', '5063', '5064', '6241', '6242', '6243', '6244', '6245', '6246', '6247']);

export type Ring2024 = { kind: 'ring'; country: string; number: number; code: string; year: number } | { kind: 'olr'; text: string; race: string };

/** One ring token → ring. Throws on anything that doesn't fit the owner's rules. */
export function ring2024(token: string): Ring2024 {
  const m = token.trim().match(/^(\d{1,5})\s*([A-Za-z]*)$/);
  if (!m) throw new Error(`"${token}" is not a ring.`);
  const [, digits, letters] = m;
  if (REON.has(digits)) return { kind: 'olr', text: digits, race: 'Reon' };
  const n = Number(digits);
  const code = letters.toUpperCase() || (digits.length <= 3 ? 'OUD' : 'BORD');
  if (code === 'BORD') {
    if (n >= 3301 && n <= 3399) return { kind: 'ring', country: 'ZA', number: n, code, year: 2025 };
    if (n >= 1300 && n <= 1400) return { kind: 'ring', country: 'ZA', number: n, code, year: 2024 };
    throw new Error(`"${token}": a 4-digit ring outside 13xx/33xx — year unknown.`);
  }
  return { kind: 'ring', country: 'ZA', number: n, code, year: 2024 };
}

/** "041/042(112/113)" → outside rings and bracketed rings. */
export function splitCell(cell: string): { outside: string[]; inside: string[] } {
  const inside = [...cell.matchAll(/\(([^)]*)\)/g)].flatMap((m) => m[1].split('/'));
  const outside = cell.replace(/\([^)]*\)/g, '').split('/');
  const clean = (xs: string[]) => xs.map((x) => x.trim()).filter(Boolean);
  return { outside: clean(outside), inside: clean(inside) };
}

export interface Clutch2024 {
  round: number;
  rings: Ring2024[];
  note: string | null;
}
export interface Pair2024 {
  key: string;
  box: string;
  row: number;
  pairingNo: 1 | 2;
  cock: string;
  hen: string;
  clutches: Clutch2024[];
  notes: string[];
}

export function parse2024(): Pair2024[] {
  const pairs: Pair2024[] = [];
  const lines = SEASON_2024.split('\n').map((l) => l.trim()).filter(Boolean);
  lines.forEach((line, i) => {
    const c = line.split('|').map((x) => x.trim());
    const [box, cock1, hen1, r1, c1, r2, c2, r3, c3, cock2, hen2, r3b, c3b, r4b, c4b] = c;
    const row = i + 1;
    const rings = (toks: string[]) => toks.map(ring2024);
    const p1: Pair2024 = { key: `${row}:1`, box, row, pairingNo: 1, cock: cock1, hen: hen1, clutches: [], notes: [] };
    [[r1, c1], [r2, c2], [r3, c3]].forEach(([r, note], ri) => {
      const toks = splitCell(r ?? '').outside;
      if (toks.length) p1.clutches.push({ round: ri + 1, rings: rings(toks), note: note || null });
      else if (note) p1.notes.push(`Round ${ri + 1}: ${note}`);
    });

    const bracketHen = (hen2 ?? '').match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    const hasBrackets = [r3b, r4b].some((x) => /\(/.test(x ?? ''));
    const p2: Pair2024 = { key: `${row}:2`, box, row, pairingNo: 2, cock: cock2, hen: hasBrackets && bracketHen ? bracketHen[1] : hen2, clutches: [], notes: [] };
    const p2b: Pair2024 | null =
      hasBrackets && bracketHen ? { key: `${row}:2b`, box, row, pairingNo: 2, cock: cock2, hen: bracketHen[2], clutches: [], notes: [] } : null;
    let nextP1Round = Math.max(0, ...p1.clutches.map((x) => x.round)) + 1;
    [[r3b, c3b], [r4b, c4b]].forEach(([r, note], ri) => {
      const round = ri + 1;
      const { outside, inside } = splitCell(r ?? '');
      if (p2b) {
        // Outside the brackets: more of the cock's first pairing. Inside: the bracketed hen.
        if (outside.length) {
          p1.clutches.push({ round: nextP1Round, rings: rings(outside), note: [note, `(sheet: 2nd block round ${round + 2})`].filter(Boolean).join(' ') });
          nextP1Round++;
        }
        if (inside.length) p2b.clutches.push({ round, rings: rings(inside), note: note || null });
        if (!outside.length && !inside.length && note) p2.notes.push(`Round ${round}: ${note}`);
      } else if (outside.length) p2.clutches.push({ round, rings: rings(outside), note: note || null });
      else if (note) p2.notes.push(`Round ${round}: ${note}`);
    });
    if (cock1 && hen1) pairs.push(p1);
    if (cock2 && hen2) pairs.push(p2);
    if (p2b) {
      p2.notes.push(`The youngsters in brackets on the sheet are from ${p2b.hen} (a separate pair).`);
      pairs.push(p2b);
    }
  });
  return pairs;
}

// ---------------------------------------------------------------------------------------------

export const SEASON_2024_ID = '2026-12-08-season-2024';

const q = (v: unknown): string => (v == null ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const ringKey = (r: { country: unknown; number: unknown; code: unknown; year: unknown }) =>
  `${String(r.country ?? '').toUpperCase()}|${r.number}|${String(r.code ?? '').toUpperCase()}|${r.year ?? 0}`;
const show = (r: Ring2024) => (r.kind === 'olr' ? `${r.text} ${r.race}` : `${String(r.number).padStart(r.code === 'OUD' ? 3 : 1, '0')} ${r.code} ${r.year}`);

/** Loose name key: no "Race -", no brackets, no punctuation. "Race 193 Glenn" ≈ "Race 193 - Glenn". */
/**
 * Old-loft sheet names that are an existing bird written another way, with the evidence:
 *  - 2023 row 16 calls the cock "3696 King" in block 1 and "Race - 3696 Goose" in block 2 (same cock every row).
 *  - 2023 row 17: "Golden Carely" in block 1, "Carelly Sablon" in block 2.
 *  - "Race - 5429 Short Ace": the book has "5429 Hilton Short ace" (same ring number, same name).
 */
export const SHEET_SAME: Record<string, string> = {
  '3696 King': 'Race - 3696 Goose',
  'Carelly Sablon': 'Golden Carely',
  'Race - 5429 Short Ace': '5429 Hilton Short ace',
};

export function looseName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\([^)]*\)?/g, ' ')
    .replace(/^\s*race\b/, ' ')
    .replace(/[^a-z0-9/]+/g, ' ')
    .trim();
}

export function planSeason2024(db: Snapshot): { sql: string[]; report: string[] } {
  return planOldSeason(db, 2024, parse2024(), { oldLoft: true });
}

/** Loads one season's pairs, rounds and youngsters. Shared by the 2023 and 2024 sheets. */
export function planOldSeason(db: Snapshot, year: number, pairs: Pair2024[], opts: { oldLoft: boolean }): { sql: string[]; report: string[] } {
  const sql: string[] = [];
  const report: string[] = [];
  const label = `${year} breeding${opts.oldLoft ? ' (old loft)' : ''}`;
  const season = db.seasons.find((s) => Number(s.year) === year);
  const seasonId = season ? String(season.id) : stableId(`season:${year}`);
  if (!season) {
    sql.push(`insert into seasons (id, name, year, is_active) values (${q(seasonId)}, ${q(label)}, ${year}, 0);`);
    report.push(`Season "${label}" added (not active — 2026 stays the current season).`);
  }
  if (db.pairings.some((p) => p.season_id === seasonId)) {
    report.push(`The ${year} season already has pairs — nothing loaded.`);
    return { sql, report };
  }

  type B = { id: string; sex: string; name: string };
  const birds: B[] = db.birds.filter((b) => b.name).map((b) => ({ id: String(b.id), sex: String(b.sex), name: String(b.name) }));
  const created: string[] = [];
  const aliased: string[] = [];
  const ringed = db.birds
    .filter((b) => b.ring_number != null && b.ring_year != null)
    .map((b) => ({ id: String(b.id), number: Number(b.ring_number), code: String(b.ring_code ?? '').toUpperCase(), year: Number(b.ring_year), sex: String(b.sex ?? 'unknown') }));
  // Names the owner already confirmed are the same bird (8 Dec merges): use the kept name.
  const confirmed = new Map(
    CONFIRMED.filter(([k, d]) => 'name' in k && 'name' in d).map(([k, d]) => [normaliseName((d as { name: string }).name), (k as { name: string }).name]),
  );
  for (const [w, k] of Object.entries(SHEET_SAME)) confirmed.set(normaliseName(w), k);
  const parent = (written: string, sex: 'cock' | 'hen', where: string): string => {
    const name = confirmed.get(normaliseName(written)) ?? written;
    if (name !== written) aliased.push(`"${written}" → "${name}" (${SHEET_SAME[written] ? 'same bird on the sheet' : 'confirmed merge'})`);
    const exact = birds.find((b) => normaliseName(b.name) === normaliseName(name));
    let f = exact;
    if (!f) {
      // "Race 558 (Kinpin 318 x 07040 hen)", "Race 33 Oudeluck": a youngster ringed in an earlier season.
      const m = name.match(/^(?:race\s*-?\s*)?(\d{1,5})\s*(oud(?:eluck)?)?\s*(\d{2})?(?![a-z\d])/i);
      if (m && (m[1].length >= 3 || m[2])) {
        const n = Number(m[1]);
        const hits = ringed.filter((b) => b.number === n && b.year < year && (!m[2] || b.code === 'OUD') && (!m[3] || b.year === 2000 + Number(m[3])) && (b.sex === sex || b.sex === 'unknown'));
        if (hits.length === 1) {
          const h = hits[0];
          aliased.push(`"${name}" → ringed bird ${h.number} ${h.code} ${h.year}`);
          if (h.sex !== sex) {
            sql.push(`update birds set sex = ${q(sex)} where id = ${q(h.id)};`);
            h.sex = sex;
          }
          return h.id;
        }
      }
    }
    if (!f) {
      const loose = birds.filter((b) => looseName(b.name) === looseName(name) && looseName(name) && (b.sex === sex || b.sex === 'unknown'));
      if (loose.length === 1) {
        f = loose[0];
        aliased.push(`"${name}" → "${f.name}"`);
      }
    }
    if (f) {
      if (f.sex !== sex && f.sex !== 'unknown') report.push(`${where}: "${name}" is a ${sex} here but a ${f.sex} elsewhere.`);
      return f.id;
    }
    const id = stableId(`bird:${normaliseName(name)}`);
    const clean = name.trim().replace(/\s+/g, ' ');
    sql.push(`insert into birds (id, name, sex) values (${q(id)}, ${q(clean)}, ${q(sex)});`);
    birds.push({ id, sex, name: clean });
    created.push(`${clean} (${sex})`);
    return id;
  };

  const owner = new Map<string, string>();
  for (const b of db.birds) if (b.ring_number != null) owner.set(ringKey({ country: b.ring_country, number: b.ring_number, code: b.ring_code, year: b.ring_year }), 'an existing record');
  const reonNames = new Set(db.birds.filter((b) => b.name).map((b) => normaliseName(String(b.name))));
  let youngsters = 0;
  const reonBirds: string[] = [];
  const newRings: { number: number; code: string; year: number; sire: string; dam: string }[] = [];

  for (const p of pairs) {
    const where = `${year} ${p.box ? p.box + ' ' : `row ${p.row} `}pairing ${p.pairingNo} (${p.cock} × ${p.hen})`;
    const cock = parent(p.cock, 'cock', where);
    const hen = parent(p.hen, 'hen', where);
    const pid = stableId(`${year}:pairing:${p.key}`);
    const notes = [...(opts.oldLoft ? ['Old loft.'] : []), ...p.notes];
    const clutchSql: string[] = [];
    const birdSql: string[] = [];
    for (const c of p.clutches) {
      const cid = stableId(`${year}:clutch:${p.key}:${c.round}`);
      let added = 0;
      const codes = c.rings.filter((r): r is Extract<Ring2024, { kind: 'ring' }> => r.kind === 'ring');
      if (c.rings.length > 2) report.push(`${where} round ${c.round}: ${c.rings.length} rings in one round (${c.rings.map(show).join(', ')}).`);
      for (const [a, b] of codes.slice(0, -1).map((r, i) => [r, codes[i + 1]] as const)) {
        if (a.code === b.code && a.year === b.year && b.number - a.number !== 1) report.push(`${where} round ${c.round}: ${show(a)} / ${show(b)} are not consecutive — possible typo.`);
      }
      for (const r of c.rings) {
        if (r.kind === 'olr') {
          let name = `${r.text} ${r.race}`;
          if (reonNames.has(normaliseName(name))) {
            name = `${r.text} ${r.race} (${p.box || `${year} row ${p.row}`})`;
            report.push(`${where} round ${c.round}: ${r.race} ring ${r.text} is already used by another bird — this one is named "${name}".`);
          }
          reonNames.add(normaliseName(name));
          birdSql.push(
            `insert into birds (id, name, sex, sire_id, dam_id, clutch_id, notes) values (${[
              stableId(`${year}:olr:${p.key}:${c.round}:${r.text}`), name, 'unknown', cock, hen, cid, `${r.race} one-loft race ring ${r.text} (${year} season).${c.note ? ` Sheet: ${c.note}` : ''}`,
            ].map(q).join(', ')});`,
          );
          reonBirds.push(name);
          added++;
          continue;
        }
        const k = ringKey(r);
        const prev = owner.get(k);
        if (prev) {
          notes.push(`Sheet also lists ring ${show(r)} in round ${c.round}; it is already recorded for ${prev}.`);
          report.push(`${where} round ${c.round}: ring ${show(r)} is already in the book (${prev}) — not stored again (noted on the pair).`);
          continue;
        }
        owner.set(k, `${p.cock} × ${p.hen} (${year})`);
        birdSql.push(
          `insert into birds (id, sex, ring_country, ring_number, ring_code, ring_year, sire_id, dam_id, clutch_id) values (${[
            stableId(`ring:${k}`), 'unknown', r.country, r.number, r.code, r.year, cock, hen, cid,
          ].map(q).join(', ')});`,
        );
        newRings.push({ number: r.number, code: r.code, year: r.year, sire: p.cock, dam: p.hen });
        added++;
      }
      if (added) clutchSql.push(`insert into clutches (id, pairing_id, round_no, notes) values (${q(cid)}, ${q(pid)}, ${c.round}, ${q(c.note)});`);
      youngsters += added;
    }
    sql.push(
      `insert into pairings (id, season_id, pairing_no, box_id, block, cock_id, hen_id, sort_order, notes) values (${[
        pid, seasonId, p.pairingNo, null, p.box, cock, hen, p.row, notes.join('\n'),
      ].map(q).join(', ')});`,
      ...clutchSql,
      ...birdSql,
    );
  }

  // Name-only birds that look like one of the new rings ("Race - 128OUD24 (Wingman x 544)", "3301 OUD SPC").
  // A bird already breeding before a ring's year can't be that youngster ("Race - 08 Oud Wing" bred in 2023).
  const seasonYear = new Map(db.seasons.map((s) => [String(s.id), Number(s.year)]));
  const firstBred = new Map<string, number>();
  for (const p of db.pairings) {
    const y = seasonYear.get(String(p.season_id));
    if (y == null) continue;
    for (const id of [p.cock_id, p.hen_id]) if (id) firstBred.set(String(id), Math.min(firstBred.get(String(id)) ?? y, y));
  }
  for (const b of db.birds) {
    if (b.ring_number != null || !b.name) continue;
    if (/^\d+\s+(karoo|diaz|reon)\b/i.test(String(b.name))) continue; // one-loft race ring, not a club ring
    const bred = firstBred.get(String(b.id));
    // "128OUD24", "50 oud", "3301 OUD SPC", "Race - 3333 (…)". Two-digit numbers only when written as OUD.
    const m = String(b.name).match(/^(?:race\s*-?\s*)?(\d{2,5})\s*(oud)?(\d{2})?(?![a-z\d])/i);
    if (!m || (m[1].length < 3 && !m[2])) continue;
    const n = Number(m[1]);
    const hits = newRings.filter((r) => r.number === n && (!m[2] || r.code === 'OUD' || r.number >= 1000) && (!m[3] || r.year === 2000 + Number(m[3])) && (bred == null || bred >= r.year));
    for (const h of hits) report.push(`Possible same bird: "${b.name}" and new ${h.number} ${h.code} ${h.year} (${h.sire} × ${h.dam}).`);
  }

  if (aliased.length) report.push(`Names matched to existing birds written differently: ${[...new Set(aliased)].join('; ')}.`);
  report.push(`${year}: ${pairs.length} pairs, ${youngsters} youngsters (${reonBirds.length} on one-loft race rings), ${created.length} new parent birds: ${created.join(', ')}.`);
  return { sql, report };
}
