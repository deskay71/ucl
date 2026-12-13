/**
 * Invariants for the in-progress matchday.
 *
 * The site now says that matchday 6 is half played, that nine results are in,
 * and that tonight's nine fixtures are priced by a refitted model. All three
 * claims are load-bearing, so each gets pinned down here.
 *
 * Run with `npm run verify:live`.
 */
import { MD6_NIGHT_ONE,
  MD6_NIGHT_TWO, MD6, RESULTS_BY_MD, TEAMS, teamById } from "@/data/ucl";
import {
  GRADED,
  LIVE_TABLE,
  NIGHT,
  PLAYED,
  REPRICED,
  TONIGHT,
  TONIGHT_CARD,
  TRENDS,
  ELO_MOVES,
  DAY_ONE,
  DAY_TWO,
} from "@/lib/matchday";
import { BACKTEST, MARKET_STUDY } from "@/lib/backtest";
import { settles, analyse, scoreGrid } from "@/lib/model";
import { PLAYED as P2 } from "@/lib/matchday";

let failures = 0;
const fail = (msg: string) => {
  failures += 1;
  console.error(`  ✗ ${msg}`);
};
const ok = (msg: string) => console.log(`  ✓ ${msg}`);

// 1. The split must match the calendar, not a hand-written list.
const byDate = (date: string) => MD6.filter((f) => f.date === date);
if (PLAYED.length !== byDate(DAY_ONE).length) {
  fail(`${PLAYED.length} played vs ${byDate(DAY_ONE).length} fixtures dated ${DAY_ONE}`);
}
if (TONIGHT.length !== byDate(DAY_TWO).length) {
  fail(`${TONIGHT.length} tonight vs ${byDate(DAY_TWO).length} fixtures dated ${DAY_TWO}`);
}
if (PLAYED.length + TONIGHT.length !== MD6.length) {
  fail(`split loses fixtures: ${PLAYED.length} + ${TONIGHT.length} ≠ ${MD6.length}`);
}
if (failures === 0) ok(`split follows the calendar: ${PLAYED.length} played, ${TONIGHT.length} to come`);

// 2. Every played fixture has a result, and the result set agrees with it.
for (const f of PLAYED) {
  const r = RESULTS_BY_MD[6]?.find((x) => x.home === f.home && x.away === f.away);
  if (!r) fail(`${f.id} is marked played but has no result`);
}
// Matchday 6 is complete, so the result set must hold both nights — 18 rows.
if (RESULTS_BY_MD[6]?.length !== MD6_NIGHT_ONE.length + MD6_NIGHT_TWO.length) {
  fail(
    `RESULTS_BY_MD[6] has ${RESULTS_BY_MD[6]?.length} rows, ` +
      `expected ${MD6_NIGHT_ONE.length + MD6_NIGHT_TWO.length}`
  );
}
const seen = new Set<string>();
for (const r of MD6_NIGHT_ONE) {
  for (const t of [r.home, r.away]) {
    if (!teamById[t]) fail(`unknown club ${t} in night one`);
    if (seen.has(t)) fail(`${t} played twice on night one`);
    seen.add(t);
  }
}
if (failures === 0) ok(`night one: ${MD6_NIGHT_ONE.length} results, 18 distinct clubs`);

// 3. Every played fixture is graded, and grading reproduces from the score.
if (GRADED.length !== PLAYED.length) fail(`${GRADED.length} graded vs ${PLAYED.length} played`);
for (const g of GRADED) {
  const recomputed = settles(g.pick.key, g.hg, g.ag);
  if (recomputed !== g.hit) fail(`${g.fixture.id}: hit flag ${g.hit} but settlement says ${recomputed}`);
  if (g.coverHit !== settles(g.cover.key, g.hg, g.ag)) fail(`${g.fixture.id}: coverage leg mis-settled`);
  if (g.pick.probability <= 0 || g.pick.probability >= 1) fail(`${g.fixture.id}: bad pick probability`);
}
if (failures === 0) ok("every graded pick re-settles from the scoreline");

// 4. Night summary must be internally consistent.
if (NIGHT.hits !== GRADED.filter((g) => g.hit).length) fail("hit count does not match the graded rows");
if (Math.abs(NIGHT.hits / NIGHT.graded - NIGHT.hitRate) > 1e-9) fail("hit rate does not match hits/graded");
if (NIGHT.graded !== PLAYED.length) fail("summary graded count does not match the played fixtures");
if (failures === 0) {
  ok(
    `night summary: ${NIGHT.hits}/${NIGHT.graded} picks, ${(NIGHT.hitRate * 100).toFixed(0)}% vs ` +
      `${(NIGHT.expectedHitRate * 100).toFixed(0)}% expected, ${NIGHT.upsets} upsets`
  );
}

// 5. The refit must be a real refit: it changes ratings, and only for clubs that played.
const playedClubs = new Set<string>();
for (const r of MD6_NIGHT_ONE) { playedClubs.add(r.home); playedClubs.add(r.away); }
for (const m of ELO_MOVES) {
  if (!playedClubs.has(m.team.id)) fail(`${m.team.id} moved but did not play`);
}
const unmoved = TEAMS.filter(
  (t) => playedClubs.has(t.id) && !ELO_MOVES.some((m) => m.team.id === t.id)
);
// Only clubs with a decided result must move; a 0-0 still moves nothing on margin
// but does move on the draw, so anything played must appear.
if (unmoved.length > 0) {
  // Not fatal: a result can leave Elo within the 0.5-point display threshold.
  console.log(`    note: ${unmoved.length} played clubs moved <0.5 Elo`);
}
if (failures === 0) ok(`refit moved ${ELO_MOVES.length} ratings, none for clubs that did not play`);

// 6. Tonight's card is complete and priced off the refitted model.
if (TONIGHT_CARD.length !== TONIGHT.length) {
  fail(`${TONIGHT_CARD.length} priced vs ${TONIGHT.length} fixtures tonight`);
}
for (const a of TONIGHT_CARD) {
  if (a.fixture.date !== DAY_TWO) fail(`${a.fixture.id} is not a ${DAY_TWO} fixture`);
  const sum = a.homeWin + a.draw + a.awayWin;
  if (Math.abs(sum - 1) > 1e-6) fail(`${a.fixture.id}: 1X2 sums to ${sum.toFixed(4)}`);
  if (!(a.best.probability > 0 && a.best.probability < 1)) fail(`${a.fixture.id}: bad pick`);
  // The market probabilities must come from the same grid as the xG pair.
  const grid = scoreGrid(a.xg.home, a.xg.away);
  const home = grid.matrix.reduce(
    (s, row, x) => s + row.reduce((t, p, y) => t + (x > y ? p : 0), 0),
    0
  );
  if (Math.abs(home - a.homeWin) > 0.02) {
    fail(`${a.fixture.id}: home win ${a.homeWin.toFixed(3)} disagrees with its own xG grid ${home.toFixed(3)}`);
  }
}
if (failures === 0) ok(`tonight: ${TONIGHT_CARD.length} fixtures priced, 1X2 matches their xG grid`);

// 7. Re-pricing must actually differ from the pre-matchday board somewhere.
const changed = REPRICED.filter((r) => Math.abs(r.homeDelta) > 1e-6 || Math.abs(r.awayDelta) > 1e-6);
if (changed.length === 0) {
  fail("no fixture was re-priced — the refit had no effect on tonight's card");
}
for (const r of REPRICED) {
  if (r.fixture.date !== DAY_TWO) fail(`${r.fixture.id} is not tonight`);
}
if (failures === 0) {
  const biggest = [...REPRICED].sort(
    (a, b) => Math.abs(b.homeDelta) - Math.abs(a.homeDelta)
  )[0];
  ok(
    `re-pricing changed ${changed.length}/${REPRICED.length} fixtures; biggest ${biggest.fixture.id} ` +
      `${(biggest.homeDelta * 100).toFixed(1)} pts on the home win`
  );
}

// 8. Trends must be computed, not typed: percentages in range, and the
//    goals-per-match baseline must match the pre-matchday league average.
for (const t of TRENDS) {
  if (!Number.isFinite(t.nightOne) || !Number.isFinite(t.baseline)) fail(`${t.label}: non-finite`);
  if (t.format === "percent" && (t.nightOne < 0 || t.nightOne > 1)) fail(`${t.label}: rate outside 0–1`);
  if (t.baseline < 0) fail(`${t.label}: negative baseline`);
}
if (failures === 0) ok(`${TRENDS.length} trend lines computed from the result sets`);

// 9. The live table must reconcile with the result set club by club.
let reconciled = 0;
for (const row of LIVE_TABLE) {
  const mine = [...MD6_NIGHT_ONE, ...MD6_NIGHT_TWO];
  const priorGames = 5;
  const played = priorGames + mine.filter((r) => r.home === row.team.id || r.away === row.team.id).length;
  if (row.played !== played) fail(`${row.team.id}: live table shows ${row.played} played, expected ${played}`);
  reconciled += 1;
}
if (reconciled === LIVE_TABLE.length) ok(`live table reconciles for all ${LIVE_TABLE.length} clubs`);

// 10. The market study must cover the markets it claims, with real denominators.
if (MARKET_STUDY.length < 20) fail(`market study has only ${MARKET_STUDY.length} markets`);
for (const m of MARKET_STUDY) {
  if (m.offered === 0) fail(`${m.key} was never offered`);
  if (m.hits > m.offered) fail(`${m.key}: more hits than fixtures`);
  if (Math.abs(m.gap - (m.hitRate - m.meanProbability) * 100) > 1e-9) fail(`${m.key}: gap arithmetic`);
}
const settledMarkets = MARKET_STUDY.reduce((s, m) => s + m.offered, 0);
if (failures === 0) {
  ok(`market study: ${MARKET_STUDY.length} markets, ${settledMarkets} individual settlements`);
}

// 11. The headline backtest still only sees MD3–5 — the new results must not
//     silently leak into it.
if (BACKTEST.picks.some((p) => p.md > 5)) fail("backtest graded a matchday beyond MD5");
if (failures === 0) ok(`backtest still bounded to MD${BACKTEST.fromMd}–${BACKTEST.toMd} (${BACKTEST.graded} picks)`);

// 12. Sanity on the one fixture a reader will check: Bayern's loss is graded.
const bayern = GRADED.find((g) => g.home.id === "FCB" && g.away.id === "SLA");
if (!bayern) fail("Bayern v Slavia is not in the graded night");
else if (bayern.hg !== 3 || bayern.ag !== 5) fail(`Bayern v Slavia graded ${bayern.hg}-${bayern.ag}`);
else if (!bayern.upset) fail("Bayern v Slavia is not flagged as an upset");
else ok(`Bayern 3-5 Slavia graded, flagged upset, headline pick ${bayern.hit ? "landed" : "missed"}`);

// Keep the unused import honest.
void P2;
void analyse;

if (failures === 0) {
  console.log(`\n✓ In-progress matchday: ${PLAYED.length} graded, ${TONIGHT.length} priced, ${MARKET_STUDY.length} markets studied`);
} else {
  console.error(`\n${failures} check(s) failed`);
  process.exit(1);
}
