// Racing record of one bird, and the breeding record (youngsters' racing) of a bird or a pair.
// Shown on the bird and pair pages, with the same season / all-time choice as the Stats page.
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useModel } from '../../data/store.tsx';
import {
  birdSeasons,
  breederRankings,
  breederYoungsters,
  firstRacingSeason,
  pairRankings,
  pairYoungsters,
  progenyStats,
  type Clocking,
} from '../../data/racing.ts';
import type { Bird, Pairing } from '../../data/types.ts';
import { BirdName, Button, Card, Chip } from '../../components/ui.tsx';
import { OlrEntrySheet, type OlrDraft } from '../olr/OlrEntrySheet.tsx';
import { ALL_TIME, bredLabel, fmtDate, Metric, n0, pct, SeasonChips, StatusChip, useRacing } from './racingUi.tsx';

const mateName = (b: Bird | undefined) => b?.name ?? (b?.ring_number != null ? String(b.ring_number) : '?');
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

/** A bird's own races, per season. */
export function BirdRacingCard({ bird }: { bird: Bird }) {
  const m = useModel();
  const rc = useRacing();
  const recs = birdSeasons(m, rc, bird);
  const olr = rc.olr.get(bird.id) ?? [];
  if (!recs.length && !olr.length) {
    return (
      <section className="space-y-2">
        <h2 className="text-lg font-bold">Racing</h2>
        <p className="text-slate-600 dark:text-slate-400">{bird.ring_number == null ? 'No ring recorded, so no race results can be linked.' : 'No race results for this ring.'}</p>
        <OlrButton bird={bird} />
      </section>
    );
  }
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-bold">Racing</h2>
      {recs
        .slice()
        .reverse()
        .map((r) => (
          <Card key={r.season} className="space-y-2 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="flex-1 font-bold">{r.season} season</h3>
              <StatusChip status={r.status} />
            </div>
            {r.lastSeen && r.status !== 'finished' && <p className="text-sm">Last clocked at {r.lastSeen.name} ({fmtDate(r.lastSeen.race_date)}).</p>}
            {r.olr && <p className="text-sm">At a one-loft race{r.olr.name ? `: ${r.olr.name}` : ''}{r.olr.bird_name ? ` as ${r.olr.bird_name}` : ''}.</p>}
            {r.clockings.length > 0 && (
              <>
                <div className="grid grid-cols-4 gap-2">
                  <Metric label="Races" value={r.clockings.length} />
                  <Metric label="Prizes" value={r.prizes} tone={r.prizes ? 'ok' : undefined} />
                  <Metric label="Points" value={n0(r.points)} />
                  <Metric label="Best" value={r.best?.arrival.rank ?? '—'} />
                </div>
                <ClockingList clockings={r.clockings} />
              </>
            )}
          </Card>
        ))}
      <OlrButton bird={bird} />
    </section>
  );
}

function ClockingList({ clockings }: { clockings: Clocking[] }) {
  return (
    <ol className="divide-y divide-slate-200 text-sm dark:divide-slate-700">
      {clockings.map((c) => (
        <li key={c.race.id}>
          <Link to={`/races/${c.race.id}`} className="flex min-h-11 items-center gap-2 py-1">
            <span className="flex-1">
              <span className="font-semibold">{c.race.name}</span> <span className="text-slate-500">{fmtDate(c.race.race_date)}</span>
            </span>
            <span className="text-slate-600 dark:text-slate-400">top {Math.ceil(c.pct)}%</span>
            <span className="ringnum w-12 text-right text-lg font-bold">{c.arrival.rank}</span>
            {c.prize ? <Chip tone="ok">Prize</Chip> : <span className="w-12" />}
          </Link>
        </li>
      ))}
    </ol>
  );
}

function OlrButton({ bird }: { bird: Bird; open?: boolean; setOpen?: (o: boolean) => void }) {
  const m = useModel();
  const rc = useRacing();
  const [editing, setEditing] = useState<OlrDraft | null>(null);
  const first = firstRacingSeason(m, bird) ?? rc.latestSeason ?? new Date().getFullYear();
  const entries = (rc.olr.get(bird.id) ?? []).slice().sort((a, b) => b.season - a.season);
  return (
    <>
      {entries.map((e) => (
        <button
          key={e.id}
          type="button"
          onClick={() => setEditing(e)}
          className="flex min-h-12 w-full items-center gap-2 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-left dark:border-sky-800 dark:bg-sky-950"
        >
          <span className="flex-1">
            <span className="block font-semibold">
              One-loft race {e.season}
              {e.name ? ` · ${e.name}` : ''}
            </span>
            <span className="block text-sm text-slate-600 dark:text-slate-400">
              {[e.bird_name, e.team, e.stocktake].filter(Boolean).join(' · ')}
            </span>
          </span>
          <span className="text-sm font-semibold underline">Edit</span>
        </button>
      ))}
      <Button variant="secondary" className="w-full" onClick={() => setEditing({ season: first, bird_id: bird.id })}>
        Sent to a one-loft race…
      </Button>
      <OlrEntrySheet entry={editing} open={!!editing} onClose={() => setEditing(null)} />
    </>
  );
}

/** How a bird's youngsters (as a breeder) or a pair's youngsters raced. */
export function ProgenyCard({ bird, pairing }: { bird?: Bird; pairing?: Pairing }) {
  const m = useModel();
  const rc = useRacing();
  const [params, setParams] = useSearchParams();
  const all = useMemo(() => (bird ? breederYoungsters(m, bird) : pairing ? pairYoungsters(m, pairing) : []), [m, bird, pairing]);
  const seasons = useMemo(() => [...new Set(all.map((b) => firstRacingSeason(m, b)).filter((s): s is number => s != null && rc.seasons.has(s)))], [all, m, rc]);
  const asked = params.has('rs') ? Number(params.get('rs')) : ALL_TIME;
  const season = asked === ALL_TIME || seasons.includes(asked) ? asked : ALL_TIME;
  if (!all.length) return null;
  const s = season === ALL_TIME ? null : season;
  const kids = all.filter((b) => s == null || firstRacingSeason(m, b) === s);
  const st = progenyStats(m, rc, kids);

  // Where this sits among the others.
  let rankText: string | null = null;
  if (bird && (bird.sex === 'cock' || bird.sex === 'hen')) {
    const list = breederRankings(m, rc, bird.sex, s, 3);
    const i = list.findIndex((r) => r.bird.id === bird.id);
    if (i >= 0) rankText = `${ordinal(i + 1)} of ${list.length} ${bird.sex}s${s ? ` in ${s}` : ' all time'} for points per youngster`;
  } else if (pairing) {
    const list = pairRankings(m, rc, s, 2);
    const i = list.findIndex((r) => r.pairing.id === pairing.id);
    if (i >= 0) rankText = `${ordinal(i + 1)} of ${list.length} pairs${s ? ` in ${s}` : ' all time'} for points per youngster`;
  }

  return (
    <section className="space-y-2">
      <h2 className="text-lg font-bold">{bird ? 'As a breeder' : 'Youngsters’ racing'}</h2>
      {seasons.length > 1 && (
        <SeasonChips
          seasons={seasons}
          value={season}
          onChange={(v) => {
            const p = new URLSearchParams(params);
            p.set('rs', String(v));
            setParams(p, { replace: true });
          }}
        />
      )}
      {st.judged === 0 ? (
        <p className="text-slate-600 dark:text-slate-400">
          {kids.length} youngster{kids.length === 1 ? '' : 's'} bred{s ? ` for ${s}` : ''}; none have raced a season yet.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-4 gap-2">
            <Metric label="Pts/youngster" value={n0(st.pointsPer)} />
            <Metric label="Prizes" value={st.prizes} tone={st.prizes ? 'ok' : undefined} />
            <Metric label="Raced" value={`${st.clocked}/${st.judged}`} />
            <Metric label="Lasted" value={pct(st.lasted)} tone={(st.lasted ?? 0) < 0.15 ? 'warn' : undefined} />
          </div>
          {rankText && <p className="text-sm font-semibold">{rankText}</p>}
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {st.bred} bred · {st.judged} judged · {st.finished} finished their season
            {st.best && ` · best: ${st.best.c.arrival.rank} in ${st.best.c.race.name}`}
          </p>
        </>
      )}
      <ul className="divide-y divide-slate-200 rounded-2xl border border-slate-300 dark:divide-slate-700 dark:border-slate-700">
        {st.youngsters.map(({ bird: y, rec }) => (
          <li key={y.id}>
            <Link to={`/birds/${y.id}`} className="flex min-h-12 items-center gap-2 px-3 py-2">
              <span className="min-w-0 flex-1">
                <BirdName bird={y} />
                <span className="block text-sm text-slate-600 dark:text-slate-400">
                  {bird && `× ${mateName(m.bird.get((y.sire_id === bird.id ? y.dam_id : y.sire_id) ?? ''))} · `}
                  {bredLabel(m, y)}
                  {rec && rec.clockings.length > 0 && ` · ${rec.clockings.length} races, ${rec.prizes} prizes, ${n0(rec.points)} pts`}
                </span>
              </span>
              {rec && <StatusChip status={rec.status} />}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
