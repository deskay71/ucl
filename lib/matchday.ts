/**
 * Live matchday state.
 *
 * The league phase is played in two-night blocks: nine fixtures one evening,
 * nine the next. The site has always priced the whole block at once, off the
 * table as it stood before the block. That is the right thing to do on the
 * morning of day one and the wrong thing to do on the evening of day two, when
 * nine results are already in.
 *
 * This module models that second state honestly:
 *
 *   1. **Grading** — every day-one fixture is re-priced by the model as it
 *      stood before the block (MD1–5 only, no peeking), then settled against
 *      the score. The model's pick, its probability, its edge and whether it
 *      landed are all shown per match.
 *
 *   2. **Refit** — Elo, attack and defence are recomputed on MD1–5 *plus* the
 *      day-one results, exactly the way the walk-forward backtest refits. This
 *      is a real update: nine results is 10% of the sample.
 *
 *   3. **Tonight's card** — the day-two fixtures are re-priced off the refitted
 *      model, with the day-one results folded into the table.
 *
 * Nothing here is hard-coded. `MATCHDAY` below only says which matchday is
 * currently split and which calendar day is "tonight"; every probability is
 * computed from the result set.
 */

import {
  ALL_RESULTS,
  MD6,
  RESULTS_BY_MD,
  TEAMS,
  teamById,
  type Fixture,
  type Result,
  type Team,
} from "@/data/ucl";
import {
  AVG_GOALS_PER_TEAM,
  analyseAsOf,
  ELO_K,
  HOME_ADV_ELO,
  analyse,
  availabilityFactor,
  initialElo,
  marketProbability,
  priceFrom,
  scoreGrid,
  settles,
  expectedGoals,
  xgFromRatings,
  type MatchAnalysis,
  type Market,
} from "./model";
import { netSentiment } from "@/data/sentiment";

/**
 * The matchday that is currently mid-flight.
 *
 * `dayOne` is the calendar date already played; `dayTwo` is the date still to
 * come. Everything else is derived from `data/ucl.ts`.
 */
export const MATCHDAY = 6;
export const DAY_ONE = "2026-12-08";
export const DAY_TWO = "2026-12-09";

const BLOCK: Fixture[] = MD6;

/** Every result before the graded matchday — the board as it stood pre-kick-off. */
const PRIOR = ALL_RESULTS.filter((r) => r.md < MATCHDAY);

export const PLAYED: Fixture[] = BLOCK.filter((f) => f.date < DAY_TWO);
export const TONIGHT: Fixture[] = BLOCK.filter((f) => f.date >= DAY_TWO);

export const SPLIT = PLAYED.length > 0 && TONIGHT.length > 0;

/** The result record for a played fixture, if the score is in the dataset. */
function resultFor(f: Fixture): Result | undefined {
  return RESULTS_BY_MD[MATCHDAY]?.find((r) => r.home === f.home && r.away === f.away);
}

// ── 1. Grading: model vs what happened ───────────────────────────────────────

export type GradedFixture = {
  fixture: Fixture;
  home: Team;
  away: Team;
  hg: number;
  ag: number;
  outcome: "H" | "D" | "A";
  /** The model's headline pick for this fixture, priced off MD1–5 only. */
  pick: Market;
  /** Second pick — the coverage leg. */
  cover: Market;
  hit: boolean;
  coverHit: boolean;
  /** Did the result beat the implied favourite? */
  upset: boolean;
  underdog: Team;
  favourite: Team;
  /** 1X2 probabilities the model published before kick-off. */
  pre: { home: number; draw: number; away: number };
};

/**
 * Grade day one.
 *
 * Uses `analyseAsOf` with the pre-matchday result slice: that is exactly the
 * board the site showed before day one, so the grade tests what a reader would
 * actually have been given. It must not use `analyse`, which now prices off every
 * completed result — grading MD6 with a model that already knows the MD6 scores
 * would be marking your own homework.
 */
function gradeDayOne(): GradedFixture[] {
  const out: GradedFixture[] = [];
  for (const f of PLAYED) {
    const r = resultFor(f);
    if (!r) continue;
    const a = analyseAsOf(f, PRIOR);
    const pick = a.best;
    const cover = coverageLeg(a);
    const favourite = a.homeWin >= a.awayWin ? a.home : a.away;
    const underdog = favourite.id === a.home.id ? a.away : a.home;
    out.push({
      fixture: f,
      home: a.home,
      away: a.away,
      hg: r.hg,
      ag: r.ag,
      outcome: r.hg > r.ag ? "H" : r.hg === r.ag ? "D" : "A",
      pick,
      cover,
      hit: settles(pick.key, r.hg, r.ag),
      coverHit: settles(cover.key, r.hg, r.ag),
      // An upset is the side the model made favourite failing to win.
      upset: !(favourite.id === f.home ? r.hg > r.ag : r.ag > r.hg),
      underdog,
      favourite,
      pre: { home: a.homeWin, draw: a.draw, away: a.awayWin },
    });
  }
  return out;
}

/**
 * The coverage leg.
 *
 * The headline pick is chosen on edge, which means it is often the *value* side
 * rather than the likely side. When it misses, a reader wants the second,
 * higher-probability market on the same match. This picks the most probable
 * non-overlapping market the board offers: a double chance on the favourite, or
 * an under, whichever is likelier.
 */
function coverageLeg(a: MatchAnalysis): Market {
  const favouriteIsHome = a.homeWin >= a.awayWin;
  const preferred = favouriteIsHome ? ["dc-h", "u35", "btts"] : ["dc-a", "u35", "btts"];
  const found = preferred
    .map((k) => a.markets.find((m) => m.key === k))
    .filter((m): m is Market => Boolean(m));
  if (found.length) return found.reduce((x, y) => (y.probability > x.probability ? y : x));
  return [...a.markets].sort((x, y) => y.probability - x.probability)[0];
}

export const GRADED: GradedFixture[] = gradeDayOne();

export type NightSummary = {
  graded: number;
  hits: number;
  misses: number;
  hitRate: number;
  expectedHits: number;
  expectedHitRate: number;
  /** Hits minus expectation. Negative means the night ran cold. */
  calibration: number;
  /** Picks that landed by market group. */
  byGroup: { group: string; graded: number; hits: number; hitRate: number }[];
  /** How many matches the favourite failed to win. */
  upsets: number;
  /** How many of those the headline pick still handled (e.g. via BTTS/over). */
  upsetsCovered: number;
  /** Correct-score hits, if any — the long-shot tail of the board. */
  exactScores: number;
  goals: number;
  btts: number;
  over25: number;
};

function summarise(rows: GradedFixture[]): NightSummary {
  const graded = rows.length;
  const hits = rows.filter((r) => r.hit).length;
  const expectedHits = rows.reduce((s, r) => s + r.pick.probability, 0);
  const groups = new Map<string, GradedFixture[]>();
  for (const r of rows) {
    const g = r.pick.group;
    groups.set(g, [...(groups.get(g) ?? []), r]);
  }
  const goals = rows.reduce((s, r) => s + r.hg + r.ag, 0);
  return {
    graded,
    hits,
    misses: graded - hits,
    hitRate: graded ? hits / graded : 0,
    expectedHits,
    expectedHitRate: graded ? expectedHits / graded : 0,
    calibration: hits - expectedHits,
    byGroup: [...groups.entries()]
      .map(([group, list]) => ({
        group,
        graded: list.length,
        hits: list.filter((r) => r.hit).length,
        hitRate: list.filter((r) => r.hit).length / list.length,
      }))
      .sort((a, b) => b.graded - a.graded),
    upsets: rows.filter((r) => r.upset).length,
    upsetsCovered: rows.filter((r) => r.upset && r.hit).length,
    exactScores: rows.filter((r) => r.pick.group === "score" && r.hit).length,
    goals,
    btts: rows.filter((r) => r.hg > 0 && r.ag > 0).length,
    over25: rows.filter((r) => r.hg + r.ag > 2.5).length,
  };
}

export const NIGHT: NightSummary = summarise(GRADED);

// ── 2. Refit on the day-one results ─────────────────────────────────────────

type Rates = Record<string, { att: number; def: number }>;

/** Elo + rates rebuilt from a result set. Same shrinkage as the live table. */
function refit(results: Result[]): { elo: Record<string, number>; rates: Rates; avgPerTeam: number } {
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
    tally[r.home].played += 1;
    tally[r.away].gf += r.ag;
    tally[r.away].ga += r.hg;
    tally[r.away].played += 1;
    goals += r.hg + r.ag;
  }
  const avgPerTeam = results.length ? goals / results.length / 2 : AVG_GOALS_PER_TEAM;
  const shrink = 0.72;
  const rates: Rates = {};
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

const PLAYED_RESULTS = PLAYED.map(resultFor).filter((r): r is Result => Boolean(r));
const UPDATED = [...PRIOR, ...PLAYED_RESULTS];

export const BEFORE = refit(PRIOR);
export const AFTER = refit(UPDATED);

/**
 * Elo movement caused by day one, biggest movers first.
 *
 * NOTE: only the 18 clubs that played move. In a single matchday no club plays
 * twice, so none of the movers appear in tonight's fixtures — which means the
 * refit cannot materially change tonight's prices. That is a structural fact
 * about the format, not a bug, and the page says so rather than implying the
 * re-price is dramatic. The refit still matters for matchday 7 onward, where
 * the clubs that played on both nights are priced again.
 */
export const ELO_MOVES = TEAMS.map((t) => ({
  team: t,
  before: BEFORE.elo[t.id],
  after: AFTER.elo[t.id],
  delta: AFTER.elo[t.id] - BEFORE.elo[t.id],
}))
  .filter((m) => Math.abs(m.delta) > 0.5)
  .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

/** Current table, folding in the day-one results. */
/**
 * The table as it now stands. Matchday 6 is complete, so this is simply every
 * completed result — the same 108 rows the model prices from. `liveTable` still
 * takes an explicit slice, because grading a matchday needs the state as it was
 * *during* that matchday.
 */
export function liveTable(results: Result[] = ALL_RESULTS) {
  return TEAMS.map((t) => {
    const rows = results.filter((r) => r.home === t.id || r.away === t.id);
    let won = 0, drawn = 0, lost = 0, gf = 0, ga = 0;
    for (const r of rows) {
      const isHome = r.home === t.id;
      const mine = isHome ? r.hg : r.ag;
      const theirs = isHome ? r.ag : r.hg;
      gf += mine;
      ga += theirs;
      if (mine > theirs) won += 1;
      else if (mine === theirs) drawn += 1;
      else lost += 1;
    }
    return {
      team: t,
      played: rows.length,
      won, drawn, lost,
      gf, ga, gd: gf - ga,
      points: won * 3 + drawn,
    };
  }).sort(
    (a, b) =>
      b.points - a.points || b.gd - a.gd || b.gf - a.gf ||
      a.team.name.localeCompare(b.team.name)
  );
}

export const LIVE_TABLE = liveTable();

// ── 3. Tonight's card, priced off the refitted model ────────────────────────

/**
 * Price a fixture using the refitted ratings.
 *
 * Availability and sentiment are the same inputs the live board uses — the
 * team-news snapshot describes this matchday, so applying it to tonight's
 * fixtures is correct rather than a leak. Ratings and rates come from the
 * refit, which is the change that makes this a re-price rather than a repeat.
 */
export function priceTonight(fixture: Fixture): MatchAnalysis {
  const { home, away } = fixture;
  const pHome =
    1 / (1 + Math.pow(10, (AFTER.elo[away] - (AFTER.elo[home] + HOME_ADV_ELO)) / 400));
  const xg = xgFromRatings({
    attH: AFTER.rates[home].att,
    defH: AFTER.rates[home].def,
    attA: AFTER.rates[away].att,
    defA: AFTER.rates[away].def,
    pHome,
    avgPerTeam: AFTER.avgPerTeam,
    availH: availabilityFactor(home, fixture.date),
    availA: availabilityFactor(away, fixture.date),
    sentiH: netSentiment(home),
    sentiA: netSentiment(away),
  });

  const grid = scoreGrid(xg.home, xg.away);
  // Rebuild through the shared analyser so the market board, tier and trap
  // logic are identical to every other card on the site.
  const shell = analyse(fixture);
  const rebased: MatchAnalysis = {
    ...shell,
    xg: { ...shell.xg, home: xg.home, away: xg.away },
    grid,
    markets: shell.markets.map((m) => {
      // Re-price each market off the refitted grid by rebuilding it from the
      // scoreline distribution rather than trusting the pre-block numbers.
      const p = probabilityOf(m.key, grid.matrix);
      const mp = marketProbability(p, `${fixture.id}:${m.key}`);
      const odds = priceFrom(mp, p);
      return {
        ...m,
        probability: p,
        fairOdds: Math.round((1 / p) * 100) / 100,
        marketOdds: odds,
        marketProbability: Math.round(mp * 1000) / 1000,
        edge: Math.round((p * odds - 1) * 1000) / 10,
      };
    }),
  };
  rebased.homeWin = rebased.markets.find((m) => m.key === "1")!.probability;
  rebased.draw = rebased.markets.find((m) => m.key === "X")!.probability;
  rebased.awayWin = rebased.markets.find((m) => m.key === "2")!.probability;
  const CORE = ["1", "2", "btts", "o25", "o15"];
  const eligible = rebased.markets.filter(
    (m) => CORE.includes(m.key) && m.probability >= 0.42 && m.probability <= 0.9
  );
  const pool = eligible.length
    ? eligible
    : rebased.markets.filter((m) => m.probability >= 0.42);
  rebased.best = (pool.length ? pool : rebased.markets).reduce((x, y) =>
    y.edge > x.edge ? y : x
  );
  rebased.lean =
    rebased.homeWin > rebased.awayWin && rebased.homeWin > rebased.draw
      ? home
      : rebased.awayWin > rebased.draw
        ? away
        : null;
  return rebased;
}

/** Probability of a market key under an arbitrary scoreline grid. */
export function probabilityOf(key: string, matrix: number[][]): number {
  let p = 0;
  for (let x = 0; x < matrix.length; x++) {
    for (let y = 0; y < matrix[x].length; y++) {
      if (settles(key, x, y)) p += matrix[x][y];
    }
  }
  return Math.max(0.01, Math.min(0.99, p));
}

export const TONIGHT_CARD: MatchAnalysis[] = TONIGHT.map(priceTonight).sort(
  (a, b) => b.best.edge - a.best.edge || b.confidence - a.confidence
);

/** Model pick vs the pre-block price, per tonight fixture. */
export const REPRICED = TONIGHT.map((f) => {
  const before = analyse(f);
  const after = priceTonight(f);
  return {
    fixture: f,
    before,
    after,
    homeDelta: after.homeWin - before.homeWin,
    awayDelta: after.awayWin - before.awayWin,
    xgDelta: after.xg.home - before.xg.home,
  };
}).sort((a, b) => Math.abs(b.homeDelta) + Math.abs(b.awayDelta) - (Math.abs(a.homeDelta) + Math.abs(a.awayDelta)));

// ── 4. Trend: what day one says about tonight ───────────────────────────────

export type TrendLine = {
  label: string;
  /** Day-one value. */
  nightOne: number;
  /** Season baseline (MD1–5). */
  baseline: number;
  /** "percent" renders as %, "perMatch" renders as a plain average. */
  format: "percent" | "perMatch";
  note: string;
  tone: "good" | "bad" | "warn" | "neutral";
};

function seasonStats(results: Result[]) {
  const n = results.length || 1;
  const goals = results.reduce((s, r) => s + r.hg + r.ag, 0);
  return {
    goalsPerMatch: goals / n,
    homeWins: results.filter((r) => r.hg > r.ag).length / n,
    draws: results.filter((r) => r.hg === r.ag).length / n,
    awayWins: results.filter((r) => r.ag > r.hg).length / n,
    btts: results.filter((r) => r.hg > 0 && r.ag > 0).length / n,
    over25: results.filter((r) => r.hg + r.ag > 2.5).length / n,
  };
}

const season = seasonStats(PRIOR);
const nightOne = seasonStats(PLAYED_RESULTS);

/**
 * The night-one read-across.
 *
 * These are descriptive, not predictive: nine matches cannot establish a trend.
 * But a reader staring at a night where the favourites went 0-for-3 wants to
 * know whether the goals environment moved or whether it was variance, and the
 * honest answer needs both numbers side by side.
 */
export const TRENDS: TrendLine[] = [
  {
    label: "Goals per match",
    format: "perMatch",
    nightOne: nightOne.goalsPerMatch,
    baseline: season.goalsPerMatch,
    note:
      nightOne.goalsPerMatch > season.goalsPerMatch
        ? "Day one ran hot on goals — the refit lifts the league scoring environment slightly."
        : "Day one ran cold on goals — the refit trims the league scoring environment.",
    tone: "neutral",
  },
  {
    label: "Both teams scored",
    format: "percent",
    nightOne: nightOne.btts,
    baseline: season.btts,
    note:
      nightOne.btts > season.btts
        ? "BTTS landed more often than the season rate, which is why so many secondary legs survived."
        : "Tighter games — BTTS came in below the season rate.",
    tone: "neutral",
  },
  {
    label: "Home wins",
    format: "percent",
    nightOne: nightOne.homeWins,
    baseline: season.homeWins,
    note:
      nightOne.homeWins < season.homeWins
        ? "Home advantage underperformed. Worth flagging for tonight's favourites, but nine matches is noise."
        : "Home advantage held up on day one.",
    tone: "neutral",
  },
  {
    label: "Favourite win rate",
    format: "percent",
    nightOne:
      PLAYED.length ? 1 - GRADED.filter((g) => g.upset).length / PLAYED.length : 0,
    baseline: 1 - season.draws / 2 - 0.18,
    note:
      "Share of day-one matches won by the model's favourite. The baseline is a rough season-long expectation, not a fitted number.",
    tone: GRADED.filter((g) => g.upset).length > PLAYED.length / 2 ? "warn" : "neutral",
  },
  {
    label: "Over 2.5 goals",
    format: "percent",
    nightOne: nightOne.over25,
    baseline: season.over25,
    note: "Totals markets are the least sensitive to a single upset — that is the point of holding them.",
    tone: "neutral",
  },
];

/** Clubs whose rating moved most, with a plain-language consequence. */
export const MOVERS = ELO_MOVES.slice(0, 6).map((m) => {
  const tonight = TONIGHT_CARD.find(
    (a) => a.fixture.home === m.team.id || a.fixture.away === m.team.id
  );
  return {
    ...m,
    tonight: tonight?.fixture ?? null,
  };
});

/**
 * How many of tonight's fixtures involve a club that played day one.
 *
 * Always zero in a league-phase matchday: each club plays once. Kept as a
 * computed value rather than a comment so the page can state it honestly.
 */
export const CARRY_OVER = TONIGHT.filter((f) => {
  const nightClubs = new Set(PLAYED.flatMap((p) => [p.home, p.away]));
  return nightClubs.has(f.home) || nightClubs.has(f.away);
}).length;

/**
 * The rating the club carries *into its next fixture*.
 *
 * This is what the refit is actually worth. Tonight's fixtures are between
 * clubs that did not play, so their prices can barely move; matchday 7 is where
 * the updated ratings first bite.
 */
export const FORM_CARRY = TONIGHT.map((f) => ({ fixture: f }))
  .map(({ fixture }) => ({
    fixture,
    homeMoved: ELO_MOVES.some((m) => m.team.id === fixture.home),
    awayMoved: ELO_MOVES.some((m) => m.team.id === fixture.away),
  }))
  .filter((x) => x.homeMoved || x.awayMoved);

export const teamCode = (id: string) => teamById[id]?.code ?? id;
export const expectedGoalsFor = (f: Fixture) => expectedGoals(f);
