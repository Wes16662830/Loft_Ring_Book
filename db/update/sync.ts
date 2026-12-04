// One-off data update: brings an existing database in line with the latest sheet (db/seed/seed-data.ts)
// WITHOUT wiping it. Rows are matched by what they mean (box name, pairing number, cock, ring number),
// so anything added or edited in the app is kept. Conflicts are reported, never overwritten.
// Run against an up-to-date database it produces no statements, so it is safe to re-run.
import { buildSeedPlan, SEASON, SEQUENCES } from '../seed/generate-seed.ts';
import { boxSection, boxSortOrder } from '../../src/lib/pairingText.ts';
import { DEFAULT_RING, normaliseName } from '../../src/lib/rings.ts';

export const UPDATE_ID = '2026-12-04-sheet';

type Row = Record<string, unknown>;
export interface Snapshot {
  seasons: Row[];
  boxes: Row[];
  birds: Row[];
  pairings: Row[];
  clutches: Row[];
  comments: Row[];
  ring_sequences: Row[];
}

const q = (v: unknown): string =>
  v == null ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;

export function planSync(db: Snapshot): { sql: string[]; report: string[] } {
  const sql: string[] = [];
  const report: string[] = [];
  const plan = buildSeedPlan();
  const target = {
    bird: new Map(plan.birds.map((b) => [b.id, b])),
    box: new Map(plan.boxes.map((b) => [b.id, b])),
  };

  // --- Season -------------------------------------------------------------------------------
  const season = db.seasons.find((x) => x.id === SEASON.id) ?? db.seasons.find((x) => Number(x.year) === SEASON.year);
  if (!season) throw new Error(`No ${SEASON.year} season in the database — nothing to update.`);
  const seasonId = String(season.id);

  // --- Boxes: Q1–Q8 are now E1–E8 -----------------------------------------------------------
  const boxes = db.boxes.map((b) => ({ id: String(b.id), name: String(b.name) }));
  const boxByName = new Map(boxes.map((b) => [b.name.trim().toLowerCase(), b.id]));
  for (let n = 1; n <= 8; n++) {
    const oldId = boxByName.get(`q${n}`);
    if (oldId && !boxByName.has(`e${n}`)) {
      const name = `E${n}`;
      sql.push(`update boxes set name = ${q(name)}, section = ${q(boxSection(name))}, sort_order = ${boxSortOrder(name)} where id = ${q(oldId)};`);
      boxByName.delete(`q${n}`);
      boxByName.set(`e${n}`, oldId);
      report.push(`Box Q${n} renamed to E${n}.`);
    }
  }
  // E sits between R and Q now, so boxes still in the old automatic order move up by one section.
  const oldOrder = (name: string) => {
    const i = ['L', 'R', 'Q', 'Race'].indexOf(boxSection(name));
    return (i === -1 ? 4 : i) * 1000 + Number(name.match(/(\d+)/)?.[1] ?? 0);
  };
  for (const b of db.boxes) {
    const name = String(b.name);
    if (/^q\d+$/i.test(name) && boxByName.get(name.toLowerCase()) !== b.id) continue; // renamed above
    if (Number(b.sort_order) === oldOrder(name) && boxSortOrder(name) !== oldOrder(name)) {
      sql.push(`update boxes set sort_order = ${boxSortOrder(name)} where id = ${q(b.id)};`);
    }
  }
  const boxId = new Map<string, string>(); // target box id → db box id
  for (const b of plan.boxes) {
    const key = b.name.toLowerCase();
    let id = boxByName.get(key);
    if (!id) {
      id = b.id;
      sql.push(`insert into boxes (id, name, section, sort_order) values (${q(id)}, ${q(b.name)}, ${q(b.section)}, ${b.sort_order});`);
      boxByName.set(key, id);
      report.push(`Box ${b.name} added.`);
    }
    boxId.set(b.id, id);
  }

  // --- Parent birds, matched by name ---------------------------------------------------------
  const byName = new Map<string, Row[]>();
  for (const b of db.birds) {
    if (!b.name) continue;
    const k = normaliseName(String(b.name));
    byName.set(k, [...(byName.get(k) ?? []), b]);
  }
  const birdId = new Map<string, string>(); // target bird id → db bird id
  for (const b of plan.birds.filter((x) => x.ring_number == null)) {
    const found = byName.get(normaliseName(b.name!)) ?? [];
    if (found.length > 1) report.push(`"${b.name}" matches ${found.length} birds — used the first; merge them in the app.`);
    if (found.length) {
      birdId.set(b.id, String(found[0].id));
      continue;
    }
    sql.push(`insert into birds (id, name, sex) values (${q(b.id)}, ${q(b.name)}, ${q(b.sex)});`);
    birdId.set(b.id, b.id);
    report.push(`New bird: ${b.name} (${b.sex}).`);
  }
  const nameOf = (dbBirdId: unknown) => {
    const b = db.birds.find((x) => x.id === dbBirdId);
    return b ? String(b.name ?? b.ring_number) : (plan.birds.find((x) => x.id === dbBirdId)?.name ?? '?');
  };

  // --- Pairings ------------------------------------------------------------------------------
  const pairings = db.pairings.filter((p) => p.season_id === seasonId);
  const clutchesOf = (pid: string) => db.clutches.filter((c) => c.pairing_id === pid);
  const commentsOn = (pid: string) => db.comments.filter((c) => c.pairing_id === pid);
  const used = new Set<string>();
  const pairingId = new Map<string, string>(); // target pairing id → db pairing id
  const label = (no: number, boxName: string) => `Pairing ${no}, ${boxName}`;

  for (const t of plan.pairings) {
    const tBox = target.box.get(t.box_id!)!;
    const dbBox = boxId.get(t.box_id!)!;
    const cock = birdId.get(t.cock_id)!;
    const hen = birdId.get(t.hen_id)!;
    const where = label(t.pairing_no, tBox.name);
    const same = (p: Row) => !used.has(String(p.id)) && Number(p.pairing_no) === t.pairing_no;
    const match =
      pairings.find((p) => same(p) && p.box_id === dbBox) ??
      pairings.find((p) => same(p) && p.box_id == null && p.cock_id === cock) ??
      pairings.find((p) => same(p) && p.cock_id === cock && p.hen_id === hen);
    if (!match) {
      sql.push(
        `insert into pairings (id, season_id, pairing_no, box_id, block, cock_id, hen_id, sort_order) values (${[
          t.id, seasonId, t.pairing_no, dbBox, null, cock, hen, t.sort_order,
        ].map(q).join(', ')});`,
      );
      pairingId.set(t.id, t.id);
      report.push(`${where}: new pair ${nameOf(cock)} × ${nameOf(hen)}.`);
      continue;
    }
    const id = String(match.id);
    used.add(id);
    pairingId.set(t.id, id);
    const set: string[] = [];
    if (match.box_id !== dbBox) set.push(`box_id = ${q(dbBox)}`, 'block = null');
    if (Number(match.sort_order) !== t.sort_order) set.push(`sort_order = ${t.sort_order}`);
    if (match.cock_id !== cock) {
      report.push(`${where}: sheet says cock ${nameOf(cock)}, app has ${nameOf(match.cock_id)} — left as in the app.`);
    }
    if (match.hen_id !== hen) {
      if (clutchesOf(id).length === 0) {
        set.push(`hen_id = ${q(hen)}`);
        report.push(`${where}: hen changed from ${nameOf(match.hen_id)} to ${nameOf(hen)}.`);
      } else {
        report.push(`${where}: sheet says hen ${nameOf(hen)}, app has ${nameOf(match.hen_id)} and rounds recorded — left as in the app.`);
      }
    }
    if (match.box_id !== dbBox) report.push(`${where}: ${nameOf(cock)} × ${nameOf(match.hen_id)} placed in box ${tBox.name}.`);
    if (set.length) sql.push(`update pairings set ${set.join(', ')} where id = ${q(id)};`);
  }

  // Pairs in the app that are no longer on the sheet: remove only if nothing hangs off them.
  for (const p of pairings.filter((p) => !used.has(String(p.id)))) {
    const id = String(p.id);
    const where = `Pairing ${p.pairing_no}, ${boxes.find((b) => b.id === p.box_id)?.name ?? p.block ?? 'no box'}: ${nameOf(p.cock_id)} × ${nameOf(p.hen_id)}`;
    if (Number(p.pairing_no) === 2 && clutchesOf(id).length === 0 && commentsOn(id).length === 0) {
      sql.push(`delete from pairings where id = ${q(id)};`);
      report.push(`${where} — not on the sheet any more, removed.`);
    } else {
      report.push(`${where} — not on the sheet, kept (it has rounds or comments, or is in pairing 1).`);
    }
  }

  // --- Rounds and rings ----------------------------------------------------------------------
  const ringKey = (country: unknown, n: unknown, code: unknown, year: unknown) =>
    `${String(country ?? '').toUpperCase()}|${n}|${String(code ?? '').toUpperCase()}|${year ?? 0}`;
  const ringed = new Map(db.birds.filter((b) => b.ring_number != null).map((b) => [ringKey(b.ring_country, b.ring_number, b.ring_code, b.ring_year), b]));
  const clutchId = new Map<string, string>(); // target clutch id → db clutch id
  const targetClutchDb = new Set<string>();
  const pairingTitle = (tPairingId: string) => {
    const t = plan.pairings.find((p) => p.id === tPairingId)!;
    return label(t.pairing_no, target.box.get(t.box_id!)!.name);
  };
  for (const c of plan.clutches) {
    const pid = pairingId.get(c.pairing_id)!;
    const existing = db.clutches.find((x) => x.pairing_id === pid && Number(x.round_no) === c.round_no);
    const id = existing ? String(existing.id) : c.id;
    if (!existing) sql.push(`insert into clutches (id, pairing_id, round_no) values (${q(id)}, ${q(pid)}, ${c.round_no});`);
    clutchId.set(c.id, id);
    targetClutchDb.add(id);
  }
  const clutchName = (dbClutchId: unknown) => {
    const c = db.clutches.find((x) => x.id === dbClutchId);
    if (!c) return 'no round';
    const p = db.pairings.find((x) => x.id === c.pairing_id);
    return `Pairing ${p?.pairing_no}, ${boxes.find((b) => b.id === p?.box_id)?.name ?? '?'} round ${c.round_no}`;
  };
  const moved = new Set<string>();
  for (const b of plan.birds.filter((x) => x.ring_number != null)) {
    const tc = plan.clutches.find((c) => c.id === b.clutch_id)!;
    const cid = clutchId.get(tc.id)!;
    const sire = birdId.get(b.sire_id!)!;
    const dam = birdId.get(b.dam_id!)!;
    const where = `${pairingTitle(tc.pairing_id)} round ${tc.round_no}`;
    const have = ringed.get(ringKey(b.ring_country, b.ring_number, b.ring_code, b.ring_year));
    if (!have) {
      sql.push(
        `insert into birds (id, sex, ring_country, ring_number, ring_code, ring_year, sire_id, dam_id, clutch_id) values (${[
          b.id, 'unknown', b.ring_country, b.ring_number, b.ring_code, b.ring_year, sire, dam, cid,
        ].map(q).join(', ')});`,
      );
      report.push(`${where}: ring ${b.ring_number} added.`);
      continue;
    }
    if (have.clutch_id === cid) continue;
    sql.push(`update birds set clutch_id = ${q(cid)}, sire_id = ${q(sire)}, dam_id = ${q(dam)} where id = ${q(have.id)};`);
    moved.add(String(have.clutch_id));
    report.push(`Ring ${b.ring_number} moved from ${clutchName(have.clutch_id)} to ${where} (parents updated).`);
  }

  // Rounds left empty by a move, and not on the sheet: remove.
  for (const cid of moved) {
    if (targetClutchDb.has(cid)) continue;
    const left = db.birds.filter((b) => b.clutch_id === cid && !plan.birds.some((t) => t.ring_number === b.ring_number && t.ring_number != null));
    if (left.length === 0) {
      sql.push(`delete from clutches where id = ${q(cid)};`);
      report.push(`${clutchName(cid)} is now empty — removed.`);
    }
  }

  // --- Ring sequences ------------------------------------------------------------------------
  for (const seq of SEQUENCES) {
    const covered = db.ring_sequences.some(
      (r) => Number(r.start_no) <= seq.start && Number(r.end_no) >= seq.start && String(r.code).toUpperCase() === DEFAULT_RING.code && Number(r.year) === DEFAULT_RING.year,
    );
    if (covered) continue;
    sql.push(
      `insert into ring_sequences (id, country, code, year, start_no, end_no, notes) values (${[
        seq.id, DEFAULT_RING.country, DEFAULT_RING.code, DEFAULT_RING.year, seq.start, seq.end, 'Added for the 294xx rings — edit to match the rings actually issued',
      ].map(q).join(', ')});`,
    );
    report.push(`Ring sequence ${seq.start}–${seq.end} added (a guess — check it under More → Ring sequences).`);
  }

  for (const n of plan.notes) report.push(`Note: ${n}`);
  return { sql, report };
}
