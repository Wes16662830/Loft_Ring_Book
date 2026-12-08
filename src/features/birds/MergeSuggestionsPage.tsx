import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useModel, useStore } from '../../data/store.tsx';
import { birdLabel, originOf, pairingsOfBird, pairingTitle } from '../../data/model.ts';
import { mergeSuggestions, type MergeSuggestion } from '../../data/mergeSuggestions.ts';
import type { Bird } from '../../data/types.ts';
import { BirdName, Button, Card, Chip, Empty, ErrorText, PageHeader, useAction } from '../../components/ui.tsx';
import { useToast } from '../../components/toast.tsx';

const DISMISSED_KEY = 'loftbook.dismissedMerges';

function loadDismissed(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/** Number of open suggestions, for the home screen. */
export function useMergeSuggestionCount(): number {
  const m = useModel();
  return useMemo(() => mergeSuggestions(m, loadDismissed()).length, [m]);
}

export function MergeSuggestionsPage() {
  const m = useModel();
  const [dismissed, setDismissed] = useState(loadDismissed);
  const list = useMemo(() => mergeSuggestions(m, dismissed), [m, dismissed]);

  const dismiss = (key: string) => {
    const next = new Set(dismissed).add(key);
    setDismissed(next);
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify([...next]));
    } catch {
      /* ignore */
    }
  };
  const restore = () => {
    setDismissed(new Set());
    try {
      localStorage.removeItem(DISMISSED_KEY);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader back title="Same bird?" />
      <p className="text-slate-700 dark:text-slate-300">
        Records that look like the same bird entered twice — for example a breeder entered by name and the youngster ring it was bred with.
        Merging joins them: pairs, offspring and comments all move to one record. Check each before you merge.
      </p>
      {list.length === 0 && <Empty>Nothing to check.</Empty>}
      {list.map((s) => (
        <SuggestionCard key={s.key} s={s} onDismiss={() => dismiss(s.key)} />
      ))}
      {dismissed.size > 0 && (
        <button type="button" onClick={restore} className="min-h-12 w-full text-slate-600 underline underline-offset-4 dark:text-slate-400">
          Show the {dismissed.size} marked “not the same” again
        </button>
      )}
    </div>
  );
}

function SuggestionCard({ s, onDismiss }: { s: MergeSuggestion; onDismiss: () => void }) {
  const store = useStore();
  const toast = useToast();
  const { busy, error, run } = useAction();
  const [swap, setSwap] = useState(false);
  const keep = swap ? s.drop : s.keep;
  const drop = swap ? s.keep : s.drop;
  const tone = s.confidence === 'strong' ? 'ok' : s.confidence === 'likely' ? 'info' : 'neutral';
  const label = { strong: 'Strong match', likely: 'Likely', possible: 'Possible' }[s.confidence];

  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-2">
        <Chip tone={tone}>{label}</Chip>
        <span className="text-sm text-slate-600 dark:text-slate-400">{s.kind === 'ring' ? 'Ring in the name' : 'Spelling'}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Side bird={s.kind === 'ring' ? s.keep : keep} title={s.kind === 'ring' ? 'Youngster' : 'Keep'} />
        <Side bird={s.kind === 'ring' ? s.drop : drop} title={s.kind === 'ring' ? 'Breeder' : 'Merge in'} />
      </div>
      <p className="text-sm">{s.reason}</p>
      {s.kind === 'ring' && <p className="text-sm text-slate-600 dark:text-slate-400">Result: one bird, ring {s.keep.ring_number}, named “{s.drop.name}”, with both histories.</p>}
      <ErrorText>{error}</ErrorText>
      <div className="grid grid-cols-2 gap-2">
        <Button
          disabled={busy}
          onClick={() =>
            run(async () => {
              await store.mergeBirds(keep.id, drop.id);
              toast(`Merged: ${drop.name}`);
            })
          }
        >
          Merge
        </Button>
        <Button variant="secondary" disabled={busy} onClick={onDismiss}>
          Not the same
        </Button>
      </div>
      {s.kind === 'name' && (
        <button type="button" onClick={() => setSwap(!swap)} className="min-h-11 text-sm text-slate-600 underline underline-offset-4 dark:text-slate-400">
          Keep the name “{drop.name}” instead
        </button>
      )}
    </Card>
  );
}

function Side({ bird, title }: { bird: Bird; title: string }) {
  const m = useModel();
  const o = originOf(m, bird);
  const pairs = pairingsOfBird(m, bird.id);
  return (
    <Link to={`/birds/${bird.id}`} className="block rounded-xl border border-slate-300 p-2 active:bg-slate-100 dark:border-slate-700 dark:active:bg-slate-800">
      <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</span>
      <span className="block font-semibold leading-snug">
        <BirdName bird={bird} />
      </span>
      {o && (
        <span className="block text-sm text-slate-600 dark:text-slate-400">
          {m.season.get(o.pairing.season_id)?.year} {pairingTitle(m, o.pairing)} R{o.clutch.round_no}
        </span>
      )}
      <span className="block text-sm text-slate-600 dark:text-slate-400">
        {pairs.length
          ? pairs.map((p) => `${m.season.get(p.season_id)?.year} P${p.pairing_no} × ${birdLabel(m.bird.get(p.cock_id === bird.id ? p.hen_id : p.cock_id))}`).join('; ')
          : 'Not in any pair'}
      </span>
    </Link>
  );
}
