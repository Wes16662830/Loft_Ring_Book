// Applies the one-off sheet update to the remote D1 database (used by the deploy workflow).
//   node --experimental-strip-types db/update/run.ts            → apply (once; recorded in data_updates)
//   node --experimental-strip-types db/update/run.ts --dry-run  → print what would change
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { planSync, UPDATE_ID, type Snapshot } from './sync.ts';

const DB = process.env.DB_NAME ?? 'loft-ring-book';
const where = process.argv.includes('--local') ? '--local' : '--remote';
const dry = process.argv.includes('--dry-run');

function query(sql: string): Record<string, unknown>[] {
  const out = execFileSync('npx', ['wrangler', 'd1', 'execute', DB, where, '--json', '--command', sql], { encoding: 'utf8', maxBuffer: 64 << 20 });
  return JSON.parse(out)[0].results;
}

if (query(`select count(*) as n from data_updates where id = '${UPDATE_ID}'`)[0].n) {
  console.log(`Data update ${UPDATE_ID} already applied — skipped.`);
  process.exit(0);
}
const snap = Object.fromEntries(
  ['seasons', 'boxes', 'birds', 'pairings', 'clutches', 'comments', 'ring_sequences'].map((t) => [t, query(`select * from ${t}`)]),
) as unknown as Snapshot;
const { sql, report } = planSync(snap);
console.log(`Data update ${UPDATE_ID}: ${sql.length} change(s).`);
for (const r of report) console.log('  ' + r);
if (dry) process.exit(0);
const file = 'db/update/apply.sql';
writeFileSync(file, [...sql, `insert into data_updates (id) values ('${UPDATE_ID}');`].join('\n') + '\n');
execFileSync('npx', ['wrangler', 'd1', 'execute', DB, where, `--file=${file}`], { stdio: 'inherit' });
console.log('Applied.');
