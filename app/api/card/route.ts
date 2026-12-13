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
import { MATCHDAYS } from "@/lib/model";
import { coverageFor } from "@/lib/coverage";
import { TEAMS, NEXT_MATCHDAY } from "@/data/ucl";
import { MATCHDAY, DAY_ONE, DAY_TWO, SPLIT, PLAYED, TONIGHT } from "@/lib/matchday";
import { GRADED, LIVE_TABLE, NIGHT, TONIGHT_CARD, TRENDS } from "@/lib/matchday";
import { MARKET_STUDY } from "@/lib/backtest";
import { simulateTournament } from "@/lib/knockout";
import { SIDE_BACKTESTS, SIDE_META, sideMarketsFor } from "@/lib/side-stats";

const KNOCKOUT = simulateTournament(SEASON_SIMULATION.tables);

/**
 * A matchday is mid-block only while it is still the next one to be played and
 * only half of it is in. Once it completes, it is history, not something live.
 */
const MID_FLIGHT = SPLIT && MATCHDAY === NEXT_MATCHDAY;

/**
 * Machine-readable snapshot of the model output: the ranked matchday-6 card,
 * every remaining fixture, and each club's forward calendar.
 * Useful for anyone who wants the model output without scraping the page.
 */
export async function GET() {
  return NextResponse.json(
    {
      // Side markets are a separate engine. They are reported with their own
      // validation verdict so a consumer cannot mistake an untested market for
      // a validated one.
      sideMarkets: {
        source: SIDE_META.source,
        matches: SIDE_META.matches,
        seasons: SIDE_META.seasons,
        validation: Object.fromEntries(
          Object.entries(SIDE_BACKTESTS).map(([k, v]) => [
            k,
            {
              verdict: v.verdict,
              skill: v.summary.skill,
              calibrationGap: v.summary.calibrationGap,
              seasonsWon: v.seasonsWon,
              seasons: v.seasons.length,
              note: v.verdictWhy,
            },
          ])
        ),
        // Only unplayed fixtures carry a price. MD6 is complete, so the list
        // starts at the current matchday.
        fixtures: UPCOMING_ANALYSES.slice(0, 12).map((a) => ({
          matchday: a.fixture.md,
          home: a.fixture.home,
          away: a.fixture.away,
          markets: sideMarketsFor(a.fixture.home, a.fixture.away),
        })),
      },
      meta: {
        season: "2026/27",
        competition: "UEFA Champions League",
        stage: "League phase",
        matchday: NEXT_MATCHDAY,
        lastCompletedMatchday: NEXT_MATCHDAY - 1,
        remainingMatchdays: MATCHDAYS,
        remainingFixtures: UPCOMING_ANALYSES.length,
        // A matchday is only "in flight" while it is still the next one to be
        // played *and* only half its fixtures are in. MD6 finished on 9 December,
        // so this is null until MD7's first night is played.
        inProgress: MID_FLIGHT
          ? {
              matchday: MATCHDAY,
              played: PLAYED.length,
              remaining: TONIGHT.length,
              playedDate: DAY_ONE,
              nextDate: DAY_TWO,
            }
          : null,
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
    // What else the headline pick implies. `conditional` is P(leg | pick),
    // `unconditional` is the leg's standalone price, `lift` is the difference.
    coverage: coverageFor(a, a.best, { limit: 8 }).map((l) => ({
      market: l.short,
      conditional: round(l.conditional),
      unconditional: round(l.unconditional),
      lift: round(l.lift),
      relation: l.relation,
    })),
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
      // Night one: every played fixture, graded against the published pick.
      nightOne: {
        graded: NIGHT.graded,
        hits: NIGHT.hits,
        hitRate: round(NIGHT.hitRate),
        expectedHitRate: round(NIGHT.expectedHitRate),
        upsets: NIGHT.upsets,
        upsetsCovered: NIGHT.upsetsCovered,
        fixtures: GRADED.map((g) => ({
          home: g.home.name,
          away: g.away.name,
          score: `${g.hg}-${g.ag}`,
          outcome: g.outcome,
          upset: g.upset,
          pick: {
            market: g.pick.short,
            probability: round(g.pick.probability),
            hit: g.hit,
          },
          coverageLeg: { market: g.cover.short, probability: round(g.cover.probability), hit: g.coverHit },
        })),
      },
      // Priced second-night card. Only present while a matchday is mid-block.
      tonight: MID_FLIGHT
        ? TONIGHT_CARD.map((a) => snapshot(a, TONIGHT_CARD.indexOf(a) + 1))
        : [],
      // The table with the night-one results folded in.
      liveTable: LIVE_TABLE.map((r, i) => ({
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
      })),
      trends: TRENDS.map((t) => ({
        label: t.label,
        nightOne: round(t.nightOne),
        baseline: round(t.baseline),
        format: t.format,
      })),
      // Every market the scoreline grid can settle, graded out of sample.
      marketStudy: MARKET_STUDY.map((m) => ({
        market: m.label,
        key: m.key,
        group: m.group,
        offered: m.offered,
        hits: m.hits,
        hitRate: round(m.hitRate),
        meanProbability: round(m.meanProbability),
        gapPoints: round(m.gap),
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
    id: a.fixture.id,
    rank,
    matchday: a.fixture.md,
    date: a.fixture.date,
    kickoffUtc: `${a.fixture.date}T${a.fixture.kickoffUtc}:00Z`,
    home: a.home.name,
    away: a.away.name,
    venue: a.fixture.venue,
    expectedGoals: { home: round(a.xg.home), away: round(a.xg.away) },
    // What else the headline pick implies. `conditional` is P(leg | pick),
    // `unconditional` is the leg's standalone price, `lift` is the difference.
    coverage: coverageFor(a, a.best, { limit: 8 }).map((l) => ({
      market: l.short,
      conditional: round(l.conditional),
      unconditional: round(l.unconditional),
      lift: round(l.lift),
      relation: l.relation,
    })),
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
