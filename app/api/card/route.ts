import { NextResponse } from "next/server";
import { ANALYSES, TABLE, PROJECTIONS, LEAGUE, SEASON_SIMULATION } from "@/lib/model";
import { simulateTournament } from "@/lib/knockout";

const KNOCKOUT = simulateTournament(SEASON_SIMULATION.tables);

/**
 * Machine-readable snapshot of the matchday 6 card.
 * Useful for anyone who wants the model output without scraping the page.
 */
export async function GET() {
  return NextResponse.json(
    {
      meta: {
        season: "2026/27",
        competition: "UEFA Champions League",
        stage: "League phase",
        matchday: 6,
        lastCompletedMatchday: 5,
        generatedFrom: "data/ucl.ts",
        note: "Prices are model-estimated, not live bookmaker quotes.",
      },
      league: LEAGUE,
      table: TABLE.map((r, i) => ({
        position: i + 1,
        team: r.team.name,
        code: r.team.code,
        played: r.played,
        won: r.won,
        drawn: r.drawn,
        lost: r.lost,
        goalsFor: r.gf,
        goalsAgainst: r.ga,
        goalDifference: r.gd,
        points: r.points,
        form: r.form.join(""),
      })),
      card: ANALYSES.map((a, i) => ({
        rank: i + 1,
        matchday: a.fixture.md,
        kickoffUtc: `${a.fixture.date}T${a.fixture.kickoffUtc}:00Z`,
        home: a.home.name,
        away: a.away.name,
        venue: a.fixture.venue,
        expectedGoals: { home: a.xg.home, away: a.xg.away },
        probabilities: {
          home: round(a.homeWin),
          draw: round(a.draw),
          away: round(a.awayWin),
        },
        confidence: a.confidence,
        tier: a.tier,
        pick: {
          market: a.best.label,
          probability: round(a.best.probability),
          fairOdds: a.best.fairOdds,
          marketOdds: a.best.marketOdds,
          edge: a.best.edge,
        },
        trap: a.isTrap,
        scorelines: a.scorelines.map((s) => ({ score: s.s, probability: round(s.p) })),
      })),
      projections: PROJECTIONS.map((p) => ({
        team: p.teamId,
        points: p.points,
        projectedPoints: Math.round(p.projectedPoints * 10) / 10,
        top8: round(p.top8),
        playoff: round(p.playoff),
        eliminated: round(p.eliminated),
      })),
      // Knockout stage: probability of reaching each round, per club.
      knockout: {
        runs: KNOCKOUT.runs,
        seed: KNOCKOUT.seed,
        extraTimeRate: round(KNOCKOUT.extraTimeRate),
        penaltyRate: round(KNOCKOUT.penaltyRate),
        reach: Object.entries(KNOCKOUT.reach)
          .map(([team, r]) => ({
            team,
            playoff: round(r.playoff),
            r16: round(r.r16),
            quarter: round(r.quarter),
            semi: round(r.semi),
            final: round(r.final),
            champion: round(r.champion),
          }))
          .sort((a, b) => b.champion - a.champion),
        topFinals: KNOCKOUT.topFinals.map((f) => ({
          home: f.home,
          away: f.away,
          share: round(f.share),
        })),
      },
    },
    { headers: { "cache-control": "public, max-age=60, s-maxage=300" } }
  );
}

function round(v: number) {
  return Math.round(v * 1000) / 1000;
}
