/**
 * Data reconciliation check.
 *
 * Re-derives every club's record from the result set and asserts it matches
 * UEFA's published league-phase table after matchday 5. Run with:
 *
 *   npm run verify
 */
import { ALL_RESULTS, TEAMS, MD1, MD2, MD3, MD4, MD5, MD6, MD7, MD8 } from "../data/ucl";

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

for (const r of ALL_RESULTS) {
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

console.log(`Results: ${ALL_RESULTS.length} matches across ${TEAMS.length} clubs\n`);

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
const goals = ALL_RESULTS.reduce((s, r) => s + r.hg + r.ag, 0);
const officialGoals = Object.values(OFFICIAL).reduce((s, r) => s + r[4], 0);
const officialConceded = Object.values(OFFICIAL).reduce((s, r) => s + r[5], 0);
if (goals !== officialGoals || goals !== officialConceded) {
  fail(`goals scored ${goals} / official ${officialGoals} / official conceded ${officialConceded}`);
}

if (failures === 0) {
  console.log(`✓ All 36 clubs reconcile exactly with the official MD5 table`);
  console.log(`✓ ${goals} goals, ${ALL_RESULTS.length} matches, 54 remaining fixtures`);
} else {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}
