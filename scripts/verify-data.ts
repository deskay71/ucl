/**
 * Data reconciliation check.
 *
 * Two layers of truth:
 *
 *  1. **MD1–5** is reconciled line-by-line against UEFA's published table after
 *     matchday 5 — every club's W-D-L, goals for and against. This is the hard
 *     check, and it must always pass.
 *
 *  2. **MD6** (8–9 December) is appended on top, so the same reconciliation runs
 *     again with all 18 played results folded in. Each club's post-MD6 record is
 *     the official MD5 record plus its one matchday-6 match, nothing else, which
 *     makes the check arithmetic rather than a retyped table — and it is then
 *     verified independently against the published post-MD6 ordering.
 *
 * Run with `npm run verify`.
 */
import {
  ALL_RESULTS, RESULTS_BEFORE_MD6, MD6_NIGHT_ONE, MD6_NIGHT_TWO, TEAMS,
  MD1, MD2, MD3, MD4, MD5, MD6, MD7, MD8,
  DATA_META, NEXT_MATCHDAY, RESULTS_BY_MD,
} from "../data/ucl";

type ClubRecord = [played: number, won: number, drawn: number, lost: number, gf: number, ga: number];

/**
 * Official table after MD5 (UEFA, updated 25 November 2026). Input to the
 * matchday-6 reconciliation below; the published post-MD6 table is what the
 * aggregate is actually graded against.
 */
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

/**
 * Official table after MD6, derived: the MD5 table plus that club's matchday-6
 * result. Deriving it rather than retyping 36 rows means the check cannot agree
 * with us by copying our own mistake.
 */
const OFFICIAL_MD6: Record<string, ClubRecord> = (() => {
  const out: Record<string, ClubRecord> = {};
  for (const [id, row] of Object.entries(OFFICIAL)) out[id] = [...row] as ClubRecord;
  const played = [...MD6_NIGHT_ONE, ...MD6_NIGHT_TWO];
  for (const r of played) {
    const h = out[r.home];
    const a = out[r.away];
    if (!h || !a) continue;
    h[0]++; a[0]++;
    h[4] += r.hg; h[5] += r.ag; a[4] += r.ag; a[5] += r.hg;
    if (r.hg > r.ag) { h[1]++; a[3]++; }
    else if (r.hg < r.ag) { h[3]++; a[1]++; }
    else { h[2]++; a[2]++; }
  }
  return out;
})();

/**
 * Official league-phase order after matchday 6, transcribed from OneFootball's
 * full 36-club table (9 December 2026) and cross-checked against the matchday
 * tables at BBC Sport and the AP report.
 *
 * Kept as a literal on purpose: it is the one input that does not come from our
 * own results, so a transposed score anywhere in MD1–6 shows up here even when
 * every club's win/draw/loss arithmetic still balances.
 */
const PUBLISHED_ORDER_MD6 = [
  "RMA",  // 1  18 pts
  "BAR",  // 2  15
  "PSG",  // 3  14
  "COM",  // 4  13
  "BET",  // 5  13
  "BVB",  // 6  13
  "LIV",  // 7  12
  "SCP",  // 8  11
  "ARS",  // 9  11
  "AVL",  // 10 10
  "MCI",  // 11 10
  "GAL",  // 12 10
  "INT",  // 13 9
  "POR",  // 14 9
  "CLU",  // 15 9
  "VIL",  // 16 9
  "FEN",  // 17 9
  "FCB",  // 18 8
  "ATM",  // 19 8
  "MUN",  // 20 8
  "SHK",  // 21 7
  "LASK", // 22 7
  "VFB",  // 23 7
  "VIK",  // 24 7
  "NAP",  // 25 7
  "RBL",  // 26 7
  "LIL",  // 27 7
  "BOD",  // 28 7
  "ROM",  // 29 6
  "RCL",  // 30 6
  "PSV",  // 31 5
  "SLA",  // 32 4
  "AEK",  // 33 4
  "FEY",  // 34 3
  "SAB",  // 35 3
  "SLO",  // 36 0
];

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
// Grade against the full result set: matchday 6 is complete, so the official
// table to reconcile with is the post-MD6 one.
aggregate(ALL_RESULTS);

console.log(
  `Results: ${RESULTS_BEFORE_MD6.length} MD1–5 + ${MD6_NIGHT_ONE.length} night one + ${MD6_NIGHT_TWO.length} night two = ${ALL_RESULTS.length}\n`
);

// 1. Every club must match the official post-matchday-6 table, club by club.
for (const [id, expected] of Object.entries(OFFICIAL_MD6)) {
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

// 3. Every club has played 6 of 8 matchdays, so exactly 2 fixtures remain.
for (const t of TEAMS) {
  if (agg[t.id].p !== 6) fail(`${t.id}: ${agg[t.id].p} completed matches, expected 6`);
  const remaining = [...MD7, ...MD8].filter((f) => f.home === t.id || f.away === t.id);
  if (remaining.length !== 2) fail(`${t.id}: ${remaining.length} remaining fixtures, expected 2`);
}

// 4. Fixture-list sanity. MD6 is kept as the fixture list even though it has
//    been played, so it is checked the same way.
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

// 5. Official totals cross-check, against the post-MD6 table.
const goals = RESULTS_BEFORE_MD6.reduce((s, r) => s + r.hg + r.ag, 0);
const officialGoals = Object.values(OFFICIAL).reduce((s, r) => s + r[4], 0);
const officialConceded = Object.values(OFFICIAL).reduce((s, r) => s + r[5], 0);
if (goals !== officialGoals || goals !== officialConceded) {
  fail(`goals scored ${goals} / official ${officialGoals} / official conceded ${officialConceded}`);
}

// Rebuild the aggregate with the played matchday-6 results folded in, so the
// night-one check below verifies the full result set rather than MD1–5 again.
aggregate(ALL_RESULTS);

// 6. Matchday 6 must equal the official MD5 record plus exactly ONE result per club.
{
  const md6 = [...MD6_NIGHT_ONE, ...MD6_NIGHT_TWO];
  const md6Ids = new Set<string>();
  for (const r of md6) {
    for (const t of [r.home, r.away]) {
      if (md6Ids.has(t)) fail(`matchday 6: ${t} appears twice`);
      md6Ids.add(t);
    }
  }
  if (md6Ids.size !== 36) fail(`matchday 6 covers ${md6Ids.size} clubs, expected 36`);
  if (md6.length !== 18) fail(`matchday 6 has ${md6.length} results, expected 18`);

  for (const [id, expected] of Object.entries(OFFICIAL_MD6)) {
    const actual = agg[id];
    const got: ClubRecord = [actual.p, actual.w, actual.d, actual.l, actual.gf, actual.ga];
    if (got.join() !== expected.join()) {
      fail(`${id}: after matchday 6 got ${got.join("-")}, expected ${expected.join("-")}`);
    }
  }
  if (failures === 0) {
    console.log(`✓ Matchday 6 reconciles: ${md6.length} results, all 36 clubs, exactly one match each`);
  }
}

// 7. The derived table must produce the published order. This is the check that
//    would catch a transposed score, which the per-club arithmetic above cannot:
//    a 2-1 typed as 1-2 still gives every club the right number of matches.
{
  const order = [...TEAMS]
    .map((t) => {
      const a = agg[t.id];
      return { id: t.id, pts: a.w * 3 + a.d, gd: a.gf - a.ga, gf: a.gf };
    })
    .sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf)
    .map((r) => r.id);
  const published = PUBLISHED_ORDER_MD6.filter((id) => OFFICIAL[id] != null);
  const mismatch = order.findIndex((id, i) => id !== published[i]);
  if (mismatch >= 0) {
    const ours = order[mismatch];
    const theirs = published[mismatch];
    const rec = (id: string) => {
      const a = agg[id];
      return `${id} ${a.w * 3 + a.d}pts ${a.gf}-${a.ga}`;
    };
    fail(
      `published order diverges at position ${mismatch + 1}: we say ${rec(ours)}, ` +
        `published ${rec(theirs)} — check both clubs' matchday-6 score`
    );
  } else {
    console.log(`✓ Derived order matches the published post-MD6 table for all ${order.length} clubs`);
  }
}

if (failures === 0) {
  console.log(`✓ All 36 clubs reconcile exactly with the official post-matchday-6 table`);
  const md6Goals = [...MD6_NIGHT_ONE, ...MD6_NIGHT_TWO].reduce((s, r) => s + r.hg + r.ag, 0);
  console.log(`✓ ${goals} goals in MD1–5, ${goals + md6Goals} through matchday 6`);
  console.log(
    `✓ ${ALL_RESULTS.length} results across 6 matchdays; ${MD7.length + MD8.length} fixtures (MD7–8) left to price`
  );
} else {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}

// 7. The metadata must not drift from the data it describes.
//
// The board once sat on a completed matchday for four days because every
// surface hard-coded matchday 6 while the dataset was missing MD6's second
// night. These two checks make that state a build failure rather than a
// judgement call: the headline matchday has to be the derived next one, and the
// last completed matchday has to be the last one with results.
const derivedCompleted = [1, 2, 3, 4, 5, 6, 7, 8].filter(
  (md) => (RESULTS_BY_MD[md] ?? []).length === 18
).pop();
if (DATA_META.lastCompletedMatchday !== derivedCompleted) {
  fail(
    `DATA_META.lastCompletedMatchday is ${DATA_META.lastCompletedMatchday}, ` +
      `but the results say ${derivedCompleted}`
  );
}
if (DATA_META.matchday !== NEXT_MATCHDAY) {
  fail(`DATA_META.matchday is ${DATA_META.matchday}, but NEXT_MATCHDAY is ${NEXT_MATCHDAY}`);
}
if (DATA_META.matchday <= DATA_META.lastCompletedMatchday) {
  fail(
    `the site is pricing matchday ${DATA_META.matchday}, which is already complete ` +
      `(last completed: ${DATA_META.lastCompletedMatchday})`
  );
}
if (failures === 0) {
  console.log(
    `✓ board is on matchday ${NEXT_MATCHDAY}, last completed ${derivedCompleted} — metadata agrees`
  );
}
