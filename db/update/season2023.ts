import type { Snapshot } from './sync.ts';
import { planOldSeason, type Clutch2024, type Pair2024, type Ring2024 } from './season2024.ts';

// The 2023 breeding season (old loft), as supplied on 8 Dec 2026. Read the same way as 2024:
//  - 1–2 digit rings (and 3-digit ones starting 0) are ZA OUD 2023: 05/06 OUD is "Race - 05OUD23",
//    23 OUD (Wingman x Princess) is "Race 23 Oudeluck (Wing x Princess)".
//  - Other 3-digit rings are BORD 2023 (475–600): 587 is "Race 587 Dan/845 Gadin", 564 is
//    "Race 564 (King Wing x Inbred Griz)". 13xx are BORD 2024 (the run 2024 round 1 continues).
//  - A code written after a ring applies to that ring only: "556/146 DIAZ" → 556 BORD, 146 Diaz.
//  - KAROO and DIAZ rings are one-loft race rings (like Reon in 2024): no club ring, named "069 Karoo".
//  - MASD rings are stored as MASD 2023 rings.
//  - Words in a ring cell ("Noodles/Willie", "( Father could be PFL)") are kept as a note.
//  - Second block (Round 3 / Round 4) is pairing 2, rounds 1 and 2, as for 2024 and 2025.
// Cells read differently from the rule are in OVERRIDE, each with the reason.

// cock | hen | r1 | c1 | r2 | c2 | main comment | (blank) | cock 2 | hen 2 | r3 | c3 | r4 | c4
export const SEASON_2023 = `
Grizzle|Mia D|01/02/19/20 OUD|Cradock|21/27 OUD/511/515|Baard,Home|||Grizzle|4851 Webster|486 BORD/ 16 OUD|Home, Home|1392/1391|Home,Cradock
Leut Dan|845 Gaddin|548 BORD|Home|587 BORD|Home|||Leut Dan|2490 Miss Top Gun|495/496 BORD|Glenn, Cradock Special|1381/1382|Home,Home
Wingman Son|Pied Hen|17/18 OUD|Diaz|30/31 OUD|Cradock, Home|||Wingman Son|919|493/494 BORD|CPL, All Flight|1379/1380/1366/1365|Home,Jaco
Junior Son|4851 Webster|13/14 OUD|Diaz|32/33 OUD|Baard|||Junior Son|Princess|069 KAROO / 485 BORD|Cradock Gold, Home|556/146 DIAZ/1395/1396|Home, Diaz Money
Goosebump|Hillcrest|549/550 BORD|Home|591/592 BORD|Reon|||Goosebump|05955 Hen|47/48 OUD|Glenn,Home|1377|Home
Red|Inbred Hen|547 BORD|Home|||5516  Mia (R1) Wingman Princess (R2)||6607 JJJ|Race - Lady Grizzle|498 BORD( Father could be PFL)|Home||
Hilton|05955 hen|555 BORD/15 OUD|Ouskuur|593/594 BORD|Home|||Hilton|Race - 8770 Reon Ace|43/44 OUD|Cradock Special|1386/1387|Home, Jaco
Herbie Jet|919|03/04 OUD|Cradock|595/596 BORD|Baard|||Herbie Jet|57 Money Penny|475/476 BORD|CPL,All Flight|1393/1388|Home, Diaz
5410 Gaddin City|3685 Delight|551/552 BORD|Cradock|599/600 BORD|Baard|||Race - 5410 Gaddin City|42 Miss Top Gun|492/491 BORD|Glenn, Home|1389/1390|Home, Jaco
3677 Iceman|Ginger|566 BORD|Home|597/598 BORD|Baard|||Race - 3677 Iceman|1127 Oil Can Kingpin|499/500 BORD|CPL, Home|1375/1376|Home,Cradock Special
Mia Bro|Wingwoman|565 BORD|Home|581/582 BORD|Reon|||Mia Bro|Mia D|489/490 BORD|Glenn, Home|1358/1357|Home, Cradock Special
Sun City Fred|2490 Miss Top Gun|553/554 BORD|Diaz|575/576 BORD|Reon|||Sun City Fred|Race - 3685 Delight|41/42 OUD|Glenn, Cradock Special|1371/1372|Home, Jaco
Baby Boss|42 Miss Top Gun|10/11 OUD|Diaz|24/25 OUD|Reon|||Baby Boss|Race - 5424 Velocity Ace|477/478 BORD|Glenn,CPL|1351/1352|Home,All Flight
Wingman|Princess|12/23/22|Diaz|011/067 KAROO|Cradock|||Wingman|Pied Hen|479/480 BORD|All Flight, Home|1360|Home
Sun City Anita|57 Money Penny|||577/578 BORD|Home|||Sun City Anita|Hillcrest|481/482 BORD|Glenn, Home|1362/1361|Home,Jaco
3696 King|Inbred Grizzle|563/564 BORD|Home|583/584 BORD|Reon|||Race - 3696 Goose|845 Gaddin|483/484 BORD|Home,Diaz Tour|1364/1363|Home,Jaco
Golden Carely|Race - 5424 Velocity Ace|561/562 Noodles/Willie|Home|589/590 BORD|Home|||Carelly Sablon|Inbred Hen|1236MASD|Home||
Blou Bull|1127 Oil Can Kingpin|05/06 OUD|Home|579/580 BORD|Reon|||Blou Bull|Inbred Grizzle 5516|488/487 BORD|Glenn, Home|1367/1368|Home,Cradock
Baardman|Lady Grizzle|559/560 BORD|Home|585/586 BORD|Baard|||Baardman|Wingwoman|49/50 BORD|Home, Glenn|1369/1370|Home, Jaco
318 Half wing Kingpin|07040 Hen|557/558 OUD|Home|||||318 Half wing Kingpin|Race - 5473 Princess Ace|39/40 OUD|Cradock,Home|35 OUD/246 DIAZ/1359|Home, Diaz Money
3695 King|Sir|567/568 BORD|Home|||||Race - 5412 Jett 919|Race - 5429 Short Ace||||
Race - 5442 Mia Money|Race - 5421 Phoenix|569/570 BORD|Ouskuur|531/532 BORD|Diaz Tour Wes, Tour Chris|||Red|539 Wing 4851|502 BORD|Home||
Race - 5412 Jett 919|Race - 5429 Short Ace|513/514 BORD|Home|543 BORD|Cradock Special|||Race - 5442 Mia Money|Race - 5421 Phoenix|45/46 OUD|Home|1378|Home
Race - 5484 Anita|Race - 8770 Reon Ace|571/572 BORD|Home|||||85 PFL|Ginger|497/1212 MASD|Home, Glenn|1355/1356|Cradock Special, Jaco
Race - 540 Wing4851|Race - 8771 Reon|573/574 BORD|Home||||||||||
Race - 528 Hilton|Race - 08 Oud Wing|507/508 BORD|Home|588 BORD|Cradock Special||||||||
`;

/** Cells read differently from the general rule, with why. */
const OVERRIDE: Record<string, { rings: string[]; why: string }> = {
  // "557/558 OUD": every other ring in these rounds is BORD 5xx, and the book's "Race 558 (Kinpin 318 x 07040 hen)" is this bird.
  '557/558 OUD': { rings: ['557 BORD', '558 BORD'], why: '557/558 read as BORD 2023 (the sheet says OUD; all other 5xx rings that round are BORD).' },
  // "011/067 KAROO": both are Karoo race rings (011 isn't an OUD 2023 number — those run 01–50).
  '011/067 KAROO': { rings: ['011 KAROO', '067 KAROO'], why: '011/067 read as two Karoo one-loft race rings.' },
};

const OLR_CODES: Record<string, string> = { KAROO: 'Karoo', DIAZ: 'Diaz' };
const KNOWN_CODES = new Set(['OUD', 'BORD', 'MASD', ...Object.keys(OLR_CODES)]);

/** "486 BORD/ 16 OUD", "556/146 DIAZ/1395/1396", "561/562 Noodles/Willie" → rings and any words left over. */
export function cell2023(cell: string): { rings: Ring2024[]; words: string[] } {
  const words: string[] = [];
  let text = cell.trim();
  const ov = OVERRIDE[text];
  const tokens = ov ? ov.rings : (() => {
    const bracket = text.match(/\(([^)]*)\)/);
    if (bracket) {
      words.push(bracket[1].trim());
      text = text.replace(/\([^)]*\)/, '');
    }
    return text.split('/').map((t) => t.trim()).filter(Boolean);
  })();
  const rings: Ring2024[] = [];
  for (const t of tokens) {
    const m = t.match(/^(\d{1,5})\s*([A-Za-z]*)$/);
    if (!m) {
      words.push(t);
      continue;
    }
    const [, digits, raw] = m;
    // "562 Noodles": a ring then a name, not a ring code.
    const letters = KNOWN_CODES.has(raw.toUpperCase()) ? raw : '';
    if (raw && !letters) words.push(raw);
    const n = Number(digits);
    const code = letters.toUpperCase();
    if (OLR_CODES[code]) {
      rings.push({ kind: 'olr', text: digits, race: OLR_CODES[code] });
      continue;
    }
    if (code === 'MASD') {
      rings.push({ kind: 'ring', country: 'ZA', number: n, code, year: 2023 });
      continue;
    }
    const c = code || (digits.length <= 2 || (digits.length === 3 && digits.startsWith('0')) ? 'OUD' : 'BORD');
    if (c === 'BORD' && n >= 1300 && n <= 1400) rings.push({ kind: 'ring', country: 'ZA', number: n, code: c, year: 2024 });
    else if (c === 'BORD' && digits.length > 3) throw new Error(`"${t}" in "${cell}": a 4-digit BORD ring outside 13xx.`);
    else rings.push({ kind: 'ring', country: 'ZA', number: n, code: c, year: 2023 });
  }
  return { rings, words };
}

export function parse2023(): { pairs: Pair2024[]; overrides: string[] } {
  const pairs: Pair2024[] = [];
  const used = new Set<string>();
  const lines = SEASON_2023.split('\n').map((l) => l.trim()).filter(Boolean);
  lines.forEach((line, i) => {
    const c = line.split('|').map((x) => x.trim());
    const [cock1, hen1, r1, c1, r2, c2, main, , cock2, hen2, r3, c3, r4, c4] = c;
    const row = i + 1;
    const build = (key: string, pairingNo: 1 | 2, cock: string, hen: string, cells: [string, string][]): Pair2024 => {
      const p: Pair2024 = { key: `${row}:${key}`, box: '', row, pairingNo, cock, hen, clutches: [], notes: [] };
      cells.forEach(([r, note], ri) => {
        if (OVERRIDE[r ?? '']) used.add(r);
        const { rings, words } = cell2023(r ?? '');
        const text = [note, ...words.map((w) => `(${w})`)].filter(Boolean).join(' ') || null;
        if (rings.length) p.clutches.push({ round: ri + 1, rings, note: text } satisfies Clutch2024);
        else if (text) p.notes.push(`Round ${ri + 1}: ${text}`);
      });
      return p;
    };
    if (cock1 && hen1) {
      const p1 = build('1', 1, cock1, hen1, [[r1, c1], [r2, c2]]);
      if (main) p1.notes.push(main.replace(/\s+/g, ' '));
      pairs.push(p1);
    }
    if (cock2 && hen2) pairs.push(build('2', 2, cock2, hen2, [[r3, c3], [r4, c4]]));
  });
  return { pairs, overrides: [...used].map((k) => OVERRIDE[k].why) };
}

export const SEASON_2023_ID = '2026-12-08-season-2023';

export function planSeason2023(db: Snapshot): { sql: string[]; report: string[] } {
  const { pairs, overrides } = parse2023();
  const r = planOldSeason(db, 2023, pairs, { oldLoft: true });
  return { sql: r.sql, report: [...overrides.map((o) => `Read differently from the rule: ${o}`), ...r.report] };
}
