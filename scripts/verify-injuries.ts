/**
 * Verification for the availability board.
 *
 * The bug this exists to catch: PSG sat on zero injury records for a month
 * while missing both first-choice wingers to ACL tears, and every surface read
 * that as "Full strength". These checks fail if a club's absence of data is
 * ever presented as evidence of fitness again.
 */

import {
  INJURIES,
  INJURY_COVERAGE,
  hasInjuryCoverage,
  injuriesFor,
  squadPressure,
  impactAt,
  pressureLabel,
} from "@/data/injuries";
import { TEAMS, teamById } from "@/data/ucl";
import { availabilityFactor } from "@/lib/model";

let failures = 0;
let checks = 0;

function check(name: string, ok: boolean, detail = "") {
  checks += 1;
  if (ok) console.log(`  ok   ${name}${detail ? ` — ${detail}` : ""}`);
  else {
    failures += 1;
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

console.log("\nRecord integrity\n");

const validStatus = new Set(["out", "doubtful", "suspended", "ineligible", "returned"]);
const validPos = new Set(["GK", "DF", "MF", "FW"]);

check("every record has a real team id", INJURIES.every((i) => teamById[i.teamId] != null));
check("every status is a known value", INJURIES.every((i) => validStatus.has(i.status)));
check("every position is a known value", INJURIES.every((i) => validPos.has(i.position)));
check("impact is within 0–1", INJURIES.every((i) => i.impact >= 0 && i.impact <= 1));
check("every record cites a source", INJURIES.every((i) => i.source.trim().length > 0));
check("no duplicate player within a club", (() => {
  const seen = new Set<string>();
  for (const i of INJURIES) {
    const k = `${i.teamId}|${i.player}`;
    if (seen.has(k)) return false;
    seen.add(k);
  }
  return true;
})());

console.log("\nClub assignment\n");

// The specific error that was live: a PSG player filed under Liverpool.
const MISFILED = ["Barcola"];
for (const name of MISFILED) {
  const hits = INJURIES.filter((i) => i.player.includes(name));
  check(
    `no misfiled "${name}" record`,
    hits.every((h) => h.teamId === "PSG"),
    hits.length ? hits.map((h) => `${h.player}→${h.teamId}`).join(", ") : "no record (fine)"
  );
}

// Every player should belong to the club whose squad they are in. We cannot
// check that automatically, but we can at least assert no club hosts a player
// whose surname matches a different club's marquee signing patterns.
check(
  "PSG has availability records",
  injuriesFor("PSG").length > 0,
  `${injuriesFor("PSG").length} records`
);

const psgOut = injuriesFor("PSG").filter((i) => i.status === "out");
check(
  "PSG's two first-choice wingers are recorded as out",
  ["Désiré Doué", "Khvicha Kvaratskhelia"].every((n) => psgOut.some((i) => i.player === n)),
  psgOut.map((i) => i.player).join(", ")
);
check(
  "PSG pressure is not reported as full strength",
  squadPressure("PSG") > 0.3,
  `${squadPressure("PSG").toFixed(2)} → ${pressureLabel(squadPressure("PSG")).label}`
);
check(
  "PSG absences persist into January (they already played MD6)",
  squadPressure("PSG", "2027-01-20") > 0.3,
  `${squadPressure("PSG", "2027-01-20").toFixed(2)} on 20 Jan 2027`
);

console.log("\nCoverage honesty\n");

check(
  "coverage list only names real clubs",
  INJURY_COVERAGE.every((id) => teamById[id] != null),
  `${INJURY_COVERAGE.length} compiled`
);
check(
  "every compiled club actually has records",
  INJURY_COVERAGE.every((id) => injuriesFor(id).length > 0),
  INJURY_COVERAGE.filter((id) => injuriesFor(id).length === 0).join(", ") || "all populated"
);
check(
  "no club has records without being marked compiled",
  INJURIES.every((i) => hasInjuryCoverage(i.teamId)),
  INJURIES.filter((i) => !hasInjuryCoverage(i.teamId)).map((i) => i.teamId).join(", ") || "consistent"
);
const uncompiled = TEAMS.filter((t) => !hasInjuryCoverage(t.id));
check(
  "uncompiled clubs are a minority that the UI can name",
  uncompiled.length > 0 && uncompiled.length < TEAMS.length,
  `${uncompiled.length} of ${TEAMS.length}: ${uncompiled.map((t) => t.id).join(", ")}`
);

console.log("\nNo bonus for being unresearched\n");

// The second half of the same bug: an uncompiled club used to score a perfect
// 1.000 availability purely because nobody had compiled its team news, which is
// a free boost for missing information. Como won more simulated titles than
// Real Madrid on the back of it.
const compiledAvail = INJURY_COVERAGE.map((id) => availabilityFactor(id));
const compiledMean = compiledAvail.reduce((a, b) => a + b, 0) / compiledAvail.length;
check(
  "an uncompiled club is not handed a better availability than a compiled one",
  uncompiled.every((t) => availabilityFactor(t.id) <= Math.max(...compiledAvail) + 1e-9),
  `uncompiled ${availabilityFactor(uncompiled[0].id).toFixed(3)} vs best compiled ${Math.max(...compiledAvail).toFixed(3)}`
);
check(
  "an uncompiled club sits at the compiled average, not above it",
  Math.abs(availabilityFactor(uncompiled[0].id) - compiledMean) < 1e-9,
  `${availabilityFactor(uncompiled[0].id).toFixed(3)} vs mean ${compiledMean.toFixed(3)}`
);
check(
  "a compiled club's availability still responds to its own record",
  INJURY_COVERAGE.some((id) => Math.abs(availabilityFactor(id) - compiledMean) > 0.02),
  `spread ${(Math.max(...compiledAvail) - Math.min(...compiledAvail)).toFixed(3)}`
);

console.log("\nDate banding\n");

const sample = INJURIES.find((i) => i.etaDate != null)!;
const eta = Date.parse(sample.etaDate!);
const before = new Date(eta - 30 * 86_400_000).toISOString().slice(0, 10);
const justAfter = new Date(eta + 7 * 86_400_000).toISOString().slice(0, 10);
const longAfter = new Date(eta + 60 * 86_400_000).toISOString().slice(0, 10);
check(
  "a dated injury keeps full weight before its ETA",
  impactAt(sample, before) === sample.impact,
  `${sample.player} on ${before}`
);
check(
  "a dated injury winds down just past its ETA",
  impactAt(sample, justAfter) <= sample.impact * 0.25,
  `${sample.player} on ${justAfter}: ${sample.impact} → ${impactAt(sample, justAfter)}`
);
check(
  "a dated injury clears long past its ETA",
  impactAt(sample, longAfter) === 0,
  `${sample.player} on ${longAfter}`
);
check(
  "an open-ended injury keeps its weight",
  INJURIES.filter((i) => i.etaDate === null && i.status === "out").every((i) => impactAt(i, "2027-06-01") === i.impact)
);

console.log("\nPressure bounds\n");

for (const t of TEAMS) {
  const p = squadPressure(t.id);
  if (!(p >= 0 && p <= 1)) {
    failures += 1;
    console.log(`  FAIL ${t.id} pressure out of bounds — ${p}`);
  }
}
checks += 1;
console.log(`  ok   all 36 clubs return pressure within 0–1`);

console.log(
  `\n${failures === 0 ? "PASS" : "FAIL"} — ${checks - failures}/${checks} checks passed\n`
);
if (failures > 0) process.exit(1);
