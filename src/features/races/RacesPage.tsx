import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useModel, useStore } from '../../data/store.tsx';
import { PRIZE_SHARE, raceSummary, seasonRecord } from '../../data/racing.ts';
import type { Race } from '../../data/types.ts';
import { Button, Card, Chip, Empty, ErrorText, PageHeader } from '../../components/ui.tsx';
import { ChevronIcon } from '../../components/icons.tsx';
import { bredLabel, defaultSyncSeasons, fmtDate, kmRange, lastSync, Metric, RingOrBird, SeasonChips, useAutoSync, useBenzingSync, useRacing } from './racingUi.tsx';

export function RacesPage() {
  const m = useModel();
  const rc = useRacing();
  const sync = useBenzingSync();
  useAutoSync(sync);
  const [params, setParams] = useSearchParams();
  const seasons = useMemo(() => [...new Set((m.data.races ?? []).map((r) => r.season))].sort((a, b) => b - a), [m]);
  const season = Number(params.get('season')) || seasons[0] || new Date().getFullYear();
  const races = (m.data.races ?? []).filter((r) => r.season === season).sort((a, b) => b.race_date.localeCompare(a.race_date));
  const clubRaces = races.filter((r) => r.kind === 'race');
  const tosses = races.filter((r) => r.kind === 'training');
  const flown = rc.seasons.get(season) ?? [];

  // Season summary for this loft.
  const raced = [...rc.byBird.entries()].filter(([, cl]) => cl.some((c) => c.race.season === season));
  const unknownRaced = [...rc.unknown.values()].filter((cl) => cl.some((c) => c.race.season === season)).length;
  const lost = raced.filter(([id]) => seasonRecord(rc, m.bird.get(id)!, season).status === 'lost').length;
  const prizes = flown.reduce((a, r) => a + raceSummary(rc, r).prizes, 0);
  const unknown = [...rc.unknown.entries()].filter(([, cl]) => cl.some((c) => c.race.season === season)).sort((a, b) => b[1].length - a[1].length);
  const [showUnknown, setShowUnknown] = useState(false);
  const last = lastSync();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Races"
        action={
          <Button variant="secondary" disabled={sync.running} onClick={() => void sync.run(seasons.length ? [...new Set([season, new Date().getFullYear()])] : defaultSyncSeasons(m))}>
            {sync.running ? 'Updating…' : 'Update'}
          </Button>
        }
      />
      <p className="text-sm text-slate-600 dark:text-slate-400" aria-live="polite">
        {sync.progress ?? (last ? `From Benzing Live · updated ${new Date(last).toLocaleString('en-ZA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : 'From Benzing Live (QRPC)')}
      </p>
      <ErrorText>{sync.error && `Couldn't update from Benzing: ${sync.error}`}</ErrorText>
      <Link to="/olr" className="flex min-h-12 items-center gap-2 rounded-2xl border border-slate-300 px-3 font-semibold dark:border-slate-700">
        <span className="flex-1">One-loft races</span>
        <span className="text-sm font-normal text-slate-600 dark:text-slate-400">{(m.data.olr_entries ?? []).filter((e) => e.bird_id || e.bird_name).length} birds</span>
        <ChevronIcon size={18} />
      </Link>

      {seasons.length === 0 ? (
        <Empty>{sync.running ? 'Pulling your races from Benzing…' : 'No races yet. Tap Update to pull them from Benzing.'}</Empty>
      ) : (
        <>
          <SeasonChips seasons={seasons} value={season} onChange={(s) => setParams({ season: String(s) }, { replace: true })} allTime={false} />
          <div className="grid grid-cols-4 gap-2">
            <Metric label="Races" value={flown.length} />
            <Metric label="Birds raced" value={raced.length + unknownRaced} />
            <Metric label="Prizes" value={prizes} tone={prizes ? 'ok' : undefined} />
            <Metric label="Lost" value={lost} tone={lost ? 'warn' : undefined} />
          </div>
          {unknownRaced > 0 && (
            <p className="text-sm text-slate-600 dark:text-slate-400">“Lost” counts only birds in the loft book; {unknownRaced} raced birds aren’t in it yet.</p>
          )}

          <ul className="space-y-2">
            {clubRaces.map((r) => (
              <RaceRow key={r.id} race={r} />
            ))}
          </ul>

          {tosses.length > 0 && (
            <details className="rounded-2xl border border-slate-300 p-3 dark:border-slate-700">
              <summary className="min-h-10 cursor-pointer font-semibold">Training tosses ({tosses.length})</summary>
              <ul className="mt-2 space-y-2">
                {tosses.map((r) => (
                  <RaceRow key={r.id} race={r} />
                ))}
              </ul>
            </details>
          )}

          {unknown.length > 0 && (
            <Card>
              <button type="button" className="flex min-h-11 w-full items-center text-left font-semibold" onClick={() => setShowUnknown(!showUnknown)} aria-expanded={showUnknown}>
                <span className="flex-1">{unknown.length} raced rings aren’t in the loft book</span>
                <ChevronIcon size={18} className={showUnknown ? 'rotate-90' : ''} />
              </button>
              <p className="text-sm text-slate-600 dark:text-slate-400">They link up by themselves once the bird is added with the same ring (country, year, letters, number).</p>
              {showUnknown && (
                <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                  {unknown.map(([ring, cl]) => (
                    <li key={ring} className="flex justify-between">
                      <span className="ringnum text-lg">{ring}</span>
                      <span className="text-sm text-slate-600 dark:text-slate-400">{cl.filter((c) => c.race.season === season).length}×</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </>
      )}
    </div>
  );
}

function RaceRow({ race }: { race: Race }) {
  const rc = useRacing();
  const s = raceSummary(rc, race);
  const km = kmRange(race.min_distance_km, race.max_distance_km);
  const flown = !!race.arrivals_total;
  return (
    <li>
      <Link to={`/races/${race.id}`} className="flex items-center gap-3 rounded-2xl border border-slate-300 p-3 active:bg-slate-100 dark:border-slate-700 dark:active:bg-slate-800">
        <span className="flex-1">
          <span className="block font-bold">{race.name}</span>
          <span className="block text-sm text-slate-600 dark:text-slate-400">
            {fmtDate(race.race_date)}
            {km && ` · ${km}`}
            {flown && race.birds_basketed ? ` · ${race.birds_basketed} birds` : ''}
          </span>
          {flown ? (
            <span className="mt-1 flex flex-wrap gap-1">
              <Chip>{s.sent != null ? `${s.clocked} of ${s.sent} home` : `${s.clocked} clocked`}</Chip>
              {s.prizes > 0 && <Chip tone="ok">{s.prizes} prize{s.prizes > 1 ? 's' : ''}</Chip>}
              {s.first && <Chip tone={s.first.rank <= 3 ? 'ok' : 'neutral'}>Best {s.first.rank}</Chip>}
            </span>
          ) : (
            <span className="mt-1 block text-sm text-slate-500">{race.race_date > new Date().toISOString().slice(0, 10) ? 'Not flown yet' : 'No clockings'}</span>
          )}
        </span>
        <ChevronIcon size={18} className="text-slate-400" />
      </Link>
    </li>
  );
}

export function RaceDetailPage() {
  const { id } = useParams();
  const m = useModel();
  const store = useStore();
  const rc = useRacing();
  const race = rc.race.get(Number(id));
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const today = new Date().toISOString().slice(0, 10);
  const live = !!race && (race.race_date === today || race.race_date === new Date(Date.now() - 86400000).toISOString().slice(0, 10));

  const refresh = async () => {
    if (!race) return;
    setRefreshing(true);
    setErr(null);
    try {
      await store.backend.syncRace(race.id);
      await store.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setRefreshing(false);
    }
  };

  // Live board: on race day, re-read every minute while the page is open.
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, 60000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, race?.id]);

  if (!race) return <Empty>Race not found.</Empty>;
  const s = raceSummary(rc, race);
  const arrivals = rc.arrivalsOf.get(race.id) ?? [];
  const field = race.birds_basketed || race.arrivals_total || 0;
  const prizeLine = Math.ceil(field * PRIZE_SHARE);
  const birdOf = (a: (typeof arrivals)[number]) =>
    m.data.birds.find(
      (b) => b.ring_number === a.ring_number && b.ring_year === a.ring_year && (b.ring_code ?? '').toUpperCase() === (a.ring_code ?? '') && (b.ring_country ?? '').toUpperCase() === (a.ring_country ?? ''),
    );
  const km = kmRange(race.min_distance_km, race.max_distance_km);

  return (
    <div className="space-y-4">
      <PageHeader
        back
        title={race.name}
        action={
          <Button variant="secondary" disabled={refreshing} onClick={() => void refresh()}>
            {refreshing ? '…' : 'Refresh'}
          </Button>
        }
      />
      <p className="text-slate-700 dark:text-slate-300">
        {race.kind === 'training' ? 'Training toss · ' : ''}
        {fmtDate(race.race_date)} {race.season}
        {race.liberation_time && ` · liberated ${race.liberation_time.slice(0, 5)}`}
        {km && ` · ${km}`}
        {field ? ` · ${field} birds, ${race.fanciers ?? '?'} lofts` : ''}
      </p>
      {live && <Chip tone="info">Race day — refreshes every minute while open</Chip>}
      <ErrorText>{err}</ErrorText>
      <div className="grid grid-cols-4 gap-2">
        <Metric label="Sent" value={s.sent ?? '—'} />
        <Metric label="Home" value={s.clocked} />
        <Metric label={`Prizes (top ${prizeLine})`} value={s.prizes} tone={s.prizes ? 'ok' : undefined} />
        <Metric label="Best" value={s.first?.rank ?? '—'} />
      </div>
      {race.winner_speed ? <p className="text-sm text-slate-600 dark:text-slate-400">Winning speed {race.winner_speed.toFixed(0)} m/min.</p> : null}

      {arrivals.length === 0 ? (
        <Empty>{race.arrivals_total ? 'None of your birds were clocked.' : 'No clockings yet.'}</Empty>
      ) : (
        <ol className="divide-y divide-slate-200 rounded-2xl border border-slate-300 dark:divide-slate-700 dark:border-slate-700">
          {arrivals.map((a) => {
            const b = birdOf(a);
            const bred = b ? bredLabel(m, b) : null;
            const prize = field > 0 && a.rank <= prizeLine;
            const rec = b ? seasonRecord(rc, b, race.season) : null;
            return (
              <li key={a.ring} className="flex items-start gap-3 px-3 py-2">
                <span className="w-7 shrink-0 pt-1 text-right text-sm text-slate-500" title="Order home for this loft">{a.loft_order}</span>
                <span className="min-w-0 flex-1">
                  <RingOrBird bird={b} ring={a.ring} />
                  <span className="block text-sm text-slate-600 dark:text-slate-400">
                    {bred ?? (b ? 'Not bred here' : 'Not in the loft book')}
                    {a.arrival_time && ` · ${a.arrival_day && a.arrival_day > 1 ? `day ${a.arrival_day} ` : ''}${a.arrival_time}`}
                    {` · ${a.speed.toFixed(0)} m/min`}
                    {rec && rec.clockings.length > 1 && ` · ${rec.clockings.length} races this season`}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="ringnum block text-xl font-bold">{a.rank}</span>
                  {prize ? <Chip tone="ok">Prize</Chip> : field ? <span className="text-xs text-slate-500">top {Math.ceil((a.rank / field) * 100)}%</span> : null}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
