// Applies the one-off sheet update to the remote D1 database (used by the deploy workflow).
//   node --experimental-strip-types db/update/run.ts            → apply (once; recorded in data_updates)
//   node --experimental-strip-types db/update/run.ts --dry-run  → print what would change
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { planSync, UPDATE_ID, type Snapshot } from './sync.ts';
import { planSeason2025, SEASON_2025_ID } from './season2025.ts';
import { MERGES_2025_ID, planConfirmedMerges } from './merges2025.ts';
import { PLAIN_ZA_294_ID, planPlainZa294 } from './plainZa294.ts';
import { OLR_2027_ID, planOlr2027WithTable } from './olr2027.ts';
import { OLR_2026_ID, planOlr2026 } from './olr2026.ts';
import { planSeason2023, SEASON_2023_ID } from './season2023.ts';
import { planSeason2024, SEASON_2024_ID } from './season2024.ts';
import { OLR_CHRIS_2027_ID, planOlrChris2027 } from './olrChris2027.ts';
import { FILL_2026_E8_ID, FILL_2026_ID, NOTE_3987_ID, planFill2026, planFill2026E8, planNote3987 } from './fill2026.ts';

// One-off updates, in order. Each runs once; the database records which have been applied.
const UPDATES: { id: string; plan: (s: Snapshot) => { sql: string[]; report: string[] } }[] = [
  { id: UPDATE_ID, plan: planSync },
  { id: SEASON_2025_ID, plan: planSeason2025 },
  { id: MERGES_2025_ID, plan: planConfirmedMerges },
  { id: PLAIN_ZA_294_ID, plan: planPlainZa294 },
  { id: OLR_2027_ID, plan: planOlr2027WithTable },
  { id: OLR_2026_ID, plan: planOlr2026 },
  { id: SEASON_2023_ID, plan: planSeason2023 },
  { id: SEASON_2024_ID, plan: planSeason2024 },
  { id: FILL_2026_ID, plan: planFill2026 },
  { id: FILL_2026_E8_ID, plan: planFill2026E8 },
  { id: NOTE_3987_ID, plan: planNote3987 },
  { id: OLR_CHRIS_2027_ID, plan: planOlrChris2027 },
];

const DB = process.env.DB_NAME ?? 'loft-ring-book';
const where = process.argv.includes('--local') ? '--local' : '--remote';
const dry = process.argv.includes('--dry-run');

function query(sql: string): Record<string, unknown>[] {
  const out = execFileSync('npx', ['wrangler', 'd1', 'execute', DB, where, '--json', '--command', sql], { encoding: 'utf8', maxBuffer: 64 << 20 });
  return JSON.parse(out)[0].results;
}

const applied = new Set(query('select id from data_updates').map((r) => String(r.id)));
for (const u of UPDATES) {
  if (applied.has(u.id)) {
    console.log(`Data update ${u.id} already applied — skipped.`);
    continue;
  }
  const snap = Object.fromEntries(
    ['seasons', 'boxes', 'birds', 'pairings', 'clutches', 'comments', 'ring_sequences', 'olr_entries'].map((t) => [t, query(`select * from ${t}`)]),
  ) as unknown as Snapshot;
  const { sql, report } = u.plan(snap);
  console.log(`Data update ${u.id}: ${sql.length} change(s).`);
  for (const r of report) console.log('  ' + r);
  if (dry) continue;
  const file = 'db/update/apply.sql';
  writeFileSync(file, [...sql, `insert into data_updates (id) values ('${u.id}');`].join('\n') + '\n');
  execFileSync('npx', ['wrangler', 'd1', 'execute', DB, where, `--file=${file}`], { stdio: 'inherit' });
  console.log('Applied.');
}
