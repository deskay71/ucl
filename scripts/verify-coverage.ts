/**
 * Invariants for the coverage spread.
 *
 * The spread is a conditional re-read of the scoreline grid, so it is checkable
 * without a dataset: the conditional probability must equal the joint mass over
 * the pick's mass, computed independently here straight from `settles()`.
 *
 * The failure this guards against is subtle and invisible on a page: quoting a
 * "leg" that is arithmetically independent of the pick and presenting it as a
 * consequence of it.
 */

import { ANALYSES, UPCOMING_ANALYSES, settles, type MatchAnalysis } from "@/lib/model";
import { coverageFor, type CoverageLeg } from "@/lib/coverage";

let failures = 0;
const fail = (msg: string) => {
  failures += 1;
  console.error(`  ✗ ${msg}`);
};
const ok = (msg: string) => console.log(`  ✓ ${msg}`);

const EPS = 1e-9;

/** Independent ground truth: recompute both masses by brute force. */
function brute(analysis: MatchAnalysis, pickKey: string, legKey: string) {
  const { matrix } = analysis.grid;
  let pickMass = 0;
  let joint = 0;
  for (let x = 0; x < matrix.length; x += 1) {
    for (let y = 0; y < matrix[x].length; y += 1) {
      const p = matrix[x][y];
      const inPick = settles(pickKey, x, y);
      if (!inPick) continue;
      pickMass += p;
      if (settles(legKey, x, y)) joint += p;
    }
  }
  return { pickMass, joint };
}

// 1. Every spread is non-empty and every leg satisfies the conditional identity.
let legsChecked = 0;
for (const analysis of UPCOMING_ANALYSES) {
  const legs = coverageFor(analysis, analysis.best, { limit: 40 });
  if (legs.length === 0) {
    fail(`${analysis.fixture.id}: no coverage legs for pick ${analysis.best.key}`);
    continue;
  }
  for (const leg of legs) {
    const { pickMass, joint } = brute(analysis, analysis.best.key, leg.key);
    const expected = joint / pickMass;
    if (Math.abs(leg.conditional - expected) > 1e-6) {
      fail(
        `${analysis.fixture.id} ${leg.key}: conditional ${leg.conditional.toFixed(6)} ` +
          `but brute force says ${expected.toFixed(6)}`
      );
    }
    // Zero is legitimate and meaningful (the leg cannot settle if the pick
    // does); anything above 1 is not.
    if (!(leg.conditional >= 0 && leg.conditional <= 1 + EPS)) {
      fail(`${analysis.fixture.id} ${leg.key}: conditional out of range (${leg.conditional})`);
    }
    if (leg.conditional === 0 && leg.relation !== "conflicting") {
      fail(`${analysis.fixture.id} ${leg.key}: impossible leg not flagged conflicting`);
    }
    // An entailed leg must be a genuine subset, not a rounding coincidence.
    if (leg.implied && Math.abs(joint - pickMass) > 1e-9) {
      fail(`${analysis.fixture.id} ${leg.key}: claimed entailed but joint < pick mass`);
    }
    // A reinforcing leg must actually be raised by the pick.
    if (leg.relation === "reinforcing" && !(leg.conditional > leg.unconditional)) {
      fail(`${analysis.fixture.id} ${leg.key}: reinforcing but not raised by the pick`);
    }
    // A conflicting leg must actually be suppressed by the pick (or be
    // impossible alongside it). Probability level is not part of the test: a
    // rarely-settling leg that the pick raises is reinforcing, not conflicting.
    if (leg.relation === "conflicting" && leg.conditional > 1e-12) {
      if (!(leg.conditional < leg.unconditional)) {
        fail(
          `${analysis.fixture.id} ${leg.key}: conflicting but the pick does not lower it ` +
            `(${(leg.conditional * 100).toFixed(0)}% given vs ${(leg.unconditional * 100).toFixed(0)}% alone)`
        );
      }
    }
    legsChecked += 1;
  }
}
if (legsChecked > 0) ok(`conditional identity holds on ${legsChecked} legs across ${UPCOMING_ANALYSES.length} fixtures`);

// 2. Determinism: the same fixture must produce the same spread twice.
for (const analysis of ANALYSES.slice(0, 5)) {
  const a = coverageFor(analysis, analysis.best, { limit: 40 });
  const b = coverageFor(analysis, analysis.best, { limit: 40 });
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    fail(`${analysis.fixture.id}: coverage spread is not deterministic`);
  }
}
if (failures === 0) ok("spread is deterministic across repeated evaluation");

// 3. The headline pick must never appear as its own coverage leg.
for (const analysis of UPCOMING_ANALYSES) {
  const legs = coverageFor(analysis, analysis.best, { limit: 40 });
  if (legs.some((l) => l.key === analysis.best.key)) {
    fail(`${analysis.fixture.id}: pick ${analysis.best.key} appears as its own leg`);
  }
}
if (failures === 0) ok("the pick is never offered as its own coverage leg");

// 4. Ordering: reinforcing first, conflicting last.
for (const analysis of UPCOMING_ANALYSES) {
  const legs = coverageFor(analysis, analysis.best, { limit: 40 });
  const rank = { reinforcing: 0, entailed: 1, independent: 2, conflicting: 3 } as const;
  for (let i = 1; i < legs.length; i += 1) {
    if (rank[legs[i - 1].relation] > rank[legs[i].relation]) {
      fail(`${analysis.fixture.id}: legs not grouped by relation at row ${i}`);
      break;
    }
  }
}
if (failures === 0) ok("legs are grouped: reinforcing, entailed, independent, conflicting");

// 5. A redundant leg must be flagged as entailed, not sold as a second pick.
//    1X2 Home strictly entails "No draw" on every possible scoreline.
for (const analysis of ANALYSES) {
  const pick = analysis.markets.find((m) => m.key === "1");
  if (!pick) continue;
  const legs = coverageFor(analysis, pick, { limit: 40 });
  const nodraw = legs.find((l) => l.key === "1x");
  if (!nodraw) {
    fail(`${analysis.fixture.id}: 1X2 Home spread omits No draw`);
  } else if (nodraw.relation !== "entailed" || Math.abs(nodraw.conditional - 1) > 1e-9) {
    fail(
      `${analysis.fixture.id}: 1X2 Home does not flag No draw as entailed ` +
        `(${nodraw.relation}, ${(nodraw.conditional * 100).toFixed(2)}%)`
    );
  }
}
if (failures === 0) ok("Home win flags No draw as entailed at 100%");

// 6. Re-pricing honesty: at least one fixture must show a strongly raised leg,
//    otherwise the feature is decorative.
const strongest = UPCOMING_ANALYSES.map((a) =>
  coverageFor(a, a.best, { limit: 40 })
    .filter((l: CoverageLeg) => l.relation === "reinforcing")
    .sort((x, y) => y.lift - x.lift)[0]
).sort((x, y) => (y?.lift ?? 0) - (x?.lift ?? 0))[0];
if (!strongest || strongest.lift < 0.05) {
  fail(`no fixture has a reinforcing leg worth more than 5 points (best ${strongest?.lift})`);
} else {
  ok(
    `strongest lift: ${strongest.short} ${(strongest.conditional * 100).toFixed(0)}% given the pick ` +
      `vs ${(strongest.unconditional * 100).toFixed(0)}% alone (+${(strongest.lift * 100).toFixed(0)} pts)`
  );
}

if (failures === 0) {
  console.log(`\n✓ Coverage spread holds — ${legsChecked} conditional legs verified`);
} else {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}
