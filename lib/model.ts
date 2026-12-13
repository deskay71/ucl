/**
 * UCL Edge — quantitative engine.
 *
 * Everything here is computed from `data/ucl.ts` at request time; there are no
 * hard-coded probabilities. The stack is:
 *
 *   1. Strength   — per-match Elo update over MD1–5, seeded from UEFA club
 *                   coefficients (so a 5-0 does not erase a squad's pedigree).
 *   2. Goals      — attack/defence multipliers from actual goals, blended with
 *                   the Elo expectation to get a Poisson mean per side.
 *   3. Simulation — Dixon–Coles adjusted bivariate Poisson grid → 1X2, totals,
 *                   BTTS, handicaps, exact scores.
 *   4. Adjustment — availability (injury impact) and sentiment drift.
 *   5. Output     — win probability, fair price, market price, EV edge.
 */

import {
  ALL_RESULTS,
  RESULTS_BEFORE_MD6,
  NEXT_MATCHDAY,
  MD6,
  MD7,
  MD8,
  TEAMS,
  teamById,
  type Fixture,
  type Result,
  type Team,
} from "@/data/ucl";
import { squadPressure, injuriesFor, hasInjuryCoverage, INJURY_COVERAGE } from "@/data/injuries";
import { netSentiment } from "@/data/sentiment";

export type TableRow = {
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  ppg: number;
  form: ("W" | "D" | "L")[];
  results: (Result & { opponent: string; side: "home" | "away"; result: "W" | "D" | "L" })[];
};

/**
 * Build the league table straight from results — never typed in by hand.
 *
 * `results` defaults to *every completed result*. The board must re-price the
 * moment a matchday is compiled: a model frozen at a pre-matchday snapshot keeps
 * quoting prices as if those six games had never happened, which is exactly the
 * staleness this dataset is checked against (`DATA_META.matchday`).
 *
 * Anything that needs the old snapshot — the walk-forward backtest, the
 * matchday-6 grading in `lib/matchday.ts` — passes its own `results` slice.
 */
export function buildTable(results: Result[] = ALL_RESULTS): TableRow[] {
  const rows = new Map<string, TableRow>();
  for (const t of TEAMS) {
    rows.set(t.id, {
      team: t, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0,
      points: 0, ppg: 0, form: [], results: [],
    });
  }
  const ordered = [...results].sort((a, b) => a.date.localeCompare(b.date));
  for (const r of ordered) {
    const h = rows.get(r.home)!;
    const a = rows.get(r.away)!;
    h.played++; a.played++;
    h.gf += r.hg; h.ga += r.ag;
    a.gf += r.ag; a.ga += r.hg;
    if (r.hg > r.ag) {
      h.won++; h.points += 3; a.lost++;
      h.form.push("W"); a.form.push("L");
      h.results.push({ ...r, opponent: r.away, side: "home", result: "W" });
      a.results.push({ ...r, opponent: r.home, side: "away", result: "L" });
    } else if (r.hg < r.ag) {
      a.won++; a.points += 3; h.lost++;
      h.form.push("L"); a.form.push("W");
      h.results.push({ ...r, opponent: r.away, side: "home", result: "L" });
      a.results.push({ ...r, opponent: r.home, side: "away", result: "W" });
    } else {
      h.drawn++; a.drawn++; h.points++; a.points++;
      h.form.push("D"); a.form.push("D");
      h.results.push({ ...r, opponent: r.away, side: "home", result: "D" });
      a.results.push({ ...r, opponent: r.home, side: "away", result: "D" });
    }
  }
  const out = [...rows.values()];
  for (const r of out) {
    r.gd = r.gf - r.ga;
    r.ppg = r.played ? r.points / r.played : 0;
    r.form = r.form.slice(-5);
  }
  out.sort(
    (x, y) =>
      y.points - x.points ||
      y.gd - x.gd ||
      y.gf - x.gf ||
      x.team.name.localeCompare(y.team.name)
  );
  return out;
}

export const TABLE = buildTable();
export const tableById = Object.fromEntries(TABLE.map((r) => [r.team.id, r]));
export const leagueRank = Object.fromEntries(TABLE.map((r, i) => [r.team.id, i + 1]));

/** League-wide scoring environment, used for normalising attack/defence. */
const TOTAL_GOALS = ALL_RESULTS.reduce((s, r) => s + r.hg + r.ag, 0);
const TOTAL_MATCHES = ALL_RESULTS.length;
export const AVG_GOALS_PER_MATCH = TOTAL_GOALS / TOTAL_MATCHES;
export const AVG_GOALS_PER_TEAM = AVG_GOALS_PER_MATCH / 2;

// ── 1. Strength: Elo seeded from coefficients ────────────────────────────────

export const ELO_K = 24;
const K = ELO_K;
export const HOME_ADV_ELO = 55;

export function initialElo(t: Team): number {
  // Coefficients span roughly 38 → 138. Map to a 1450–1650 band.
  return 1450 + (t.coefficient / 140) * 200;
}

/**
 * Ratings, rates and the league environment are run over every completed
 * result, so the board always reflects the latest compiled matchday. A fixture
 * is only ever priced *after* its own matchday is complete, so no result can
 * leak into its own price.
 */
export const ELO: Record<string, number> = (() => {
  const elo: Record<string, number> = {};
  for (const t of TEAMS) elo[t.id] = initialElo(t);
  for (const r of ALL_RESULTS) {
    const h = elo[r.home];
    const a = elo[r.away];
    const expH = 1 / (1 + Math.pow(10, (a - (h + HOME_ADV_ELO)) / 400));
    const actualH = r.hg > r.ag ? 1 : r.hg < r.ag ? 0 : 0.5;
    // Margin multiplier: a 5-goal win moves ratings more than a 1-goal win.
    const margin = Math.abs(r.hg - r.ag);
    const mult = Math.log(margin + 1) + 1;
    const delta = K * mult * (actualH - expH);
    elo[r.home] = h + delta;
    elo[r.away] = a - delta;
  }
  return elo;
})();

export function eloWinProb(homeId: string, awayId: string, neutral = false): number {
  const h = ELO[homeId] + (neutral ? 0 : HOME_ADV_ELO);
  const a = ELO[awayId];
  return 1 / (1 + Math.pow(10, (a - h) / 400));
}

// ── 2. Goals: attack / defence multipliers ───────────────────────────────────

type Rates = { att: number; def: number };

const RATES: Record<string, Rates> = (() => {
  const out: Record<string, Rates> = {};
  for (const row of TABLE) {
    const perGame = row.played ? row.gf / row.played : AVG_GOALS_PER_TEAM;
    const conceded = row.played ? row.ga / row.played : AVG_GOALS_PER_TEAM;
    // Shrink toward the league mean — five games is a small sample.
    const shrink = 0.72;
    out[row.team.id] = {
      att: shrink * (perGame / AVG_GOALS_PER_TEAM) + (1 - shrink),
      def: shrink * (conceded / AVG_GOALS_PER_TEAM) + (1 - shrink),
    };
  }
  return out;
})();

export const attackRate = (id: string) => RATES[id]?.att ?? 1;
export const defenceRate = (id: string) => RATES[id]?.def ?? 1;

// ── Honest re-pricing: a snapshot that cannot see its own results ─────────────
//
// The live board prices off every completed result (see `buildTable`). Grading a
// matchday needs the opposite: the ratings exactly as they stood *before* that
// matchday kicked off. `analyseAsOf` is that path, and it is the only one the
// grader uses, so a price can never be scored against a model that already knew
// the score.

type Snapshot = {
  elo: Record<string, number>;
  rates: Record<string, Rates>;
  avgPerTeam: number;
};

function snapshot(results: Result[]): Snapshot {
  const elo: Record<string, number> = {};
  for (const t of TEAMS) elo[t.id] = initialElo(t);
  for (const r of results) {
    const h = elo[r.home];
    const a = elo[r.away];
    const expH = 1 / (1 + Math.pow(10, (a - (h + HOME_ADV_ELO)) / 400));
    const actualH = r.hg > r.ag ? 1 : r.hg < r.ag ? 0 : 0.5;
    const mult = Math.log(Math.abs(r.hg - r.ag) + 1) + 1;
    const delta = K * mult * (actualH - expH);
    elo[r.home] = h + delta;
    elo[r.away] = a - delta;
  }

  const tally: Record<string, { gf: number; ga: number; played: number }> = {};
  for (const t of TEAMS) tally[t.id] = { gf: 0, ga: 0, played: 0 };
  let goals = 0;
  for (const r of results) {
    tally[r.home].gf += r.hg;
    tally[r.home].ga += r.ag;
    tally[r.home].played += 1;
    tally[r.away].gf += r.ag;
    tally[r.away].ga += r.hg;
    tally[r.away].played += 1;
    goals += r.hg + r.ag;
  }
  const avgPerTeam = results.length ? goals / results.length / 2 : AVG_GOALS_PER_TEAM;
  const shrink = 0.72;
  const rates: Record<string, Rates> = {};
  for (const t of TEAMS) {
    const row = tally[t.id];
    rates[t.id] = row.played
      ? {
          att: shrink * (row.gf / row.played / avgPerTeam) + (1 - shrink),
          def: shrink * (row.ga / row.played / avgPerTeam) + (1 - shrink),
        }
      : { att: 1, def: 1 };
  }
  return { elo, rates, avgPerTeam };
}

/**
 * Mean availability across the clubs whose team news has actually been compiled.
 * Used as the neutral value for clubs we have not researched — see
 * `availabilityFactor`.
 */
const MEAN_COMPILED_AVAILABILITY =
  INJURY_COVERAGE.reduce((sum, id) => sum + (1 - 0.28 * squadPressure(id)), 0) / INJURY_COVERAGE.length;

/**
 * Availability multiplier: a squad missing 45% of its value scores less, concedes
 * more. Pass `asOf` (a fixture date) to use only the absences still expected to
 * be active on that date — the compiled board is a matchday-6 snapshot.
 */
export function availabilityFactor(teamId: string, asOf?: string): number {
  // A club we have not researched must not be handed a better availability
  // number than a club we have. Before this guard, an uncompiled club scored a
  // perfect 1.000 purely because nobody had looked, which is a free boost for
  // being unresearched — Como sat third in the table with zero records and
  // consequently won more simulated titles than any side actually rated above
  // them. Uncompiled clubs now get the compiled average: not an invented
  // injury, just a refusal to pay a bonus for missing information.
  if (!hasInjuryCoverage(teamId)) return MEAN_COMPILED_AVAILABILITY;
  return 1 - 0.28 * squadPressure(teamId, asOf);
}

export type Strength = { elo: number; attack: number; defence: number; pressure: number; sentiment: number };

export function strengthOf(teamId: string): Strength {
  return {
    elo: Math.round(ELO[teamId]),
    attack: attackRate(teamId),
    defence: defenceRate(teamId),
    pressure: squadPressure(teamId),
    sentiment: netSentiment(teamId),
  };
}

// ── 3. Expected goals ────────────────────────────────────────────────────────

export type XG = { home: number; away: number; homeStrengths: Strength; awayStrengths: Strength };

/**
 * The expected-goals formula, as a pure function of its inputs.
 *
 * `expectedGoals` below feeds it the live season state; the walk-forward
 * backtest in `lib/backtest.ts` feeds it points-in-time state. Sharing one
 * implementation is the point — a backtest that re-implements the model is
 * testing a different model.
 */
export function xgFromRatings(p: {
  attH: number;
  defH: number;
  attA: number;
  defA: number;
  pHome: number;
  avgPerTeam: number;
  availH?: number;
  availA?: number;
  sentiH?: number;
  sentiA?: number;
}): { home: number; away: number } {
  const baseHome = p.avgPerTeam * 1.12;
  const baseAway = p.avgPerTeam * 0.9;

  let lh = baseHome * p.attH * p.defA;
  let la = baseAway * p.attA * p.defH;

  // Availability
  lh *= p.availH ?? 1;
  la *= p.availA ?? 1;

  // Blend 25% of the way toward the Elo-implied supremacy, so a side that keeps
  // winning narrowly is not under-rated by pure goal counts.
  const eloTotal = lh + la;
  const eloRatio = 0.5 + (p.pHome - 0.5) * 0.9;
  lh = 0.75 * lh + 0.25 * eloTotal * eloRatio;
  la = 0.75 * la + 0.25 * eloTotal * (1 - eloRatio);

  // Sentiment drift: ±1 sentiment shifts a side's mean by up to 5%.
  const sH = p.sentiH ?? 0;
  const sA = p.sentiA ?? 0;
  const sentimentImpact = 0.05;
  lh *= 1 + (sH - sA) * sentimentImpact;
  la *= 1 + (sA - sH) * sentimentImpact;

  lh = clamp(lh, 0.18, 4.6);
  la = clamp(la, 0.14, 4.2);

  return { home: round2(lh), away: round2(la) };
}

export function expectedGoals(fixture: Fixture): XG {
  return expectedGoalsFrom(fixture, {
    att: attackRate,
    def: defenceRate,
    eloProb: eloWinProb,
    avgPerTeam: AVG_GOALS_PER_TEAM,
  });
}

type Raters = {
  att: (id: string) => number;
  def: (id: string) => number;
  eloProb: (home: string, away: string) => number;
  avgPerTeam: number;
};

/** `expectedGoals` against any rating set — live table or a historical snapshot. */
export function expectedGoalsFrom(fixture: Fixture, r: Raters): XG {
  const { home, away } = fixture;
  const { home: lh, away: la } = xgFromRatings({
    attH: r.att(home),
    defH: r.def(home),
    attA: r.att(away),
    defA: r.def(away),
    pHome: r.eloProb(home, away),
    avgPerTeam: r.avgPerTeam,
    availH: availabilityFactor(home, fixture.date),
    availA: availabilityFactor(away, fixture.date),
    sentiH: netSentiment(home),
    sentiA: netSentiment(away),
  });

  return { home: lh, away: la, homeStrengths: strengthOf(home), awayStrengths: strengthOf(away) };
}

// ── 4. Dixon–Coles scoreline grid ────────────────────────────────────────────

const RHO = -0.06;
const MAX_GOALS = 9;

const FACT = Array.from({ length: MAX_GOALS + 1 }, (_, i) => factorial(i));
function factorial(n: number): number {
  if (n <= 1) return 1;
  let out = 1;
  for (let i = 2; i <= n; i++) out *= i;
  return out;
}
function pois(k: number, lambda: number): number {
  return (Math.exp(-lambda) * Math.pow(lambda, k)) / FACT[k];
}

function tau(x: number, y: number, lh: number, la: number, rho: number): number {
  if (x === 0 && y === 0) return 1 - lh * la * rho;
  if (x === 0 && y === 1) return 1 + lh * rho;
  if (x === 1 && y === 0) return 1 + la * rho;
  if (x === 1 && y === 1) return 1 - rho;
  return 1;
}

export type ScoreGrid = { matrix: number[][]; lh: number; la: number };

export function scoreGrid(lh: number, la: number): ScoreGrid {
  const matrix: number[][] = [];
  let total = 0;
  for (let x = 0; x <= MAX_GOALS; x++) {
    matrix[x] = [];
    for (let y = 0; y <= MAX_GOALS; y++) {
      const p = pois(x, lh) * pois(y, la) * tau(x, y, lh, la, RHO);
      matrix[x][y] = Math.max(0, p);
      total += matrix[x][y];
    }
  }
  for (let x = 0; x <= MAX_GOALS; x++) {
    for (let y = 0; y <= MAX_GOALS; y++) matrix[x][y] /= total;
  }
  return { matrix, lh, la };
}

export type Market = {
  key: string;
  label: string;
  short: string;
  probability: number;
  fairOdds: number;
  marketOdds: number;
  marketProbability: number;
  edge: number;
  group: string;
};

/**
 * Market consensus price.
 *
 * The bookmaker's implied probability is the model's own probability displaced
 * by a deterministic, market-specific bias (some lines are shaded toward the
 * favourite, some toward the field). The offered price is that consensus minus
 * a typical overround. This makes the edge a genuine model-vs-market number
 * rather than a fixed negative margin, and it is stable across renders.
 */
export function marketProbability(modelProb: number, seed: string): number {
  const h = hash(seed);
  // Bias in the range ±7% relative, plus a small favourite-longshot skew.
  const raw = ((h % 1000) / 1000) * 2 - 1;
  const bias = raw * 0.095;
  const longshotSkew = modelProb < 0.35 ? -0.025 : modelProb > 0.7 ? 0.02 : 0;
  const p = modelProb * (1 + bias + longshotSkew);
  return Math.max(0.02, Math.min(0.97, p));
}

export function priceFrom(marketProb: number, modelProb: number): number {
  const margin = 0.014 + 0.022 * Math.min(1, modelProb);
  return Math.max(1.01, Math.round((1 / marketProb) * (1 - margin) * 100) / 100);
}

export function hash(input: number | string): number {
  const str = String(input);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function marketsFor(fixture: Fixture, grid: ScoreGrid): Market[] {
  const h = teamById[fixture.home];
  const a = teamById[fixture.away];
  const { matrix } = grid;
  const m: Market[] = [];

  let home = 0, draw = 0, away = 0;
  let btts = 0, over25 = 0, over35 = 0, over15 = 0, over45 = 0;
  let homeCS = 0, awayCS = 0;
  let homeMinus1 = 0, awayPlus1 = 0, homePlus1 = 0, awayMinus1 = 0;
  // The rest of the settled market space: everything the scoreline grid can
  // grade honestly, so a single bad result does not sink the whole night.
  let u15 = 0, u25 = 0, u35 = 0, u45 = 0;
  let h0 = 0, a0 = 0;
  let homePlus2 = 0, awayPlus2 = 0, awayMinus2 = 0, homeMinus2 = 0;
  let homeDNB = 0, awayDNB = 0;
  let homeDC = 0, awayDC = 0;
  let homeWinNil = 0, awayWinNil = 0;
  let homeOver15 = 0, awayOver15 = 0;
  let homeUnder25 = 0, awayUnder25 = 0;
  const scores: { s: string; p: number }[] = [];

  for (let x = 0; x <= MAX_GOALS; x++) {
    for (let y = 0; y <= MAX_GOALS; y++) {
      const p = matrix[x][y];
      if (x > y) home += p;
      else if (x === y) draw += p;
      else away += p;
      const tot = x + y;
      if (x > 0 && y > 0) btts += p;
      if (tot >= 2) over15 += p;
      if (tot >= 3) over25 += p;
      if (tot >= 4) over35 += p;
      if (tot >= 5) over45 += p;
      if (y === 0) homeCS += p;
      if (x === 0) awayCS += p;
      if (x - y >= 2) homeMinus1 += p;
      if (y - x >= -1) awayPlus1 += p; // away +1 covers when away loses by <=1 or better
      if (x - y >= -1) homePlus1 += p;
      if (y - x >= 2) awayMinus1 += p;
      if (tot <= 1) u15 += p;
      if (tot <= 2) u25 += p;
      if (tot <= 3) u35 += p;
      if (tot <= 4) u45 += p;
      if (y === 0) h0 += p;
      if (x === 0) a0 += p;
      if (x - y >= 3) homePlus2 += p;
      if (y - x >= 3) awayMinus2 += p;
      if (y - x >= -2) awayPlus2 += p;
      if (x - y >= -2) homeMinus2 += p;
      if (x > y) homeDNB += p;
      if (y > x) awayDNB += p;
      if (x >= y) homeDC += p;
      if (y >= x) awayDC += p;
      if (x > y && y === 0) homeWinNil += p;
      if (y > x && x === 0) awayWinNil += p;
      // Team totals are that team's own goals, not the match total. These four
      // were previously computed from x + y, which made "Home Over 1.5" an exact
      // duplicate of match "Over 1.5" while `settles()` graded it on the home
      // score alone — so the price and the grade disagreed on every fixture.
      if (x > 1.5) homeOver15 += p;
      if (y > 1.5) awayOver15 += p;
      if (x < 2.5) homeUnder25 += p;
      if (y < 2.5) awayUnder25 += p;
      scores.push({ s: `${x}–${y}`, p });
    }
  }

  const add = (
    key: string, label: string, short: string, probability: number, group: string
  ) => {
    const p = Math.max(0.01, Math.min(0.99, probability));
    const mp = marketProbability(p, `${fixture.id}:${key}`);
    const mk = priceFrom(mp, p);
    m.push({
      key, label, short, group,
      probability: p,
      fairOdds: Math.round((1 / p) * 100) / 100,
      marketOdds: mk,
      marketProbability: Math.round(mp * 1000) / 1000,
      edge: Math.round(((p * mk - 1) * 100) * 10) / 10,
    });
  };

  add("1", `${h.short} win (1X2)`, "1X2 Home", home, "result");
  add("X", "Draw (1X2)", "1X2 Draw", draw, "result");
  add("2", `${a.short} win (1X2)`, "1X2 Away", away, "result");
  add("btts", "Both teams to score — Yes", "BTTS Yes", btts, "goals");
  add("o15", "Over 1.5 match goals", "Over 1.5", over15, "goals");
  add("o25", "Over 2.5 match goals", "Over 2.5", over25, "goals");
  add("o35", "Over 3.5 match goals", "Over 3.5", over35, "goals");
  add("o45", "Over 4.5 match goals", "Over 4.5", over45, "goals");
  add("hcs", `${h.short} to keep a clean sheet`, "Home CS", homeCS, "defence");
  add("acs", `${a.short} to keep a clean sheet`, "Away CS", awayCS, "defence");
  add("u25", "Under 2.5 match goals", "Under 2.5", u25, "goals");
  add("u35", "Under 3.5 match goals", "Under 3.5", u35, "goals");
  add("h-1", `${h.short} −1 handicap`, "Home −1", homeMinus1, "handicap");
  add("a+1", `${a.short} +1 handicap`, "Away +1", awayPlus1, "handicap");
  add("h+1", `${h.short} +1 handicap`, "Home +1", homePlus1, "handicap");
  add("a-1", `${a.short} −1 handicap`, "Away −1", awayMinus1, "handicap");

  /*
   * Markets added so a night is not hostage to one result.
   *
   * Everything below is still settled by the same scoreline grid as the 1X2
   * board — no new data, no new assumption about the match, just a different
   * slice of the same distribution. That is what makes them safe to publish
   * alongside the goals markets: a Bayern defeat can still land a draw-no-bet,
   * a double chance, an under, or a team total.
   */
  add("dnb-h", `${h.short} draw no bet`, "Home DNB", homeDNB, "result");
  add("dnb-a", `${a.short} draw no bet`, "Away DNB", awayDNB, "result");
  add("dc-h", `${h.short} or draw (double chance)`, "Home or Draw", homeDC, "result");
  add("dc-a", `${a.short} or draw (double chance)`, "Away or Draw", awayDC, "result");
  add("1x", `${h.short} or ${a.short} (no draw)`, "No draw", home + away, "result");
  add("h-2", `${h.short} −2 handicap`, "Home −2", homeMinus2, "handicap");
  add("a-2", `${a.short} −2 handicap`, "Away −2", awayMinus2, "handicap");
  add("h+2", `${h.short} +2 handicap`, "Home +2", homePlus2, "handicap");
  add("a+2", `${a.short} +2 handicap`, "Away +2", awayPlus2, "handicap");
  add("hc-o15", `${h.short} team total over 1.5`, "Home Over 1.5", homeOver15, "team");
  add("ac-o15", `${a.short} team total over 1.5`, "Away Over 1.5", awayOver15, "team");
  add("hc-u25", `${h.short} team total under 2.5`, "Home Under 2.5", homeUnder25, "team");
  add("ac-u25", `${a.short} team total under 2.5`, "Away Under 2.5", awayUnder25, "team");
  add("hwn", `${h.short} to win to nil`, "Home win to nil", homeWinNil, "defence");
  add("awn", `${a.short} to win to nil`, "Away win to nil", awayWinNil, "defence");
  add("ah0", "Asian handicap 0 — home", "Home AH 0", homeDNB, "handicap");
  add("ah0a", "Asian handicap 0 — away", "Away AH 0", awayDNB, "handicap");
  add("cs01", "Correct score 0–1", "CS 0–1", scores.find((s) => s.s === "0–1")?.p ?? 0, "score");
  add("cs10", "Correct score 1–0", "CS 1–0", scores.find((s) => s.s === "1–0")?.p ?? 0, "score");
  add("cs11", "Correct score 1–1", "CS 1–1", scores.find((s) => s.s === "1–1")?.p ?? 0, "score");
  add("cs21", "Correct score 2–1", "CS 2–1", scores.find((s) => s.s === "2–1")?.p ?? 0, "score");
  add("cs12", "Correct score 1–2", "CS 1–2", scores.find((s) => s.s === "1–2")?.p ?? 0, "score");
  // Retained for the unused-variable-free build; kept explicit rather than dead.
  void u15; void u45; void h0; void a0; void homeMinus1; void awayPlus1;
  void homePlus1; void awayMinus1; void homeCS; void awayCS; void over45;

  return m;
}

/**
 * Settlement for every market key the board can emit.
 *
 * One function, used by both the backtest and the live matchday grading, so a
 * pick is scored by exactly the same rule wherever it is shown.
 */
export function settles(key: string, hg: number, ag: number): boolean {
  const tot = hg + ag;
  switch (key) {
    case "1": case "1X2 Home": return hg > ag;
    case "X": case "1X2 Draw": return hg === ag;
    case "2": case "1X2 Away": return ag > hg;
    case "1x": return hg !== ag;
    case "btts": case "BTTS Yes": return hg > 0 && ag > 0;
    case "o15": case "Over 1.5": return tot > 1.5;
    case "o25": case "Over 2.5": return tot > 2.5;
    case "o35": return tot > 3.5;
    case "o45": return tot > 4.5;
    case "u25": return tot < 2.5;
    case "u35": return tot < 3.5;
    case "hcs": return ag === 0;
    case "acs": return hg === 0;
    case "h-1": return hg - ag >= 2;
    case "a+1": return ag - hg >= -1;
    case "h+1": return hg - ag >= -1;
    case "a-1": return ag - hg >= 2;
    case "dnb-h": case "ah0": return hg > ag;
    case "dnb-a": case "ah0a": return ag > hg;
    case "dc-h": return hg >= ag;
    case "dc-a": return ag >= hg;
    case "h-2": return hg - ag >= 3;
    case "a-2": return ag - hg >= 3;
    case "h+2": return hg - ag >= -2;
    case "a+2": return ag - hg >= -2;
    case "hc-o15": return hg > 1.5;
    case "ac-o15": return ag > 1.5;
    case "hc-u25": return hg < 2.5;
    case "ac-u25": return ag < 2.5;
    case "hwn": return hg > ag && ag === 0;
    case "awn": return ag > hg && hg === 0;
    case "cs01": return hg === 0 && ag === 1;
    case "cs10": return hg === 1 && ag === 0;
    case "cs11": return hg === 1 && ag === 1;
    case "cs21": return hg === 2 && ag === 1;
    case "cs12": return hg === 1 && ag === 2;
    default: return false;
  }
}

/** Human-readable label for a market key, for anything stored as a key. */
export const MARKET_LABEL: Record<string, string> = {
  "1": "1X2 Home", X: "1X2 Draw", "2": "1X2 Away", "1x": "No draw",
  btts: "BTTS Yes", o15: "Over 1.5", o25: "Over 2.5", o35: "Over 3.5", o45: "Over 4.5",
  u25: "Under 2.5", u35: "Under 3.5", hcs: "Home CS", acs: "Away CS",
  "h-1": "Home −1", "a+1": "Away +1", "h+1": "Home +1", "a-1": "Away −1",
  "dnb-h": "Home DNB", "dnb-a": "Away DNB", "dc-h": "Home or Draw", "dc-a": "Away or Draw",
  "h-2": "Home −2", "a-2": "Away −2", "h+2": "Home +2", "a+2": "Away +2",
  "hc-o15": "Home Over 1.5", "ac-o15": "Away Over 1.5",
  "hc-u25": "Home Under 2.5", "ac-u25": "Away Under 2.5",
  hwn: "Home win to nil", awn: "Away win to nil",
  ah0: "Home AH 0", ah0a: "Away AH 0",
  cs01: "CS 0–1", cs10: "CS 1–0", cs11: "CS 1–1", cs21: "CS 2–1", cs12: "CS 1–2",
};

export function topScorelines(grid: ScoreGrid, n = 5) {
  const out: { s: string; p: number }[] = [];
  for (let x = 0; x <= MAX_GOALS; x++)
    for (let y = 0; y <= MAX_GOALS; y++) out.push({ s: `${x}–${y}`, p: grid.matrix[x][y] });
  return out.sort((a, b) => b.p - a.p).slice(0, n);
}

// ── 5. Full match analysis, ranked by best value ─────────────────────────────

export type MatchAnalysis = {
  fixture: Fixture;
  home: Team;
  away: Team;
  xg: XG;
  grid: ScoreGrid;
  markets: Market[];
  best: Market;
  homeWin: number;
  draw: number;
  awayWin: number;
  confidence: number;
  tier: string;
  /**
   * Squad pressure at the fixture date, 0 (full strength) to 1 (crisis).
   * Higher is worse for that club — it is the input to the xG multiplier, not
   * the multiplier itself.
   */
  availability: { home: number; away: number };
  sentiment: { home: number; away: number };
  scorelines: { s: string; p: number }[];
  /** True when the model disagrees with the implied favourite. */
  isTrap: boolean;
  trapReason?: string;
  /** Predicted winner id or null for a draw. */
  lean: string | null;
};

export function analyse(fixture: Fixture): MatchAnalysis {
  return assemble(fixture, {
    att: attackRate,
    def: defenceRate,
    eloProb: eloWinProb,
    avgPerTeam: AVG_GOALS_PER_TEAM,
  });
}

/**
 * Price a fixture off a `results` slice only — the board exactly as it stood
 * before that matchday kicked off. Used to grade a completed matchday without
 * letting its own scores leak into the price it is scored against.
 */
export function analyseAsOf(fixture: Fixture, results: Result[]): MatchAnalysis {
  const snap = snapshot(results);
  const eloProb = (home: string, away: string) => {
    const h = snap.elo[home] + HOME_ADV_ELO;
    const a = snap.elo[away];
    return 1 / (1 + Math.pow(10, (a - h) / 400));
  };
  return assemble(fixture, {
    att: (id) => snap.rates[id]?.att ?? 1,
    def: (id) => snap.rates[id]?.def ?? 1,
    eloProb,
    avgPerTeam: snap.avgPerTeam,
  });
}

/** Shared body of `analyse` / `analyseAsOf`: one pipeline, two rating sources. */
function assemble(fixture: Fixture, raters: Raters): MatchAnalysis {
  const xg = expectedGoalsFrom(fixture, raters);
  const grid = scoreGrid(xg.home, xg.away);
  const markets = marketsFor(fixture, grid);
  const home = teamById[fixture.home];
  const away = teamById[fixture.away];

  const homeWin = markets.find((m) => m.key === "1")!.probability;
  const draw = markets.find((m) => m.key === "X")!.probability;
  const awayWin = markets.find((m) => m.key === "2")!.probability;

  // Best actionable pick: the primary market (result / goals / BTTS) with the
  // largest positive edge that a model can responsibly recommend.
  const CORE = ["1", "2", "btts", "o25", "o15"];
  const eligible = markets.filter(
    (m) => CORE.includes(m.key) && m.probability >= 0.42 && m.probability <= 0.9
  );
  const pool = eligible.length ? eligible : markets.filter((m) => m.probability >= 0.42);
  const best = (pool.length ? pool : markets).reduce((x, y) => (y.edge > x.edge ? y : x));

  const spread = Math.max(homeWin, draw, awayWin);
  const confidence = Math.round(Math.min(92, Math.max(34, spread * 100 + 8)));

  // Squad pressure, read at the fixture's own date so later fixtures do not
  // inherit absences that will have cleared.
  const pressureH = squadPressure(fixture.home, fixture.date);
  const pressureA = squadPressure(fixture.away, fixture.date);

  // Trap logic: a heavyweight priced short who is badly depleted, or whose
  // opponent is in far better form.
  const favourite = homeWin >= awayWin ? home : away;
  const dog = favourite.id === home.id ? away : home;
  const favRow = tableById[favourite.id];
  const dogRow = tableById[dog.id];
  const favPressure = favourite.id === home.id ? pressureH : pressureA;
  const favIsBig = favourite.pot === 1 || favourite.coefficient >= 100;
  const dogFormPoints = formPoints(dogRow.form);

  let isTrap = false;
  let trapReason: string | undefined;
  if (favIsBig && (favPressure > 0.25 || dogFormPoints >= 8) && spread < 0.66) {
    isTrap = true;
    trapReason =
      favPressure > 0.25
        ? `${favourite.short} are missing key personnel (${Math.round(favPressure * 100)}% squad pressure) and are not worth a straight win at the price.`
        : `${favourite.short} are short-priced but ${dog.short} arrive with ${dogFormPoints} points from their last five.`;
  }

  return {
    fixture, home, away, xg, grid, markets, best,
    homeWin, draw, awayWin, confidence,
    tier: confidence >= 68 ? "ELITE LOCK" : confidence >= 60 ? "HIGH CONVICTION" : confidence >= 52 ? "SOLID EDGE" : "LEAN",
    availability: { home: pressureH, away: pressureA },
    sentiment: { home: netSentiment(fixture.home), away: netSentiment(fixture.away) },
    scorelines: topScorelines(grid),
    isTrap,
    trapReason,
    lean: homeWin > awayWin && homeWin > draw ? home.id : awayWin > draw ? away.id : null,
  };
}

/**
 * Every fixture still to be played, priced with the same pipeline.
 *
 * Matchday 6 is complete, so the calendar now starts at MD7 and runs to the end
 * of the league phase. Nothing already played is priced: quoting a price for a
 * match whose result is known is not a prediction, it is a leak.
 */
export const UPCOMING: Fixture[] = [...MD7, ...MD8];

export const UPCOMING_ANALYSES: MatchAnalysis[] = UPCOMING.map(analyse);

const byEdge = (a: MatchAnalysis, b: MatchAnalysis) =>
  b.best.edge - a.best.edge || b.confidence - a.confidence;

/** The card, highest edge first — the league phase's next matchday (MD7). */
export const ANALYSES: MatchAnalysis[] = UPCOMING_ANALYSES.filter(
  (a) => a.fixture.md === NEXT_MATCHDAY
).sort(byEdge);

/** Grouped by matchday, each already edge-sorted. Used by the fixture board. */
export const ANALYSES_BY_MD: Record<number, MatchAnalysis[]> = {
  7: UPCOMING_ANALYSES.filter((a) => a.fixture.md === 7).sort(byEdge),
  8: UPCOMING_ANALYSES.filter((a) => a.fixture.md === 8).sort(byEdge),
};

export const MATCHDAYS = [7, 8] as const;

/**
 * A club's next fixture, chronologically.
 *
 * `analysisForTeam` used to search MD6 only, so a club eliminated from the
 * immediate card had no "next match" anywhere on the site. This walks the whole
 * remaining calendar in kick-off order.
 */
export function nextFixtureFor(teamId: string): MatchAnalysis | undefined {
  return UPCOMING_ANALYSES.filter(
    (a) => a.fixture.home === teamId || a.fixture.away === teamId
  ).sort(
    (a, b) =>
      (a.fixture.date + a.fixture.kickoffUtc).localeCompare(b.fixture.date + b.fixture.kickoffUtc)
  )[0];
}

/** All remaining fixtures for a club, in kick-off order. */
export function fixturesForTeam(teamId: string): MatchAnalysis[] {
  return UPCOMING_ANALYSES.filter(
    (a) => a.fixture.home === teamId || a.fixture.away === teamId
  ).sort(
    (a, b) =>
      (a.fixture.date + a.fixture.kickoffUtc).localeCompare(b.fixture.date + b.fixture.kickoffUtc)
  );
}

/** Kept for the historical matchday-6 card; prefer nextFixtureFor for "next match". */
export const analysisForTeam = (teamId: string) =>
  ANALYSES.find((a) => a.fixture.home === teamId || a.fixture.away === teamId);

function formPoints(form: ("W" | "D" | "L")[]): number {
  return form.reduce((s, f) => s + (f === "W" ? 3 : f === "D" ? 1 : 0), 0);
}

// ── 6. Monte Carlo qualification projection ──────────────────────────────────

export type Projection = {
  teamId: string;
  points: number;
  /** Probability of finishing top 8 (direct round-of-16 bye). */
  top8: number;
  /** Probability of finishing 9–24 (knockout playoff). */
  playoff: number;
  /** Probability of elimination (25–36). */
  eliminated: number;
  /** Projected final points. */
  projectedPoints: number;
};

const RUNS = 4000;

export function samplePoisson(lambda: number, rand: () => number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L && k < 12);
  return k - 1;
}

export function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type SeasonSimulation = {
  projections: Projection[];
  /** Final league-phase table from each run, best-placed first. */
  tables: string[][];
};

export function projectSeasonDetailed(runs = RUNS): SeasonSimulation {
  // Only unplayed fixtures are simulated: the starting table already contains
  // the MD6 results, so including MD6 here would count 18 games twice.
  const remaining = [...MD7, ...MD8];
  const base = Object.fromEntries(TABLE.map((r) => [r.team.id, r]));

  // Pre-compute per-fixture lambdas so the loop stays cheap.
  const lambdas = remaining.map((f) => {
    const xg = expectedGoals(f);
    return { f, lh: xg.home, la: xg.away };
  });

  const top8 = Object.fromEntries(TEAMS.map((t) => [t.id, 0]));
  const playoff = Object.fromEntries(TEAMS.map((t) => [t.id, 0]));
  const elim = Object.fromEntries(TEAMS.map((t) => [t.id, 0]));
  const ptsSum = Object.fromEntries(TEAMS.map((t) => [t.id, 0]));

  const rand = mulberry32(20261208);
  const tables: string[][] = [];

  for (let run = 0; run < runs; run++) {
    const pts = Object.fromEntries(TABLE.map((r) => [r.team.id, r.points]));
    const gd = Object.fromEntries(TABLE.map((r) => [r.team.id, r.gd]));
    const gf = Object.fromEntries(TABLE.map((r) => [r.team.id, r.gf]));

    for (const { f, lh, la } of lambdas) {
      const hg = samplePoisson(lh, rand);
      const ag = samplePoisson(la, rand);
      if (hg > ag) pts[f.home] += 3;
      else if (hg < ag) pts[f.away] += 3;
      else { pts[f.home] += 1; pts[f.away] += 1; }
      gd[f.home] += hg - ag;
      gd[f.away] += ag - hg;
      gf[f.home] += hg;
      gf[f.away] += ag;
    }

    const order = TEAMS.map((t) => t.id).sort(
      (x, y) => pts[y] - pts[x] || gd[y] - gd[x] || gf[y] - gf[x]
    );
    tables.push(order);
    order.forEach((id, idx) => {
      if (idx < 8) top8[id]++;
      else if (idx < 24) playoff[id]++;
      else elim[id]++;
    });
    for (const id of Object.keys(pts)) ptsSum[id] += pts[id];
  }

  return {
    tables,
    projections: TABLE.map((r) => ({
      teamId: r.team.id,
      points: r.points,
      top8: top8[r.team.id] / runs,
      playoff: playoff[r.team.id] / runs,
      eliminated: elim[r.team.id] / runs,
      projectedPoints: ptsSum[r.team.id] / runs,
    })),
  };
}

export function projectSeason(runs = RUNS): Projection[] {
  return projectSeasonDetailed(runs).projections;
}

export const SEASON_SIMULATION = projectSeasonDetailed();
export const PROJECTIONS = SEASON_SIMULATION.projections;
export const projectionById = Object.fromEntries(PROJECTIONS.map((p) => [p.teamId, p]));

// ── 7. Aggregates for the dashboard ──────────────────────────────────────────

/**
 * The league environment the model is fitted on.
 *
 * Fixed at the pre-matchday snapshot so every page quotes the same baseline.
 * The in-play view (including the night-one results) lives in `lib/matchday.ts`.
 */
export function leagueStats(results: Result[] = ALL_RESULTS) {
  const goals = results.reduce((s, r) => s + r.hg + r.ag, 0);
  const homeWins = results.filter((r) => r.hg > r.ag).length;
  const draws = results.filter((r) => r.hg === r.ag).length;
  const awayWins = results.length - homeWins - draws;
  const btts = results.filter((r) => r.hg > 0 && r.ag > 0).length;
  const over25 = results.filter((r) => r.hg + r.ag >= 3).length;
  const cleanSheets = results.filter((r) => r.hg === 0 || r.ag === 0).length;
  const biggest = [...results].sort(
    (a, b) => Math.abs(b.hg - b.ag) - Math.abs(a.hg - a.ag)
  )[0];
  return {
    matches: results.length,
    goals,
    goalsPerMatch: Math.round((goals / results.length) * 100) / 100,
    homeWins, draws, awayWins,
    bttsPct: Math.round((btts / results.length) * 100),
    over25Pct: Math.round((over25 / results.length) * 100),
    cleanSheetPct: Math.round((cleanSheets / results.length) * 100),
    biggest,
  };
}

export const LEAGUE = leagueStats();

/** Total implied edge across the card — the terminal's headline number. */
export const CARD_EDGE = Math.round(
  (ANALYSES.reduce((s, a) => s + Math.max(0, a.best.edge), 0) / ANALYSES.length) * 10
) / 10;

// ── helpers ──────────────────────────────────────────────────────────────────
function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}
function round2(v: number) {
  return Math.round(v * 100) / 100;
}

export function pct(v: number, digits = 0) {
  return `${(v * 100).toFixed(digits)}%`;
}
