// Suggests records that are probably the same bird. Nothing is merged automatically: the user confirms each.
//
// 1. Ring in the name: a breeder entered by name ("3322 (Baby Boss x Glenn)", "3400 Marlbank Slipstream KP/Prin")
//    whose leading number matches a ringed youngster. Bred here, kept or bought back. The parents written in
//    the name are checked against the youngster's recorded sire and dam.
// 2. Spelling variants: two name-only birds of the same sex whose names share a number ("5429" and
//    "5429 Hilton Short ace") or the same words ("Eggy" and "Eggy hen", "NIC HEN" and "Nic's Hen").
// Numbers inside brackets are parentage ("Race 554 (Fred x 2490)"), never the bird's own ring.
import type { Bird } from './types.ts';
import type { Model } from './model.ts';

export type Confidence = 'strong' | 'likely' | 'possible';

export interface MergeSuggestion {
  key: string;
  kind: 'ring' | 'name';
  /** For 'ring': the ringed youngster (kept by default). For 'name': the longer, more descriptive name. */
  keep: Bird;
  drop: Bird;
  confidence: Confidence;
  reason: string;
}

const GENERIC = new Set(['race', 'hen', 'cock', 'x', 'the', 'and']);

/** Name without bracketed parentage. */
function outside(name: string): string {
  return name.replace(/\([^)]*\)?/g, ' ');
}

/** Numbers written in the name outside brackets, split from letters: "128OUD24" → 128, 24. */
export function nameNumbers(name: string): number[] {
  return [...outside(name).matchAll(/\d+/g)].map((m) => Number(m[0]));
}

/** The bird's own ring as written at the start of a name: "Race - 3322 …" or "3400 Marlbank …". */
export function leadingRing(name: string): number | null {
  const m = name.trim().match(/^(?:race\s*-?\s*)?(\d{3,5})(?![A-Za-z\d])/i);
  return m ? Number(m[1]) : null;
}

/** An OUD ring at the start of a name: "05 oud", "Race - 05OUD23", "Race 23 Oudeluck (…)", "128OUD24". */
export function leadingOudRing(name: string): { number: number; year: number | null } | null {
  const m = name.trim().match(/^(?:race\s*-?\s*)?(\d{1,4})\s*oud(?:eluck)?\s*(\d{2})?(?![A-Za-z\d])/i);
  return m ? { number: Number(m[1]), year: m[2] ? 2000 + Number(m[2]) : null } : null;
}

/** Youngsters on a one-loft race ring ("069 Karoo", "5064 Reon (R6)"): the number is not a club ring. */
const OLR_NAME = /^\d+\s+(karoo|diaz|reon)\b/i;

function words(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/'s\b/g, '')
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !GENERIC.has(w));
}

/** Parent hints written in a name: "(Baby Boss x Glenn)", "KP/Prin", "(Mia/Grizzle)". */
export function parentHints(name: string, ring: number): string[] {
  const inBrackets = [...name.matchAll(/\(([^)]*)\)?/g)].map((m) => m[1]).join(' ');
  const afterRing = name.replace(/\([^)]*\)?/g, ' ').replace(new RegExp(`^.*?${ring}`), '');
  const slashPart = afterRing.match(/(\S+\/\S+)/)?.[1] ?? '';
  return words(`${inBrackets} ${slashPart}`).filter((w) => w.length >= 2);
}

function hintMatches(hint: string, parent: Bird | undefined): boolean {
  if (!parent?.name) return false;
  const n = parent.name.toLowerCase();
  const joined = n.replace(/[^a-z0-9]/g, '');
  return joined.includes(hint) || n.split(/[^a-z0-9]+/).some((w) => w.startsWith(hint));
}

export const suggestionKey = (a: string, b: string) => [a, b].sort().join('~');

export function mergeSuggestions(m: Model, dismissed: Set<string> = new Set()): MergeSuggestion[] {
  const out: MergeSuggestion[] = [];
  // Birds in pairs of the same pairing at the same time can't be the same bird.
  const inPairing = new Map<string, Set<string>>();
  for (const p of m.data.pairings) {
    for (const id of [p.cock_id, p.hen_id]) {
      if (!inPairing.has(id)) inPairing.set(id, new Set());
      inPairing.get(id)!.add(`${p.season_id}:${p.pairing_no}`);
    }
  }
  const together = (a: string, b: string) => [...(inPairing.get(a) ?? [])].some((k) => inPairing.get(b)?.has(k));
  const named = m.data.birds.filter((b) => b.ring_number == null && b.name);
  const ringed = new Map<number, Bird[]>();
  for (const b of m.data.birds) if (b.ring_number != null) ringed.set(b.ring_number, [...(ringed.get(b.ring_number) ?? []), b]);

  // A bird already breeding before a youngster's ring year can't be that youngster.
  const seasonYear = new Map(m.data.seasons.map((s) => [s.id, s.year]));
  const firstBred = new Map<string, number>();
  for (const p of m.data.pairings) {
    const y = seasonYear.get(p.season_id);
    if (y == null) continue;
    for (const id of [p.cock_id, p.hen_id]) firstBred.set(id, Math.min(firstBred.get(id) ?? y, y));
  }

  for (const b of named) {
    if (OLR_NAME.test(b.name!)) continue;
    const oud = leadingOudRing(b.name!);
    const n = oud?.number ?? leadingRing(b.name!);
    if (n == null) continue;
    const candidates = (ringed.get(n) ?? []).filter((y) => !oud || ((y.ring_code ?? '').toUpperCase() === 'OUD' && (oud.year == null || y.ring_year === oud.year)));
    for (const y of candidates) {
      if (y.name && y.name.trim()) continue; // already named: a different bird
      const bred = firstBred.get(b.id);
      if (bred != null && y.ring_year != null && bred < y.ring_year) continue;
      if (y.sex !== 'unknown' && b.sex !== 'unknown' && y.sex !== b.sex) continue;
      if (y.sire_id === b.id || y.dam_id === b.id || together(y.id, b.id)) continue;
      const key = suggestionKey(b.id, y.id);
      if (dismissed.has(key)) continue;
      const hints = parentHints(b.name!, n);
      const sire = y.sire_id ? m.bird.get(y.sire_id) : undefined;
      const dam = y.dam_id ? m.bird.get(y.dam_id) : undefined;
      const sireHit = hints.some((h) => hintMatches(h, sire));
      const damHit = hints.some((h) => hintMatches(h, dam));
      const confidence: Confidence = sireHit && damHit ? 'strong' : sireHit || damHit ? 'likely' : 'possible';
      const parents = `${sire?.name ?? '?'} × ${dam?.name ?? '?'}`;
      const reason =
        confidence === 'strong'
          ? `Ring ${n} is in the name, and the parents in the name match the youngster's: ${parents}.`
          : confidence === 'likely'
            ? `Ring ${n} is in the name, and one parent in the name matches the youngster's: ${parents}.`
            : `Ring ${n} is in the name. The youngster's recorded parents are ${parents}.`;
      out.push({ key, kind: 'ring', keep: y, drop: b, confidence, reason });
    }
  }

  // Spelling variants among name-only birds.
  for (let i = 0; i < named.length; i++) {
    for (let j = i + 1; j < named.length; j++) {
      const a = named[i];
      const b = named[j];
      if (OLR_NAME.test(a.name!) || OLR_NAME.test(b.name!)) continue;
      if (a.sex !== b.sex && a.sex !== 'unknown' && b.sex !== 'unknown') continue;
      if (a.sire_id === b.id || a.dam_id === b.id || b.sire_id === a.id || b.dam_id === a.id || together(a.id, b.id)) continue;
      const key = suggestionKey(a.id, b.id);
      if (dismissed.has(key)) continue;
      const na = nameNumbers(a.name!).filter((x) => x >= 10);
      const nb = nameNumbers(b.name!).filter((x) => x >= 10);
      const shared = na.find((x) => nb.includes(x));
      const wa = new Set(words(outside(a.name!)));
      const wb = new Set(words(outside(b.name!)));
      const sameWords = wa.size > 0 && wa.size === wb.size && [...wa].every((w) => wb.has(w));
      if (shared == null && !sameWords) continue;
      // Both carry a different leading ring → different birds.
      const ra = leadingRing(a.name!);
      const rb = leadingRing(b.name!);
      if (ra != null && rb != null && ra !== rb) continue;
      const [keep, drop] = a.name!.length >= b.name!.length ? [a, b] : [b, a];
      const confidence: Confidence = sameWords ? 'likely' : 'possible';
      const reason = sameWords ? 'Same name, written differently.' : `Both names contain ${shared}.`;
      out.push({ key, kind: 'name', keep, drop, confidence, reason });
    }
  }

  const rank = { strong: 0, likely: 1, possible: 2 };
  return out.sort((x, y) => rank[x.confidence] - rank[y.confidence] || (x.kind === y.kind ? 0 : x.kind === 'ring' ? -1 : 1));
}
