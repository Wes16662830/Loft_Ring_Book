import { describe, expect, it } from 'vitest';
import { buildModel } from '../../data/model.ts';
import type { AllData, Bird, OlrEntry } from '../../data/types.ts';
import { groupEntries, isSlot, matchRing, outcome, raceSummaries, summaryText, survival } from './olr.ts';

const bird = (id: string, extra: Partial<Bird> = {}): Bird => ({
  id, ring_country: 'ZA', ring_number: null, ring_code: 'BORD', ring_year: null, name: null, sex: 'unknown',
  colour: null, hatch_date: null, sire_id: null, dam_id: null, clutch_id: null, status: 'active', notes: null, ...extra,
});
const entry = (id: string, extra: Partial<OlrEntry>): OlrEntry => ({
  id, season: 2026, name: 'Diaz', team: 'T1', bird_id: null, ring_text: null, bird_name: null, strain: null, stocktake: null, notes: null, sort_order: 0, ...extra,
});

const data: AllData = {
  seasons: [], boxes: [], ring_sequences: [], comments: [], pairings: [], clutches: [],
  birds: [
    bird('c', { name: 'Kingpin', sex: 'cock' }), bird('h', { name: 'Princess', sex: 'hen' }),
    bird('a', { ring_number: 3364, ring_year: 2025, sire_id: 'c', dam_id: 'h' }),
    bird('b', { ring_number: 3400, ring_year: 2025, sire_id: 'c', dam_id: 'h' }),
    bird('x', { ring_number: 3364, ring_year: 2026 }),
  ],
};
const m = buildModel(data);

describe('one-loft race helpers', () => {
  it('matches rings in the forms people type', () => {
    expect(matchRing(m, '3364', 2026).map((b) => b.id)).toEqual(['a']); // prefers ring year = season - 1
    expect(matchRing(m, '3364', 2027).map((b) => b.id)).toEqual(['x']);
    expect(matchRing(m, 'ZA 25 BORD 3364', 2027).map((b) => b.id)).toEqual(['a']);
    expect(matchRing(m, 'ZA 3364 BORD 2026', 2027).map((b) => b.id)).toEqual(['x']);
    expect(matchRing(m, '9999', 2026)).toEqual([]);
  });

  it('reads stocktake and works out survival by parents', () => {
    expect([outcome(entry('1', { stocktake: 'In the loft' })), outcome(entry('2', { stocktake: 'Lost' })), outcome(entry('3', { stocktake: '' }))]).toEqual(['in', 'lost', null]);
    const es = [entry('1', { bird_id: 'a', stocktake: 'In the loft' }), entry('2', { bird_id: 'b', stocktake: 'Lost' }), entry('3', {})];
    expect(isSlot(es[2])).toBe(true);
    const [p] = survival(m, es, 'pair');
    expect(p).toMatchObject({ label: 'Kingpin × Princess', inLoft: 1, lost: 1 });
    expect(survival(m, es, 'race')).toEqual([expect.objectContaining({ label: 'Diaz', inLoft: 1, lost: 1, unknown: 0 })]);
    expect(groupEntries(es)[0].teams[0].entries).toHaveLength(3);
  });
});

describe('race summary', () => {
  it('lists each race with the birds and their parents, counting open slots', () => {
    const es = [
      entry('1', { name: 'Chris', bird_id: 'a', bird_name: 'Meteor', sort_order: 1 }),
      entry('2', { name: 'Chris', ring_text: '3999', strain: 'Goose x Gaddin', sort_order: 2 }),
      entry('3', { name: 'Chris', sort_order: 3 }),
      entry('4', { name: 'Diaz', bird_id: 'b', sort_order: 4 }),
    ];
    const r = raceSummaries(m, es);
    expect(r.map((x) => [x.race, x.birds.length, x.slots])).toEqual([['Chris', 2, 1], ['Diaz', 1, 0]]);
    expect(r[0].birds.map((b) => [b.ring, b.name, b.parents, b.fromBook])).toEqual([
      ['3364 BORD', 'Meteor', 'Kingpin × Princess', true],
      ['3999', null, 'Goose x Gaddin', false],
    ]);
    expect(summaryText(2026, r)).toBe(
      'Chris 2026 — 2 birds, 1 open\n• 3364 BORD Meteor — Kingpin × Princess\n• 3999 — Goose x Gaddin\n\nDiaz 2026 — 1 bird\n• 3400 BORD — Kingpin × Princess',
    );
  });
});
