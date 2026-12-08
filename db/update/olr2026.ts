// One-loft race list for the 2026 racing season (birds from the 2025 breeding season), as sent by
// the owner on 8 Dec 2026. Stocktake 1 = still in the loft, 0 = lost, blank = not known.
// Rings are written "3311BORD2025". Checked against the loft book's parents:
//  - 624/464/463 KM are 2025 rings (like the other KM rings); the 2025 load gave them 2026. Fixed.
//  - 2819BORD2025 and 2803BORD2027 are the 2026 birds (28xx rings are 2026; parents match).
//  - 3229NRHU (no year) is the 2026 bird: Slim Kittel x Grizzle Mia matches its parents.
import { stableId } from '../seed/generate-seed.ts';
import type { Snapshot } from './sync.ts';

export const OLR_2026_ID = '2026-12-08-olr-2026';

/** Loft | Team | Bird | Name | Strain | StockTake */
export const OLR_2026 = `
Diaz|Oudeluck - Wesley Phillips|3311BORD2025|Cosmic Temper|Goose x Gaddin|0
Diaz|Oudeluck - Wesley Phillips|3364BORD2025|Meteorheart|Kingpin x Princess|1
Diaz|Oudeluck - Wesley Phillips|3387BORD2025|High Performance|Turbo Kittel Webst x Mega|1
Diaz|Oudeluck - Wesley Phillips|3388BORD2025|Kazu|Turbo Kittel Webst x Mega|1
Diaz|Oudeluck - Wesley Phillips|3411BORD2025|Gunners Blaze|Goose x Gaddin|0
Diaz|||||
Diaz|||||
Diaz|||||
Diaz|||||
Diaz|||||
Diaz|||||
Diaz|||||

Karoo Million|Oudeluck - Wesley Phillips|3349BORD2025|Vega|Porsche x Kittel|1
Karoo Million|Oudeluck - Wesley Phillips|3342BORD2025|Orion|Wingman x Grizzle Delight|1
Karoo Million|Oudeluck - Wesley Phillips|3357BORD2025|Nova|Wingman son x Pied Hen|0
Karoo Million|Oudeluck - Wesley Phillips|3367BORD2025|Jax|Wingman x Grizzle Delight|1
Karoo Million|Oudeluck - Wesley Phillips|3379BORD2025|Starforge|JT x Eggy|1
Karoo Million|Oudeluck - Wesley Phillips|3408BORD2025|Red Ruby|Turbo Kittel Webst x Mega|1
Karoo Million|Oudeluck - Wesley Phillips|3398BORD2025|Wingmans Touch|Wingman x Grizzle Delight|1
Karoo Million|Oudeluck - Wesley Phillips|2819BORD2025|Hearts Desire|Kingpin x Kittel|1
Karoo Million|Oudeluck - Wesley Phillips|2828BORD2026|Brainwave|TNT x Princess|1
Karoo Million|Oudeluck - Wesley Phillips|2804BORD2026|Cosmic Rouge|Ganus Kittel x Gaddin|1
Karoo Million|Oudeluck - Wesley Phillips|2808BORD2026|Skyflash|Kittel Joe x 57 Money|0
Karoo Million|Oudeluck - Wesley Phillips|2827BORD2026|Mythborn|JT x Reon Ace|1

Karoo Million|Oudeluck, Baard & Spammer|627KM2025|Ripple|Dan x 57 Money Penny|0
Karoo Million|Oudeluck, Baard & Spammer|628KM2025|Driftfire|Wingman son x Grizzle Delight|1
Karoo Million|Oudeluck, Baard & Spammer|622KM2025|Charflame|Wingman x Grizzle Delight|0
Karoo Million|Oudeluck, Baard & Spammer|624KM2025|Spellbound|Moffie x Princess Porsche|0
Karoo Million|Oudeluck, Baard & Spammer|630KM2025|Glowfang|Porsche x Kittel|0
Karoo Million|Oudeluck, Baard & Spammer|3229NRHU|ShadowDance|Slim Kittel x Grizzle Mia|0

Karoo Million|Oudeluck -Wes And Scott|465KM2025|CloudTail|Hardy x Miss Top Gun|0
Karoo Million|Oudeluck -Wes And Scott|461KM2025|Emberwing|Kingpin x Princess|1
Karoo Million|Oudeluck -Wes And Scott|464KM2025|Nighwarden|Wingman x VBK|1
Karoo Million|Oudeluck -Wes And Scott|463KM2025|Moonblade|3301 OUD x Princess Ace|0

SPC Club|Oudeluck - Wesley Phillips|3345BORD2025|Electic Sky|Grizzle son x Pheonix|1
SPC Club|Oudeluck - Wesley Phillips|3312BORD2025|Olive Grove|Goose x Gaddin|1
SPC Club|Oudeluck - Wesley Phillips|3347BORD2025|Lemon Pop|Grizzle x Mia|
SPC Club|Oudeluck - Wesley Phillips|3393BORD2025|Peanut|587Dan x 23 24 Grizzle|
SPC Club|Oudeluck - Wesley Phillips|2807BORD2026|Vortex|587Dan x 554|
SPC Club|Oudeluck - Wesley Phillips|2811BORD2026|Phantom Dream|Race Grizzle x Oil Can|1
SPC Club|Oudeluck - Wesley Phillips|2824BORD2026|Jet Comet|Cotton Candy x Pied Hen|1
SPC Club|Oudeluck - Wesley Phillips|2837BORD2026|One Of a Kind|Bloubul x 9095 Kittel|
SPC Club|Oudeluck - Wesley Phillips|2838BORD2026|Two Of a Kind|Bloubul x 9095 Kittel|
SPC Club|Oudeluck - Wesley Phillips|2836BORD2026|Eclipse|Grizzle X Phoenix|
SPC Club|Oudeluck - Wesley Phillips|2823BORD2026|Moon Sentinal|Goose x Andries|1
SPC Club|Oudeluck - Wesley Phillips|2803BORD2027|Titan Torque|Hungary x Glenn|
SPC Club|Oudeluck - Wesley Phillips|2829BORD2026|Whats The Matter|TNT x Princess|1

Carnival Lofts|Oudeluck - Wesley Phillips||||
Carnival Lofts|Oudeluck - Wesley Phillips||||
Carnival Lofts|Oudeluck - Wesley Phillips||||
Carnival Lofts|Oudeluck - Wesley Phillips||||
Carnival Lofts|Oudeluck - Wesley Phillips||||
Carnival Lofts|||||
Carnival Lofts|||||
Carnival Lofts|||||
Carnival Lofts|||||
Carnival Lofts|||||

AfrikaPro|Oudeluck, Baard & Spammer|2818BORD2026|Kitkats Revenge|Kingpin x Kittel|1
AfrikaPro|Oudeluck, Baard & Spammer|2805BORD2026|Wispering Willow|Ganus Kittel x Gaddin|1
AfrikaPro|Oudeluck, Baard & Spammer|2826BORD2026|Mellow Maskam|JT x Reon Ace|0
AfrikaPro|Oudeluck, Baard & Spammer||||

AfrikaPro|Oudeluck - Wesley Phillips||3rd round||
AfrikaPro|Oudeluck - Wesley Phillips||3rd round||
AfrikaPro|Oudeluck - Wesley Phillips||3rd round||
AfrikaPro|Oudeluck - Wesley Phillips||||
AfrikaPro|Oudeluck - Wesley Phillips||2026||

Diaz Pigeon Tour|Pigeon Tour||||
Diaz Pigeon Tour|Pigeon Tour||||

Marlbank|Oudeluck - Wesley Phillips|3412BORD2025|Flashpoint|Goose x Gaddin|1
Marlbank|Oudeluck - Wesley Phillips|3399BORD2025|Afterburner|Wingman x Grizzle Delight|1
Marlbank|Oudeluck - Wesley Phillips|3385BORD2025|Skybreaker|Grizzle x Mia|1
Marlbank|Oudeluck - Wesley Phillips|3400BORD2025|Slipstream|Kingpin x Princess|1
Marlbank|Oudeluck - Wesley Phillips|2813BORD2026|VoidRunner|Wingman son x Grizzle Delight|1
Marlbank|Oudeluck, Baard & Spammer|2830BORD2026|TitanBlade|TurboKittel x TNT|1
Marlbank|Oudeluck, Baard & Spammer|2809BORD2026|Nebula Bandit|Kittel Joe x 57 Money|0
Marlbank|Oudeluck, Baard & Spammer|2835BORD2026|Phoenix Runner|Grizzle x Phoenix|1
`;

/** Rings on the list whose written year isn't the bird's (checked against the parents). */
const RING_FIX: Record<string, number> = { '2819BORD2025': 2026, '2803BORD2027': 2026, '3229NRHU': 2026 };
/** KM rings the 2025 load gave the wrong year. */
const KM_TO_2025 = [624, 464, 463];

const q = (v: unknown) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);

export function planOlr2026(db: Snapshot): { sql: string[]; report: string[] } {
  const sql: string[] = [];
  const report: string[] = [];
  const birds = db.birds.map((b) => ({ ...b }));
  const code = (b: Record<string, unknown>) => String(b.ring_code ?? '').toUpperCase();

  for (const n of KM_TO_2025) {
    const wrong = birds.filter((b) => Number(b.ring_number) === n && code(b) === 'KM' && Number(b.ring_year) === 2026);
    const taken = birds.some((b) => Number(b.ring_number) === n && code(b) === 'KM' && Number(b.ring_year) === 2025);
    if (wrong.length === 1 && !taken) {
      sql.push(`update birds set ring_year = 2025 where id = ${q(wrong[0].id)};`);
      wrong[0].ring_year = 2025;
      report.push(`${n} KM: ring year corrected 2026 → 2025.`);
    }
  }

  let linked = 0;
  let slots = 0;
  const missing: string[] = [];
  const lines = OLR_2026.split('\n').filter((l) => l.trim());
  lines.forEach((l, i) => {
    const [loft, team, ringRaw, nameRaw, strain, stock] = l.split('|').map((x) => x.trim() || null);
    let birdId: string | null = null;
    let ringText: string | null = null;
    let name = nameRaw;
    let notes: string | null = null;
    if (name && /^\d{4}$/.test(name)) [ringText, name] = [name, null]; // "2026": a ring year, not a name
    if (name && /round/i.test(name)) [notes, name] = [name, null]; // "3rd round": which round to send
    if (ringRaw) {
      const m = ringRaw.match(/^(\d+)([A-Z]+)(\d{4})?$/i);
      const n = m ? Number(m[1]) : NaN;
      const c = m ? m[2].toUpperCase() : '';
      const y = RING_FIX[ringRaw] ?? (m?.[3] ? Number(m[3]) : null);
      const hits = birds.filter((b) => Number(b.ring_number) === n && code(b) === c && (y == null || Number(b.ring_year) === y));
      if (hits.length === 1) {
        birdId = String(hits[0].id);
        linked++;
      } else {
        ringText = ringRaw;
        missing.push(ringRaw);
      }
    }
    if (!ringRaw && !name && !strain && !ringText && !notes) slots++;
    const stocktake = stock === '1' ? 'In the loft' : stock === '0' ? 'Lost' : null;
    sql.push(
      `insert into olr_entries (id, season, name, team, bird_id, ring_text, bird_name, strain, stocktake, notes, sort_order) values (${[
        q(stableId(`olr2026:${i}`)), 2026, q(loft), q(team), q(birdId), q(ringText), q(name), q(strain), q(stocktake), q(notes), i + 1,
      ].join(', ')});`,
    );
  });
  report.push(`2026: ${lines.length} entries at ${new Set(lines.map((l) => l.split('|')[0].trim())).size} races — ${linked} linked to the loft book, ${slots} open slots.`);
  if (missing.length) report.push(`Rings not found in the loft book (kept as text): ${missing.join(', ')}.`);
  return { sql, report };
}
