// Edit one round of a pair: round number, laid date, its rings; remove a ring; delete the whole round.
import { useState } from 'react';
import { useModel, useStore } from '../../data/store.tsx';
import { birdLabel, pairingsOfBird } from '../../data/model.ts';
import type { Bird, Clutch } from '../../data/types.ts';
import { ringClashes } from '../../lib/rings.ts';
import { Button, ErrorText, Field, Input, Sheet, Textarea, useAction } from '../../components/ui.tsx';
import { useToast } from '../../components/toast.tsx';

export function RoundSheet({ clutch, open, onClose }: { clutch: Clutch; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={`Edit round ${clutch.round_no}`}>
      {open && <RoundForm clutch={clutch} onDone={onClose} />}
    </Sheet>
  );
}

/** Why a youngster can't simply be deleted (it's used elsewhere), or null. */
function blocker(m: ReturnType<typeof useModel>, b: Bird): string | null {
  const pairs = pairingsOfBird(m, b.id).length;
  if (pairs) return `${birdLabel(b)} is in ${pairs} pair(s) — change those pairs first.`;
  return null;
}

function RoundForm({ clutch, onDone }: { clutch: Clutch; onDone: () => void }) {
  const m = useModel();
  const store = useStore();
  const toast = useToast();
  const { busy, error, setError, run } = useAction();
  const ys = m.youngstersOf.get(clutch.id) ?? [];
  const [round, setRound] = useState(String(clutch.round_no));
  const [laid, setLaid] = useState(clutch.laid_date ?? '');
  const [notes, setNotes] = useState(clutch.notes ?? '');
  const [rings, setRings] = useState<Record<string, string>>(() => Object.fromEntries(ys.map((b) => [b.id, b.ring_number == null ? '' : String(b.ring_number)])));

  const ringErr = (b: Bird): string | null => {
    const v = (rings[b.id] ?? '').trim();
    if (!v) return null; // blank = no ring
    if (!/^\d+$/.test(v)) return 'Numbers only';
    const n = Number(v);
    if (n === b.ring_number) return null;
    const clash = ringClashes(m.data.birds, { country: b.ring_country ?? '', number: n, code: b.ring_code ?? '', year: b.ring_year ?? 0 }, b.id);
    return clash.length ? `${n} is already recorded` : null;
  };
  const roundOk = /^\d+$/.test(round.trim()) && Number(round) > 0;
  const roundClash = roundOk && Number(round) !== clutch.round_no && (m.clutchesOf.get(clutch.pairing_id) ?? []).some((c) => c.round_no === Number(round));
  const invalid = !roundOk || roundClash || ys.some((b) => ringErr(b));

  const save = () =>
    run(async () => {
      if (invalid) return;
      const patch: Partial<Clutch> = {};
      if (Number(round) !== clutch.round_no) patch.round_no = Number(round);
      if ((laid || null) !== clutch.laid_date) patch.laid_date = laid || null;
      if ((notes.trim() || null) !== clutch.notes) patch.notes = notes.trim() || null;
      if (Object.keys(patch).length) await store.backend.update('clutches', clutch.id, patch);
      for (const b of ys) {
        const v = (rings[b.id] ?? '').trim();
        const n = v ? Number(v) : null;
        if (n !== b.ring_number) await store.backend.update('birds', b.id, { ring_number: n });
      }
      await store.reload();
      toast(`Round ${round} saved`);
      onDone();
    });

  const removeBird = (b: Bird) => {
    const why = blocker(m, b);
    if (why) return setError(why);
    const kids = (m.offspringOf.get(b.id) ?? []).length;
    if (!confirm(`Delete ${birdLabel(b)}?${kids ? ` Its ${kids} offspring are kept but lose this parent.` : ''}`)) return;
    void run(async () => {
      await store.remove('birds', b.id);
      toast(`Deleted ${birdLabel(b)}`);
    });
  };

  const deleteRound = () => {
    const stuck = ys.map((b) => blocker(m, b)).find(Boolean);
    if (stuck) return setError(stuck);
    const msg = ys.length
      ? `Delete round ${clutch.round_no} and its ${ys.length} ring${ys.length > 1 ? 's' : ''} (${ys.map((b) => b.ring_number ?? '?').join('/')})?`
      : `Delete round ${clutch.round_no}?`;
    if (!confirm(msg)) return;
    void run(async () => {
      for (const b of ys) await store.backend.remove('birds', b.id);
      await store.backend.remove('clutches', clutch.id);
      await store.reload();
      toast(`Round ${clutch.round_no} deleted`);
      onDone();
    });
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="grid grid-cols-[6rem_1fr] gap-2">
        <Field label="Round">
          <Input inputMode="numeric" value={round} onChange={(e) => setRound(e.target.value)} aria-label="Round number" />
        </Field>
        <Field label="Laid">
          <Input type="date" value={laid} onChange={(e) => setLaid(e.target.value)} />
        </Field>
      </div>
      {roundClash && <ErrorText>This pair already has a round {round}.</ErrorText>}

      <div className="space-y-2">
        <span className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Rings</span>
        {ys.length === 0 && <p className="text-slate-600 dark:text-slate-400">No rings in this round.</p>}
        {ys.map((b) => {
          const err = ringErr(b);
          return (
            <div key={b.id}>
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-600 dark:text-slate-400">{b.ring_country}</span>
                <Input
                  inputMode="numeric"
                  className="ringnum h-12 flex-1 text-xl! font-bold"
                  value={rings[b.id] ?? ''}
                  onChange={(e) => setRings({ ...rings, [b.id]: e.target.value })}
                  aria-label={`Ring for ${birdLabel(b)}`}
                />
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  {b.ring_code} {b.ring_year}
                </span>
                <Button variant="ghost" className="px-2 text-red-700! dark:text-red-400!" disabled={busy} onClick={() => removeBird(b)}>
                  Delete
                </Button>
              </div>
              {err && <ErrorText>{err}</ErrorText>}
            </div>
          );
        })}
      </div>

      <Field label="Notes">
        <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>

      <ErrorText>{error}</ErrorText>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy || invalid}>
          Save
        </Button>
      </div>
      <Button variant="danger" className="w-full" disabled={busy} onClick={deleteRound}>
        Delete round {clutch.round_no}
      </Button>
    </form>
  );
}
