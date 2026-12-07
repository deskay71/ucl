/**
 * Invariants for the knockout simulation.
 *
 * A Monte Carlo bracket fails quietly: the odds still look plausible while the
 * bracket is structurally impossible. These checks pin the arithmetic that makes
 * the numbers meaningful.
 *
 * Run with: npm run verify:knockout
 */

import { SEASON_SIMULATION, PROJECTIONS } from "@/lib/model";
import { TEAMS } from "@/data/ucl";
import { simulateKnockout, simulateTournament } from "@/lib/knockout";

let failed = 0;
function check(label: string, ok: boolean, detail = "") {
  console.log(`${ok ? "✓" : "✗"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (!ok) failed++;
}

const sim = simulateTournament(SEASON_SIMULATION.tables);
const sum = (key: "playoff" | "r16" | "quarter" | "semi" | "final" | "champion") =>
  Object.values(sim.reach).reduce((s, r) => s + r[key], 0);

// 1. The bracket must contain exactly the right number of places at each stage.
//    A tournament has 16 playoff clubs, 16 R16 places, 8 quarter-finalists,
//    4 semi-finalists, 2 finalists and 1 champion.
const expectations: [Parameters<typeof sum>[0], number][] = [
  ["playoff", 16],
  ["r16", 16],
  ["quarter", 8],
  ["semi", 4],
  ["final", 2],
  ["champion", 1],
];
for (const [key, expected] of expectations) {
  const got = sum(key);
  check(
    `${key} places sum to ${expected}`,
    Math.abs(got - expected) < 0.02,
    `${got.toFixed(2)}`
  );
}

// 2. Reaching a later round must be no more likely than reaching an earlier one.
//    This is the check that catches a mis-wired bracket.
let monotonic = true;
for (const t of TEAMS) {
  const r = sim.reach[t.id];
  if (r.r16 < r.quarter - 1e-9 || r.quarter < r.semi - 1e-9 || r.semi < r.final - 1e-9 || r.final < r.champion - 1e-9) {
    monotonic = false;
    console.log(
      `   ${t.code}: r16=${r.r16.toFixed(3)} qf=${r.quarter.toFixed(3)} sf=${r.semi.toFixed(3)} f=${r.final.toFixed(3)} ch=${r.champion.toFixed(3)}`
    );
  }
}
check("reach probabilities decrease round by round for every club", monotonic);

// 3. Every probability is a probability.
const inRange = Object.values(sim.reach).every((r) =>
  [r.playoff, r.r16, r.quarter, r.semi, r.final, r.champion].every((v) => v >= 0 && v <= 1 + 1e-9)
);
check("all probabilities lie in [0, 1]", inRange);

// 4. The simulation must be reproducible: same inputs, same seed, same numbers.
const again = simulateTournament(SEASON_SIMULATION.tables);
const identical = TEAMS.every(
  (t) => Math.abs(again.reach[t.id].champion - sim.reach[t.id].champion) < 1e-12
);
check("rerunning produces identical output (fixed seed)", identical);

// 5. A hand-built bracket must resolve toward strength. Use the club the model
//    itself rates highest (highest simulated title share) rather than assuming
//    a big name is the strongest side — in this model PSG outranks Real Madrid.
const elite = Object.entries(sim.reach).sort((a, b) => b[1].champion - a[1].champion)[0][0];
const minnow = Object.entries(sim.reach).sort((a, b) => a[1].champion - b[1].champion)[0][0];
const lopsided = Array.from({ length: 400 }, () => {
  const table = [elite, ...TEAMS.map((t) => t.id).filter((id) => id !== elite && id !== minnow), minnow];
  return table;
});
const forced = simulateKnockout(
  lopsided.map((order) => ({ top8: order.slice(0, 8), mid16: order.slice(8, 24) })),
  400
);
check(
  "the model's strongest side wins over a third of titles even from seed 1",
  forced.reach[elite].champion > 0.33,
  `${(forced.reach[elite].champion * 100).toFixed(1)}%`
);
check(
  "the weakest side in the same bracket is never a plausible champion",
  forced.reach[minnow].champion < 0.05,
  `${(forced.reach[minnow].champion * 100).toFixed(1)}%`
);

// 6. Extra time and penalties must be a subset of ties, not more than all of them.
check(
  "penalties are rarer than extra time",
  sim.penaltyRate < sim.extraTimeRate,
  `${(sim.penaltyRate * 100).toFixed(1)}% vs ${(sim.extraTimeRate * 100).toFixed(1)}%`
);

// 7. The bracket is drawn from the league-phase simulation, so a club's R16
//    probability must be at least its top-8 probability from /standings.

const consistent = PROJECTIONS.every((p) => sim.reach[p.teamId].r16 >= p.top8 - 1e-9);
check("R16 probability is never below the top-8 probability", consistent);

console.log(
  `\n${failed === 0 ? "✓" : "✗"} ${failed === 0 ? "Knockout invariants hold" : `${failed} check(s) failed`} — ` +
    `${sim.runs.toLocaleString()} tournaments, seed ${sim.seed}`
);

process.exit(failed === 0 ? 0 : 1);
