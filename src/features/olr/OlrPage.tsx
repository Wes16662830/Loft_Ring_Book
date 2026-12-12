// One-loft races: every bird (and open slot) sent to one-loft races, per season, by race and team.
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useModel } from '../../data/store.tsx';
import type { OlrEntry } from '../../data/types.ts';
import { Button, Chip, cx, Empty, Input, PageHeader } from '../../components/ui.tsx';
import { ALL_TIME, Metric, pct, SeasonChips, Tabs } from '../races/racingUi.tsx';
import { OlrEntrySheet, type OlrDraft } from './OlrEntrySheet.tsx';
import { groupEntries, isSlot, outcome, raceSummaries, searchText, summaryText, survival, type SurvivalBy } from './olr.ts';

export function OlrPage() {
  const m = useModel();
  const [params, setParams] = useSearchParams();
  const entries = m.data.olr_entries ?? [];
  const seasons = useMemo(() => [...new Set(entries.map((e) => e.season))].sort((a, b) => b - a), [entries]);
  const v = params.get('v');
  const view = v === 'survival' || v === 'summary' ? v : 'entries';
  const asked = params.has('season') ? Number(params.get('season')) : null;
  // Survival defaults to the latest season with a stocktake; All time (0) only on Survival.
  const withStock = seasons.filter((y) => entries.some((e) => e.season === y && outcome(e)));
  const season = asked != null && (asked !== ALL_TIME || view === 'survival') ? asked : (view === 'survival' ? withStock[0] : undefined) ?? seasons[0] ?? new Date().getFullYear() + 1;
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    p.set(k, v);
    setParams(p, { replace: true });
  };
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<OlrDraft | null>(null);

  const ofSeason = entries.filter((e) => e.season === season);
  const needle = q.trim().toLowerCase();
  const shown = needle ? ofSeason.filter((e) => searchText(m, e).includes(needle)) : ofSeason;
  const groups = groupEntries(shown);
  const slots = ofSeason.filter(isSlot).length;
  const linked = ofSeason.filter((e) => e.bird_id).length;
  const toRing = ofSeason.filter((e) => !isSlot(e) && !e.bird_id).length;

  return (
    <div className="space-y-4">
      <PageHeader back title="One-loft races" action={<Button onClick={() => setEditing({ season })}>+ Add</Button>} />
      {seasons.length > 0 && (
        <Tabs<'entries' | 'summary' | 'survival'>
          tabs={[
            ['entries', 'Entries'],
            ['summary', 'Summary'],
            ['survival', 'Survival'],
          ]}
          value={view}
          onChange={(v) => set('v', v)}
        />
      )}
      {seasons.length > 0 && <SeasonChips seasons={seasons} value={season} onChange={(s) => set('season', String(s))} allTime={view === 'survival'} />}
      {view === 'survival' ? (
        <SurvivalView entries={season === ALL_TIME ? entries : ofSeason} season={season} />
      ) : ofSeason.length === 0 ? (
        <Empty>No one-loft race entries for {season}. Tap + Add.</Empty>
      ) : view === 'summary' ? (
        <SummaryView entries={ofSeason} season={season} onOpen={setEditing} />
      ) : (
        <>
          <div className="grid grid-cols-4 gap-2">
            <Metric label="Races" value={new Set(ofSeason.map((e) => e.name)).size} />
            <Metric label="Birds linked" value={linked} tone="ok" />
            <Metric label="No ring yet" value={toRing} tone={toRing ? 'warn' : undefined} />
            <Metric label="Open slots" value={slots} tone={slots ? 'warn' : undefined} />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Linked birds aren’t counted as lost in the {season} club races. Tap any row to edit it, fill it or delete it.
          </p>
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ring, name, strain, team…" aria-label="Search one-loft entries" />
          {groups.length === 0 && <Empty>Nothing matches “{q}”.</Empty>}
          {groups.map((g) => (
            <section key={g.race} className="space-y-2">
              <h2 className="flex items-baseline gap-2 text-lg font-bold">
                <span className="flex-1">{g.race}</span>
                <span className="text-sm font-normal text-slate-600 dark:text-slate-400">
                  {g.entries.filter((e) => !isSlot(e)).length} birds{g.entries.some(isSlot) ? ` · ${g.entries.filter(isSlot).length} open` : ''}
                </span>
              </h2>
              {g.teams.map((t) => (
                <div key={t.team} className="overflow-hidden rounded-2xl border border-slate-300 dark:border-slate-700">
                  {t.team && <p className="bg-slate-100 px-3 py-2 text-sm font-semibold dark:bg-slate-800">{t.team}</p>}
                  <ul className="divide-y divide-slate-200 dark:divide-slate-700">
                    {t.entries.map((e) => (
                      <EntryRow key={e.id} e={e} onOpen={() => setEditing(e)} />
                    ))}
                  </ul>
                  {!needle && (
                    <button
                      type="button"
                      className="min-h-11 w-full border-t border-slate-200 text-sm font-semibold text-slate-700 underline underline-offset-4 dark:border-slate-700 dark:text-slate-300"
                      onClick={() => setEditing({ season, name: g.race === 'No race given' ? null : g.race, team: t.team || null })}
                    >
                      + Add to {t.team || g.race}
                    </button>
                  )}
                </div>
              ))}
            </section>
          ))}
        </>
      )}
      <OlrEntrySheet entry={editing} open={!!editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function EntryRow({ e, onOpen }: { e: OlrEntry; onOpen: () => void }) {
  const m = useModel();
  const b = e.bird_id ? m.bird.get(e.bird_id) : undefined;
  if (isSlot(e)) {
    return (
      <li>
        <button type="button" onClick={onOpen} className="flex min-h-12 w-full items-center px-3 text-left text-slate-500 italic active:bg-slate-100 dark:active:bg-slate-800">
          Open slot — tap to fill
          {e.notes && <span className="ml-2 not-italic text-slate-700 dark:text-slate-300">· {e.notes}</span>}
        </button>
      </li>
    );
  }
  return (
    <li className="flex items-center gap-2 active:bg-slate-100 dark:active:bg-slate-800">
      <button type="button" onClick={onOpen} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left">
        <span className={cx('ringnum w-14 shrink-0 text-xl font-bold', !b && 'text-base font-normal text-slate-500')}>
          {b?.ring_number ?? (e.ring_text ? e.ring_text : '—')}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{e.bird_name ?? (b?.name || <span className="font-normal text-slate-500">No name</span>)}</span>
          {e.strain && <span className="block truncate text-sm text-slate-600 dark:text-slate-400">{e.strain}</span>}
          {!b && e.ring_text && /^\d{4}$/.test(e.ring_text) && <span className="block text-xs text-slate-500">{e.ring_text} ring — not chosen yet</span>}
        </span>
        {e.stocktake && <Chip tone={/lost|died|dead/i.test(e.stocktake) ? 'warn' : 'neutral'}>{e.stocktake}</Chip>}
      </button>
      {b && (
        <Link to={`/birds/${b.id}`} className="flex min-h-14 items-center px-3 text-sm font-semibold underline underline-offset-4" aria-label={`Open bird ${b.ring_number}`}>
          Bird
        </Link>
      )}
    </li>
  );
}

function SurvivalView({ entries, season }: { entries: OlrEntry[]; season: number }) {
  const m = useModel();
  const [by, setBy] = useState<SurvivalBy>('pair');
  const known = entries.filter((e) => outcome(e));
  const inLoft = known.filter((e) => outcome(e) === 'in').length;
  const rows = survival(m, entries, by);
  if (!known.length) {
    return <Empty>No stocktake recorded {season ? `for ${season}` : 'yet'}. Fill in Stocktake on the entries (In the loft / Lost) to see survival.</Empty>;
  }
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <Metric label="Still in" value={inLoft} tone="ok" />
        <Metric label="Lost" value={known.length - inLoft} tone={known.length - inLoft ? 'warn' : undefined} />
        <Metric label="Survival" value={pct(inLoft / known.length)} />
      </div>
      <Tabs<SurvivalBy>
        tabs={[
          ['pair', 'Pairs'],
          ['cock', 'Cocks'],
          ['hen', 'Hens'],
          ['race', 'Races'],
          ['team', 'Teams'],
        ]}
        value={by}
        onChange={setBy}
      />
      <p className="text-sm text-slate-600 dark:text-slate-400">
        {by === 'pair' || by === 'cock' || by === 'hen' ? 'By the parents in the loft book (not the strain typed on the entry). ' : ''}
        Small numbers — one bird more or less swings these a lot. Treat 1–2 birds as a hint, not a verdict.
      </p>
      <ol className="divide-y divide-slate-200 rounded-2xl border border-slate-300 dark:divide-slate-700 dark:border-slate-700">
        {rows.map((r) => {
          const n = r.inLoft + r.lost;
          const rate = n ? r.inLoft / n : null;
          const body = (
            <span className="flex items-start gap-3 px-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{r.label}</span>
                <span className="block text-sm text-slate-600 dark:text-slate-400">{r.names.join(', ')}</span>
                {n > 0 && (
                  <span className="mt-1 block h-2 overflow-hidden rounded-full bg-amber-200 dark:bg-amber-900" aria-hidden>
                    <span className="block h-full bg-emerald-600" style={{ width: `${(rate ?? 0) * 100}%` }} />
                  </span>
                )}
              </span>
              <span className="shrink-0 text-right">
                <span className="ringnum block text-xl font-bold">{n ? `${r.inLoft}/${n}` : '—'}</span>
                <span className="text-xs text-slate-500">{n ? 'still in' : 'not known'}{r.unknown && n ? ` · ${r.unknown} ?` : ''}</span>
              </span>
            </span>
          );
          return <li key={r.key}>{r.to ? <Link to={r.to} className="block active:bg-slate-100 dark:active:bg-slate-800">{body}</Link> : body}</li>;
        })}
      </ol>
    </div>
  );
}

function SummaryView({ entries, season, onOpen }: { entries: OlrEntry[]; season: number; onOpen: (e: OlrEntry) => void }) {
  const m = useModel();
  const races = raceSummaries(m, entries);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summaryText(season, races));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <p className="flex-1 text-sm text-slate-600 dark:text-slate-400">
          {races.reduce((n, r) => n + r.birds.length, 0)} birds at {races.length} one-loft races. Parents from the loft book; <span className="italic">italic</span> = as typed on the entry.
        </p>
        <Button onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
      </div>
      {races.map((r) => (
        <section key={r.race} className="overflow-hidden rounded-2xl border border-slate-300 dark:border-slate-700">
          <h2 className="flex items-baseline gap-2 bg-slate-100 px-3 py-2 dark:bg-slate-800">
            <span className="flex-1 text-lg font-bold">{r.race}</span>
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {r.birds.length} birds{r.slots ? ` · ${r.slots} open` : ''}
            </span>
          </h2>
          {r.birds.length === 0 ? (
            <p className="px-3 py-3 text-sm text-slate-500">No birds chosen yet.</p>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-slate-700">
              {r.birds.map((b) => (
                <li key={b.entry.id}>
                  <button type="button" onClick={() => onOpen(b.entry)} className="flex min-h-12 w-full items-start gap-3 px-3 py-2 text-left active:bg-slate-100 dark:active:bg-slate-800">
                    <span className="ringnum w-20 shrink-0 font-bold">{b.ring}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{b.name ?? <span className="font-normal text-slate-500">No name</span>}</span>
                      <span className={cx('block text-sm text-slate-600 dark:text-slate-400', !b.fromBook && 'italic')}>{b.parents ?? 'Parents not known'}</span>
                    </span>
                    {b.entry.stocktake && <Chip tone={outcome(b.entry) === 'lost' ? 'warn' : 'neutral'}>{b.entry.stocktake}</Chip>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
