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

/** What the stocktake says: still there, lost, or not known. */
export function outcome(e: OlrEntry): 'in' | 'lost' | null {
  const s = (e.stocktake ?? '').trim().toLowerCase();
  if (!s) return null;
  if (/lost|died|dead|gone|missing|^0$/.test(s)) return 'lost';
  if (/in the loft|in loft|present|alive|returned|^in$|^1$|^yes$/.test(s)) return 'in';
  return null;
}

export interface SurvivalRow {
  key: string;
  label: string;
  /** Bird or pair page to open, if any. */
  to: string | null;
  inLoft: number;
  lost: number;
  unknown: number;
  names: string[];
}

export type SurvivalBy = 'pair' | 'cock' | 'hen' | 'race' | 'team';

/** Stocktake grouped by the bird's parents (from the loft book), race or team. Best survival first. */
export function survival(m: Model, entries: OlrEntry[], by: SurvivalBy): SurvivalRow[] {
  const rows = new Map<string, SurvivalRow>();
  const label = (id: string | null) => {
    const b = id ? m.bird.get(id) : undefined;
    return b ? (b.name ?? (b.ring_number != null ? String(b.ring_number) : '?')) : '?';
  };
  for (const e of entries) {
    if (!e.bird_id && !e.bird_name && !e.ring_text) continue; // open slot
    const b = e.bird_id ? m.bird.get(e.bird_id) : undefined;
    let key: string;
    let text: string;
    let to: string | null = null;
    if (by === 'race') [key, text] = [e.name ?? '?', e.name ?? 'No race given'];
    else if (by === 'team') [key, text] = [e.team ?? '?', e.team ?? 'No team given'];
    else {
      if (!b || (!b.sire_id && !b.dam_id)) continue; // parents unknown
      if (by === 'pair') {
        key = `${b.sire_id}|${b.dam_id}`;
        text = `${label(b.sire_id)} × ${label(b.dam_id)}`;
        const p = m.data.pairings.find((x) => x.cock_id === b.sire_id && x.hen_id === b.dam_id);
        to = p ? `/pairings/${p.id}` : null;
      } else {
        const id = by === 'cock' ? b.sire_id : b.dam_id;
        if (!id) continue;
        key = id;
        text = label(id);
        to = `/birds/${id}`;
      }
    }
    const r = rows.get(key) ?? { key, label: text, to, inLoft: 0, lost: 0, unknown: 0, names: [] };
    rows.set(key, r);
    const o = outcome(e);
    if (o === 'in') r.inLoft++;
    else if (o === 'lost') r.lost++;
    else r.unknown++;
    r.names.push(e.bird_name ?? (b?.ring_number != null ? String(b.ring_number) : (e.ring_text ?? '?')));
  }
  const rate = (r: SurvivalRow) => (r.inLoft + r.lost ? r.inLoft / (r.inLoft + r.lost) : -1);
  return [...rows.values()].sort((a, b) => rate(b) - rate(a) || b.inLoft + b.lost - (a.inLoft + a.lost) || a.label.localeCompare(b.label));
}

export interface SummaryBird {
  entry: OlrEntry;
  bird: Bird | undefined;
  ring: string;
  name: string | null;
  sire: Bird | undefined;
  dam: Bird | undefined;
  /** "Sire × Dam": from the loft book when the bird is linked, else the strain typed on the entry. */
  parents: string | null;
  fromBook: boolean;
}

export interface RaceSummary {
  race: string;
  birds: SummaryBird[];
  slots: number;
}

const birdLabel = (b: Bird | undefined) => (b ? (b.name ?? (b.ring_number != null ? String(b.ring_number) : null)) : null);

/** One block per one-loft race: every bird sent, with its parents. Open slots are only counted. */
export function raceSummaries(m: Model, entries: OlrEntry[]): RaceSummary[] {
  return groupEntries(entries).map((g) => ({
    race: g.race,
    slots: g.entries.filter(isSlot).length,
    birds: g.entries
      .filter((e) => !isSlot(e))
      .map((e) => {
        const bird = e.bird_id ? m.bird.get(e.bird_id) : undefined;
        const sire = bird?.sire_id ? m.bird.get(bird.sire_id) : undefined;
        const dam = bird?.dam_id ? m.bird.get(bird.dam_id) : undefined;
        const fromBook = !!(sire || dam);
        const ring = bird?.ring_number != null ? `${bird.ring_number}${bird.ring_code ? ` ${bird.ring_code}` : ''}` : (e.ring_text ?? '—');
        return {
          entry: e,
          bird,
          ring,
          name: e.bird_name ?? bird?.name ?? null,
          sire,
          dam,
          parents: fromBook ? `${birdLabel(sire) ?? '?'} × ${birdLabel(dam) ?? '?'}` : e.strain,
          fromBook,
        };
      }),
  }));
}

/** Plain-text version for copying into a message. */
export function summaryText(season: number, races: RaceSummary[]): string {
  return races
    .map((r) =>
      [
        `${r.race} ${season} — ${r.birds.length} bird${r.birds.length === 1 ? '' : 's'}${r.slots ? `, ${r.slots} open` : ''}`,
        ...r.birds.map((b) => `• ${b.ring}${b.name ? ` ${b.name}` : ''}${b.parents ? ` — ${b.parents}` : ''}`),
      ].join('\n'),
    )
    .join('\n\n');
}
