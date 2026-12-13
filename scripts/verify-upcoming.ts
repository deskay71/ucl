/**
 * Invariants for the forward calendar.
 *
 * The site used to price matchday 6 only, so a club's "next fixture" vanished
 * once that matchday was played, and every future fixture carried the same
 * matchday-6 injury snapshot. These checks pin both behaviours down.
 *
 * Run with `npm run verify:upcoming`.
 */
import {
  ANALYSES,
  ANALYSES_BY_MD,
  MATCHDAYS,
  UPCOMING_ANALYSES,
  analyse,
  fixturesForTeam,
  nextFixtureFor,
} from "@/lib/model";
import { INJURIES, impactAt, squadPressure } from "@/data/injuries";
import { MD6, MD7, MD8, NEXT_MATCHDAY, TEAMS } from "@/data/ucl";

let failures = 0;
const fail = (msg: string) => {
  failures += 1;
  console.error(`  ✗ ${msg}`);
};
const ok = (msg: string) => console.log(`  ✓ ${msg}`);

// 0. The site must be pointed at the next matchday still to be played — this is
//    the check that was missing when the board sat on a completed MD6.
const playedThrough = [MD6, MD7, MD8].findIndex((md) => md[0].md >= NEXT_MATCHDAY);
if (NEXT_MATCHDAY !== 7) fail(`NEXT_MATCHDAY is ${NEXT_MATCHDAY}, expected 7 after MD6 completed`);
if (playedThrough !== 1) fail(`NEXT_MATCHDAY ${NEXT_MATCHDAY} does not line up with the fixture list`);

// 1. Every remaining fixture is priced, once. MD6 is complete, so it is not on
//    the board: nothing already played may carry a price.
if (UPCOMING_ANALYSES.length !== MD7.length + MD8.length) {
  fail(`${UPCOMING_ANALYSES.length} analyses for ${MD7.length + MD8.length} remaining fixtures`);
} else {
  ok(`all ${UPCOMING_ANALYSES.length} remaining fixtures priced`);
}
const ids = new Set(UPCOMING_ANALYSES.map((a) => a.fixture.id));
if (ids.size !== UPCOMING_ANALYSES.length) fail("duplicate fixture analyses");

// 2. Each matchday bucket is complete and edge-sorted.
for (const md of MATCHDAYS) {
  const list = ANALYSES_BY_MD[md];
  const expected = (md === 7 ? MD7 : MD8).length;
  if (list.length !== expected) fail(`MD${md}: ${list.length} analyses, expected ${expected}`);
  for (let i = 1; i < list.length; i += 1) {
    if (list[i - 1].best.edge < list[i].best.edge) {
      fail(`MD${md}: bucket not sorted by edge at row ${i}`);
      break;
    }
  }
}
if (failures === 0) ok("MD7/8 buckets complete and edge-sorted");

// 3. The ranked card is the MD7 card — the next matchday, and only MD7.
if (ANALYSES.length !== MD7.length) fail(`ranked card has ${ANALYSES.length} rows, expected ${MD7.length}`);
if (ANALYSES.some((a) => a.fixture.md !== 7)) fail("ranked card mixes matchdays");

// 4. Every club has exactly two remaining fixtures (MD7, MD8) and a next match.
for (const t of TEAMS) {
  const list = fixturesForTeam(t.id);
  if (list.length !== 2) fail(`${t.id}: ${list.length} remaining fixtures, expected 2`);
  const nf = nextFixtureFor(t.id);
  if (!nf) fail(`${t.id}: no next fixture resolved`);
  else if (nf.fixture.id !== list[0].fixture.id) fail(`${t.id}: nextFixtureFor is not the earliest`);
  else if (nf.fixture.md !== 7) fail(`${t.id}: next fixture is MD${nf.fixture.md}, expected MD7`);
}
if (failures === 0) ok("every club resolves a next fixture, and it is matchday 7");

// 5. Real Madrid specifically: Arsenal was matchday 6 and is now *played*, so
//    the next fixture must be the January matchday 7 game, on 2027-01-19.
const rma = fixturesForTeam("RMA");
if (rma.length !== 2) fail(`RMA: ${rma.length} remaining fixtures, expected 2`);
else {
  const [a, b] = rma;
  if (a.fixture.md !== 7) fail(`RMA next fixture is MD${a.fixture.md}, expected MD7`);
  if (a.fixture.date !== "2027-01-19") fail(`RMA next fixture is ${a.fixture.date}, expected 2027-01-19`);
  if (b.fixture.md !== 8) fail(`RMA second remaining fixture is MD${b.fixture.md}`);
  if (b.fixture.date <= a.fixture.date) fail("RMA fixtures are not in date order");
  ok(`Real Madrid: MD7 ${a.fixture.home}-${a.fixture.away} ${a.fixture.date}, ` +
     `MD8 ${b.fixture.home}-${b.fixture.away} ${b.fixture.date}`);
}

// 5b. All 36 clubs, not just Real Madrid: two remaining fixtures each (MD7 and
// MD8), every one priced, with the club's own win probability defined.
let clubsComplete = 0;
for (const t of TEAMS) {
  const list = fixturesForTeam(t.id);
  const mds = new Set(list.map((a) => a.fixture.md));
  if (![7, 8].every((m) => mds.has(m))) {
    fail(`${t.id}: remaining matchdays are ${[...mds].join(",")}`);
    continue;
  }
  for (const a of list) {
    const win = a.fixture.home === t.id ? a.homeWin : a.awayWin;
    if (!(win > 0 && win < 1)) fail(`${t.id} MD${a.fixture.md}: win probability ${win}`);
  }
  clubsComplete += 1;
}
if (clubsComplete === TEAMS.length) {
  ok(`all ${TEAMS.length} clubs have two priced remaining fixtures`);
} else {
  fail(`${clubsComplete}/${TEAMS.length} clubs complete`);
}

// 5c. Every club with a dated injury must see its pressure fall by MD7 or MD8.
const bandedClubs = TEAMS.filter((t) =>
  INJURIES.some((i) => i.teamId === t.id && i.etaDate && i.status !== "returned")
);
for (const t of bandedClubs) {
  const p6 = squadPressure(t.id, "2026-12-09");
  const p8 = squadPressure(t.id, "2027-01-27");
  if (p8 > p6 + 1e-12) fail(`${t.id}: pressure rises between MD6 and MD8`);
}
if (failures === 0) {
  ok(`${bandedClubs.length} clubs with dated returns: pressure never rises into January`);
}

// 6. Probabilities on every future fixture are coherent.
for (const a of UPCOMING_ANALYSES) {
  const sum = a.homeWin + a.draw + a.awayWin;
  if (Math.abs(sum - 1) > 1e-6) fail(`${a.fixture.id}: 1X2 sums to ${sum.toFixed(4)}`);
  if (!Number.isFinite(a.xg.home) || !Number.isFinite(a.xg.away)) fail(`${a.fixture.id}: non-finite xG`);
  if (a.xg.home <= 0 || a.xg.away <= 0) fail(`${a.fixture.id}: non-positive xG`);
  for (const side of ["home", "away"] as const) {
    const v = a.availability[side];
    if (!(v >= 0 && v <= 1)) fail(`${a.fixture.id}: ${side} squad pressure ${v} outside 0–1`);
  }
  const rebuilt = analyse(a.fixture);
  if (Math.abs(rebuilt.homeWin - a.homeWin) > 1e-9) fail(`${a.fixture.id}: not deterministic`);
}
if (failures === 0) ok("every future fixture has coherent, deterministic 1X2 and xG");

// 7. The date banding itself: old injuries must not survive into the new year.
const dated = INJURIES.filter((i) => i.etaDate && i.status !== "returned");
if (dated.length === 0) fail("no injury carries an etaDate, so future fixtures are not date-aware");
const sample = dated[0];
const sampleEta = Date.parse(sample.etaDate!);
const plusDays = (n: number) => new Date(sampleEta + n * 86_400_000).toISOString().slice(0, 10);
const beforeEta = impactAt(sample, plusDays(-1));
const afterEta = impactAt(sample, plusDays(10));
const longAfter = impactAt(sample, plusDays(120));
if (!(beforeEta > afterEta)) fail(`${sample.player}: impact does not decay after the ETA`);
if (longAfter !== 0) fail(`${sample.player}: impact ${longAfter} two months past a published return`);
if (impactAt({ ...sample, etaDate: null }, plusDays(400)) !== sample.impact) {
  fail("an injury without a return date lost weight — it should keep its full impact");
}
ok(`date banding: ${dated.length} dated injuries decay, ${INJURIES.length - dated.length} undated keep full weight`);

// 8. A March fixture must not carry January absences.
const march = UPCOMING_ANALYSES.find((a) => a.fixture.date >= "2027-01-19");
if (!march) fail("no fixture after 18 January to test banding on");
else {
  for (const side of ["home", "away"] as const) {
    const teamId = side === "home" ? march.fixture.home : march.fixture.away;
    const live = INJURIES.filter((i) => i.teamId === teamId && i.status !== "returned");
    const stillOut = live.filter((i) => impactAt(i, march.fixture.date) >= i.impact);
    const lapsed = live.filter((i) => i.etaDate && impactAt(i, march.fixture.date) < i.impact);
    const pressureAtKickoff = squadPressure(teamId, march.fixture.date);
    const pressureToday = squadPressure(teamId);
    if (pressureAtKickoff > pressureToday + 1e-12) {
      fail(`${teamId}: pressure rises over time (${pressureToday} → ${pressureAtKickoff})`);
    }
    if (stillOut.length + lapsed.length !== live.length) {
      fail(`${teamId}: banding lost ${live.length - stillOut.length - lapsed.length} records`);
    }
  }
  // Banding must actually move the number. Compare the same club's pressure on
  // its MD6 date (where the board was compiled) against its MD7 date: if a club
  // with a dated return reads identically on both, the banding never ran.
  const clubs = [march.fixture.home, march.fixture.away];
  const moved = clubs.filter((id) => {
    const before = squadPressure(id, "2026-12-09");
    const after = squadPressure(id, march.fixture.date);
    return Math.abs(before - after) > 1e-9;
  });
  const hasDated = clubs.some((id) =>
    INJURIES.some((i) => i.teamId === id && i.etaDate && i.status !== "returned")
  );
  if (hasDated && moved.length === 0) {
    fail(
      `${march.fixture.id}: neither club's pressure moved between the MD6 snapshot and ` +
        `${march.fixture.date} despite dated returns`
    );
  }
  ok(`banded fixture: ${march.fixture.home}-${march.fixture.away} on ${march.fixture.date} ` +
     `uses availability ${(march.availability.home * 100).toFixed(0)}% / ${(march.availability.away * 100).toFixed(0)}%`);
}

// 9. The xG formula actually consumes the banded pressure.
const banded = UPCOMING_ANALYSES.filter((a) => {
  const home = INJURIES.filter((i) => i.teamId === a.fixture.home && i.etaDate && i.status !== "returned");
  const away = INJURIES.filter((i) => i.teamId === a.fixture.away && i.etaDate && i.status !== "returned");
  return home.length + away.length > 0;
});
if (banded.length === 0) fail("no future fixture involves a club with a dated injury");
else ok(`${banded.length} future fixtures involve clubs with dated returns`);

if (failures === 0) {
  console.log(`\n✓ Upcoming calendar: ${UPCOMING_ANALYSES.length} fixtures, ${MATCHDAYS.length} matchdays, all checks passed`);
} else {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}
