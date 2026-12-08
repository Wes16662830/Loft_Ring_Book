import { useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useModel } from '../../data/store.tsx';
import { birdLabel, pairingTitle } from '../../data/model.ts';
import { breederRankings, cullReview, pairRankings, racerRankings, type ProgenyStats } from '../../data/racing.ts';
import { BirdName, Card, Chip, Empty } from '../../components/ui.tsx';
import { ChevronIcon } from '../../components/icons.tsx';
import { ALL_TIME, n0, pct, RingOrBird, SeasonChips, StatusChip, Tabs, useRacing } from '../races/racingUi.tsx';

type View = 'pairs' | 'cocks' | 'hens' | 'racers' | 'review';

/** Racing tab of the Stats page. Season = racing season; youngsters are judged in the season after they were bred. */
export function RacingStats() {
  const m = useModel();
  const rc = useRacing();
  const [params, setParams] = useSearchParams();
  const seasons = useMemo(() => [...rc.seasons.keys()], [rc]);
  const season = params.has('rs') ? Number(params.get('rs')) : (rc.latestSeason ?? ALL_TIME);
  const view = (params.get('v') as View) || 'pairs';
  const set = (k: string, v: string) => {
    const p = new URLSearchParams(params);
    p.set(k, v);
    setParams(p, { replace: true });
  };
  const s = season === ALL_TIME ? null : season;

  if (!seasons.length) {
    return <Empty>No race results yet. Open the Races tab to pull them from Benzing.</Empty>;
  }

  const scope =
    s == null ? 'All seasons' : view === 'racers' ? `Birds that raced in ${s}` : `Youngsters bred in ${s - 1}, raced in ${s}`;

  let body;
  if (view === 'pairs') {
    const rows = pairRankings(m, rc, s, 2);
    body = rows.length ? (
      <List
        items={rows}
        render={(r, i) => (
          <Link to={`/pairings/${r.pairing.id}`} className="block">
            <Row
              rank={i + 1}
              title={
                <>
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    {m.season.get(r.pairing.season_id)?.year} · P{r.pairing.pairing_no} · {pairingTitle(m, r.pairing)}
                  </span>
                  <span className="block font-semibold leading-snug">
                    <BirdName bird={m.bird.get(r.pairing.cock_id)} /> × <BirdName bird={m.bird.get(r.pairing.hen_id)} />
                  </span>
                </>
              }
              stats={r.stats}
            />
          </Link>
        )}
      />
    ) : (
      <Empty>No pairs with at least 2 youngsters raced {s ? `in ${s}` : ''}.</Empty>
    );
  } else if (view === 'cocks' || view === 'hens') {
    const rows = breederRankings(m, rc, view === 'cocks' ? 'cock' : 'hen', s, 3);
    body = rows.length ? (
      <List
        items={rows}
        render={(r, i) => (
          <Link to={`/birds/${r.bird.id}?rs=${season}`} className="block">
            <Row
              rank={i + 1}
              title={
                <>
                  <span className="block font-semibold leading-snug">{birdLabel(r.bird)}</span>
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    {r.mates} mate{r.mates === 1 ? '' : 's'}
                    {r.stats.best && ` · best youngster ${r.stats.best.c.arrival.rank} in ${r.stats.best.c.race.name}`}
                  </span>
                </>
              }
              stats={r.stats}
            />
          </Link>
        )}
      />
    ) : (
      <Empty>No {view} with at least 3 youngsters raced {s ? `in ${s}` : ''}.</Empty>
    );
  } else if (view === 'racers') {
    const rows = racerRankings(m, rc, s);
    body = rows.length ? (
      <List
        items={rows}
        render={(r, i) => (
          <div className="flex items-start gap-3 px-3 py-2">
            <span className="w-6 pt-1 text-right text-sm text-slate-500">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <RingOrBird bird={r.bird} ring={r.ring} />
              <span className="block text-sm text-slate-600 dark:text-slate-400">
                {r.races} race{r.races === 1 ? '' : 's'} · {r.prizes} prize{r.prizes === 1 ? '' : 's'} · beat {n0(r.avgScore)}% on average · best {r.best.arrival.rank} ({r.best.race.name})
                {s == null && r.seasons.length > 1 && ` · ${r.seasons.join(', ')}`}
              </span>
              {r.status && (
                <span className="mt-1 block">
                  <StatusChip status={r.status} />
                </span>
              )}
            </span>
            <span className="text-right">
              <span className="ringnum block text-xl font-bold">{n0(r.points)}</span>
              <span className="text-xs text-slate-500">points</span>
            </span>
          </div>
        )}
      />
    ) : (
      <Empty>No birds raced {s ? `in ${s}` : ''}.</Empty>
    );
  } else {
    const items = cullReview(m, rc, s);
    body = items.length ? (
      <ul className="space-y-2">
        {items.map((c) => (
          <li key={c.kind + c.bird.id}>
            <Link to={`/birds/${c.bird.id}?rs=${season}`} className="block rounded-2xl border border-amber-400 bg-amber-50 p-3 dark:border-amber-600 dark:bg-amber-950">
              <span className="flex items-center gap-2">
                <Chip tone="warn">{c.kind === 'breeder' ? `Breeder · ${c.bird.sex}` : 'Racer'}</Chip>
                <span className="flex-1 font-semibold">{birdLabel(c.bird)}</span>
                <ChevronIcon size={18} />
              </span>
              <ul className="mt-1 list-disc pl-5 text-sm">
                {c.reasons.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Link>
          </li>
        ))}
      </ul>
    ) : (
      <Empty>Nothing stands out {s ? `for ${s}` : ''}.</Empty>
    );
  }

  return (
    <div className="space-y-3">
      <SeasonChips seasons={seasons} value={season} onChange={(v) => set('rs', String(v))} />
      <Tabs<View>
        tabs={[
          ['pairs', 'Pairs'],
          ['cocks', 'Cocks'],
          ['hens', 'Hens'],
          ['racers', 'Racers'],
          ['review', 'Review'],
        ]}
        value={view}
        onChange={(v) => set('v', v)}
      />
      <p className="text-sm text-slate-600 dark:text-slate-400">{scope}</p>
      {view === 'review' && (
        <p className="text-sm">
          Birds worth a second look before you decide what to keep. Suggestions only — check the bird’s page before culling. Breeders: bottom quarter for points per
          youngster with at most one prize. Racers: 4+ races, no prizes, beating fewer than half the birds on average.
        </p>
      )}
      <div key={`${view}-${season}`}>{body}</div>
      <HowItWorks />
    </div>
  );
}

function List<T>({ items, render }: { items: T[]; render: (t: T, i: number) => ReactNode }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 25);
  return (
    <>
      <ol className="divide-y divide-slate-200 rounded-2xl border border-slate-300 dark:divide-slate-700 dark:border-slate-700">
        {shown.map((t, i) => (
          <li key={i} className="active:bg-slate-100 dark:active:bg-slate-800">
            {render(t, i)}
          </li>
        ))}
      </ol>
      {items.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="min-h-12 w-full font-semibold underline underline-offset-4">
          Show all {items.length}
        </button>
      )}
    </>
  );
}

function Row({ rank, title, stats }: { rank: number; title: ReactNode; stats: ProgenyStats }) {
  return (
    <div className="flex items-start gap-3 px-3 py-2">
      <span className="w-6 pt-1 text-right text-sm text-slate-500">{rank}</span>
      <span className="min-w-0 flex-1">
        {title}
        <span className="mt-1 flex flex-wrap gap-1">
          <Chip>{stats.clocked}/{stats.judged} raced</Chip>
          {stats.prizes > 0 ? <Chip tone="ok">{stats.prizes} prize{stats.prizes > 1 ? 's' : ''}</Chip> : <Chip>no prizes</Chip>}
          <Chip tone={(stats.lasted ?? 0) < 0.15 ? 'warn' : 'neutral'}>lasted {pct(stats.lasted)}</Chip>
        </span>
      </span>
      <span className="text-right">
        <span className="ringnum block text-xl font-bold">{n0(stats.pointsPer)}</span>
        <span className="text-xs text-slate-500">pts/youngster</span>
      </span>
    </div>
  );
}

export function HowItWorks() {
  return (
    <Card>
      <details>
        <summary className="min-h-10 cursor-pointer font-semibold">How these numbers are worked out</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          <li><strong>Points</strong> for a race = the % of the club’s basketed birds your bird beat (1st of 300 ≈ 100, halfway ≈ 50). A bird’s season points add these up, so birds that keep racing earn more.</li>
          <li><strong>Prize</strong> = in the top 20% of birds basketed in the club (the prize list).</li>
          <li><strong>Points per youngster</strong> = all points earned by a pair’s (or breeder’s) youngsters in their first season, divided by the youngsters raced. Youngsters lost or never clocked count as 0 — you race every bird, so they count against the pair.</li>
          <li><strong>Lasted</strong> = on average, how far into the season the youngsters were still being clocked.</li>
          <li><strong>Lost</strong> = not clocked in any later race of the season. A bird that misses a race but is clocked later isn’t lost.</li>
          <li><strong>Not counted</strong>: youngsters marked at a one-loft race, sold, or kept back as breeders without racing. Training tosses don’t count.</li>
          <li><strong>Season</strong> = racing season. Youngsters bred in one breeding season race the next year (2025 bred → 2026 racing). <strong>All time</strong> adds every season.</li>
        </ul>
      </details>
    </Card>
  );
}
