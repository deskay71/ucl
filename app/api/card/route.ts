import { NextResponse } from "next/server";
import {
  ANALYSES,
  UPCOMING_ANALYSES,
  TABLE,
  PROJECTIONS,
  LEAGUE,
  SEASON_SIMULATION,
  fixturesForTeam,
} from "@/lib/model";
import { TEAMS } from "@/data/ucl";
import { simulateTournament } from "@/lib/knockout";

const KNOCKOUT = simulateTournament(SEASON_SIMULATION.tables);

/**
 * Machine-readable snapshot of the model output: the ranked matchday-6 card,
 * every remaining fixture, and each club's forward calendar.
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
        remainingMatchdays: [6, 7, 8],
        remainingFixtures: UPCOMING_ANALYSES.length,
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
      card: ANALYSES.map((a, i) => snapshot(a, i + 1)),
      // Every fixture still to be played, matchdays 6-8, in kick-off order.
      fixtures: UPCOMING_ANALYSES.map((a) =>
        snapshot(
          a,
          UPCOMING_ANALYSES.filter(
            (b) => b.best.edge > a.best.edge || (b.best.edge === a.best.edge && b.fixture.id < a.fixture.id)
          ).length + 1
        )
      ).sort((x, y) => x.kickoffUtc.localeCompare(y.kickoffUtc)),
      // Each club's remaining calendar — the "what next for my team" view.
      clubs: TEAMS.map((t) => ({
        team: t.name,
        code: t.code,
        fixtures: fixturesForTeam(t.id).map((a) => ({
          matchday: a.fixture.md,
          date: a.fixture.date,
          kickoffUtc: `${a.fixture.date}T${a.fixture.kickoffUtc}:00Z`,
          home: a.home.name,
          away: a.away.name,
          venue: a.fixture.venue,
          expectedGoals: { home: round(a.xg.home), away: round(a.xg.away) },
          probabilities: {
            home: round(a.homeWin),
            draw: round(a.draw),
            away: round(a.awayWin),
          },
          win: round(a.fixture.home === t.id ? a.homeWin : a.awayWin),
          draw: round(a.draw),
          loss: round(a.fixture.home === t.id ? a.awayWin : a.homeWin),
          squadPressure: round(a.fixture.home === t.id ? a.availability.home : a.availability.away),
          pick: { market: a.best.label, probability: round(a.best.probability), edge: a.best.edge },
        })),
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

function snapshot(a: (typeof ANALYSES)[number], rank: number) {
  return {
    rank,
    matchday: a.fixture.md,
    date: a.fixture.date,
    kickoffUtc: `${a.fixture.date}T${a.fixture.kickoffUtc}:00Z`,
    home: a.home.name,
    away: a.away.name,
    venue: a.fixture.venue,
    expectedGoals: { home: round(a.xg.home), away: round(a.xg.away) },
    probabilities: {
      home: round(a.homeWin),
      draw: round(a.draw),
      away: round(a.awayWin),
    },
    // Squad pressure at this fixture's date, 0 = full strength.
    squadPressure: { home: round(a.availability.home), away: round(a.availability.away) },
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
  };
}
