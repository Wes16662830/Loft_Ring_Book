import { describe, expect, it } from 'vitest';
import { planPlainZa294 } from './plainZa294.ts';
import type { Snapshot } from './sync.ts';

const bird = (id: string, n: number, code: string | null, year = 2026) => ({ id, ring_country: 'ZA', ring_number: n, ring_code: code, ring_year: year });
const snap = (birds: Record<string, unknown>[], seqs: Record<string, unknown>[] = []): Snapshot =>
  ({ seasons: [], boxes: [], pairings: [], clutches: [], comments: [], birds, ring_sequences: seqs }) as unknown as Snapshot;

describe('plain ZA 294xx rings', () => {
  it('removes BORD from 294xx rings and the sequence only', () => {
    const { sql, report } = planPlainZa294(
      snap([bird('a', 29405, 'BORD'), bird('b', 29413, 'bord'), bird('c', 2940, 'BORD'), bird('d', 3366, 'BORD', 2025)], [{ id: 's', code: 'BORD', start_no: 29401, end_no: 29500 }, { id: 't', code: 'BORD', start_no: 2901, end_no: 3000 }]),
    );
    expect(sql).toEqual([
      "update birds set ring_code = null where id = 'a';",
      "update birds set ring_code = null where id = 'b';",
      "update ring_sequences set code = '', notes = 'Plain ZA rings (no letters)' where id = 's';",
    ]);
    expect(report[0]).toContain('29405, 29413');
  });

  it('skips a ring that would clash with an existing plain ZA ring, and is a no-op when re-run', () => {
    expect(planPlainZa294(snap([bird('a', 29405, 'BORD'), bird('x', 29405, null)])).sql).toEqual([]);
    expect(planPlainZa294(snap([bird('a', 29405, null)])).report).toEqual(['Nothing to change.']);
  });
});
