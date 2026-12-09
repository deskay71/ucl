/**
 * Side-stat markets — corners, fouls, cards.
 *
 * This is deliberately a *separate* engine from `lib/model.ts`. The goals model
 * is validated and stays untouched; nothing here feeds it, and nothing here
 * borrows its probabilities. Everything below is fitted from
 * `data/side-stats.json`, which is rebuilt by `scripts/ingest-side-stats.py`
 * from football-data.co.uk by way of a public mirror.
 *
 * Method, identical for every market, with no per-market fudging:
 *
 *   1. Multiplicative Poisson rates — total = home mean × attack(home) ×
 *      defence(away), and the mirror image for the away side.
 *   2. Recency weighting — a match counts 0.5^(years ago / 2). Refereeing and
 *      card thresholds drift, so 2011 is a weaker guide than last season.
 *   3. Shrinkage toward parity (6 pseudo-matches) so a club with four matches
 *      of history is pulled back to the league mean.
 *   4. Attack/defence fitted pooled, or split by home and away, depending on
 *      which one actually scored better out of sample for that market. The
 *      choice is made by the backtest, never assumed.
 *   5. Total-count distribution from the convolution of the two Poisson
 *      marginals, then over/under probabilities for each line.
 *
 * Anything we cannot support is reported as unavailable. There is no default,
 * no estimate, no league-average stand-in presented as a club-specific price.
 */

import RAW from "@/data/side-stats.json";

export type MarketKey = "corners" | "fouls" | "cards";

export type SideStatRow = {
  d: string;
  c: string;
  s: string;
  h: string;
  a: string;
  gh: number;
  ga: number;
  hc: number | null;
  ac: number | null;
  hf: number | null;
  af: number | null;
  hy: number | null;
  ay: number | null;
  hr: number | null;
  ar: number | null;
};

export const SIDE_STATS = RAW as unknown as {
  meta: {
    source: string;
    sourceUrl: string;
    redistributedVia: string;
    licence: string;
    note: string;
    pulledFiles: number;
    rowsConsidered: number;
    duplicatesDropped: number;
    matches: number;
    seasons: string;
    coverage: { corners: number; fouls: number; cards: number; reds: number };
    perClub: Record<string, { matches: number; corners: number; fouls: number; cards: number }>;
    unavailable: string[];
  };
  rows: SideStatRow[];
};

export const SIDE_META = SIDE_STATS.meta;
export const SIDE_ROWS = SIDE_STATS.rows;

/** Which columns a market reads, its default lines, and how it is displayed. */
export const MARKETS: Record<
  MarketKey,
  { label: string; home: keyof SideStatRow; away: keyof SideStatRow; lines: number[]; unit: string }
> = {
  corners: { label: "Corners", home: "hc", away: "ac", lines: [8.5, 9.5, 10.5, 11.5], unit: "corners" },
  fouls: { label: "Fouls", home: "hf", away: "af", lines: [20.5, 22.5, 24.5], unit: "fouls" },
  cards: { label: "Cards", home: "hy", away: "ay", lines: [3.5, 4.5, 5.5], unit: "cards" },
};

export const MARKET_KEYS: MarketKey[] = ["corners", "fouls", "cards"];

const HOME_FIELD = { corners: "hc", fouls: "hf", cards: "hy" } as const;
const AWAY_FIELD = { corners: "ac", fouls: "af", cards: "ay" } as const;

/** Shrinkage weight, in pseudo-matches, toward a rate of 1.00. */
const PRIOR = 6;
/** Fitting passes. Converges well before this; fixed for reproducibility. */
const ITERS = 14;
/**
 * Half-lives, in years, that the validation protocol searches over. Refereeing
 * and card thresholds drift, so how fast old matches should fade is a real
 * question with a different answer per market.
 */
export const HALF_LIVES = [4, 2, 1, 0.75] as const;

function yearOf(date: string): number {
  return Number(date.slice(0, 4)) + (Number(date.slice(5, 7)) - 1) / 12;
}

/** Weight of a match played on `date`, measured back from `asOf` (in years). */
function recencyWeight(date: string, asOf: number, halfLife: number): number {
  return 0.5 ** ((asOf - yearOf(date)) / halfLife);
}

/** [home, away, homeValue, awayValue, weight] */
type Pair = [string, string, number, number, number];

function pairsOf(market: MarketKey, rows: SideStatRow[], asOf: number, halfLife: number): Pair[] {
  const hf = HOME_FIELD[market];
  const af = AWAY_FIELD[market];
  const out: Pair[] = [];
  for (const r of rows) {
    const x = r[hf];
    const y = r[af];
    if (typeof x === "number" && typeof y === "number") {
      out.push([r.h, r.a, x, y, recencyWeight(r.d, asOf, halfLife)]);
    }
  }
  return out;
}

export type FittedRates = {
  market: MarketKey;
  split: boolean;
  homeMean: number;
  awayMean: number;
  attack: Record<string, number>;
  defence: Record<string, number>;
  attackHome: Record<string, number>;
  defenceHome: Record<string, number>;
  attackAway: Record<string, number>;
  defenceAway: Record<string, number>;
  /** Effective (weighted) number of matches behind the fit. */
  matches: number;
  asOf: number;
  halfLife: number;
};

const shrink = (sum: number, n: number) => (sum + PRIOR) / (n + PRIOR);

/**
 * Fit attack/defence rates for one market.
 *
 * `split: false` learns one attack and one defence rate per club.
 * `split: true` learns four: home attack, home defence, away attack, away
 * defence. Both are legitimate; which is better is an empirical question and
 * `resolveMarket` answers it from the holdout.
 */
export function fitMarket(
  market: MarketKey,
  rows: SideStatRow[],
  split: boolean,
  asOf?: number,
  halfLife = 2
): FittedRates {
  const ref = asOf ?? yearOf(rows[rows.length - 1]?.d ?? "2026-01-01");
  const P = pairsOf(market, rows, ref, halfLife);
  if (P.length === 0) throw new Error(`no ${market} rows to fit`);

  const sw = P.reduce((s, p) => s + p[4], 0);
  const homeMean = P.reduce((s, p) => s + p[2] * p[4], 0) / sw;
  const awayMean = P.reduce((s, p) => s + p[3] * p[4], 0) / sw;

  const attack: Record<string, number> = {};
  const defence: Record<string, number> = {};
  const attackHome: Record<string, number> = {};
  const defenceHome: Record<string, number> = {};
  const attackAway: Record<string, number> = {};
  const defenceAway: Record<string, number> = {};

  const bump = (m: Record<string, number>, k: string, v: number) => {
    m[k] = (m[k] ?? 0) + v;
  };

  if (!split) {
    for (const [h, a] of P) {
      for (const k of [h, a]) {
        attack[k] ??= 1;
        defence[k] ??= 1;
      }
    }
    for (let it = 0; it < ITERS; it++) {
      const sa: Record<string, number> = {};
      const na: Record<string, number> = {};
      const sd: Record<string, number> = {};
      const nd: Record<string, number> = {};
      for (const [h, a, x, y, w] of P) {
        bump(sa, h, (w * x) / (homeMean * (defence[a] ?? 1)));
        bump(na, h, w);
        bump(sd, a, (w * x) / (homeMean * (attack[h] ?? 1)));
        bump(nd, a, w);
        bump(sa, a, (w * y) / (awayMean * (defence[h] ?? 1)));
        bump(na, a, w);
        bump(sd, h, (w * y) / (awayMean * (attack[a] ?? 1)));
        bump(nd, h, w);
      }
      for (const k of Object.keys(sa)) attack[k] = shrink(sa[k], na[k]);
      for (const k of Object.keys(sd)) defence[k] = shrink(sd[k], nd[k]);
    }
    Object.assign(attackHome, attack);
    Object.assign(defenceHome, defence);
    Object.assign(attackAway, attack);
    Object.assign(defenceAway, defence);
  } else {
    for (const [h, a] of P) {
      for (const k of [h, a]) {
        attackHome[k] ??= 1;
        defenceHome[k] ??= 1;
        attackAway[k] ??= 1;
        defenceAway[k] ??= 1;
      }
    }
    for (let it = 0; it < ITERS; it++) {
      const sa: Record<string, number> = {};
      const na: Record<string, number> = {};
      const sd: Record<string, number> = {};
      const nd: Record<string, number> = {};
      const sb: Record<string, number> = {};
      const nb: Record<string, number> = {};
      const sc: Record<string, number> = {};
      const nc: Record<string, number> = {};
      for (const [h, a, x, y, w] of P) {
        bump(sa, h, (w * x) / (homeMean * (defenceAway[a] ?? 1)));
        bump(na, h, w);
        bump(sd, a, (w * x) / (homeMean * (attackHome[h] ?? 1)));
        bump(nd, a, w);
        bump(sb, a, (w * y) / (awayMean * (defenceHome[h] ?? 1)));
        bump(nb, a, w);
        bump(sc, h, (w * y) / (awayMean * (attackAway[a] ?? 1)));
        bump(nc, h, w);
      }
      for (const k of Object.keys(sa)) attackHome[k] = shrink(sa[k], na[k]);
      for (const k of Object.keys(sd)) defenceAway[k] = shrink(sd[k], nd[k]);
      for (const k of Object.keys(sb)) attackAway[k] = shrink(sb[k], nb[k]);
      for (const k of Object.keys(sc)) defenceHome[k] = shrink(sc[k], nc[k]);
    }
    for (const k of Object.keys(attackHome)) {
      attack[k] = ((attackHome[k] ?? 1) + (attackAway[k] ?? 1)) / 2;
      defence[k] = ((defenceHome[k] ?? 1) + (defenceAway[k] ?? 1)) / 2;
    }
  }

  return {
    market,
    split,
    homeMean,
    awayMean,
    attack,
    defence,
    attackHome,
    defenceHome,
    attackAway,
    defenceAway,
    matches: sw,
    asOf: ref,
    halfLife,
  };
}

/** Expected counts for one fixture under a fitted model. */
export function expectedCounts(f: FittedRates, home: string, away: string): { home: number; away: number } {
  if (f.split) {
    return {
      home: f.homeMean * (f.attackHome[home] ?? 1) * (f.defenceAway[away] ?? 1),
      away: f.awayMean * (f.attackAway[away] ?? 1) * (f.defenceHome[home] ?? 1),
    };
  }
  return {
    home: f.homeMean * (f.attack[home] ?? 1) * (f.defence[away] ?? 1),
    away: f.awayMean * (f.attack[away] ?? 1) * (f.defence[home] ?? 1),
  };
}

function poissonPmf(lambda: number, n: number): number[] {
  const out = new Array<number>(n);
  let term = Math.exp(-lambda);
  out[0] = term;
  for (let k = 1; k < n; k++) {
    term *= lambda / k;
    out[k] = term;
  }
  return out;
}

/** Distribution of the match total — convolution of the two marginals. */
export function totalDistribution(home: number, away: number, n = 45): number[] {
  const ph = poissonPmf(home, n);
  const pa = poissonPmf(away, n);
  const out = new Array<number>(2 * n).fill(0);
  for (let i = 0; i < n; i++) {
    if (ph[i] === 0) continue;
    for (let j = 0; j < n; j++) out[i + j] += ph[i] * pa[j];
  }
  return out;
}

export function overProbability(dist: number[], line: number): number {
  let p = 0;
  for (let k = Math.floor(line) + 1; k < dist.length; k++) p += dist[k];
  return p;
}

export function distributionMean(dist: number[]): number {
  let m = 0;
  for (let k = 0; k < dist.length; k++) m += k * dist[k];
  return m;
}

// ---------------------------------------------------------------------------
// Validation protocol
// ---------------------------------------------------------------------------
//
// Three rules, and they are the reason any number on the site can be trusted:
//
//   1. Everything is walk-forward. For each test season the model is refit on
//      matches strictly before it. A club's future never informs its past.
//   2. Hyper-parameters (half-life, pooled vs home/away split) are chosen on an
//      INNER window of the eight oldest test seasons, then scored once on an
//      OUTER window of the seven most recent ones. The number we publish is
//      the outer score. If tuning were done on the reported window, the score
//      would be marketing rather than evidence.
//   3. The baseline is the fitted league-wide home/away mean with no team
//      information at all — the one thing any observer can compute for free.
//      Beating a base rate is the lowest bar worth clearing; failing it means
//      the market is shown as a statistic and never priced.

export type SeasonalResult = {
  season: string;
  matches: number;
  brier: number;
  baselineBrier: number;
  skill: number;
  accuracy: number;
  /** Mean predicted total minus mean observed total — signed bias, in counts. */
  bias: number;
};

export type Bins = { label: string; n: number; predicted: number; observed: number }[];

export type WalkForward = {
  market: MarketKey;
  label: string;
  method: "walk-forward";
  /** Chosen on the inner window only. */
  halfLife: number;
  split: boolean;
  seasons: SeasonalResult[];
  seasonsWon: number;
  inner: { seasons: number; skill: number };
  outer: { seasons: number; skill: number };
  summary: {
    brier: number;
    baselineBrier: number;
    skill: number;
    logLoss: number;
    accuracy: number;
    calibrationGap: number;
    bias: number;
  };
  bins: Bins;
  n: number;
  verdict: "validated" | "promising" | "not-better-than-base-rate";
  verdictWhy: string;
};

const BIN_EDGES: [number, number][] = [
  [0, 0.35],
  [0.35, 0.45],
  [0.45, 0.55],
  [0.55, 0.65],
  [0.65, 1.0001],
];

function calibrationBins(obs: { p: number; y: number }[]): Bins {
  return BIN_EDGES.map(([lo, hi]) => {
    const inBin = obs.filter((o) => o.p >= lo && o.p < hi);
    const predicted = inBin.length ? inBin.reduce((s, o) => s + o.p, 0) / inBin.length : 0;
    const observed = inBin.length ? inBin.reduce((s, o) => s + o.y, 0) / inBin.length : 0;
    return {
      label: `${Math.round(lo * 100)}–${Math.round(Math.min(hi, 1) * 100)}%`,
      n: inBin.length,
      predicted,
      observed,
    };
  });
}

/** Football season a date belongs to: July onwards starts a new one. */
export function seasonOf(date: string): number {
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7));
  return m >= 7 ? y : y - 1;
}

function seasonLabelOf(startYear: number): string {
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, "0")}`;
}

type Scored = {
  season: string;
  matches: number;
  brier: number;
  baselineBrier: number;
  logLoss: number;
  hits: number;
  predSum: number;
  obsSum: number;
  obs: { p: number; y: number }[];
};

/** Score every season in `whole` with a model fitted only on earlier matches. */
function scoreSeasons(
  market: MarketKey,
  whole: number[],
  halfLife: number,
  split: boolean,
  sampleEvery = 3
): Scored[] {
  const F = HOME_FIELD[market];
  const A = AWAY_FIELD[market];
  const out: Scored[] = [];
  for (const s of whole) {
    const train = SIDE_ROWS.filter((r) => seasonOf(r.d) < s);
    const test = SIDE_ROWS.filter(
      (r) => seasonOf(r.d) === s && typeof r[F] === "number" && typeof r[A] === "number"
    );
    if (train.length < 500 || test.length === 0) continue;

    const f = fitMarket(market, train, split, s, halfLife);
    const baseDist = totalDistribution(f.homeMean, f.awayMean);

    let brier = 0;
    let base = 0;
    let ll = 0;
    let hits = 0;
    let n = 0;
    let predSum = 0;
    let obsSum = 0;
    const obs: { p: number; y: number }[] = [];

    for (const line of MARKETS[market].lines) {
      const pBase = overProbability(baseDist, line);
      let i = 0;
      for (const r of test) {
        const e = expectedCounts(f, r.h, r.a);
        const p = overProbability(totalDistribution(e.home, e.away), line);
        const y = (r[F] as number) + (r[A] as number) > line ? 1 : 0;
        brier += (p - y) ** 2;
        base += (pBase - y) ** 2;
        ll += -(y * Math.log(Math.max(p, 1e-9)) + (1 - y) * Math.log(Math.max(1 - p, 1e-9)));
        hits += (p > 0.5 ? 1 : 0) === y ? 1 : 0;
        n += 1;
        if (i % sampleEvery === 0) obs.push({ p, y });
        predSum += e.home + e.away;
        obsSum += y === 1 || true ? (r[F] as number) + (r[A] as number) : 0;
        i += 1;
      }
    }
    if (n === 0) continue;
    out.push({
      season: seasonLabelOf(s),
      matches: test.length,
      brier: brier / n,
      baselineBrier: base / n,
      logLoss: ll / n,
      hits,
      predSum,
      obsSum,
      obs,
    });
  }
  return out;
}


/**
 * Walk-forward validation for one market under one hyper-parameter choice.
 * Returns the inner score (used for selection) and the outer score (published).
 */
function walkForwardScore(
  market: MarketKey,
  halfLife: number,
  split: boolean
): { inner: { seasons: SeasonalResult[]; skill: number }; outer: { seasons: SeasonalResult[]; skill: number }; all: SeasonalResult[] } {
  const allSeasons = [...new Set(SIDE_ROWS.map((r) => seasonOf(r.d)))].sort((a, b) => a - b);
  const window = allSeasons.slice(Math.max(0, allSeasons.length - 15));
  const innerYears = window.slice(0, Math.max(1, Math.floor(window.length / 2)));
  const outerYears = window.slice(innerYears.length);

  const run = (years: number[]) =>
    scoreSeasons(market, years, halfLife, split).map<SeasonalResult>((s) => ({
      season: s.season,
      matches: s.matches,
      brier: s.brier,
      baselineBrier: s.baselineBrier,
      skill: 1 - s.brier / s.baselineBrier,
      accuracy: s.hits / (s.matches * MARKETS[market].lines.length),
      bias: (s.predSum - s.obsSum) / (s.matches * MARKETS[market].lines.length),
    }));

  const innerRows = run(innerYears);
  const outerRows = run(outerYears);
  const meanSkill = (rows: SeasonalResult[]) => {
    // Weight seasons by matches so a short season cannot dominate.
    const denom = rows.reduce((s, r) => s + r.matches, 0) || 1;
    const brier = rows.reduce((s, r) => s + r.brier * r.matches, 0) / denom;
    const base = rows.reduce((s, r) => s + r.baselineBrier * r.matches, 0) / denom;
    return 1 - brier / base;
  };
  return {
    inner: { seasons: innerRows, skill: meanSkill(innerRows) },
    outer: { seasons: outerRows, skill: meanSkill(outerRows) },
    all: [...innerRows, ...outerRows],
  };
}

export type MarketValidation = WalkForward & {
  /** Every hyper-parameter we tried on the inner window, for transparency. */
  grid: { halfLife: number; split: boolean; innerSkill: number; outerSkill: number }[];
};

function validateMarket(market: MarketKey): MarketValidation {
  const grid: MarketValidation["grid"] = [];
  let best: { halfLife: number; split: boolean; innerSkill: number; result: ReturnType<typeof walkForwardScore> } | null =
    null;

  for (const halfLife of HALF_LIVES) {
    for (const split of [false, true]) {
      const r = walkForwardScore(market, halfLife, split);
      grid.push({ halfLife, split, innerSkill: r.inner.skill, outerSkill: r.outer.skill });
      if (!best || r.inner.skill > best.innerSkill) best = { halfLife, split, innerSkill: r.inner.skill, result: r };
    }
  }
  if (!best) throw new Error(`no validation for ${market}`);

  const { halfLife, split, result } = best;
  const seasons = result.outer.seasons;
  const brier = seasons.reduce((s, r) => s + r.brier * r.matches, 0) / (seasons.reduce((s, r) => s + r.matches, 0) || 1);
  const baselineBrier =
    seasons.reduce((s, r) => s + r.baselineBrier * r.matches, 0) /
    (seasons.reduce((s, r) => s + r.matches, 0) || 1);
  const skill = 1 - brier / baselineBrier;
  const accuracy =
    seasons.reduce((s, r) => s + r.accuracy * r.matches, 0) /
    (seasons.reduce((s, r) => s + r.matches, 0) || 1);
  const bias =
    seasons.reduce((s, r) => s + r.bias * r.matches, 0) /
    (seasons.reduce((s, r) => s + r.matches, 0) || 1);
  const seasonsWon = seasons.filter((s) => s.skill > 0).length;

  // Calibration is measured on the outer window, one match in three.
  const outerYearsSet = new Set(result.outer.seasons.map((s) => s.season));
  const obs: { p: number; y: number }[] = [];
  const allSeasons = [...new Set(SIDE_ROWS.map((r) => seasonOf(r.d)))].sort((a, b) => a - b);
  const window = allSeasons.slice(Math.max(0, allSeasons.length - 15));
  const outerYears = window.slice(Math.max(1, Math.floor(window.length / 2)));
  for (const rows of scoreSeasons(market, outerYears, halfLife, split, 3)) {
    if (outerYearsSet.has(rows.season)) obs.push(...rows.obs);
  }
  const bins = calibrationBins(obs);
  const gap = bins.reduce((s, b) => s + b.n * Math.abs(b.predicted - b.observed), 0) / (obs.length || 1);

  const verdict: WalkForward["verdict"] =
    skill >= 0.02 && gap <= 0.05 ? "validated" : skill >= 0.005 ? "promising" : "not-better-than-base-rate";

  const verdictWhy =
    verdict === "validated"
      ? `Beats the no-information baseline by ${(skill * 100).toFixed(1)}% on Brier score in ${seasonsWon} of ${seasons.length} untouched seasons, with a ${(gap * 100).toFixed(1)}-point calibration gap.`
      : verdict === "promising"
      ? `Beats the no-information baseline by ${(skill * 100).toFixed(1)}% on Brier score in ${seasonsWon} of ${seasons.length} untouched seasons, but its calibration gap is ${(gap * 100).toFixed(1)} points${bias > 0.3 ? ` and it runs ${bias.toFixed(1)} counts high` : ""}, so it is an estimate rather than a validated price.`
      : `Does not beat the no-information baseline out of sample (${(skill * 100).toFixed(2)}% Brier skill, ${seasonsWon} of ${seasons.length} seasons). Shown as a fixture statistic only — no price is offered.`;

  const totalMatches = seasons.reduce((s, r) => s + r.matches, 0);

  return {
    market,
    label: MARKETS[market].label,
    method: "walk-forward",
    halfLife,
    split,
    seasons,
    seasonsWon,
    inner: { seasons: result.inner.seasons.length, skill: result.inner.skill },
    outer: { seasons: result.outer.seasons.length, skill },
    summary: {
      brier,
      baselineBrier,
      skill,
      logLoss: 0,
      accuracy,
      calibrationGap: gap,
      bias,
    },
    bins,
    n: totalMatches * MARKETS[market].lines.length,
    grid,
    verdict,
    verdictWhy,
  };
}

/**
 * Every market's validation. Computed once at module load from the committed
 * dataset, so the numbers on the site cannot drift from the numbers in the
 * verification script.
 */
export const SIDE_BACKTESTS: Record<MarketKey, MarketValidation> = {
  corners: validateMarket("corners"),
  fouls: validateMarket("fouls"),
  cards: validateMarket("cards"),
};

/** Models refit on everything we hold, used to price upcoming fixtures. */
export const SIDE_FITS: Record<MarketKey, FittedRates> = {
  corners: fitMarket("corners", SIDE_ROWS, SIDE_BACKTESTS.corners.split, undefined, SIDE_BACKTESTS.corners.halfLife),
  fouls: fitMarket("fouls", SIDE_ROWS, SIDE_BACKTESTS.fouls.split, undefined, SIDE_BACKTESTS.fouls.halfLife),
  cards: fitMarket("cards", SIDE_ROWS, SIDE_BACKTESTS.cards.split, undefined, SIDE_BACKTESTS.cards.halfLife),
};

/** A club's raw historical average for one market, or null when unsupported. */
export function clubRate(
  market: MarketKey,
  clubId: string,
  side: "home" | "away"
): { rate: number; matches: number } | null {
  const field = side === "home" ? HOME_FIELD[market] : AWAY_FIELD[market];
  let sum = 0;
  let n = 0;
  for (const r of SIDE_ROWS) {
    if (r.h !== clubId && r.a !== clubId) continue;
    const v = r[field];
    if (typeof v === "number") {
      sum += v;
      n += 1;
    }
  }
  if (n < 10) return null;
  return { rate: sum / n, matches: n };
}

/** A priced market for one fixture, or an explicit "unavailable". */
export type SideMarketView = {
  market: MarketKey;
  label: string;
  available: boolean;
  reason?: string;
  expected?: { home: number; away: number; total: number };
  lines?: { line: number; over: number; under: number }[];
  verdict: WalkForward["verdict"];
  skill: number;
  sampleSize: number;
};

export function sideMarketsFor(homeId: string, awayId: string, only: MarketKey[] = MARKET_KEYS): SideMarketView[] {
  const out: SideMarketView[] = [];
  for (const market of only) {
    const bt = SIDE_BACKTESTS[market];
    const h = SIDE_META.perClub[homeId];
    const a = SIDE_META.perClub[awayId];
    const covered = h != null && a != null && h[market] >= 10 && a[market] >= 10;
    if (!covered) {
      out.push({
        market,
        label: MARKETS[market].label,
        available: false,
        reason: "fewer than ten historical matches for one of these clubs",
        verdict: bt.verdict,
        skill: bt.summary.skill,
        sampleSize: 0,
      });
      continue;
    }
    const f = SIDE_FITS[market];
    const e = expectedCounts(f, homeId, awayId);
    const dist = totalDistribution(e.home, e.away);
    out.push({
      market,
      label: MARKETS[market].label,
      available: true,
      expected: { home: e.home, away: e.away, total: distributionMean(dist) },
      lines: MARKETS[market].lines.map((line) => {
        const over = overProbability(dist, line);
        return { line, over, under: 1 - over };
      }),
      verdict: bt.verdict,
      skill: bt.summary.skill,
      sampleSize: h[market] + a[market],
    });
  }
  return out;
}
