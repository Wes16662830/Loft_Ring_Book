import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { planSync, type Snapshot } from '../../db/update/sync.ts';
import { planSeason2025 } from '../../db/update/season2025.ts';
import { planConfirmedMerges } from '../../db/update/merges2025.ts';
import { buildModel } from './model.ts';
import { planPlainZa294 } from '../../db/update/plainZa294.ts';
import { planSeason2023 } from '../../db/update/season2023.ts';
import { planSeason2024 } from '../../db/update/season2024.ts';
import { leadingOudRing, leadingRing, mergeSuggestions, nameNumbers, parentHints } from './mergeSuggestions.ts';
import type { AllData } from './types.ts';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const TABLES = ['seasons', 'boxes', 'birds', 'pairings', 'clutches', 'comments', 'ring_sequences'];

/** The live database: first seed, 4 Dec sheet, 2025 season (and optionally the confirmed merges). */
function liveModel(merged = false, old = false) {
  const db = new DatabaseSync(':memory:');
  db.exec(read('db/schema.sql'));
  db.exec(read('db/update/fixtures/seed-before-2026-12-04.sql'));
  const snap = () => Object.fromEntries(TABLES.map((t) => [t, db.prepare(`select * from ${t}`).all()])) as unknown as Snapshot;
  db.exec('PRAGMA foreign_keys = ON;');
  const plans = merged ? [planSync, planSeason2025, planConfirmedMerges] : [planSync, planSeason2025];
  if (old) plans.push(planPlainZa294, planSeason2023, planSeason2024);
  for (const plan of plans) for (const s of plan(snap()).sql) db.exec(s);
  const d = snap() as unknown as Record<string, Record<string, unknown>[]>;
  d.seasons = d.seasons.map((s) => ({ ...s, is_active: !!s.is_active }));
  d.boxes = d.boxes.map((b) => ({ ...b, active: !!b.active }));
  return buildModel(d as unknown as AllData);
}

describe('merge suggestions', () => {
  it('reads names', () => {
    expect(leadingRing('Race - 3322 (Baby Boss x Glenn)')).toBe(3322);
    expect(leadingRing('3400 Marlbank Slipstream KP/Prin')).toBe(3400);
    expect(leadingRing('Race - 128OUD24')).toBeNull();
    expect(nameNumbers('Race 554 (Fred x 2490)')).toEqual([554]);
    expect(parentHints('3400 Marlbank Slipstream KP/Prin', 3400)).toEqual(['kp', 'prin']);
  });

  const m = liveModel();
  const s = mergeSuggestions(m);
  const find = (name: string) => s.find((x) => x.drop.name === name || x.keep.name === name);

  it('matches bred-here breeders to their youngster ring, checking the parents', () => {
    expect(find('3400 Marlbank Slipstream KP/Prin')).toMatchObject({ kind: 'ring', confidence: 'likely' });
    expect(find('3322 (Baby Boss x Glenn)')).toMatchObject({ kind: 'ring', confidence: 'strong' });
    expect(find('3366 (Moffie x JBM)')).toMatchObject({ kind: 'ring', confidence: 'likely' });
  });

  it('finds spelling variants but not different birds', () => {
    expect(find('Eggy hen')?.kind).toBe('name');
    expect(find('5429 Hilton Short ace')?.kind).toBe('name');
    expect(s.some((x) => [x.keep.name, x.drop.name].includes('Nic\'s Hen'))).toBe(true);
    // Both in pairing 1 of the same season at once: different birds.
    expect(s.some((x) => x.keep.name === 'Race - Grizzle Cock' && x.drop.name === 'Grizzle')).toBe(false);
    expect(s.some((x) => x.drop.name === 'Race - 05OUD23')).toBe(false);
    // Different birds that only share a word must not be suggested.
    expect(s.some((x) => x.keep.name === 'Race - 5473 Princess Ace' && x.drop.name === 'Princess')).toBe(false);
  });

  it('respects dismissals', () => {
    const k = find('Eggy hen')!.key;
    expect(mergeSuggestions(m, new Set([k])).some((x) => x.key === k)).toBe(false);
  });

  it('the confirmed merges clear every suggestion and keep the pedigree', () => {
    const mm = liveModel(true);
    expect(mergeSuggestions(mm)).toEqual([]);
    const b = mm.data.birds.find((x) => x.ring_number === 3400 && x.ring_year === 2025)!;
    expect(b.name).toBe('3400 Marlbank Slipstream KP/Prin');
    expect(b.sex).toBe('cock');
    expect(mm.bird.get(b.sire_id!)?.name).toBe('318 Half wing Kingpin');
    expect(mm.data.pairings.some((p) => p.cock_id === b.id)).toBe(true);
    expect(mm.data.birds.filter((x) => x.name === 'Eggy' || x.name === 'NIC HEN' || x.name === '5429')).toEqual([]);
  });

  it('matches OUD-written breeders to the 2023/2024 youngsters, skipping one-loft race rings', () => {
    expect(leadingOudRing('Race - 05OUD23')).toEqual({ number: 5, year: 2023 });
    expect(leadingOudRing('50 oud (Hung x Inbred Grz)')).toEqual({ number: 50, year: null });
    expect(leadingOudRing('Race 23 Oudeluck (Wing x Princess)')).toEqual({ number: 23, year: null });
    expect(leadingOudRing('3301 OUD SPC')).toEqual({ number: 3301, year: null });
    const m = liveModel(true, true);
    const s = mergeSuggestions(m);
    const find = (name: string) => s.filter((x) => x.drop.name === name).map((x) => `${x.keep.ring_number} ${x.keep.ring_code} ${x.keep.ring_year} ${x.confidence}`);
    expect(find('Race - 05OUD23')).toEqual(['5 OUD 2023 possible']);
    expect(find('Race - 128OUD24 (Wingman x 544)')).toEqual(['128 OUD 2024 strong']);
    expect(find('Race 587 Dan/845 Gadin')).toEqual(['587 BORD 2023 strong']);
    expect(s.some((x) => /^\d+ (karoo|diaz|reon)/i.test(`${x.drop.name}|${x.keep.name}`) || /\|\d+ (karoo|diaz|reon)/i.test(`|${x.keep.name}`))).toBe(false);
  });
});
