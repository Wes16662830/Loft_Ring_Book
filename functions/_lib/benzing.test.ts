// Benzing sync on node:sqlite with the real schema and a recorded Mooi River 2026 race
// (other lofts anonymised). No network.
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import type { Db, Stmt } from './api.ts';
import { handleApi } from './api.ts';
import { parseBenzingRing, syncRace, syncSeason, type Fetcher } from './benzing.ts';

const fx = JSON.parse(readFileSync(new URL('./fixtures/benzing-2026-mooiriver.json', import.meta.url), 'utf8'));

function nodeDb(): Db {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;');
  raw.exec(readFileSync(new URL('../../db/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql: string, params: unknown[] = []): Stmt => ({
    bind: (...v: unknown[]) => stmt(sql, v),
    all: async <T,>() => ({ results: raw.prepare(sql).all(...(params as never[])) as T[] }),
    first: async <T,>() => (raw.prepare(sql).get(...(params as never[])) as T) ?? null,
    run: async () => raw.prepare(sql).run(...(params as never[])),
  });
  return {
    prepare: (sql) => stmt(sql),
    batch: async (stmts) => {
      raw.exec('BEGIN');
      try {
        const out = [];
        for (const s of stmts) out.push(await s.run());
        raw.exec('COMMIT');
        return out;
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

const calls: string[] = [];
const fake: Fetcher = async (url) => {
  calls.push(url);
  if (url.includes('/smartclub/48/2026/races')) return Response.json(fx.list);
  if (url.includes('/training-races')) return Response.json({ clubRaces: [] });
  const page = Number(new URL(url).searchParams.get('page_number'));
  if (url.includes('/club-races/6975/')) return Response.json(fx.pages[page - 1]);
  return new Response('nope', { status: 404 });
};

describe('Benzing sync', () => {
  it('reads rings', () => {
    expect(parseBenzingRing('ZA-2025-BORD-3404')).toEqual({ country: 'ZA', year: 2025, code: 'BORD', number: 3404 });
    expect(parseBenzingRing('rubbish')).toBeNull();
  });

  it('stores the race list and only this loft’s clockings, with club totals', async () => {
    const db = nodeDb();
    const races = await syncSeason(db, fake, 2026, '2026-12-08', 0);
    expect(races.map((r) => r.id)).toEqual([6429, 6975]);
    expect(races.every((r) => r.stale)).toBe(true);
    const r = await syncRace(db, fake, 6975, 0);
    expect(r).toEqual({ raceId: 6975, arrivals: 265, mine: 51 });
    const race = await db.prepare('SELECT * FROM races WHERE id = 6975').first<Record<string, unknown>>();
    expect(race).toMatchObject({ name: 'MooiRiver', season: 2026, kind: 'race', arrivals_total: 265, winner_speed: 1279.742, loft_basketed: 74 });
    const first = await db.prepare('SELECT * FROM race_arrivals WHERE race_id = 6975 ORDER BY rank LIMIT 1').first<Record<string, unknown>>();
    expect(first).toMatchObject({ ring: 'ZA-2025-BORD-3404', ring_number: 3404, ring_year: 2025, ring_code: 'BORD', rank: 1, loft_order: 1 });
    // Re-reading replaces, never duplicates; a synced old race is no longer stale.
    await syncRace(db, fake, 6975, 0);
    expect((await db.prepare('SELECT count(*) n FROM race_arrivals').first<{ n: number }>())!.n).toBe(51);
    const later = await syncSeason(db, fake, 2026, '2026-12-08', 0);
    expect(later.find((x) => x.id === 6975)!.stale).toBe(false);
  });

  it('is reachable through the API and returned with the data', async () => {
    const db = nodeDb();
    const s = await handleApi(db, 'POST', '/api/benzing/season/2026', null, fake);
    expect(s.status).toBe(200);
    const bad = await handleApi(db, 'POST', '/api/benzing/race/999', null, fake);
    expect(bad.status).toBe(502);
    const d = (await handleApi(db, 'GET', '/api/data', null, fake)).body as Record<string, unknown[]>;
    expect(d.races).toHaveLength(2);
    expect(d.race_arrivals).toEqual([]);
    expect(d.olr_entries).toEqual([]);
  }, 10000);
});
