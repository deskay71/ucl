/**
 * Data reconciliation check.
 *
 * Two layers of truth:
 *
 *  1. **MD1–5** is reconciled line-by-line against UEFA's published table after
 *     matchday 5 — every club's W-D-L, goals for and against. This is the hard
 *     check, and it must always pass.
 *
 *  2. **MD6 night one** (8 December) is appended on top, so the same reconciliation
 *     runs again with the nine played results folded in: each club's record must
 *     equal its official MD5 record plus its night-one result, nothing else.
 *
 * Run with `npm run verify`.
 */
import {
  ALL_RESULTS, RESULTS_BEFORE_MD6, MD6_NIGHT_ONE, TEAMS,
  MD1, MD2, MD3, MD4, MD5, MD6, MD7, MD8,
} from "../data/ucl";

type ClubRecord = [played: number, won: number, drawn: number, lost: number, gf: number, ga: number];

/** Official table after MD5 (UEFA, updated 25 November 2026). */
const OFFICIAL: Record<string, ClubRecord> = {
  RMA: [5, 5, 0, 0, 18, 8], PSG: [5, 4, 1, 0, 22, 7], COM: [5, 4, 0, 1, 20, 6],
  BAR: [5, 4, 0, 1, 18, 7], LIV: [5, 4, 0, 1, 17, 10], BET: [5, 4, 0, 1, 10, 6],
  ARS: [5, 3, 2, 0, 9, 4], MCI: [5, 3, 1, 1, 14, 9], SCP: [5, 3, 1, 1, 10, 6],
  BVB: [5, 3, 1, 1, 8, 6], AVL: [5, 3, 0, 2, 12, 7], INT: [5, 3, 0, 2, 10, 6],
  CLU: [5, 3, 0, 2, 11, 10], GAL: [5, 3, 0, 2, 9, 9], FCB: [5, 2, 2, 1, 13, 7],
  FEN: [5, 2, 2, 1, 7, 11], VFB: [5, 2, 1, 2, 7, 6], ATM: [5, 2, 1, 2, 6, 5],
  MUN: [5, 2, 1, 2, 10, 10], BOD: [5, 2, 1, 2, 5, 9], LASK: [5, 2, 0, 3, 10, 10],
  POR: [5, 2, 0, 3, 7, 7], RBL: [5, 2, 0, 3, 8, 12], VIL: [5, 2, 0, 3, 9, 14],
  ROM: [5, 1, 2, 2, 12, 10], SHK: [5, 1, 1, 3, 4, 5], VIK: [5, 1, 1, 3, 9, 12],
  NAP: [5, 1, 1, 3, 8, 13], LIL: [5, 1, 1, 3, 6, 11], PSV: [5, 1, 1, 3, 4, 9],
  AEK: [5, 1, 0, 4, 5, 12], FEY: [5, 1, 0, 4, 4, 12], SAB: [5, 1, 0, 4, 5, 14],
  RCL: [5, 1, 0, 4, 5, 19], SLA: [5, 0, 1, 4, 5, 10], SLO: [5, 0, 0, 5, 1, 19],
};

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.error(`  ✗ ${msg}`);
};

// 1. Every club's aggregate must match the official table.
const agg: Record<string, { p: number; w: number; d: number; l: number; gf: number; ga: number }> = {};
for (const t of TEAMS) agg[t.id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };

/** Fold a result set into the aggregate table. */
function aggregate(results: typeof ALL_RESULTS) {
  for (const t of TEAMS) agg[t.id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0 };
  for (const r of results) {
    const h = agg[r.home];
    const a = agg[r.away];
    if (!h || !a) {
      fail(`unknown team in ${r.home} v ${r.away}`);
      continue;
    }
    h.p++; a.p++;
    h.gf += r.hg; h.ga += r.ag;
    a.gf += r.ag; a.ga += r.hg;
    if (r.hg > r.ag) { h.w++; a.l++; }
    else if (r.hg < r.ag) { a.w++; h.l++; }
    else { h.d++; a.d++; }
  }
}

// The official-table check runs on the pre-matchday snapshot.
aggregate(RESULTS_BEFORE_MD6);

console.log(`Results: ${RESULTS_BEFORE_MD6.length} MD1–5 matches + ${MD6_NIGHT_ONE.length} night-one = ${ALL_RESULTS.length}\n`);

for (const [id, expected] of Object.entries(OFFICIAL)) {
  const g = agg[id];
  const actual: ClubRecord = [g.p, g.w, g.d, g.l, g.gf, g.ga];
  if (actual.join() !== expected.join()) {
    fail(`${id}: got ${actual.join("-")}, official ${expected.join("-")}`);
  }
}

// 2. Each matchday must contain all 36 clubs exactly once.
for (const [md, list] of Object.entries({ 1: MD1, 2: MD2, 3: MD3, 4: MD4, 5: MD5 })) {
  if (list.length !== 18) fail(`MD${md} has ${list.length} matches, expected 18`);
  const seen = new Set<string>();
  for (const r of list) {
    for (const t of [r.home, r.away]) {
      if (seen.has(t)) fail(`MD${md}: ${t} appears twice`);
      seen.add(t);
    }
  }
  if (seen.size !== 36) fail(`MD${md}: only ${seen.size} clubs represented`);
}

// 3. Every club must play exactly 5 completed matches, and 3 more remain.
for (const t of TEAMS) {
  if (agg[t.id].p !== 5) fail(`${t.id}: ${agg[t.id].p} completed matches, expected 5`);
  const remaining = [...MD6, ...MD7, ...MD8].filter((f) => f.home === t.id || f.away === t.id);
  if (remaining.length !== 3) fail(`${t.id}: ${remaining.length} remaining fixtures, expected 3`);
}

// 4. Remaining fixture list sanity.
for (const [label, list] of Object.entries({ MD6, MD7, MD8 })) {
  if (list.length !== 18) fail(`${label} has ${list.length} fixtures, expected 18`);
  const seen = new Set<string>();
  for (const f of list) {
    for (const t of [f.home, f.away]) {
      if (seen.has(t)) fail(`${label}: ${t} appears twice`);
      seen.add(t);
      if (!agg[t]) fail(`${label}: unknown team ${t}`);
    }
  }
}

// 5. Official totals cross-check.
const goals = RESULTS_BEFORE_MD6.reduce((s, r) => s + r.hg + r.ag, 0);
const officialGoals = Object.values(OFFICIAL).reduce((s, r) => s + r[4], 0);
const officialConceded = Object.values(OFFICIAL).reduce((s, r) => s + r[5], 0);
if (goals !== officialGoals || goals !== officialConceded) {
  fail(`goals scored ${goals} / official ${officialGoals} / official conceded ${officialConceded}`);
}

// Rebuild the aggregate with the played matchday-6 results folded in, so the
// night-one check below verifies the full result set rather than MD1–5 again.
aggregate(ALL_RESULTS);

// 6. Night one must equal the official MD5 record plus exactly one result each.
{
  const officialMs = new Map<string, ClubRecord>(Object.entries(OFFICIAL));
  const nightIds = new Set<string>();
  for (const r of MD6_NIGHT_ONE) {
    for (const t of [r.home, r.away]) {
      if (nightIds.has(t)) fail(`night one: ${t} appears twice`);
      nightIds.add(t);
    }
  }
  if (nightIds.size !== 18) fail(`night one covers ${nightIds.size} clubs, expected 18`);

  for (const [id, base] of officialMs) {
    const played = MD6_NIGHT_ONE.filter((r) => r.home === id || r.away === id);
    if (played.length > 1) fail(`${id}: ${played.length} night-one results`);
    const [p0, w0, d0, l0, gf0, ga0] = base;
    let w = w0, d = d0, l = l0, gf = gf0, ga = ga0;
    for (const r of played) {
      const home = r.home === id;
      const mine = home ? r.hg : r.ag;
      const theirs = home ? r.ag : r.hg;
      gf += mine;
      ga += theirs;
      if (mine > theirs) w += 1;
      else if (mine === theirs) d += 1;
      else l += 1;
    }
    const actual = agg[id];
    const expected: ClubRecord = [p0 + played.length, w, d, l, gf, ga];
    const got: ClubRecord = [actual.p, actual.w, actual.d, actual.l, actual.gf, actual.ga];
    if (got.join() !== expected.join()) {
      fail(`${id}: after night one got ${got.join("-")}, expected ${expected.join("-")}`);
    }
  }
  if (failures === 0) {
    console.log(`✓ Night one reconciles: ${MD6_NIGHT_ONE.length} results, 18 clubs, one match each`);
  }
}

if (failures === 0) {
  console.log(`✓ All 36 clubs reconcile exactly with the official MD5 table`);
  const nightOneGoals = MD6_NIGHT_ONE.reduce((s, r) => s + r.hg + r.ag, 0);
  console.log(`✓ ${goals} goals in MD1–5, ${goals + nightOneGoals} including night one`);
  console.log(`✓ ${ALL_RESULTS.length} results, ${MD6_NIGHT_ONE.length} of them matchday 6, remaining fixtures priced separately`);
} else {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}
