import { stableId } from '../seed/generate-seed.ts';
import { isConsecutive, normaliseName } from '../../src/lib/rings.ts';
import type { Snapshot } from './sync.ts';

// The 2025 breeding season, as supplied on 8 Dec 2026. Imported as-is: problems are reported, not fixed.
//
// Ring years: the left-hand block (pairing 1) is 2025 rings, the right-hand block (pairing 2,
// headed "Round 3 / Round 4" on the sheet, stored as rounds 1 and 2) is 2026 rings.
// Exception: 28xx rings are the 2026 run wherever they appear (left-hand rows 26–29 fill the
// holes in the right-hand block's 2801–2908 run), and a mistyped mate in the same round
// (5851, 5853) takes the same year. KM and NRHU rings take their block's year.
// The Comment column is a note about round 1; it is stored in the pair's notes.

// cock | hen | round 1 | comment | round 2 | round 3
export const PAIRING_1_2025 = `
Grizzle | Mia D | 3347/3348 | Karoo SPC | 3385/779 NRHU |
Wingman Son | Pied Hen | 3357/3358 | Home | 3391/3392 |
Hilton | Race 554 (Fred x 2490) | 3351/3352 | Home | 3230 NRHU |
Leut Dan | 57 Money Penny | 627KM/3350 | Karoo | 3380/3381 | 3413/3414
Turbo Webster Kittel | Mega Pigeon Webster 732 | | Home | 3387/3388 | 3407/3408
Moffie | 4851 Webster | 628KM/3366 | Reon | 376 NRHU |
Sun City Hugary | Race - 5473 Princess Ace | 3353/3354 | Home | 3404 |
Blou Bull | 1127 Oil Can Kingpin | 3355/3356 | Karoo | 3396/3397 |
Race - 3677 Iceman | Race - 8770 Reon Ace | 3344 | Reon | 3386/3234NRHU |
911 Porsche | Hash 69 - Kittel Junior | 630KM/3349 | Karoo | 3375 |
Herbie Jet | 919 | | Home | 3384/3233NRHU |
578 Hugary x Money Penny | 5429 Hilton Short ace | 3370/3371 | Home | 3326/3337 |
Race - Grizzle Cock | Race - 5421 Phoenix | 3345/3346 | Karoo SPC | 3393/3235NRHU |
Mia Bro | Race - 5424 Velocity Ace | | Home | 3376/3377 |
Wingman | Race - 3685 Delight (Mia/Grizzle) | 622KM/3342 | Karoo | 3367/3368 | 3398/3399
48 JT ENG | Eggy hen | 623KM/3341 | Karoo | 3379/377NRHU | 3302/3409
Baby Boss | Race 193 - Glenn | 3321/3322 | Home | 3382/3231NRHU |
Race 23 Oudeluck (Wing x Princess) | Race - 3333 (Porsche/Princess) | 3365 | Home | 3389/3390 |
3301 OUD SPC | 1527 SAPIR | | Home | 3403/3402 |
Race - 3696 Goose | 845 Gaddin | 3311/3312 | Diaz | 3374 | 3411/3412
318 Half wing Kingpin | Princess | 461KM | Karoo | 3363/3364 | 3400/3401
Race 587 Dan/845 Gadin | Race 23 (Grizzle x Mia) | 3361/3362 | Home | 3394/3395 |
Race - 5410 Gaddin City | Race - 544 (Wingman Son x Tiaan) | 3359/3360 | Karoo SPC | 3383/3232NRHU |
Hardy | 2490 Miss Top Gun | 465KM/3343 | Karoo SPC | 3378/3229NRHU |
Race - 05OUD23 | Race - 128OUD24 | 3339/3369 | Home | |
Race - 25 Oudeluck | Race - 050 Inbred Griz | 3372/3373 | Home | 2852/5853 |
PFL | Nic's Hen | 3415/3416 | | 2850/5851 |
SK | 564 | 2845/2846 | | |
Mia Bro | Eggy hen | 2854/2855 | | |
`;

// cock | hen | round 1 | round 2
export const PAIRING_2_2025 = `
Grizzle | Race - 5421 Phoenix | 2835/2836 | 2893/2894
Wingman Son | Race - 3685 Delight (Mia/Grizzle) | 2813/628KM | 2866/
Hilton | Race - 544 (Wingman Son x Tiaan) | 2814/2815 | 2863/2864
Leut Dan | Princess | 2828/2829 | 2899/2900
Turbo Webster Kittel | TNT Hen 14097 | 2830/2831 | 2876/2875
Moffie | Race - 3333 (Porsche/Princess) | 2834/624KM | 2888/
Sun City Hugary | Race 193 - Glenn | 2802/2803 | 2898/2897
Blou Bull | 9095 Kittel | 2837/2838 | 2883/2884
Race - 3677 Iceman | 9045 Winger | 2840/2841 | 2895/2896
911 Porsche | 2490 Miss Top Gun | 2816/2817 | 2865/
Heinz Shirocco Kittel | 845 Gaddin | 2804/2805 | 2861/2862
Almiks Nibali Jade | 1527 SAPIR | 2832/2833 | 2907/2908
Race - Grizzle Cock | 1127 Oil Can Kingpin | 2811/2812 | 2901/2902
Siebert Kittel Joe | 57 Money Penny | 2808/2809 | 2889/2890
Wingman | Thomas VBK | 464KM | 2859/2860
48 JT ENG | Race - 8770 Reon Ace | 2826/2827 | 2892/2891
Race 23 Oudeluck (Wing x Princess) | Pied Hen | 2824/2825 | 2905/2906
3301 OUD SPC | Race - 5473 Princess Ace | 2836/463KM | 2871/2872
Race - 3696 Goose | 3556 Andries | 2822/2823 | 2885/2886
318 Half wing Kingpin | Hash 69 - Kittel Junior | 2818/2819 | 2882
Race 587 Dan/845 Gadin | Race 554 (Fred x 2490) | 2806/2807 | 2873/2874
Race - 5410 Gaddin City | Grizzle 21 | 2820/2821 | 2879/2880
Hardy | Mia D | 2842/2843 | 2887/
Ahmet TNT Thomas 6(Slim) | Race Grizzle 23 (Grizzle x Mia) | 2801/3229NRHU | 2867/2868
GB Cock | 2125 Chris | 2869/2870 | 2869/2870
Red Cock | 919 | 2844 |
578 Hugary x Money Penny | 5429 | 2810/2857 |
Boss | 5424 | |
1371 Race | 4851 Webster | 2847/2848 |
05 oud | Race - 128OUD24 | 2858 |
`;

export interface SheetRing {
  country: string;
  number: number;
  code: string;
  year: number;
}
export interface SheetPair {
  pairingNo: number;
  row: number;
  cock: string;
  hen: string;
  note: string | null;
  rounds: SheetRing[][];
}

/** "3385/779 NRHU", "627KM/3350", "2866/" → rings. Plain numbers are BORD. */
export function parseSheetRings(entry: string, blockYear: number): { rings: SheetRing[]; errors: string[] } {
  const errors: string[] = [];
  const parts = entry.split('/').map((t) => t.trim()).filter(Boolean);
  const raw = parts.map((t) => {
    const m = t.match(/^(\d{1,7})\s*([A-Za-z]*)$/);
    if (!m) errors.push(`"${t}" is not a ring.`);
    return m ? { number: Number(m[1]), code: (m[2] || 'BORD').toUpperCase() } : null;
  });
  const bord28 = raw.some((r) => r && r.code === 'BORD' && r.number >= 2800 && r.number <= 2999);
  const rings = raw
    .filter((r): r is { number: number; code: string } => r != null)
    .map((r) => ({ country: 'ZA', number: r.number, code: r.code, year: r.code === 'BORD' && bord28 ? 2026 : blockYear }));
  return { rings, errors };
}

export function parse2025(): { pairs: SheetPair[]; errors: string[] } {
  const pairs: SheetPair[] = [];
  const errors: string[] = [];
  const lines = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean);
  lines(PAIRING_1_2025).forEach((l, i) => {
    const [cock, hen, r1, note, r2, r3] = l.split('|').map((c) => c.trim());
    const rounds = [r1, r2, r3].map((r) => {
      const p = parseSheetRings(r ?? '', 2025);
      errors.push(...p.errors.map((e) => `Pairing 1 row ${i + 1}: ${e}`));
      return p.rings;
    });
    pairs.push({ pairingNo: 1, row: i + 1, cock, hen, note: note || null, rounds });
  });
  lines(PAIRING_2_2025).forEach((l, i) => {
    const [cock, hen, r1, r2] = l.split('|').map((c) => c.trim());
    const rounds = [r1, r2].map((r) => {
      const p = parseSheetRings(r ?? '', 2026);
      errors.push(...p.errors.map((e) => `Pairing 2 row ${i + 1}: ${e}`));
      return p.rings;
    });
    pairs.push({ pairingNo: 2, row: i + 1, cock, hen, note: null, rounds });
  });
  return { pairs, errors };
}

// ---------------------------------------------------------------------------------------------
// Planner: adds the 2025 season to an existing database. Parents are matched by name; nothing
// that already exists is changed. Rings already recorded are skipped and noted on the pair.

export const SEASON_2025_ID = '2026-12-08-season-2025';

const q = (v: unknown): string =>
  v == null ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const key = (r: { country: unknown; number: unknown; code: unknown; year: unknown }) =>
  `${String(r.country ?? '').toUpperCase()}|${r.number}|${String(r.code ?? '').toUpperCase()}|${r.year ?? 0}`;
export const ringText = (r: SheetRing) => `${r.number}${r.code === 'BORD' ? '' : ' ' + r.code} (${r.year})`;

export function planSeason2025(db: Snapshot): { sql: string[]; report: string[] } {
  const sql: string[] = [];
  const report: string[] = [];
  const { pairs, errors } = parse2025();
  if (errors.length) throw new Error(errors.join('\n'));

  const season = db.seasons.find((s) => Number(s.year) === 2025);
  const seasonId = season ? String(season.id) : stableId('season:2025');
  if (!season) {
    sql.push(`insert into seasons (id, name, year, is_active) values (${q(seasonId)}, '2025 breeding', 2025, 0);`);
    report.push('Season "2025 breeding" added (not made active — 2026 stays the current season).');
  }

  const byName = new Map<string, { id: string; sex: string; name: string }>();
  for (const b of db.birds) if (b.name) byName.set(normaliseName(String(b.name)), { id: String(b.id), sex: String(b.sex), name: String(b.name) });
  const newParents: string[] = [];
  const parent = (name: string, sex: 'cock' | 'hen', where: string) => {
    const k = normaliseName(name);
    const f = byName.get(k);
    if (f) {
      if (f.sex !== sex && f.sex !== 'unknown') report.push(`${where}: "${name}" is a ${sex} here but a ${f.sex} elsewhere.`);
      return f.id;
    }
    const id = stableId(`bird:${k}`);
    const clean = name.trim().replace(/\s+/g, ' ');
    sql.push(`insert into birds (id, name, sex) values (${q(id)}, ${q(clean)}, ${q(sex)});`);
    byName.set(k, { id, sex, name: clean });
    newParents.push(`${clean} (${sex})`);
    return id;
  };

  const ringOwner = new Map<string, string>();
  for (const b of db.birds) {
    if (b.ring_number == null) continue;
    ringOwner.set(key({ country: b.ring_country, number: b.ring_number, code: b.ring_code, year: b.ring_year }), 'an existing record');
  }
  const existingPairs = db.pairings.filter((p) => p.season_id === seasonId);
  const newRings: SheetRing[] = [];

  for (const p of pairs) {
    const where = `2025 pairing ${p.pairingNo}, row ${p.row} (${p.cock} × ${p.hen})`;
    const cock = parent(p.cock, 'cock', where);
    const hen = parent(p.hen, 'hen', where);
    if (existingPairs.some((x) => Number(x.pairing_no) === p.pairingNo && x.cock_id === cock && x.hen_id === hen)) {
      report.push(`${where}: already in the app — skipped.`);
      continue;
    }
    const pid = stableId(`2025:pairing:${p.pairingNo}:${p.row}`);
    const notes: string[] = [];
    if (p.note) notes.push(`Round 1: ${p.note}`);
    const clutchSql: string[] = [];
    const birdSql: string[] = [];
    p.rounds.forEach((rings, ri) => {
      if (!rings.length) return;
      const round = ri + 1;
      const cid = stableId(`2025:clutch:${p.pairingNo}:${p.row}:${round}`);
      const nums = rings.filter((r) => r.code === 'BORD').map((r) => r.number);
      if (nums.length === 2 && !isConsecutive(nums)) report.push(`${where} round ${round}: ${rings.map(ringText).join(' / ')} are not consecutive — possible typo.`);
      let added = 0;
      for (const r of rings) {
        const k = key(r);
        const prev = ringOwner.get(k);
        if (prev) {
          notes.push(`Sheet also lists ring ${ringText(r)} in round ${round}; it is already recorded for ${prev}.`);
          report.push(`${where} round ${round}: ring ${ringText(r)} duplicates ${prev} — not stored again (noted on the pair).`);
          continue;
        }
        ringOwner.set(k, `${p.cock} × ${p.hen} (2025 pairing ${p.pairingNo}, round ${round})`);
        newRings.push(r);
        birdSql.push(
          `insert into birds (id, sex, ring_country, ring_number, ring_code, ring_year, sire_id, dam_id, clutch_id) values (${[
            stableId(`ring:${k}`), 'unknown', r.country, r.number, r.code, r.year, cock, hen, cid,
          ].map(q).join(', ')});`,
        );
        added++;
      }
      if (added) clutchSql.push(`insert into clutches (id, pairing_id, round_no) values (${q(cid)}, ${q(pid)}, ${round});`);
    });
    sql.push(
      `insert into pairings (id, season_id, pairing_no, box_id, block, cock_id, hen_id, sort_order, notes) values (${[
        pid, seasonId, p.pairingNo, null, null, cock, hen, p.row, notes.length ? notes.join('\n') : null,
      ].map(q).join(', ')});`,
      ...clutchSql,
      ...birdSql,
    );
  }

  // Same bird twice in one pairing.
  for (const no of [1, 2]) {
    const rows = pairs.filter((p) => p.pairingNo === no);
    for (const sex of ['cock', 'hen'] as const) {
      const seen = new Map<string, number>();
      for (const p of rows) {
        const k = normaliseName(p[sex]);
        if (seen.has(k)) report.push(`2025 pairing ${no}: ${sex} "${p[sex]}" is in rows ${seen.get(k)} and ${p.row}.`);
        else seen.set(k, p.row);
      }
    }
  }

  // Name-only birds whose name starts with a ring number that was just recorded: probably the same bird.
  for (const b of db.birds) {
    if (b.ring_number != null || !b.name) continue;
    const m = String(b.name).match(/^(?:race\s*-?\s*)?(\d{3,5})\b/i);
    if (!m) continue;
    const hits = newRings.filter((r) => r.number === Number(m[1]));
    if (hits.length) report.push(`Possible same bird: "${b.name}" and new youngster ${hits.map(ringText).join(', ')} — merge in the app if so.`);
  }

  report.push(`${pairs.length} pairs, ${newRings.length} youngsters, ${newParents.length} new parent birds: ${newParents.join(', ')}.`);
  return { sql, report };
}
