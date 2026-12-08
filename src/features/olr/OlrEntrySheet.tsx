// Add, edit, fill or delete one one-loft race entry.
import { useMemo, useState } from 'react';
import { useModel, useStore } from '../../data/store.tsx';
import { birdLabel } from '../../data/model.ts';
import type { Bird, OlrEntry } from '../../data/types.ts';
import { Button, cx, ErrorText, Field, Input, Sheet, Textarea, useAction } from '../../components/ui.tsx';
import { useToast } from '../../components/toast.tsx';
import { matchRing, parentsText } from './olr.ts';

export type OlrDraft = Partial<OlrEntry> & { season: number };

export function OlrEntrySheet({ entry, open, onClose }: { entry: OlrDraft | null; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={entry?.id ? 'One-loft race entry' : 'Add to a one-loft race'}>
      {open && entry && <OlrForm key={entry.id ?? 'new'} entry={entry} onDone={onClose} />}
    </Sheet>
  );
}

const STOCKTAKE = ['In the loft', 'Lost', 'Died', 'Sold', 'Returned'];

function ringOf(b: Bird | undefined): string {
  if (!b || b.ring_number == null) return '';
  return [b.ring_country, b.ring_year ? String(b.ring_year).slice(2) : null, b.ring_code, b.ring_number].filter(Boolean).join(' ');
}

function OlrForm({ entry, onDone }: { entry: OlrDraft; onDone: () => void }) {
  const m = useModel();
  const store = useStore();
  const toast = useToast();
  const { busy, error, run } = useAction();
  const all = m.data.olr_entries ?? [];
  const linked = entry.bird_id ? m.bird.get(entry.bird_id) : undefined;

  const [season, setSeason] = useState(String(entry.season));
  const [race, setRace] = useState(entry.name ?? '');
  const [team, setTeam] = useState(entry.team ?? '');
  const [ring, setRing] = useState(linked ? ringOf(linked) : (entry.ring_text ?? ''));
  const [picked, setPicked] = useState<string | null>(entry.bird_id ?? null);
  const [name, setName] = useState(entry.bird_name ?? '');
  const [strain, setStrain] = useState(entry.strain ?? '');
  const [stocktake, setStocktake] = useState(entry.stocktake ?? '');
  const [notes, setNotes] = useState(entry.notes ?? '');

  const yr = Number(season) || entry.season;
  const matches = useMemo(() => matchRing(m, ring, yr), [m, ring, yr]);
  // The linked bird: the one picked (if it still matches what's typed), else the only match.
  const bird = (picked && matches.find((b) => b.id === picked)) || (matches.length === 1 ? matches[0] : undefined);
  const races = [...new Set(all.map((e) => e.name).filter((x): x is string => !!x))].sort();
  const teams = [...new Set(all.map((e) => e.team).filter((x): x is string => !!x))].sort();
  const parents = bird ? parentsText(m, bird) : null;
  const elsewhere = bird ? all.filter((e) => e.bird_id === bird.id && e.season === yr && e.id !== entry.id) : [];

  const save = () =>
    run(async () => {
      if (!/^\d{4}$/.test(season.trim())) throw new Error('Season must be a year, e.g. 2027.');
      const row: Partial<OlrEntry> = {
        season: Number(season),
        name: race.trim() || null,
        team: team.trim() || null,
        bird_id: bird?.id ?? null,
        ring_text: bird ? null : ring.trim() || null,
        bird_name: name.trim() || null,
        strain: strain.trim() || null,
        stocktake: stocktake.trim() || null,
        notes: notes.trim() || null,
      };
      if (entry.id) await store.update('olr_entries', entry.id, row);
      else await store.insert('olr_entries', [{ ...row, sort_order: Math.max(0, ...all.map((e) => e.sort_order)) + 1 }]);
      toast(entry.id ? 'Saved' : 'Added');
      onDone();
    });

  const remove = () => {
    if (!entry.id || !confirm('Delete this entry?')) return;
    void run(async () => {
      await store.remove('olr_entries', entry.id!);
      toast('Entry deleted');
      onDone();
    });
  };

  const clearSlot = () =>
    run(async () => {
      if (!entry.id) return;
      await store.update('olr_entries', entry.id, { bird_id: null, ring_text: null, bird_name: null, strain: null, stocktake: null, notes: null });
      toast('Bird removed — slot kept open');
      onDone();
    });

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <div className="grid grid-cols-[6rem_1fr] gap-2">
        <Field label="Season">
          <Input inputMode="numeric" value={season} onChange={(e) => setSeason(e.target.value)} />
        </Field>
        <Field label="Race / loft">
          <Input list="olr-races" value={race} onChange={(e) => setRace(e.target.value)} placeholder="e.g. Diaz Challenge" />
        </Field>
      </div>
      <datalist id="olr-races">{races.map((r) => <option key={r} value={r} />)}</datalist>
      <Field label="Team">
        <Input list="olr-teams" value={team} onChange={(e) => setTeam(e.target.value)} placeholder="e.g. Oudeluck - Wesley Phillips" />
      </Field>
      <datalist id="olr-teams">{teams.map((r) => <option key={r} value={r} />)}</datalist>

      <Field label="Ring" hint="e.g. 3942, or ZA 26 BORD 3942. Leave blank if not ringed or chosen yet.">
        <Input
          className="ringnum text-xl! font-bold"
          value={ring}
          onChange={(e) => {
            setRing(e.target.value);
            setPicked(null);
          }}
          aria-label="Ring"
        />
      </Field>
      {matches.length > 1 && !bird && (
        <div className="flex flex-wrap gap-2">
          <span className="w-full text-sm">More than one bird has that number — which one?</span>
          {matches.map((b) => (
            <button key={b.id} type="button" className="min-h-11 rounded-xl border border-slate-300 px-3 dark:border-slate-600" onClick={() => setPicked(b.id)}>
              {birdLabel(b)}
            </button>
          ))}
        </div>
      )}
      {ring.trim() && (
        <p className={cx('text-sm', bird ? 'text-emerald-800 dark:text-emerald-300' : 'text-slate-600 dark:text-slate-400')}>
          {bird ? `Linked to ${birdLabel(bird)}${parents ? ` · ${parents}` : ''}` : matches.length > 1 ? '' : 'Not in the loft book — kept as written.'}
        </p>
      )}
      {elsewhere.length > 0 && <p className="text-sm text-amber-800 dark:text-amber-300">Also entered at {elsewhere.map((e) => e.name ?? '?').join(', ')} this season.</p>}

      <Field label="Name at the race">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pouakai" />
      </Field>
      <Field label="Strain">
        <Input value={strain} onChange={(e) => setStrain(e.target.value)} placeholder={parents ?? 'e.g. Wingman x Money Penny'} />
      </Field>
      {parents && !strain && (
        <Button variant="secondary" className="min-h-10" onClick={() => setStrain(parents)}>
          Use loft book parents
        </Button>
      )}
      <Field label="Stocktake">
        <Input list="olr-stocktake" value={stocktake} onChange={(e) => setStocktake(e.target.value)} placeholder="e.g. In the loft" />
      </Field>
      <datalist id="olr-stocktake">{STOCKTAKE.map((r) => <option key={r} value={r} />)}</datalist>
      <Field label="Notes">
        <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>

      <ErrorText>{error}</ErrorText>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          Save
        </Button>
      </div>
      {entry.id && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" disabled={busy} onClick={() => void clearSlot()}>
            Empty the slot
          </Button>
          <Button variant="danger" disabled={busy} onClick={remove}>
            Delete
          </Button>
        </div>
      )}
    </form>
  );
}
