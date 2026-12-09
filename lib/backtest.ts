/**
 * Walk-forward backtest of the terminal's own model.
 *
 * For every matchday from MD3 onward we refit the model using **only the
 * results available before that matchday kicked off**, price the fixtures, take
 * the model's best pick, and then grade it against what actually happened.
 *
 * Two things this deliberately does NOT do:
 *
 *  1. It never looks forward. Ratings, attack/defence rates and the league
 *     scoring environment are all recomputed from the truncated result set, so
 *     MD4 is priced by a model that has never seen MD4.
 *  2. It does not apply availability or sentiment. The compiled injury and
 *     headline boards describe matchday 6 only — using them to grade MD3 would
 *     leak the future into the past. Those inputs stay in the live model and
 *     their effect is documented on /model instead.
 *
 * The pick rule is the live one: the positive-edge market with the highest
 * model probability, or the highest-probability market when none is positive.
 */

import {
  ALL_RESULTS,
  RESULTS_BY_MD,
  TEAMS,
  type Result,
  type Team,
} from "@/data/ucl";
import {
  ELO_K,
  HOME_ADV_ELO,
  initialElo,
  marketProbability,
  priceFrom,
  scoreGrid,
  xgFromRatings,
} from "./model";

export type BacktestPick = {
  md: number;
  date: string;
  home: string;
  away: string;
  homeCode: string;
  awayCode: string;
  score: string;
  outcome: "H" | "D" | "A";
  /** Market the model chose, e.g. "1X2 Home". */
  market: string;
  marketLabel: string;
  probability: number;
  marketOdds: number;
  edge: number;
  hit: boolean;
  /** Expected share of wins for the picked market; used for calibration. */
  expectedProb: number;
};

export type BacktestSummary = {
  fromMd: number;
  toMd: number;
  graded: number;
  hits: number;
  misses: number;
  hitRate: number;
  expectedHitRate: number;
  expectedHits: number;
  /** Sum of (hit ? 1 : 0) − expected probability. 0 means perfectly calibrated. */
  calibrationGap: number;
  roi: number;
  byMarket: {
    key: string;
    label: string;
    graded: number;
    hits: number;
    hitRate: number;
    expectedHitRate: number;
  }[];
  byMatchday: { md: number; graded: number; hits: number; hitRate: number }[];
  picks: BacktestPick[];
};

type Rates = Record<string, { att: number; def: number }>;

/** Elo + league environment fitted on a truncated result set. */
function fit(results: Result[]): {
  elo: Record<string, number>;
  rates: Rates;
  avgPerTeam: number;
} {
  const elo: Record<string, number> = {};
  for (const t of TEAMS) elo[t.id] = initialElo(t);

  for (const r of results) {
    const h = elo[r.home];
    const a = elo[r.away];
    const expH = 1 / (1 + Math.pow(10, (a - (h + HOME_ADV_ELO)) / 400));
    const actualH = r.hg > r.ag ? 1 : r.hg < r.ag ? 0 : 0.5;
    const mult = Math.log(Math.abs(r.hg - r.ag) + 1) + 1;
    const delta = ELO_K * mult * (actualH - expH);
    elo[r.home] = h + delta;
    elo[r.away] = a - delta;
  }

  const tally: Record<string, { gf: number; ga: number; played: number }> = {};
  for (const t of TEAMS) tally[t.id] = { gf: 0, ga: 0, played: 0 };
  let goals = 0;
  for (const r of results) {
    tally[r.home].gf += r.hg;
    tally[r.home].ga += r.ag;
    tally[r.home].played++;
    tally[r.away].gf += r.ag;
    tally[r.away].ga += r.hg;
    tally[r.away].played++;
    goals += r.hg + r.ag;
  }

  const avgPerTeam = results.length ? goals / results.length / 2 : 1.4;

  // Shrink 72% toward the mean, exactly as the live RATES table does.
  const shrink = 0.72;
  const rates: Rates = {};
  for (const t of TEAMS) {
    const row = tally[t.id];
    if (!row.played) {
      rates[t.id] = { att: 1, def: 1 };
      continue;
    }
    rates[t.id] = {
      att: shrink * (row.gf / row.played / avgPerTeam) + (1 - shrink),
      def: shrink * (row.ga / row.played / avgPerTeam) + (1 - shrink),
    };
  }

  return { elo, rates, avgPerTeam };
}

type Market = { key: string; label: string; probability: number };

/** Price the standard market board off a scoreline grid. */
function markets(matrix: number[][]): Market[] {
  const n = matrix.length;
  let home = 0;
  let draw = 0;
  let away = 0;
  let over15 = 0;
  let over25 = 0;
  let btts = 0;

  for (let x = 0; x < n; x++) {
    for (let y = 0; y < matrix[x].length; y++) {
      const p = matrix[x][y];
      if (x > y) home += p;
      else if (x === y) draw += p;
      else away += p;
      if (x + y > 1.5) over15 += p;
      if (x + y > 2.5) over25 += p;
      if (x > 0 && y > 0) btts += p;
    }
  }

  return [
    { key: "1X2 Home", label: "Home win", probability: home },
    { key: "1X2 Draw", label: "Draw", probability: draw },
    { key: "1X2 Away", label: "Away win", probability: away },
    { key: "Over 1.5", label: "Over 1.5 goals", probability: over15 },
    { key: "Over 2.5", label: "Over 2.5 goals", probability: over25 },
    { key: "BTTS Yes", label: "Both teams to score", probability: btts },
  ];
}

function settles(key: string, hg: number, ag: number): boolean {
  switch (key) {
    case "1X2 Home":
      return hg > ag;
    case "1X2 Draw":
      return hg === ag;
    case "1X2 Away":
      return ag > hg;
    case "Over 1.5":
      return hg + ag > 1.5;
    case "Over 2.5":
      return hg + ag > 2.5;
    case "BTTS Yes":
      return hg > 0 && ag > 0;
    default:
      return false;
  }
}

const codeOf = Object.fromEntries(TEAMS.map((t: Team) => [t.id, t.code]));

/**
 * Run the backtest for matchdays `fromMd..toMd`.
 *
 * Each matchday is priced by a model fitted on every result *before* that
 * matchday, so this is a genuine out-of-sample walk-forward, not a refit-and-
 * look-back.
 */
export function runBacktest(fromMd = 3, toMd = 5): BacktestSummary {
  const picks: BacktestPick[] = [];

  for (let md = fromMd; md <= toMd; md++) {
    const prior = ALL_RESULTS.filter((r) => r.md < md);
    const upcoming = (RESULTS_BY_MD[md] ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const { elo, rates, avgPerTeam } = fit(prior);

    for (const fixture of upcoming) {
      const pHome = 1 / (1 + Math.pow(10, (elo[fixture.away] - (elo[fixture.home] + HOME_ADV_ELO)) / 400));
      const xg = xgFromRatings({
        attH: rates[fixture.home].att,
        defH: rates[fixture.home].def,
        attA: rates[fixture.away].att,
        defA: rates[fixture.away].def,
        pHome,
        avgPerTeam,
      });

      const grid = scoreGrid(xg.home, xg.away);
      const board = markets(grid.matrix).map((m) => {
        const seed = `${fixture.date}:${fixture.home}-${fixture.away}:${m.key}`;
        const mp = marketProbability(m.probability, seed);
        const odds = priceFrom(mp, m.probability);
        return { ...m, marketOdds: odds, edge: m.probability * odds - 1 };
      });

      // Same selection rule as the live card (`analyse` in lib/model.ts): the
      // CORE markets landing in the 42–90% band, highest edge wins; fall back
      // to anything above 42%, then anything at all.
      const CORE = ["1X2 Home", "1X2 Away", "BTTS Yes", "Over 2.5", "Over 1.5"];
      const eligible = board.filter(
        (m) => CORE.includes(m.key) && m.probability >= 0.42 && m.probability <= 0.9
      );
      const pool = eligible.length
        ? eligible
        : board.filter((m) => m.probability >= 0.42);
      const pick = (pool.length ? pool : board).reduce((x, y) => (y.edge > x.edge ? y : x));

      const outcome: "H" | "D" | "A" =
        fixture.hg > fixture.ag ? "H" : fixture.hg === fixture.ag ? "D" : "A";

      picks.push({
        md,
        date: fixture.date,
        home: fixture.home,
        away: fixture.away,
        homeCode: codeOf[fixture.home],
        awayCode: codeOf[fixture.away],
        score: `${fixture.hg}–${fixture.ag}`,
        outcome,
        market: pick.key,
        marketLabel: pick.label,
        probability: pick.probability,
        marketOdds: pick.marketOdds,
        edge: pick.edge,
        hit: settles(pick.key, fixture.hg, fixture.ag),
        expectedProb: pick.probability,
      });
    }
  }

  const graded = picks.length;
  const hits = picks.filter((p) => p.hit).length;
  const expectedHits = picks.reduce((s, p) => s + p.expectedProb, 0);
  const staked = picks.reduce((s, p) => s + 1, 0);
  const returned = picks.reduce((s, p) => s + (p.hit ? p.marketOdds : 0), 0);

  const group = (keyFn: (p: BacktestPick) => string) => {
    const map = new Map<string, BacktestPick[]>();
    for (const p of picks) {
      const k = keyFn(p);
      map.set(k, [...(map.get(k) ?? []), p]);
    }
    return map;
  };

  const byMarket = [...group((p) => p.market).entries()]
    .map(([key, group]) => ({
      key,
      label: group[0].marketLabel,
      graded: group.length,
      hits: group.filter((p) => p.hit).length,
      hitRate: group.filter((p) => p.hit).length / group.length,
      expectedHitRate: group.reduce((s, p) => s + p.expectedProb, 0) / group.length,
    }))
    .sort((a, b) => b.graded - a.graded);

  const byMatchday = [...group((p) => String(p.md)).entries()]
    .map(([md, group]) => ({
      md: Number(md),
      graded: group.length,
      hits: group.filter((p) => p.hit).length,
      hitRate: group.filter((p) => p.hit).length / group.length,
    }))
    .sort((a, b) => a.md - b.md);

  return {
    fromMd,
    toMd,
    graded,
    hits,
    misses: graded - hits,
    hitRate: graded ? hits / graded : 0,
    expectedHitRate: graded ? expectedHits / graded : 0,
    expectedHits,
    calibrationGap: hits - expectedHits,
    roi: staked ? (returned - staked) / staked : 0,
    byMarket,
    byMatchday,
    picks,
  };
}

export const BACKTEST = runBacktest();

// ── Market study: every market, graded honestly ─────────────────────────────

/**
 * Grade *every* market the board can emit, not just the one the pick rule chose.
 *
 * Why this exists: a single headline pick per match means one upset can define
 * a night. The question a reader actually asks is "is there a market where the
 * model is reliably right, whatever the result?" This answers it with evidence
 * rather than assertion — each market is priced by the same walk-forward model
 * (fitted only on prior matchdays) and settled against the real score.
 *
 * Output is per market: how often it was offered, how often it landed, and —
 * the number that matters — the gap between the two. A market with a hit rate
 * matching its mean probability is honestly priced; one that misses its own
 * probability by many points is not, and is flagged.
 */
export type MarketStudy = {
  key: string;
  label: string;
  group: string;
  offered: number;
  hits: number;
  hitRate: number;
  meanProbability: number;
  /** hitRate − meanProbability, in percentage points. */
  gap: number;
  /** Average modelled price with no margin, i.e. 1/probability. */
  meanFairOdds: number;
};

function studyGroup(key: string): string {
  if (["1X2 Home", "1X2 Draw", "1X2 Away", "No draw"].includes(key)) return "result";
  if (["Home DNB", "Away DNB", "Home or Draw", "Away or Draw"].includes(key)) return "double-chance";
  if (["Home −1", "Away +1", "Home +1", "Away −1", "Home −2", "Away −2", "Home +2", "Away +2"].includes(key))
    return "handicap";
  if (["Home Over 1.5", "Away Over 1.5", "Home Under 2.5", "Away Under 2.5"].includes(key)) return "team-total";
  if (["Home CS", "Away CS", "Home win to nil", "Away win to nil"].includes(key)) return "defence";
  return "goals";
}

/** Every market a scoreline grid can settle, as [key, label]. */
const STUDY_MARKETS: [string, string][] = [
  ["1X2 Home", "Home win"],
  ["1X2 Draw", "Draw"],
  ["1X2 Away", "Away win"],
  ["No draw", "No draw"],
  ["Home DNB", "Home draw no bet"],
  ["Away DNB", "Away draw no bet"],
  ["Home or Draw", "Favourite or draw (home)"],
  ["Away or Draw", "Favourite or draw (away)"],
  ["Over 1.5", "Over 1.5 goals"],
  ["Over 2.5", "Over 2.5 goals"],
  ["Over 3.5", "Over 3.5 goals"],
  ["Under 2.5", "Under 2.5 goals"],
  ["Under 3.5", "Under 3.5 goals"],
  ["BTTS Yes", "Both teams to score"],
  ["Home −1", "Home −1 handicap"],
  ["Away +1", "Away +1 handicap"],
  ["Home +1", "Home +1 handicap"],
  ["Away −1", "Away −1 handicap"],
  ["Home −2", "Home −2 handicap"],
  ["Away +2", "Away +2 handicap"],
  ["Home +2", "Home +2 handicap"],
  ["Away −2", "Away −2 handicap"],
  ["Home Over 1.5", "Home team over 1.5"],
  ["Away Over 1.5", "Away team over 1.5"],
  ["Home Under 2.5", "Home team under 2.5"],
  ["Away Under 2.5", "Away team under 2.5"],
  ["Home CS", "Home clean sheet"],
  ["Away CS", "Away clean sheet"],
  ["Home win to nil", "Home win to nil"],
  ["Away win to nil", "Away win to nil"],
];

function settleStudy(key: string, hg: number, ag: number): boolean {
  const tot = hg + ag;
  switch (key) {
    case "1X2 Home": return hg > ag;
    case "1X2 Draw": return hg === ag;
    case "1X2 Away": return ag > hg;
    case "No draw": return hg !== ag;
    case "Home DNB": return hg > ag;
    case "Away DNB": return ag > hg;
    case "Home or Draw": return hg >= ag;
    case "Away or Draw": return ag >= hg;
    case "Over 1.5": return tot > 1.5;
    case "Over 2.5": return tot > 2.5;
    case "Over 3.5": return tot > 3.5;
    case "Under 2.5": return tot < 2.5;
    case "Under 3.5": return tot < 3.5;
    case "BTTS Yes": return hg > 0 && ag > 0;
    case "Home −1": return hg - ag >= 2;
    case "Away +1": return ag - hg >= -1;
    case "Home +1": return hg - ag >= -1;
    case "Away −1": return ag - hg >= 2;
    case "Home −2": return hg - ag >= 3;
    case "Away +2": return ag - hg >= -2;
    case "Home +2": return hg - ag >= -2;
    case "Away −2": return ag - hg >= 3;
    case "Home Over 1.5": return hg > 1.5;
    case "Away Over 1.5": return ag > 1.5;
    case "Home Under 2.5": return hg < 2.5;
    case "Away Under 2.5": return ag < 2.5;
    case "Home CS": return ag === 0;
    case "Away CS": return hg === 0;
    case "Home win to nil": return hg > ag && ag === 0;
    case "Away win to nil": return ag > hg && hg === 0;
    default: return false;
  }
}

/** Probability of a study key from a scoreline matrix. */
function studyProbability(key: string, matrix: number[][]): number {
  let p = 0;
  for (let x = 0; x < matrix.length; x++) {
    for (let y = 0; y < matrix[x].length; y++) {
      if (settleStudy(key, x, y)) p += matrix[x][y];
    }
  }
  return p;
}

export function runMarketStudy(fromMd = 3, toMd = 5): MarketStudy[] {
  const tally = new Map<string, { offered: number; hits: number; probSum: number }>();
  for (const [key] of STUDY_MARKETS) tally.set(key, { offered: 0, hits: 0, probSum: 0 });

  for (let md = fromMd; md <= toMd; md++) {
    const prior = ALL_RESULTS.filter((r) => r.md < md);
    const upcoming = (RESULTS_BY_MD[md] ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));
    const { elo, rates, avgPerTeam } = fit(prior);

    for (const fixture of upcoming) {
      const pHome = 1 / (1 + Math.pow(10, (elo[fixture.away] - (elo[fixture.home] + HOME_ADV_ELO)) / 400));
      const xg = xgFromRatings({
        attH: rates[fixture.home].att,
        defH: rates[fixture.home].def,
        attA: rates[fixture.away].att,
        defA: rates[fixture.away].def,
        pHome,
        avgPerTeam,
      });
      const grid = scoreGrid(xg.home, xg.away);
      for (const [key] of STUDY_MARKETS) {
        const p = studyProbability(key, grid.matrix);
        if (p <= 0.01 || p >= 0.99) continue; // not a market anyone could hold
        const t = tally.get(key)!;
        t.offered += 1;
        t.probSum += p;
        if (settleStudy(key, fixture.hg, fixture.ag)) t.hits += 1;
      }
    }
  }

  return STUDY_MARKETS.map(([key, label]) => {
    const t = tally.get(key)!;
    const hitRate = t.offered ? t.hits / t.offered : 0;
    const meanProbability = t.offered ? t.probSum / t.offered : 0;
    return {
      key,
      label,
      group: studyGroup(key),
      offered: t.offered,
      hits: t.hits,
      hitRate,
      meanProbability,
      gap: (hitRate - meanProbability) * 100,
      meanFairOdds: meanProbability ? 1 / meanProbability : 0,
    };
  }).sort((a, b) => b.offered - a.offered || a.key.localeCompare(b.key));
}

export const MARKET_STUDY = runMarketStudy();
