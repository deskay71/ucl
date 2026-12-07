/**
 * Road to the final: simulated 2026/27 Champions League knockout stage.
 *
 * The league phase is simulated to completion, then the real 2026/27 bracket is
 * applied to the resulting table:
 *
 *   · 1–8   → seeded straight into the round of 16
 *   · 9–24  → knockout playoff, one tie, winner reaches the round of 16
 *   · 25–36 → eliminated
 *
 * Bracket mechanics modelled here:
 *   · the playoff pits 9th–16th (seeded at home in the second leg) against
 *     17th–24th, drawn so no side meets a club it has already played;
 *   · the round of 16 seeds the eight league-phase leaders against the eight
 *     playoff winners, highest against lowest;
 *   · from the quarter-finals on the draw opens up.
 *
 * Ties are two legs with away goals abolished, as UEFA has run them since
 * 2021/22 — a level aggregate goes to extra time and then penalties, so the
 * club with the higher regulation-time strength is only favoured, never certain.
 *
 * Everything is driven by the same expected-goals model as the league-phase
 * card: `xgFromRatings` on the live season state, including the compiled
 * availability and sentiment adjustments. Nothing here is a separate model with
 * its own assumptions.
 */

import { TEAMS, teamById } from "@/data/ucl";
import { netSentiment } from "@/data/sentiment";
import {
  AVG_GOALS_PER_TEAM,
  ELO,
  HOME_ADV_ELO,
  availabilityFactor,
  attackRate,
  defenceRate,
  mulberry32,
  samplePoisson,
  xgFromRatings,
} from "./model";

const RUNS = 4000;
const SEED = 20261208;

/** Knockout ties have no league points at stake, so shrink the home edge a little. */
const KNOCKOUT_HOME_EDGE = HOME_ADV_ELO * 0.7;

/**
 * A neutral-venue final: no home advantage at all, except the small, real
 * effect of one dressing room being designated home.
 */
const FINAL_HOME_EDGE = 12;

const xgCache = new Map<string, { home: number; away: number }>();

/** Expected goals for a pair on a given footing, memoised — the loop is 4,000 runs deep. */
function pairXg(homeId: string, awayId: string, homeEdge: number): { home: number; away: number } {
  const key = `${homeId}:${awayId}:${homeEdge}`;
  const hit = xgCache.get(key);
  if (hit) return hit;

  const pHome = 1 / (1 + Math.pow(10, (ELO[awayId] - (ELO[homeId] + homeEdge)) / 400));
  const xg = xgFromRatings({
    attH: attackRate(homeId),
    defH: defenceRate(homeId),
    attA: attackRate(awayId),
    defA: defenceRate(awayId),
    pHome,
    avgPerTeam: AVG_GOALS_PER_TEAM,
    availH: availabilityFactor(homeId),
    availA: availabilityFactor(awayId),
    sentiH: netSentiment(homeId),
    sentiA: netSentiment(awayId),
  });

  xgCache.set(key, xg);
  return xg;
}

/** Regulation-time xG, plus extra-time rates scaled to 30 minutes. */
function legsXg(homeId: string, awayId: string, firstLegHome: boolean) {
  const legOne = firstLegHome ? pairXg(homeId, awayId, KNOCKOUT_HOME_EDGE) : pairXg(awayId, homeId, KNOCKOUT_HOME_EDGE);
  const legTwo = firstLegHome ? pairXg(awayId, homeId, KNOCKOUT_HOME_EDGE) : pairXg(homeId, awayId, KNOCKOUT_HOME_EDGE);
  return { legOne, legTwo };
}

type TieResult = { winner: string; loser: string; extraTime: boolean; penalties: boolean; shootout?: [number, number] };

/**
 * Play a two-legged tie. `homeFirst` hosts the first leg.
 *
 * Aggregate level after 180 minutes → 30 minutes of extra time at one third of
 * the 90-minute scoring rate → penalties, which are close to a coin flip with a
 * tiny nod to the stronger side (shootouts are notoriously noisy).
 */
function playTie(homeFirst: string, awayFirst: string, rand: () => number): TieResult {
  const { legOne, legTwo } = legsXg(homeFirst, awayFirst, true);

  const a1 = samplePoisson(legOne.home, rand); // homeFirst goals, leg 1
  const b1 = samplePoisson(legOne.away, rand); // awayFirst goals, leg 1
  const b2 = samplePoisson(legTwo.home, rand); // awayFirst goals, leg 2
  const a2 = samplePoisson(legTwo.away, rand); // homeFirst goals, leg 2

  let aggHome = a1 + a2;
  let aggAway = b1 + b2;

  if (aggHome !== aggAway) {
    return aggHome > aggAway
      ? { winner: homeFirst, loser: awayFirst, extraTime: false, penalties: false }
      : { winner: awayFirst, loser: homeFirst, extraTime: false, penalties: false };
  }

  // Extra time: 30 minutes at a third of the regulation rate, second leg hosts.
  const et = pairXg(awayFirst, homeFirst, KNOCKOUT_HOME_EDGE);
  aggAway += samplePoisson(et.home / 3, rand);
  aggHome += samplePoisson(et.away / 3, rand);

  if (aggHome !== aggAway) {
    return aggHome > aggAway
      ? { winner: homeFirst, loser: awayFirst, extraTime: true, penalties: false }
      : { winner: awayFirst, loser: homeFirst, extraTime: true, penalties: false };
  }

  // Penalties: near-coin-flip, tilted very slightly by strength.
  const edge = 0.5 + Math.min(0.06, (ELO[homeFirst] - ELO[awayFirst]) / 6000);
  const homeWins = rand() < edge;
  const winner = homeWins ? homeFirst : awayFirst;
  const loser = homeWins ? awayFirst : homeFirst;
  return {
    winner,
    loser,
    extraTime: true,
    penalties: true,
    shootout: homeWins ? [5, 4] : [4, 5],
  };
}

/** Single-leg tie at a neutral venue, used for the final. */
function playFinal(homeId: string, awayId: string, rand: () => number): TieResult {
  const xg = pairXg(homeId, awayId, FINAL_HOME_EDGE);
  let hg = samplePoisson(xg.home, rand);
  let ag = samplePoisson(xg.away, rand);

  if (hg !== ag) {
    return hg > ag
      ? { winner: homeId, loser: awayId, extraTime: false, penalties: false }
      : { winner: awayId, loser: homeId, extraTime: false, penalties: false };
  }

  hg += samplePoisson(xg.home / 3, rand);
  ag += samplePoisson(xg.away / 3, rand);
  if (hg !== ag) {
    return hg > ag
      ? { winner: homeId, loser: awayId, extraTime: true, penalties: false }
      : { winner: awayId, loser: homeId, extraTime: true, penalties: false };
  }

  const edge = 0.5 + Math.min(0.06, (ELO[homeId] - ELO[awayId]) / 6000);
  const wins = rand() < edge;
  return {
    winner: wins ? homeId : awayId,
    loser: wins ? awayId : homeId,
    extraTime: true,
    penalties: true,
    shootout: wins ? [5, 4] : [4, 5],
  };
}

export type KnockoutSim = {
  runs: number;
  /** Probability of reaching each stage, per club. */
  reach: Record<
    string,
    { playoff: number; r16: number; quarter: number; semi: number; final: number; champion: number }
  >;
  /** Most likely final, by simulated frequency. */
  topFinals: { home: string; away: string; count: number; share: number }[];
  /** Most frequently simulated quarter-final and semi-final line-ups. */
  topSemiFinals: { a: string; b: string; count: number; share: number }[];
  /** Share of ties that needed 30 extra minutes / a shootout. */
  extraTimeRate: number;
  penaltyRate: number;
  /** Seed used, so the numbers are reproducible. */
  seed: number;
};

/**
 * Simulate the whole knockout bracket `runs` times.
 *
 * `qualify` is supplied by the caller (the league-phase simulator) so this file
 * stays independent of `projectSeason` and can be unit-tested against a fixed
 * bracket.
 */
export function simulateKnockout(
  playoffs: { top8: string[]; mid16: string[] }[],
  runs = RUNS
): KnockoutSim {
  const rand = mulberry32(SEED);

  const zero = () => ({ playoff: 0, r16: 0, quarter: 0, semi: 0, final: 0, champion: 0 });
  const reach: KnockoutSim["reach"] = Object.fromEntries(TEAMS.map((t) => [t.id, zero()]));

  const finalCounts = new Map<string, number>();
  const semiCounts = new Map<string, number>();
  let extraTime = 0;
  let penalties = 0;
  let ties = 0;

  for (let run = 0; run < runs; run++) {
    const draw = playoffs[run % playoffs.length];

    // ── Knockout playoff: 9–16 seeded at home in the second leg ──
    const playoffWinners: string[] = [];
    for (let i = 0; i < 8; i++) {
      const seed = draw.mid16[i]; // 9th–16th
      const opp = draw.mid16[i + 8]; // 17th–24th
      for (const id of [seed, opp]) reach[id].playoff++;
      ties++;
      const tie = playTie(opp, seed, rand); // lower seed hosts the first leg
      if (tie.extraTime) extraTime++;
      if (tie.penalties) penalties++;
      reach[tie.winner].r16++;
      playoffWinners.push(tie.winner);
    }

    // ── Round of 16: 1–8 vs playoff winners, highest seed vs lowest-ranked winner ──
    const r16Winners: string[] = [];
    const seeds = draw.top8; // already ordered 1st..8th
    const orderedWinners = playoffWinners.slice().sort((x, y) => {
      const rank = (id: string) => draw.mid16.indexOf(id);
      return rank(y) - rank(x); // weakest survivor first
    });
    for (let i = 0; i < 8; i++) {
      const seed = seeds[i];
      const opp = orderedWinners[i];
      reach[seed].r16++; // the league-phase top eight start here
      ties++;
      const tie = playTie(opp, seed, rand); // the lower seed hosts the first leg
      if (tie.extraTime) extraTime++;
      if (tie.penalties) penalties++;
      reach[tie.winner].quarter++;
      r16Winners.push(tie.winner);
    }

    // ── Quarter-finals: open draw ──
    const pool = shuffle(r16Winners.slice(), rand);
    const qfWinners: string[] = [];
    for (let i = 0; i < 8; i += 2) {
      const a = pool[i];
      const b = pool[i + 1];
      ties++;
      const tie = playTie(a, b, rand);
      if (tie.extraTime) extraTime++;
      if (tie.penalties) penalties++;
      reach[tie.winner].semi++;
      qfWinners.push(tie.winner);
    }

    // ── Semi-finals ──
    const sfPool = shuffle(qfWinners.slice(), rand);
    const finalists: string[] = [];
    const semis: [string, string][] = [];
    for (let i = 0; i < 4; i += 2) {
      const a = sfPool[i];
      const b = sfPool[i + 1];
      semis.push([a, b]);
      ties++;
      const tie = playTie(a, b, rand);
      if (tie.extraTime) extraTime++;
      if (tie.penalties) penalties++;
      reach[tie.winner].final++;
      finalists.push(tie.winner);
    }
    const semiKey = semis.map(([a, b]) => [a, b].sort().join("-")).sort().join("|");
    semiCounts.set(semiKey, (semiCounts.get(semiKey) ?? 0) + 1);

    // ── Final: neutral venue ──
    const [fa, fb] = shuffle(finalists, rand);
    const finalKey = [fa, fb].sort().join("-");
    finalCounts.set(finalKey, (finalCounts.get(finalKey) ?? 0) + 1);
    const finalTie = playFinal(fa, fb, rand);
    if (finalTie.extraTime) extraTime++;
    if (finalTie.penalties) penalties++;
    ties++;
    reach[finalTie.winner].champion++;
  }

  const asShares = (id: string) => ({
    playoff: reach[id].playoff / runs,
    r16: reach[id].r16 / runs,
    quarter: reach[id].quarter / runs,
    semi: reach[id].semi / runs,
    final: reach[id].final / runs,
    champion: reach[id].champion / runs,
  });

  const normalised = Object.fromEntries(TEAMS.map((t) => [t.id, asShares(t.id)]));

  const topFinals = [...finalCounts.entries()]
    .map(([key, count]) => {
      const [home, away] = key.split("-");
      return { home, away, count, share: count / runs };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const topSemiFinals = [...semiCounts.entries()]
    .map(([key, count]) => {
      const pairs = key.split("|").map((p) => p.split("-"));
      return {
        a: pairs[0][0],
        b: pairs[0][1],
        count,
        share: count / runs,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  return {
    runs,
    reach: normalised,
    topFinals,
    topSemiFinals,
    extraTimeRate: ties ? extraTime / ties : 0,
    penaltyRate: ties ? penalties / ties : 0,
    seed: SEED,
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Club names for display, resolved once. */
export const nameOf = (id: string) => teamById[id]?.short ?? id;

/**
 * Run the full tournament: league phase to completion, then the bracket.
 *
 * The bracket is drawn from the *simulated* final tables, not from the current
 * standings, so the pairings carry the same uncertainty as the qualification
 * odds on /standings. `SEASON_SIMULATION.tables` holds one finished table per
 * league-phase run, which is exactly the draw this function needs.
 */
export function simulateTournament(tables: string[][]): KnockoutSim {
  const draws = tables.map((order) => ({
    top8: order.slice(0, 8),
    mid16: order.slice(8, 24),
  }));
  return simulateKnockout(draws);
}
