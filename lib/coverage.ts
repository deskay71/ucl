/**
 * Coverage legs — what else becomes likely *given* the headline pick.
 *
 * The model's single "best pick" is the headline, but a bettor who takes it is
 * implicitly taking a position on the whole scoreline space. If the pick is
 * "Both teams to score", then Over 1.5 is already implied: you cannot have both
 * teams scoring in a game with fewer than two goals. Selling those consequences
 * separately is how a book prices the same opinion twice.
 *
 * Everything here is computed from the same Dixon–Coles scoreline matrix the
 * headline came from, so a leg is never a hand-written story about the pick —
 * it is a real conditional probability:
 *
 *     P(leg | pick) = Σ P(scoreline) over cells where the pick AND the leg settle
 *                     ─────────────────────────────────────────────────────────
 *                     Σ P(scoreline) over cells where the pick settles
 *
 * Note the deliberate asymmetry, which is the useful part:
 *
 *   - **Entailed** legs are *implied*: P(leg | pick) = 100%. If the pick lands
 *     the leg cannot have failed, so there is nothing to buy. These are listed
 *     because they are the reason not to cheer two "wins" on one opinion.
 *   - **Reinforcing** legs are genuinely correlated: a high probability but
 *     strictly below 100%, priced off the pick. These are the ones worth
 *     considering alongside the headline.
 *   - **Conflicting** legs need the pick to *fail*. They are shown so the
 *     contradiction is visible, and they are never recommended.
 *
 * The set of legs offered is every market the board already prices and can
 * grade, so nothing here is a new, unvalidated market: it is the existing
 * settled market space, read conditionally.
 */

import { settles, type Market, type MatchAnalysis, type ScoreGrid } from "./model";

export type CoverageRelation = "entailed" | "reinforcing" | "independent" | "conflicting";

export type CoverageLeg = {
  key: string;
  label: string;
  short: string;
  /** P(leg | pick) — conditioned on the headline landing. */
  conditional: number;
  /** Unconditional probability of the leg, for comparison. */
  unconditional: number;
  /**
   * How much the pick raises the leg: conditional − unconditional, in points.
   * Positive means the leg is genuinely tied to the pick.
   */
  lift: number;
  relation: CoverageRelation;
  /** True when the leg settles on every scoreline the pick wins. */
  implied: boolean;
};

/**
 * Legs worth showing against a pick. Deliberately a curated list of the
 * outcomes people actually ask about, not all 32 board markets — a card with 32
 * conditional rows is noise, and the weakest ones carry no information.
 */
const WATCH: string[] = [
  "btts", "o15", "o25", "o35",
  "1", "X", "2",
  "hcs", "acs", "hwn", "awn",
  "hc-o15", "ac-o15",
  "1x",
];

/** Cells where a market key settles, as a lookup over the grid. */
function maskFor(key: string, grid: ScoreGrid): boolean[][] {
  const out: boolean[][] = [];
  for (let x = 0; x < grid.matrix.length; x += 1) {
    out[x] = [];
    for (let y = 0; y < grid.matrix[x].length; y += 1) out[x][y] = settles(key, x, y);
  }
  return out;
}

function mass(grid: ScoreGrid, mask: boolean[][]): number {
  let sum = 0;
  for (let x = 0; x < grid.matrix.length; x += 1) {
    for (let y = 0; y < grid.matrix[x].length; y += 1) {
      if (mask[x][y]) sum += grid.matrix[x][y];
    }
  }
  return sum;
}

/**
 * Every leg in `WATCH`, conditioned on `pickKey` settling.
 *
 * `pick` is kept in the signature so callers pass the market object rather than
 * a bare key: the label and the unconditional price both come from it, and those
 * are what the UI shows.
 */
export function coverageFor(
  analysis: MatchAnalysis,
  pick: Market,
  opts: { limit?: number } = {}
): CoverageLeg[] {
  const grid = analysis.grid;
  const pickMask = maskFor(pick.key, grid);
  const pickMass = mass(grid, pickMask);
  if (pickMass <= 1e-12) return [];

  const legs: CoverageLeg[] = [];
  for (const key of WATCH) {
    if (key === pick.key) continue;
    const market = analysis.markets.find((m) => m.key === key);
    if (!market) continue;

    const legMask = maskFor(key, grid);
    let joint = 0;
    for (let x = 0; x < grid.matrix.length; x += 1) {
      for (let y = 0; y < grid.matrix[x].length; y += 1) {
        if (pickMask[x][y] && legMask[x][y]) joint += grid.matrix[x][y];
      }
    }

    const conditional = joint / pickMass;
    const unconditional = market.probability;
    // An entailment is exact, not a rounding coincidence: the joint mass equals
    // the pick's own mass, so every pick cell is also a leg cell.
    const implied = Math.abs(pickMass - joint) <= 1e-9;
    const lift = (implied ? 1 : conditional) - unconditional;
    // Classify by the pick's *effect* on the leg, never by the leg's raw
    // probability: a 17% "Over 3.5" that the pick lifts by 3 points is
    // reinforcing, just unlikely. A leg is only conflicting when the pick
    // actively suppresses it, or when the two can never settle together.
    let relation: CoverageRelation;
    if (implied) relation = "entailed";
    else if (conditional <= 1e-12 || lift <= -0.02) relation = "conflicting";
    else if (lift >= 0.02) relation = "reinforcing";
    else relation = "independent";

    legs.push({
      key,
      label: market.label,
      short: market.short,
      conditional: implied ? 1 : conditional,
      unconditional,
      lift: (implied ? 1 : conditional) - unconditional,
      relation,
      implied,
    });
  }

  const rank: Record<CoverageRelation, number> = {
    reinforcing: 0,
    entailed: 1,
    independent: 2,
    conflicting: 3,
  };
  legs.sort(
    (a, b) => rank[a.relation] - rank[b.relation] || b.conditional - a.conditional
  );

  const limit = opts.limit ?? 8;
  return legs.slice(0, limit);
}

/** The best genuinely-correlated leg: reinforcing, and not merely implied. */
export function strongestReinforcing(analysis: MatchAnalysis, pick: Market): CoverageLeg | null {
  return coverageFor(analysis, pick, { limit: 40 }).find((l) => l.relation === "reinforcing") ?? null;
}
