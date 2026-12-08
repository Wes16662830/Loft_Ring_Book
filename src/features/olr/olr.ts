// One-loft race entries: ring lookup and grouping (no UI).
import type { Model } from '../../data/model.ts';
import type { Bird, OlrEntry } from '../../data/types.ts';
import { parseFullRing } from '../../lib/rings.ts';

/**
 * Birds a typed ring could mean. Accepts "ZA 26 BORD 3942", "ZA 3942 BORD 2026", "3942 BORD 2026"
 * or a bare number. A bare number prefers the youngsters that would race this season (ring year
 * season - 1), then any bird with that number.
 */
export function matchRing(m: Model, text: string, season: number): Bird[] {
  const t = text.trim();
  if (!t) return [];
  const eq = (a: string | null, b: string) => (a ?? '').toUpperCase() === b.toUpperCase();
  const short = t.match(/^([A-Za-z]{2,3})\s+(\d{2})\s+([A-Za-z]{0,8})\s*(\d{1,7})$/);
  if (short) {
    const [, c, y, code, n] = short;
    return m.data.birds.filter((b) => b.ring_number === Number(n) && b.ring_year === 2000 + Number(y) && eq(b.ring_code, code) && eq(b.ring_country, c));
  }
  const full = parseFullRing(t);
  if (full) return m.data.birds.filter((b) => b.ring_number === full.number && b.ring_year === full.year && eq(b.ring_code, full.code) && eq(b.ring_country, full.country));
  const numCode = t.match(/^(\d{1,7})\s*([A-Za-z]{0,8})\s*(\d{4})?$/);
  if (!numCode) return [];
  const [, n, code, y] = numCode;
  const all = m.data.birds.filter((b) => b.ring_number === Number(n) && (!code || eq(b.ring_code, code)) && (!y || b.ring_year === Number(y)));
  const young = all.filter((b) => b.ring_year === season - 1);
  return young.length ? young : all;
}

/** "Sire x Dam" from the loft book, for the strain field. */
export function parentsText(m: Model, b: Bird): string | null {
  const nm = (id: string | null) => {
    const p = id ? m.bird.get(id) : undefined;
    return p ? (p.name ?? (p.ring_number != null ? String(p.ring_number) : null)) : null;
  };
  const s = nm(b.sire_id);
  const d = nm(b.dam_id);
  return s || d ? `${s ?? '?'} x ${d ?? '?'}` : null;
}

export const isSlot = (e: OlrEntry) => !e.bird_id && !e.ring_text && !e.bird_name && !e.strain;

export interface RaceGroup {
  race: string;
  teams: { team: string; entries: OlrEntry[] }[];
  entries: OlrEntry[];
}

/** Entries of one season grouped by race, then team, in the order they were entered. */
export function groupEntries(entries: OlrEntry[]): RaceGroup[] {
  const sorted = [...entries].sort((a, b) => a.sort_order - b.sort_order || (a.created_at ?? '').localeCompare(b.created_at ?? ''));
  const races = new Map<string, RaceGroup>();
  for (const e of sorted) {
    const race = e.name?.trim() || 'No race given';
    const g = races.get(race) ?? { race, teams: [], entries: [] };
    races.set(race, g);
    g.entries.push(e);
    const team = e.team?.trim() || '';
    let t = g.teams.find((x) => x.team === team);
    if (!t) g.teams.push((t = { team, entries: [] }));
    t.entries.push(e);
  }
  return [...races.values()];
}

/** Text a search box matches against: ring, race name, team, strain, stocktake, notes. */
export function searchText(m: Model, e: OlrEntry): string {
  const b = e.bird_id ? m.bird.get(e.bird_id) : undefined;
  return [b?.ring_number, b?.name, e.ring_text, e.bird_name, e.name, e.team, e.strain, e.stocktake, e.notes].filter(Boolean).join(' ').toLowerCase();
}
