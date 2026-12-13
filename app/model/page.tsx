import type { Metadata } from "next";
import Link from "next/link";
import { ANALYSES, LEAGUE, AVG_GOALS_PER_MATCH, TABLE, ELO, PROJECTIONS } from "@/lib/model";
import { INJURIES, INJURY_COVERAGE } from "@/data/injuries";
import { SENTIMENT } from "@/data/sentiment";
import { DATA_META, ALL_RESULTS } from "@/data/ucl";
import { SectionHeading, Tone } from "@/components/ui";
import { DataNotice } from "@/components/DataNotice";

export const metadata: Metadata = {
  title: "Methodology · UCL Edge",
  description:
    "How the UCL Edge model turns league-phase results, availability and sentiment into probabilities: Elo, Dixon–Coles bivariate Poisson, shrinkage and Monte Carlo.",
};

const STEPS = [
  {
    n: "01",
    title: "Strength via Elo, seeded from UEFA coefficients",
    body:
      "Every club starts at a rating mapped from its 2026 UEFA coefficient (coefficient ÷ 140 × 200 + 1450, so a 38 starts at 1504 and a 138 at 1647), so five matches do not erase pedigree. Each of the 90 completed matches updates both ratings with K = 24 and a margin multiplier of log(|GD| + 1) + 1, meaning a 9-1 win moves a rating far more than a 1-0.",
  },
  {
    n: "02",
    title: "Attack and defence multipliers",
    body:
      "Goals for and against per game are divided by the league mean and then shrunk 72% toward 1.00. With only five matches per club, an un-shrunk 2.4 goals per game would be badly overconfident; shrinkage keeps a 9-1 outlier from dominating a club's rating.",
  },
  {
    n: "03",
    title: "Expected goals per fixture",
    body:
      "Each side's mean is the league average, multiplied by its own attack rate and the opponent's defence rate, then blended 25% toward the Elo-implied supremacy. Draw-heavy sides that win narrowly get credit their goal difference alone would not give them.",
  },
  {
    n: "04",
    title: "Availability adjustment",
    body:
      "Squad pressure is the sum of modelled injury impacts divided by 4 and capped at 100%. Expected goals are multiplied by 1 − 0.28 × pressure. Doubts carry half weight; returned players carry none. A club in crisis loses up to 28% of its attacking mean. Pressure is read at the fixture's own date: a player with a published return date keeps full weight until that date, drops to a quarter for four weeks, then to zero, so a January fixture is not priced with December's absentees.",
  },
  {
    n: "05",
    title: "Sentiment drift",
    body:
      "Each club's weighted net sentiment (−1 … +1) shifts its expected goals by at most 5%, in opposite directions for the two sides. This is deliberately small: a headline should nudge a price, not set it.",
  },
  {
    n: "06",
    title: "Dixon–Coles scoreline grid",
    body:
      "The two Poisson means are expanded into an 10×10 scoreline matrix with a low-score dependence correction (ρ = −0.06), which is what stops the model under-pricing 0-0 and 1-1. Every market — 1X2, totals, BTTS, handicaps, clean sheets — is a sum over that grid, so the board is internally consistent by construction.",
  },
  {
    n: "07",
    title: "Market comparison and edge",
    body:
      "A consensus implied probability is built by displacing the model probability by a deterministic, market-specific bias, then a typical overround is applied to produce an offered price. Edge = model probability × offered price − 1. Where the consensus is shaded toward the favourite, the model shows a fade; where it is shaded away, the model shows value. Prices are stable across renders and are not live bookmaker quotes.",
  },
  {
    n: "08",
    title: "Monte Carlo qualification",
    body:
      "4,000 simulated seasons over the remaining 36 fixtures (MD7–8) with a fixed seed. Each simulated table is sorted on points, then goal difference, then goals scored, and the finishing band (1–8, 9–24, 25–36) is tallied per club.",
  },
  {
    n: "09",
    title: "Knockout bracket",
    body:
      "The league phase is simulated to matchday 8, then the real 2026/27 bracket is played out: 9th–24th into a knockout playoff, 1st–8th joining at the round of 16, an open draw from the quarter-finals, and a neutral final. Every tie reuses the expected-goals model above. Two legs, away goals abolished, extra time at a third of the scoring rate, then penalties. 4,000 tournaments, seed 20261208.",
  },
  {
    n: "10",
    title: "Walk-forward backtest",
    body:
      "Matchdays 3–5 are re-priced by a model refitted on only the results available before each kicked off — ratings, rates and the league environment all rebuilt from scratch — then graded against what happened. Availability and sentiment are switched off, because the compiled boards describe matchday 6 and would leak the future backwards. 54 picks, 63.0% hit against 65.4% expected. Full scorecard on /results.",
  },
];

export default function ModelPage() {
  const sample = ANALYSES[0];
  const totalFixtures = ALL_RESULTS.length + 36;

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="Methodology"
        title="How every number on this site is produced"
        sub="There are no typed-in probabilities. Each figure below is computed at request time from the result set, the availability board and the sentiment feed. This page also states exactly what the model does not know."
        right={<Tone tone="info" size="xs">Deterministic · no live API</Tone>}
      />

      <DataNotice />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-3">
          <section className="panel overflow-hidden">
            <div className="border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[14px] font-bold text-white">The pipeline</h2>
            </div>
            <div className="divide-y divide-white/5">
              {STEPS.map((s) => (
                <div key={s.n} className="flex gap-3 px-4 py-3">
                  <span className="num mt-0.5 shrink-0 text-[12px] font-bold text-teal-400">{s.n}</span>
                  <div>
                    <h3 className="text-[12.5px] font-bold text-white">{s.title}</h3>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-mist-400">{s.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel overflow-hidden">
            <div className="border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[14px] font-bold text-white">Worked example</h2>
              <p className="mt-0.5 text-[10.5px] text-mist-500">
                The highest-ranked fixture on the card, traced end to end
              </p>
            </div>
            <div className="px-4 py-3">
              <div className="mb-3 flex items-center gap-2">
                <span className="text-[13px] font-bold text-white">
                  {sample.home.name} v {sample.away.name}
                </span>
                <Tone tone="neutral" size="xs">{sample.tier} · {sample.confidence}%</Tone>
              </div>
              <ol className="space-y-2 text-[11.5px] leading-relaxed">
                <Step label="Elo after MD6" value={`${Math.round(ELO[sample.home.id])} v ${Math.round(ELO[sample.away.id])}`} note="Seeded from coefficients, updated across 6 matches each." />
                <Step label="Attack rates" value={`${sample.xg.homeStrengths.attack.toFixed(2)} v ${sample.xg.awayStrengths.attack.toFixed(2)}`} note="Goals scored per game ÷ league mean, shrunk 72%." />
                <Step label="Defence rates" value={`${sample.xg.homeStrengths.defence.toFixed(2)} v ${sample.xg.awayStrengths.defence.toFixed(2)}`} note="Goals conceded per game ÷ league mean, shrunk 72%." />
                <Step label="Availability" value={`${Math.round(sample.availability.home * 100)}% v ${Math.round(sample.availability.away * 100)}%`} note="Squad pressure at the fixture date, then applied as an xG multiplier." />
                <Step label="Sentiment" value={`${sample.sentiment.home.toFixed(2)} v ${sample.sentiment.away.toFixed(2)}`} note="Weighted net score → ±5% drift." />
                <Step label="Expected goals" value={`${sample.xg.home.toFixed(2)} – ${sample.xg.away.toFixed(2)}`} note="The two Poisson means fed into the grid." />
                <Step label="1X2" value={`${(sample.homeWin * 100).toFixed(0)}% / ${(sample.draw * 100).toFixed(0)}% / ${(sample.awayWin * 100).toFixed(0)}%`} note="Sums over the Dixon–Coles matrix." />
                <Step label="Best pick" value={`${sample.best.label} @ ${sample.best.marketOdds.toFixed(2)}`} note={`Model ${(sample.best.probability * 100).toFixed(0)}%, fair ${sample.best.fairOdds.toFixed(2)}, edge ${sample.best.edge > 0 ? "+" : ""}${sample.best.edge.toFixed(1)}%.`} />
              </ol>
            </div>
          </section>

          <section id="methodology" className="panel overflow-hidden">
            <div className="border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[14px] font-bold text-white">Data provenance</h2>
            </div>
            <div className="px-4 py-3">
              <dl className="grid gap-2.5 sm:grid-cols-2">
                <Prov k="Results" v={`${ALL_RESULTS.length} matches (MD1–6)`} note="Reconstructed per club and reconciled line-by-line against the official table: every club's W-D-L, goals for and goals against match UEFA's published figures exactly." />
                <Prov k="Remaining fixtures" v="36 matches (MD7–8)" note="The rest of the league phase, with kick-off times, venues and referees. All 36 are priced, each at its own date." />
                <Prov k="Availability" v={`${INJURIES.length} records · ${INJURY_COVERAGE.length}/36 clubs`} note="UEFA.com official matchday squad lists and predicted line-ups, Premier Injuries and Squawka daily trackers, RotoWire, SoccerNews and club/regional outlets, compiled to 13 December 2026. Aggregators are used only for facts — who is out, since when, expected back when — and a date is a media estimate unless the club confirmed it. Published return dates wind a record down; an undated injury keeps full weight." />
                <Prov k="Coverage spread" v="Conditional on the pick" note="Every coverage leg is re-read from the same scoreline grid as the headline: P(leg | pick) = joint mass ÷ pick mass. Legs the pick entails are marked 100% and are not sold as a second bet; legs that need the pick to fail are listed, never recommended." />
                <Prov k="Sentiment" v={`${SENTIMENT.length} stories`} note="Real published headlines, manually scored for direction and confidence." />
                <Prov k="Prices" v="Model-estimated" note="Not live bookmaker quotes. No affiliate links, no stake recommendations." />
                <Prov k="Ratings seed" v="2026 UEFA coefficients" note="Used only as the starting point for Elo, never as a finished strength estimate." />
              </dl>
              <div className="mt-3 border-t border-white/8 pt-2.5">
                <div className="label-xs mb-1.5">Sources</div>
                <ul className="space-y-1 text-[11px] text-mist-400">
                  {DATA_META.sources.map((s) => (
                    <li key={s}>· {s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="panel overflow-hidden border-rose-400/20">
            <div className="flex items-center gap-2 border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[14px] font-bold text-white">Limitations</h2>
              <Tone tone="bad" size="xs">Read this</Tone>
            </div>
            <ul className="space-y-2 px-4 py-3 text-[11.5px] leading-relaxed text-mist-400">
              <Li>Five matches is a very small sample. Shrinkage helps but cannot manufacture information.</Li>
              <Li>The model does not see official XIs, weather, travel, illness or referee tendencies.</Li>
              <Li>Injury records are point-in-time. A player marked “doubtful” may start, or may be ruled out after publication.</Li>
              <Li>Sentiment scoring is a human judgement. Two analysts would not score the same headline identically.</Li>
              <Li>Qualification projections assume no further squad changes across MD7–8.</Li>
              <Li>Edges are measured against a modelled consensus, not a real bookmaker. They indicate disagreement, not guaranteed profit.</Li>
            </ul>
          </section>
        </div>

        <div className="space-y-3">
          <section className="panel px-4 py-3">
            <div className="label-xs">Universe at a glance</div>
            <dl className="mt-2 space-y-1.5 text-[11.5px]">
              <Row k="Clubs modelled" v="36" />
              <Row k="Completed matches" v={String(ALL_RESULTS.length)} />
              <Row k="Remaining fixtures" v="36" />
              <Row k="Total fixtures" v={String(totalFixtures)} />
              <Row k="Goals recorded" v={String(LEAGUE.goals)} />
              <Row k="Goals per match" v={AVG_GOALS_PER_MATCH.toFixed(2)} />
              <Row k="BTTS rate" v={`${LEAGUE.bttsPct}%`} />
              <Row k="Home / draw / away" v={`${LEAGUE.homeWins} / ${LEAGUE.draws} / ${LEAGUE.awayWins}`} />
              <Row k="Simulation runs" v="4,000" />
              <Row k="Model seed" v="20261208" />
            </dl>
          </section>

          <section className="panel px-4 py-3">
            <div className="label-xs">Rating spread</div>
            <div className="mt-2 space-y-1">
              {[...TABLE]
                .sort((a, b) => ELO[b.team.id] - ELO[a.team.id])
                .slice(0, 5)
                .concat([...TABLE].sort((a, b) => ELO[b.team.id] - ELO[a.team.id]).slice(-5))
                .map((r) => (
                  <div key={r.team.id} className="flex items-center gap-2 text-[11px]">
                    <span className="w-[70px] truncate text-mist-300">{r.team.short}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
                      <div
                        className="h-full bg-gradient-to-r from-teal-400 to-lime-400"
                        style={{ width: `${((ELO[r.team.id] - 1400) / 350) * 100}%` }}
                      />
                    </div>
                    <span className="num w-9 text-right text-mist-400">{Math.round(ELO[r.team.id])}</span>
                  </div>
                ))}
            </div>
          </section>

          <section className="panel px-4 py-3">
            <div className="label-xs">Projection confidence</div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-mist-400">
              {PROJECTIONS.filter((p) => p.top8 > 0.9).length} clubs are already above 90% for a round-of-16 bye;{" "}
              {PROJECTIONS.filter((p) => p.eliminated > 0.9).length} are above 90% for elimination;{" "}
              {PROJECTIONS.filter((p) => p.top8 > 0.2 && p.top8 < 0.8).length} sit in a genuinely open race.
            </p>
            <Link href="/standings#projection" className="mt-2 inline-block text-[11px] font-semibold text-teal-400 hover:underline">
              Full projection table →
            </Link>
          </section>

          <section className="panel px-4 py-3">
            <div className="label-xs">Responsible use</div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-mist-400">
              A 65% favourite loses about one time in three. Any single match is close to a coin flip relative to
              the edge being claimed. Nothing here is financial advice, and no stake sizes are suggested.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

function Step({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 border-b border-white/5 pb-1.5">
      <span className="text-mist-500">{label}</span>
      <span className="num ml-auto font-semibold text-mist-100">{value}</span>
      <span className="w-full text-[10px] leading-snug text-mist-500">{note}</span>
    </li>
  );
}

function Prov({ k, v, note }: { k: string; v: string; note: string }) {
  return (
    <div className="rounded-md bg-white/[0.025] px-2.5 py-2">
      <div className="flex items-baseline justify-between gap-2">
        <dt className="text-[11px] font-semibold text-mist-200">{k}</dt>
        <dd className="num text-[10.5px] text-teal-400">{v}</dd>
      </div>
      <p className="mt-1 text-[10px] leading-snug text-mist-500">{note}</p>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between border-b border-white/5 pb-1">
      <dt className="text-mist-400">{k}</dt>
      <dd className="num font-semibold text-mist-200">{v}</dd>
    </div>
  );
}

function Li({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2">
      <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-rose-400" />
      <span>{children}</span>
    </li>
  );
}
