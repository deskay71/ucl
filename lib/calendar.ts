/**
 * The real 2026/27 knockout calendar, and per-club "trophy path" resolution.
 *
 * Dates are the published UEFA schedule. Where a club's opponent is not yet
 * known (it depends on the league phase finishing on 27 January 2027, then on
 * each earlier round), the bracket is resolved from the simulation's modal
 * outcome and the copy says so explicitly rather than implying a fixture.
 */

import { teamById } from "@/data/ucl";
import { PROJECTIONS, TABLE, leagueRank } from "@/lib/model";
import type { KnockoutSim } from "@/lib/knockout";

export type KnockoutRound = {
  key: "playoff" | "r16" | "quarter" | "semi" | "final";
  name: string;
  short: string;
  legDates: string;
  drawNote: string;
};

export const KO_ROUNDS: KnockoutRound[] = [
  {
    key: "playoff",
    name: "Knockout playoff",
    short: "Playoff",
    legDates: "17–18 & 24–25 Feb 2027",
    drawNote: "9th–16th seeded against 17th–24th; the higher seed hosts the second leg.",
  },
  {
    key: "r16",
    name: "Round of 16",
    short: "R16",
    legDates: "10–11 & 17–18 Mar 2027",
    drawNote: "League-phase 1st–8th enter here, drawn against the eight playoff winners.",
  },
  {
    key: "quarter",
    name: "Quarter-finals",
    short: "QF",
    legDates: "7–8 & 14–15 Apr 2027",
    drawNote: "Open draw, no seeding, no country protection.",
  },
  {
    key: "semi",
    name: "Semi-finals",
    short: "SF",
    legDates: "28–29 Apr & 5–6 May 2027",
    drawNote: "Open draw; the winner of each tie is designated home side for the final.",
  },
  {
    key: "final",
    name: "Final",
    short: "Final",
    legDates: "5 Jun 2027 · neutral venue",
    drawNote: "Single match. A level score after 90 goes to extra time and penalties.",
  },
];

export const FINAL_VENUE = "Neutral venue · 5 June 2027";

/** The most likely opponent a club meets in a given round, from the simulation. */
export function likelyOpponent(teamId: string, sim: KnockoutSim): string | null {
  // The modal final is the cleanest published pairing we can offer; for earlier
  // rounds the identity depends on so many draws that the honest output is the
  // probability of getting there, not a named opponent.
  const final = sim.topFinals[0];
  if (!final) return null;
  if (final.home === teamId) return final.away;
  if (final.away === teamId) return final.home;
  return null;
}

export type TrophyPathStep = {
  round: KnockoutRound;
  /** Probability of reaching this round. */
  probability: number;
  note: string;
};

/**
 * A club's most likely route to the trophy, with the probability attached to
 * each step. Steps the club is seeded to skip are marked as such.
 */
export function trophyPath(teamId: string, sim: KnockoutSim): TrophyPathStep[] {
  const reach = sim.reach[teamId];
  const rank = leagueRank[teamId];
  const directEntry = rank <= 8;
  const chance = (v: number) => `${(v * 100).toFixed(0)}%`;

  return [
    {
      // For a club currently in the top eight this bar is the chance of
      // *slipping into* the playoff, not of reaching it — hence the wording.
      round: KO_ROUNDS[0],
      probability: reach.playoff,
      note: directEntry
        ? `Seeded ${ordinal(rank)}: ${chance(reach.playoff)} chance of slipping to 9th–24th and needing this tie`
        : `Seeded ${ordinal(rank)}: must win one tie to reach the last 16`,
    },
    {
      round: KO_ROUNDS[1],
      probability: reach.r16,
      note: directEntry ? "Enters at this stage" : "Reached by winning the playoff",
    },
    { round: KO_ROUNDS[2], probability: reach.quarter, note: "Open draw from here" },
    { round: KO_ROUNDS[3], probability: reach.semi, note: "Two legs, no seeding" },
    { round: KO_ROUNDS[4], probability: reach.final, note: "Reaching the final" },
  ];
}

export function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
}

/** Clubs ordered by probability of lifting the trophy. */
export function championRanking(sim: KnockoutSim) {
  return [...TABLE]
    .map((row) => ({ team: row.team, ...sim.reach[row.team.id] }))
    .sort((a, b) => b.champion - a.champion || b.final - a.final);
}

/** A club's current league-phase status, for the path copy. */
export function phaseStatus(teamId: string): { label: string; tone: "good" | "info" | "bad" } {
  const p = PROJECTIONS.find((x) => x.teamId === teamId);
  const rank = leagueRank[teamId];
  if (rank <= 8 && (p?.top8 ?? 0) >= 0.5) return { label: "On course for the last 16", tone: "good" };
  if ((p?.eliminated ?? 0) >= 0.5) return { label: "Currently outside the top 24", tone: "bad" };
  return { label: "Playoff places", tone: "info" };
}

export const teamName = (id: string) => teamById[id]?.short ?? id;
