/**
 * Guards the one property the /results scorecard depends on: the backtest must
 * never see the matchday it is pricing.
 *
 * Run with: npm run verify:backtest
 */

import { ALL_RESULTS, RESULTS_BY_MD } from "@/data/ucl";
import { BACKTEST, runBacktest } from "@/lib/backtest";

let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  console.log(`${ok ? "✓" : "✗"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failed++;
}

// 1. Every completed match from MD3–5 is graded exactly once. A count that is
//    too low means fixtures were dropped; too high means the loop double-counted.
const expectedFixtures = [3, 4, 5].reduce((s, md) => s + (RESULTS_BY_MD[md]?.length ?? 0), 0);
check(
  "grades every MD3–5 fixture exactly once",
  BACKTEST.graded === expectedFixtures,
  `${BACKTEST.graded} graded vs ${expectedFixtures} fixtures`
);

// 2. Hits and misses partition the graded set.
check(
  "hits + misses = graded",
  BACKTEST.hits + BACKTEST.misses === BACKTEST.graded,
  `${BACKTEST.hits} + ${BACKTEST.misses} = ${BACKTEST.graded}`
);

// 3. The hit rate is the ratio it claims to be.
const recomputed = BACKTEST.hits / BACKTEST.graded;
check(
  "hit rate matches hits / graded",
  Math.abs(recomputed - BACKTEST.hitRate) < 1e-9,
  `${(recomputed * 100).toFixed(2)}%`
);

// 4. The gate: a backtest started later must grade strictly fewer fixtures,
//    and the picks it does make must be a subset of the full run's picks — the
//    same fixture priced by the same point-in-time model, not a re-roll.
const narrowed = runBacktest(5, 5);
const md5Only = RESULTS_BY_MD[5]?.length ?? 0;
check("MD5-only run grades only MD5", narrowed.graded === md5Only, `${narrowed.graded} vs ${md5Only}`);

const fullMd5 = BACKTEST.picks.filter((p) => p.md === 5);
const samePicks = narrowed.picks.every((p, i) => {
  const full = fullMd5[i];
  return (
    full &&
    p.home === full.home &&
    p.away === full.away &&
    p.market === full.market &&
    Math.abs(p.probability - full.probability) < 1e-12
  );
});
check("MD5 picks are identical whether run alone or in the full walk", samePicks);

// 5. No pick may reference a fixture outside the matchdays asked for.
check(
  "no pick falls outside MD3–5",
  BACKTEST.picks.every((p) => p.md >= 3 && p.md <= 5)
);

// 6. The graded picks must be real results, not invented scorelines.
const resultKey = new Set(ALL_RESULTS.map((r) => `${r.md}:${r.home}:${r.away}:${r.hg}-${r.ag}`));
const allReal = BACKTEST.picks.every((p) => {
  const [hg, ag] = p.score.split("–").map(Number);
  return resultKey.has(`${p.md}:${p.home}:${p.away}:${hg}-${ag}`);
});
check("every graded pick maps to a real played match", allReal);

console.log(
  `\n${failed === 0 ? "✓" : "✗"} ${failed === 0 ? "Backtest invariants hold" : `${failed} check(s) failed`} — ` +
    `${BACKTEST.hits}/${BACKTEST.graded} (${(BACKTEST.hitRate * 100).toFixed(1)}%) against ` +
    `${(BACKTEST.expectedHitRate * 100).toFixed(1)}% expected`
);

process.exit(failed === 0 ? 0 : 1);
