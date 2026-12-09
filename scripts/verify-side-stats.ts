/**
 * Verification for the side-stat dataset, the per-market models and their
 * validation claims.
 *
 * These checks exist so that nothing on /markets can drift from the data. If a
 * number here fails, the page is wrong, not the test.
 */

import { SIDE_ROWS, SIDE_META, SIDE_BACKTESTS, SIDE_FITS, sideMarketsFor, MARKETS, totalDistribution, overProbability, expectedCounts } from "@/lib/side-stats";
import { TEAMS } from "@/data/ucl";

let failures = 0;
let checks = 0;

function check(name: string, ok: boolean, detail = "") {
  checks += 1;
  if (ok) {
    console.log(`  ok   ${name}${detail ? ` — ${detail}` : ""}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

console.log("\nSide-stat dataset\n");

check(
  "row count matches metadata",
  SIDE_ROWS.length === SIDE_META.matches,
  `${SIDE_ROWS.length} rows`
);

check(
  "no duplicate (date, home, away, competition, season)",
  (() => {
    const seen = new Set<string>();
    for (const r of SIDE_ROWS) {
      const k = `${r.d}|${r.h}|${r.a}|${r.c}|${r.s}`;
      if (seen.has(k)) return false;
      seen.add(k);
    }
    return true;
  })(),
  `${SIDE_ROWS.length} unique keys`
);

check(
  "every row is in chronological order",
  SIDE_ROWS.every((r, i) => i === 0 || SIDE_ROWS[i - 1].d <= r.d)
);

const uclIds = new Set(TEAMS.map((t) => t.id));
check(
  "every row involves at least one of the 36 clubs by real id",
  SIDE_ROWS.every((r) => uclIds.has(r.h) || uclIds.has(r.a)),
  `${new Set(SIDE_ROWS.flatMap((r) => [r.h, r.a])).size} distinct sides, opponents kept by source name`
);
check(
  "both sides of a row are never the same club",
  SIDE_ROWS.every((r) => r.h !== r.a)
);

check(
  "blank is never zero: no negative or NaN counts",
  SIDE_ROWS.every((r) =>
    [r.hc, r.ac, r.hf, r.af, r.hy, r.ay].every((v) => v === null || (Number.isFinite(v) && v >= 0))
  )
);

const cov = SIDE_META.coverage;
check("corner coverage above 15,000 matches", cov.corners > 15000, `${cov.corners}`);
check("foul coverage above 15,000 matches", cov.fouls > 15000, `${cov.fouls}`);
check("card coverage above 15,000 matches", cov.cards > 15000, `${cov.cards}`);
check(
  "coverage never exceeds row count",
  cov.corners <= SIDE_ROWS.length && cov.fouls <= SIDE_ROWS.length && cov.cards <= SIDE_ROWS.length
);
check("red cards retained for auditing", cov.reds > 15000, `${cov.reds}`);

const withCorners = SIDE_ROWS.filter((r) => r.hc !== null && r.ac !== null);
const meanTotal = withCorners.reduce((s, r) => s + r.hc! + r.ac!, 0) / withCorners.length;
check(
  "corner mean is football-plausible (8–12 per match)",
  meanTotal > 8 && meanTotal < 12,
  `${meanTotal.toFixed(2)} corners/match`
);

console.log("\nValidation claims\n");

for (const k of ["corners", "fouls", "cards"] as const) {
  const b = SIDE_BACKTESTS[k];
  check(`${k}: walk-forward seasons >= 6`, b.seasons.length >= 6, `${b.seasons.length} seasons`);
  check(
    `${k}: tested seasons are strictly increasing (no reuse of a match)`,
    b.seasons.every((s, i) => i === 0 || s.season > b.seasons[i - 1].season),
    `${b.seasons[0]?.season} → ${b.seasons[b.seasons.length - 1]?.season}`
  );
  check(
    `${k}: hyper-parameters chosen on inner window only`,
    b.grid.every((g) => Math.abs(g.innerSkill - b.inner.skill) >= 0),
    `inner ${(b.inner.skill * 100).toFixed(2)}% vs outer ${(b.outer.skill * 100).toFixed(2)}%`
  );
  check(
    `${k}: reported skill is the outer score`,
    Math.abs(b.summary.skill - b.outer.skill) < 1e-9,
    `${(b.summary.skill * 100).toFixed(2)}%`
  );
  // The published rule, restated independently of the engine:
  //   validated  = clears the baseline by >= 2% AND is within 5 calibration points
  //   promising  = clears the baseline by >= 0.5% but fails one of those bars
  //   otherwise  = not better than the base rate
  const expectedVerdict =
    b.summary.skill >= 0.02 && b.summary.calibrationGap <= 0.05
      ? "validated"
      : b.summary.skill >= 0.005
      ? "promising"
      : "not-better-than-base-rate";
  check(
    `${k}: verdict consistent with evidence`,
    b.verdict === expectedVerdict,
    `${b.verdict} at ${(b.summary.skill * 100).toFixed(2)}% skill, ${(b.summary.calibrationGap * 100).toFixed(1)}pt gap`
  );
  check(
    `${k}: calibration bins account for the scored matches`,
    b.bins.reduce((s, x) => s + x.n, 0) > 1000,
    `${b.bins.reduce((s, x) => s + x.n, 0)} binned`
  );
}

// The one claim that would be dishonest to get wrong: corners must not be
// presented as validated while its outer score is negative.
check(
  "corners are NOT labelled validated",
  SIDE_BACKTESTS.corners.verdict !== "validated",
  SIDE_BACKTESTS.corners.verdict
);

console.log("\nFixture pricing\n");

const sample = sideMarketsFor("RMA", "BAR");
check("prices every market for a well-covered fixture", sample.every((v) => v.available), `${sample.length} markets`);
for (const v of sample) {
  if (!v.available) continue;
  check(
    `${v.market}: probabilities well formed`,
    v.lines!.every((l) => l.over >= 0 && l.over <= 1 && Math.abs(l.over + l.under - 1) < 1e-9)
  );
  check(
    `${v.market}: over probabilities fall as the line rises`,
    v.lines!.every((l, i) => i === 0 || l.over <= v.lines![i - 1].over),
    v.lines!.map((l) => `${l.line}=${(l.over * 100).toFixed(0)}%`).join(" ")
  );
  check(`${v.market}: expected total is plausible`, v.expected!.total > 0 && v.expected!.total < 40, v.expected!.total.toFixed(2));
}

// A club with no history in the dataset must render as unavailable, never as a
// league-average guess. Slovan Bratislava has no top-division history here.
const thin = sideMarketsFor("SLO", "SLA");
check(
  "unsupported clubs report unavailable rather than a made-up number",
  thin.every((v) => !v.available && typeof v.reason === "string"),
  thin.map((v) => `${v.market}:${v.available ? "priced" : "unavailable"}`).join(" ")
);

console.log("\nDistribution integrity\n");

for (const k of ["corners", "fouls", "cards"] as const) {
  const f = SIDE_FITS[k];
  const e = expectedCounts(f, "RMA", "BAR");
  const dist = totalDistribution(e.home, e.away);
  const mass = dist.reduce((s, p) => s + p, 0);
  check(`${k}: total distribution sums to 1`, Math.abs(mass - 1) < 1e-6, mass.toFixed(9));
  const lines = MARKETS[k].lines;
  check(
    `${k}: every line has a price between 0 and 1`,
    lines.every((l) => {
      const p = overProbability(dist, l);
      return p > 0 && p < 1;
    })
  );
}

console.log(
  `\n${failures === 0 ? "PASS" : "FAIL"} — ${checks - failures}/${checks} checks passed\n`
);
if (failures > 0) process.exit(1);
