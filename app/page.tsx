import Link from "next/link";
import {
  ANALYSES,
  ANALYSES_BY_MD,
  LEAGUE,
  TABLE,
  PROJECTIONS,
  AVG_GOALS_PER_MATCH,
  SEASON_SIMULATION,
} from "@/lib/model";
import { simulateTournament, nameOf } from "@/lib/knockout";
import { INJURIES, squadPressure } from "@/data/injuries";
import { SENTIMENT } from "@/data/sentiment";
import { ALL_RESULTS, DATA_META, NEXT_MATCHDAY, CURRENT_FIXTURES, MD7 } from "@/data/ucl";
import { KpiStrip } from "@/components/KpiStrip";
import { Movers } from "@/components/Movers";
import { Controls } from "@/components/Controls";
import { UpcomingBoard } from "@/components/UpcomingBoard";
import { Scorecard } from "@/components/Scorecard";
import { DataNotice } from "@/components/DataNotice";
import { Tone } from "@/components/ui";
import { CrestPair } from "@/components/Crest";

export default function Home() {
  const marquee = ANALYSES.slice(0, 4);
  const biggestPressure = [...TABLE]
    .map((r) => ({ row: r, pressure: squadPressure(r.team.id) }))
    .sort((a, b) => b.pressure - a.pressure)[0];

  const mostBullish = [...SENTIMENT].sort((a, b) => b.score - a.score)[0];
  const mostBearish = [...SENTIMENT].sort((a, b) => a.score - b.score)[0];

  const closest = [...ANALYSES].sort(
    (a, b) => Math.abs(a.homeWin - a.awayWin) - Math.abs(b.homeWin - b.awayWin)
  )[0];

  const bestProjected = [...PROJECTIONS].sort((a, b) => b.projectedPoints - a.projectedPoints)[0];
  const bestProjectedTeam = TABLE.find((r) => r.team.id === bestProjected.teamId)!.team;

  // The bracket is simulated from the same league-phase runs, so the champion
  // odds on this page and the ones on /knockout cannot disagree.
  const knockout = simulateTournament(SEASON_SIMULATION.tables);
  const favourites = Object.entries(knockout.reach)
    .sort((a, b) => b[1].champion - a[1].champion)
    .slice(0, 4);

  return (
    <div className="space-y-5">
      {/* masthead */}
      <section className="panel relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lime-400/60 to-transparent" />
        <div className="relative grid gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Tone tone="info" size="xs">Matchday {NEXT_MATCHDAY}</Tone>
              <span className="num text-[11px] text-mist-400">
                {MD7[0].date === "2027-01-19" ? "19–20 January 2027" : MD7[0].date} ·{" "}
                {CURRENT_FIXTURES.length} fixtures · {DATA_META.stage}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/25 bg-lime-400/10 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-lime-400">
                <span className="live-dot h-1.5 w-1.5 rounded-full bg-lime-400" />
                MD1–6 verified
              </span>
            </div>

            <h1 className="mt-3 max-w-2xl text-[27px] font-bold leading-[1.12] tracking-tight text-white sm:text-[34px]">
              The Champions League, priced properly —{" "}
              <span className="bg-gradient-to-r from-lime-400 to-teal-400 bg-clip-text text-transparent">
                matchday by matchday.
              </span>
            </h1>
            <p className="mt-2.5 max-w-2xl text-[13px] leading-relaxed text-mist-300">
              A pre-match research terminal for the {DATA_META.season} league phase. The model reads all{" "}
              {LEAGUE.matches} completed matches, {INJURIES.length} injury records and {SENTIMENT.length} published
              stories, then prices the remaining fixtures — matchdays 7 and 8, plus the simulated road to the
              final. Every one gets 1X2, goals, BTTS, handicaps and clean sheets.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="#card"
                className="rounded-lg bg-gradient-to-r from-lime-500 to-lime-400 px-3.5 py-2 text-[12.5px] font-bold text-ink-950 transition-opacity hover:opacity-90"
              >
                Jump to ranked card ↓
              </Link>
              <Link
                href="/standings"
                className="rounded-lg border border-white/12 bg-white/[0.03] px-3.5 py-2 text-[12.5px] font-semibold text-mist-200 transition-colors hover:border-white/25 hover:text-white"
              >
                League table
              </Link>
              <Link
                href="/knockout"
                className="rounded-lg border border-white/12 bg-white/[0.03] px-3.5 py-2 text-[12.5px] font-semibold text-mist-200 transition-colors hover:border-white/25 hover:text-white"
              >
                Road to the final →
              </Link>
            </div>
          </div>

          {/* right rail: featured numbers */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
            <FeatureRow
              tag="Match of the night"
              title={`${closest.home.short} v ${closest.away.short}`}
              body={`${(closest.homeWin * 100).toFixed(0)}% / ${(closest.draw * 100).toFixed(0)}% / ${(closest.awayWin * 100).toFixed(0)}% — the tightest three-way split on the card.`}
              home={closest.home}
              away={closest.away}
            />
            <FeatureRow
              tag="Sharpest absence"
              title={biggestPressure.row.team.short}
              body={`${((biggestPressure.pressure * 100)).toFixed(0)}% modelled squad pressure before kick-off.`}
            />
            <FeatureRow
              tag="Model projection"
              title={`${bestProjectedTeam.short} · ${bestProjected.projectedPoints.toFixed(1)} pts`}
              body={`${(bestProjected.top8 * 100).toFixed(0)}% chance of a direct round-of-16 place.`}
            />
          </div>
        </div>
      </section>

      <DataNotice />
      <KpiStrip />

      {/* movers + sentiment summary */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Movers />

        <div className="space-y-2.5">
          <div className="panel px-4 py-3">
            <div className="label-xs">Sentiment extremes</div>
            <div className="mt-2 space-y-2">
              <ExtremeRow
                item={mostBullish}
                label="Most bullish"
                tone="good"
              />
              <ExtremeRow
                item={mostBearish}
                label="Most bearish"
                tone="bad"
              />
            </div>
            <Link
              href="/sentiment"
              className="mt-2.5 inline-block text-[11px] font-semibold text-teal-400 hover:underline"
            >
              Read the full feed →
            </Link>
          </div>

          <div className="panel px-4 py-3">
            <div className="label-xs">Phase so far</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Mini label="Goals / match" value={LEAGUE.goalsPerMatch.toFixed(2)} />
              <Mini label="BTTS" value={`${LEAGUE.bttsPct}%`} />
              <Mini label="Over 2.5" value={`${LEAGUE.over25Pct}%`} />
              <Mini label="Clean sheets" value={`${LEAGUE.cleanSheetPct}%`} />
              <Mini label="Home wins" value={String(LEAGUE.homeWins)} />
              <Mini label="Away wins" value={String(LEAGUE.awayWins)} />
            </div>
            <div className="mt-2.5 rounded-md bg-white/[0.025] px-2 py-1.5 text-[10.5px] leading-snug text-mist-400">
              Biggest win so far:{" "}
              <span className="font-semibold text-mist-200">
                Como {LEAGUE.biggest.ag}–{LEAGUE.biggest.hg} at Lens
              </span>{" "}
              on MD4.
            </div>
          </div>

          <div className="panel px-4 py-3">
            <div className="label-xs">Qualification race</div>
            <div className="mt-2 space-y-1.5">
              {[...PROJECTIONS]
                .sort((a, b) => b.top8 - a.top8)
                .slice(0, 5)
                .map((p) => {
                  const team = TABLE.find((r) => r.team.id === p.teamId)!.team;
                  return (
                    <div key={p.teamId} className="flex items-center gap-2">
                      <span className="w-24 truncate text-[11.5px] font-semibold text-mist-200">{team.short}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-teal-400 to-lime-400"
                          style={{ width: `${p.top8 * 100}%` }}
                        />
                      </div>
                      <span className="num w-9 text-right text-[10.5px] text-teal-400">{(p.top8 * 100).toFixed(0)}%</span>
                    </div>
                  );
                })}
            </div>
            <Link href="/standings#projection" className="mt-2.5 inline-block text-[11px] font-semibold text-teal-400 hover:underline">
              All 36 projections →
            </Link>
          </div>

          <div className="panel px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="label-xs">Champion odds</span>
              <Link href="/knockout" className="text-[10.5px] font-semibold text-teal-400 hover:underline">
                Full bracket →
              </Link>
            </div>
            <div className="mt-2 space-y-1.5">
              {favourites.map(([id, r]) => (
                <div key={id} className="flex items-center gap-2">
                  <span className="w-24 truncate text-[11.5px] font-semibold text-mist-200">{nameOf(id)}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-lime-500 to-teal-400"
                      style={{ width: `${(r.champion / favourites[0][1].champion) * 100}%` }}
                    />
                  </div>
                  <span className="num w-10 text-right text-[10.5px] text-lime-400">
                    {(r.champion * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 text-[10px] leading-snug text-mist-500">
              From 4,000 simulated tournaments through the playoff, last 16, quarter-finals, semis and the
              final.
            </div>
          </div>
        </div>
      </div>

      {/* ranked card */}
      <section id="card" className="pt-2">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="label-xs mb-1.5 text-teal-400">Ranked card · highest edge first</div>
            <h2 className="text-[21px] font-bold tracking-tight text-white">
              Every remaining fixture, fully decomposed
            </h2>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-400">
              Matchdays 7 and 8 — 36 fixtures, each priced at its own date off all six completed matchdays. Open any
              fixture to see its Elo ratings, attack/defence multipliers, availability adjustment, scoreline grid, market board and the
              sentiment stories attached to both clubs.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Tone tone="neutral" size="xs">Avg {AVG_GOALS_PER_MATCH.toFixed(2)} goals</Tone>
            <Tone tone="neutral" size="xs">{ALL_RESULTS.length} results modelled</Tone>
          </div>
        </div>
        <Controls analyses={ANALYSES} byMatchday={ANALYSES_BY_MD} />
      </section>

      <UpcomingBoard />

      <Scorecard />

      <section className="panel px-4 py-4">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <div className="label-xs text-teal-400">How to read this</div>
            <h3 className="mt-1.5 text-[15px] font-bold text-white">Probabilities are the product</h3>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-mist-400">
              A price is only useful next to a probability. Every number here traces back to a Poisson mean built
              from five real matches, then adjusted for who is actually available.
            </p>
          </div>
          <div>
            <div className="label-xs text-teal-400">What the model cannot see</div>
            <h3 className="mt-1.5 text-[15px] font-bold text-white">Team selection and weather</h3>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-mist-400">
              Official XIs land an hour before kick-off. Rotation, illness, travel delays and referee assignment
              can all move a match more than five games of history do.
            </p>
          </div>
          <div>
            <div className="label-xs text-teal-400">Sample size</div>
            <h3 className="mt-1.5 text-[15px] font-bold text-white">Five matches is small</h3>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-mist-400">
              Attack and defence rates are shrunk 72% toward the league mean, and Elo is seeded from UEFA
              coefficients so one heavy defeat does not erase a squad&apos;s pedigree.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/8 pt-3">
          <Link href="/model" className="text-[11.5px] font-semibold text-teal-400 hover:underline">
            Full methodology and data sources →
          </Link>
          <span className="text-[10.5px] text-mist-500">
            {DATA_META.sources.join(" · ")}
          </span>
        </div>
      </section>
    </div>
  );
}

function FeatureRow({
  tag, title, body, home, away,
}: {
  tag: string;
  title: string;
  body: string;
  home?: Parameters<typeof CrestPair>[0]["home"];
  away?: Parameters<typeof CrestPair>[0]["away"];
}) {
  return (
    <div className="inner-panel px-3 py-2.5">
      <div className="flex items-center gap-2">
        <span className="label-xs">{tag}</span>
        {home && away ? <span className="ml-auto"><CrestPair home={home} away={away} size={20} /></span> : null}
      </div>
      <div className="mt-1 text-[13px] font-bold text-white">{title}</div>
      <div className="mt-0.5 text-[10.5px] leading-snug text-mist-400">{body}</div>
    </div>
  );
}

function ExtremeRow({
  item, label, tone,
}: {
  item: (typeof SENTIMENT)[number];
  label: string;
  tone: "good" | "bad";
}) {
  return (
    <div className="flex items-start gap-2">
      <Tone tone={tone} size="xs">{label}</Tone>
      <div className="min-w-0">
        <div className="text-[11.5px] font-semibold leading-snug text-mist-200">{item.headline}</div>
        <div className="mt-0.5 text-[10px] text-mist-500">
          {TABLE.find((r) => r.team.id === item.teamId)?.team.short} · {item.source} · score {item.score.toFixed(2)}
        </div>
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-white/[0.03] px-2 py-1.5">
      <div className="text-[9px] font-semibold uppercase tracking-wider text-mist-500">{label}</div>
      <div className="num text-[14px] font-bold text-white">{value}</div>
    </div>
  );
}
