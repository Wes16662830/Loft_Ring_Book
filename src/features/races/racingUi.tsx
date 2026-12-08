import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useModel, useStore } from '../../data/store.tsx';
import { buildRacing, STATUS_LABEL, type Racing, type SeasonStatus } from '../../data/racing.ts';
import { pairingTitle, originOf, type Model } from '../../data/model.ts';
import type { Bird } from '../../data/types.ts';
import { Chip, cx } from '../../components/ui.tsx';

/** Racing view of the data, rebuilt whenever the data changes. */
export function useRacing(): Racing {
  const m = useModel();
  return useMemo(() => buildRacing(m), [m]);
}

const LAST_SYNC = 'loftbook.benzingSync';
const AUTO_EVERY_MS = 3 * 3600 * 1000;

export function lastSync(): number {
  try {
    return Number(localStorage.getItem(LAST_SYNC) ?? 0);
  } catch {
    return 0;
  }
}

/**
 * Pulls races from Benzing one request at a time (the server may only make ~50 outside calls per request).
 * `seasons`: which racing seasons to update. Only races not read yet, or recent ones, are re-read.
 */
export function useBenzingSync() {
  const store = useStore();
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  const run = useCallback(
    async (seasons: number[]) => {
      if (busy.current) return;
      busy.current = true;
      setRunning(true);
      setError(null);
      let read = 0;
      try {
        for (const y of seasons) {
          setProgress(`Checking ${y} races…`);
          const { races } = await store.backend.syncSeason(y);
          const todo = races.filter((r) => r.stale);
          for (const [i, r] of todo.entries()) {
            setProgress(`${y}: reading ${r.name} (${i + 1} of ${todo.length})…`);
            await store.backend.syncRace(r.id);
            read++;
          }
        }
        try {
          localStorage.setItem(LAST_SYNC, String(Date.now()));
        } catch {
          /* ignore */
        }
        await store.reload();
        setProgress(read ? `Up to date — ${read} race${read === 1 ? '' : 's'} read.` : 'Up to date.');
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
        setProgress(null);
        await store.reload();
      } finally {
        busy.current = false;
        setRunning(false);
      }
    },
    [store],
  );
  return { running, progress, error, run };
}

/** Seasons to sync automatically: this year, plus the two before when nothing has been pulled yet. */
export function defaultSyncSeasons(m: Model): number[] {
  const y = new Date().getFullYear();
  return (m.data.races ?? []).length ? [y] : [y - 2, y - 1, y];
}

/** Runs a sync on open when the last one is older than 3 hours. */
export function useAutoSync(sync: ReturnType<typeof useBenzingSync>) {
  const m = useModel();
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    if (Date.now() - lastSync() > AUTO_EVERY_MS) void sync.run(defaultSyncSeasons(m));
  }, [m, sync]);
}

// ---------------------------------------------------------------------------------------------

export const ALL_TIME = 0;

/** Season chips: All time + each season with races. */
export function SeasonChips({ seasons, value, onChange, allTime = true }: { seasons: number[]; value: number; onChange: (s: number) => void; allTime?: boolean }) {
  const opts = [...(allTime ? [ALL_TIME] : []), ...[...seasons].sort((a, b) => b - a)];
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Season">
      {opts.map((s) => (
        <button
          key={s}
          type="button"
          role="tab"
          aria-selected={value === s}
          onClick={() => onChange(s)}
          className={cx(
            'min-h-11 shrink-0 rounded-full border px-4 font-semibold',
            value === s ? 'border-slate-900 bg-slate-900 text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950' : 'border-slate-300 dark:border-slate-600',
          )}
        >
          {s === ALL_TIME ? 'All time' : s}
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, string][]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="grid rounded-xl bg-slate-100 p-1 dark:bg-slate-800" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} role="tablist">
      {tabs.map(([k, label]) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={value === k}
          onClick={() => onChange(k)}
          className={cx('min-h-11 rounded-lg px-1 text-sm font-semibold', value === k ? 'bg-white shadow-sm dark:bg-slate-950' : 'text-slate-600 dark:text-slate-300')}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

const STATUS_TONE: Record<SeasonStatus, 'ok' | 'warn' | 'info' | 'neutral'> = {
  finished: 'ok',
  racing: 'ok',
  kept: 'info',
  olr: 'info',
  missing: 'warn',
  lost: 'warn',
  'not-clocked': 'warn',
  'not-raced-yet': 'neutral',
};

export function StatusChip({ status }: { status: SeasonStatus }) {
  return <Chip tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Chip>;
}

export const pct = (x: number | null | undefined) => (x == null ? '—' : `${Math.round(x * 100)}%`);
export const n0 = (x: number | null | undefined) => (x == null ? '—' : Math.round(x).toString());

export function fmtDate(d: string): string {
  const [y, mo, da] = d.split('-').map(Number);
  return new Date(y, mo - 1, da).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });
}

export function kmRange(min: number | null, max: number | null): string | null {
  if (!min && !max) return null;
  if (!min || !max || Math.round(min) === Math.round(max)) return `${Math.round(max ?? min ?? 0)} km`;
  return `${Math.round(min)}–${Math.round(max)} km`;
}

/** "2025 · L8 R2" for a youngster bred here. */
export function bredLabel(m: Model, b: Bird): string | null {
  const o = originOf(m, b);
  if (!o) return null;
  return `${m.season.get(o.pairing.season_id)?.year} · ${pairingTitle(m, o.pairing)} R${o.clutch.round_no}`;
}

export function Metric({ label, value, tone }: { label: string; value: string | number; tone?: 'warn' | 'ok' }) {
  return (
    <div
      className={cx(
        'rounded-xl border p-2 text-center',
        tone === 'warn' ? 'border-amber-400 bg-amber-50 dark:border-amber-600 dark:bg-amber-950' : tone === 'ok' ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950' : 'border-slate-300 dark:border-slate-700',
      )}
    >
      <span className="ringnum block text-2xl font-bold leading-none">{value}</span>
      <span className="mt-1 block text-xs text-slate-600 dark:text-slate-400">{label}</span>
    </div>
  );
}

export function RingOrBird({ bird, ring }: { bird: Bird | null | undefined; ring: string }) {
  if (!bird) return <span className="ringnum text-lg text-slate-500">{ring}</span>;
  return (
    <Link to={`/birds/${bird.id}`} className="underline decoration-slate-400 underline-offset-4">
      {bird.ring_number != null && <span className="ringnum mr-1 text-lg font-bold">{bird.ring_number}</span>}
      {bird.name && <span>{bird.name}</span>}
    </Link>
  );
}
