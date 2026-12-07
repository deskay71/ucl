import type { Metadata } from "next";
import Link from "next/link";
import { SEASON_SIMULATION, TABLE } from "@/lib/model";
import { simulateTournament, nameOf } from "@/lib/knockout";
import {
  KO_ROUNDS,
  championRanking,
  ordinal,
  trophyPath,
  teamName,
} from "@/lib/calendar";
import { teamById, type Team } from "@/data/ucl";
import { Crest } from "@/components/Crest";
import { SectionHeading, Stat, Tone } from "@/components/ui";

export const metadata: Metadata = {
  title: "Road to the final · UCL Edge",
  description:
    "Simulated 2026/27 Champions League knockout stage: playoff, round of 16, quarter-finals, semi-finals and the final in Budapest, with a trophy path for every club.",
};

const SIM = simulateTournament(SEASON_SIMULATION.tables);

function pct(v: number, digits = 0) {
  return `${(v * 100).toFixed(digits)}%`;
}

export default function KnockoutPage() {
  const ranked = championRanking(SIM);
  const favourite = ranked[0];
  const outsideShot = ranked.find((r) => r.champion > 0 && r.champion < 0.01);
  const modalFinal = SIM.topFinals[0];
  // Seeded 9th or worse in the league phase, but still given a real chance.
  const seedOf = (id: string) => TABLE.findIndex((r) => r.team.id === id) + 1;
  const darkHorse = ranked
    .filter((r) => seedOf(r.team.id) >= 9 && r.champion > 0.004)
    .sort((a, b) => b.champion - a.champion)[0];

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow={`${SIM.runs.toLocaleString()} simulated tournaments · seed ${SIM.seed}`}
        title="Road to the final"
        sub="The league phase is played out to matchday 8, then the real 2026/27 bracket is applied: a knockout playoff, a round of 16, quarter-finals, semi-finals and the final. Every tie is priced by the same expected-goals model as the league-phase card."
        right={
          <div className="flex gap-1.5">
            <Tone tone="good" size="xs">{favourite.team.short} {pct(favourite.champion, 1)}</Tone>
            <Tone tone="neutral" size="xs">{pct(SIM.penaltyRate, 1)} decided on penalties</Tone>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat
          label="Likeliest champion"
          value={favourite.team.short}
          accent="lime"
          sub={`${pct(favourite.champion, 1)} of simulations · ${pct(favourite.final)} reach the final`}
        />
        <Stat
          label="Likeliest final"
          value={
            <span className="text-[15px]">
              {nameOf(modalFinal.home)} v {nameOf(modalFinal.away)}
            </span>
          }
          accent="teal"
          sub={`${pct(modalFinal.share, 1)} of tournaments ended with this pairing`}
        />
        <Stat
          label="Ties needing extra time"
          value={pct(SIM.extraTimeRate, 1)}
          accent="amber"
          sub="Across all 31 knockout ties, per tournament"
          hint="Two-legged ties level after 180 minutes, plus any final level after 90. Penalties are a subset of this figure."
        />
        <Stat
          label="Dark horse"
          value={darkHorse ? darkHorse.team.short : "—"}
          accent="violet"
          sub={darkHorse ? `${pct(darkHorse.champion, 1)} to win it · seeded ${ordinal(seedOf(darkHorse.team.id))}` : ""}
        />
      </div>

      {/* ── The bracket, round by round ── */}
      <div className="panel overflow-hidden">
        <div className="border-b border-white/8 px-4 py-2.5">
          <h2 className="text-[13.5px] font-bold text-white">The bracket, round by round</h2>
          <p className="mt-0.5 text-[11px] text-mist-500">
            Two legs from the playoff to the semi-finals, away goals abolished since 2021/22. The final is a
            single match at a neutral venue.
          </p>
        </div>
        <div className="divide-y divide-white/6">
          {KO_ROUNDS.map((round) => {
            const reachKey = round.key === "quarter" ? "quarter" : round.key === "r16" ? "r16" : round.key;
            const entrants = Object.entries(SIM.reach)
              .filter(([, r]) => (r as Record<string, number>)[reachKey] > 0.002)
              .sort(
                (a, b) =>
                  (b[1] as Record<string, number>)[reachKey] - (a[1] as Record<string, number>)[reachKey]
              )
              .slice(0, 6);
            return (
              <div key={round.key} className="grid gap-3 px-4 py-3 sm:grid-cols-[190px_minmax(0,1fr)]">
                <div>
                  <div className="text-[12.5px] font-bold text-white">{round.name}</div>
                  <div className="num mt-0.5 text-[10.5px] text-mist-500">{round.legDates}</div>
                  <div className="mt-1 text-[10.5px] leading-snug text-mist-500">{round.drawNote}</div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {entrants.map(([id, r]) => {
                    const p = (r as Record<string, number>)[reachKey];
                    const team = teamById[id];
                    return (
                      <Link
                        key={id}
                        href={`/knockout/${id}`}
                        className="flex items-center gap-1.5 rounded-md border border-white/8 bg-white/[0.025] px-1.5 py-1 hover:border-white/20"
                      >
                        <Crest team={team} size={14} />
                        <span className="text-[11px] font-semibold text-mist-200">{team.short}</span>
                        <span className="num text-[10px] text-teal-400">{pct(p)}</span>
                      </Link>
                    );
                  })}
                  <Link href="/standings#projection" className="ml-1 text-[10.5px] text-mist-500 hover:text-teal-400">
                    all 36 →
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Champion table ── */}
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/8 px-4 py-2.5">
          <h2 className="text-[13.5px] font-bold text-white">Every club&apos;s route to the trophy</h2>
          <span className="text-[10.5px] text-mist-500">
            Probabilities of <em>reaching</em> each round, so they fall as the rounds get later
          </span>
        </div>
        <div className="hidden gap-2 border-b border-white/6 px-4 py-1.5 text-[9.5px] font-bold uppercase tracking-wider text-mist-500 sm:flex">
          <span className="w-6">#</span>
          <span className="flex-1">Club</span>
          <span className="w-12 text-right">Seeded</span>
          <span className="w-12 text-right">R16</span>
          <span className="w-12 text-right">QF</span>
          <span className="w-12 text-right">SF</span>
          <span className="w-12 text-right">Final</span>
          <span className="w-16 text-right">Champion</span>
        </div>
        <div className="max-h-[560px] divide-y divide-white/5 overflow-y-auto">
          {ranked.map((r, i) => (
            <div key={r.team.id} className="flex items-center gap-2 px-4 py-1.5 hover:bg-white/[0.02]">
              <span className="num w-6 text-[11px] text-mist-500">{i + 1}</span>
              <Link
                href={`/knockout/${r.team.id}`}
                className="flex min-w-0 flex-1 items-center gap-1.5 hover:text-white"
              >
                <Crest team={r.team} size={16} />
                <span className="truncate text-[12px] font-semibold text-mist-200">{r.team.name}</span>
              </Link>
              <span className="num w-12 text-right text-[10.5px] text-mist-500">
                {ordinal(TABLE.findIndex((x) => x.team.id === r.team.id) + 1)}
              </span>
              <span className="num w-12 text-right text-[11px] text-mist-300">{pct(r.r16)}</span>
              <span className="num w-12 text-right text-[11px] text-mist-300">{pct(r.quarter)}</span>
              <span className="num w-12 text-right text-[11px] text-mist-300">{pct(r.semi)}</span>
              <span className="num w-12 text-right text-[11px] text-mist-300">{pct(r.final)}</span>
              <span
                className={
                  "num w-16 text-right text-[11.5px] font-bold " +
                  (r.champion >= 0.1 ? "text-lime-400" : r.champion >= 0.02 ? "text-teal-400" : "text-mist-400")
                }
              >
                {r.champion > 0 ? pct(r.champion, 1) : "—"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Most common finals ── */}
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="panel overflow-hidden">
          <div className="border-b border-white/8 px-4 py-2.5">
            <h2 className="text-[13px] font-bold text-white">Most simulated finals</h2>
          </div>
          <div className="divide-y divide-white/6">
            {SIM.topFinals.map((f) => (
              <div key={`${f.home}-${f.away}`} className="flex items-center gap-2 px-4 py-2">
                <Crest team={teamById[f.home]} size={16} />
                <span className="text-[11.5px] font-semibold text-mist-200">{nameOf(f.home)}</span>
                <span className="text-[10px] text-mist-500">v</span>
                <span className="text-[11.5px] font-semibold text-mist-200">{nameOf(f.away)}</span>
                <Crest team={teamById[f.away]} size={16} />
                <span className="ml-auto flex items-center gap-2">
                  <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/8">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-teal-400 to-lime-400"
                      style={{ width: `${Math.min(100, (f.share / SIM.topFinals[0].share) * 100)}%` }}
                    />
                  </span>
                  <span className="num w-10 text-right text-[11px] text-teal-400">{pct(f.share, 1)}</span>
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-white/8 px-4 py-2 text-[10.5px] leading-snug text-mist-500">
            A final pairing is a joint event: with 36 clubs the modal final is still only ~
            {pct(modalFinal.share, 0)} likely, so these are illustrations, not fixtures.
          </div>
        </div>

        <div className="panel px-4 py-3">
          <h2 className="text-[13px] font-bold text-white">How the bracket is drawn</h2>
          <ol className="mt-2 space-y-2 text-[11.5px] leading-relaxed text-mist-400">
            <li>
              <span className="font-semibold text-mist-200">1 · League phase to MD8.</span> Every remaining
              fixture is simulated, and each run produces a final 36-team table.
            </li>
            <li>
              <span className="font-semibold text-mist-200">2 · Playoff.</span> 9th–16th face 17th–24th, the
              higher seed hosting the second leg.
            </li>
            <li>
              <span className="font-semibold text-mist-200">3 · Round of 16.</span> The eight league-phase
              leaders meet the eight playoff winners, highest seed against lowest.
            </li>
            <li>
              <span className="font-semibold text-mist-200">4 · Open draw.</span> From the quarter-finals the
              bracket is unseeded, as UEFA runs it.
            </li>
            <li>
              <span className="font-semibold text-mist-200">5 · Ties.</span> Two legs, away goals abolished.
              Level after 180 minutes → 30 minutes of extra time at a third of the scoring rate → penalties,
              which are close to a coin flip.
            </li>
          </ol>
          <p className="mt-2.5 rounded-md bg-white/[0.03] px-2 py-1.5 text-[10.5px] leading-snug text-mist-400">
            The bracket is drawn from the <em>simulated</em> final tables, not the current standings — the
            pairings therefore carry the same uncertainty as the qualification odds.
          </p>
        </div>
      </div>

      {outsideShot ? (
        <div className="panel px-4 py-3 text-[11.5px] leading-relaxed text-mist-400">
          <span className="font-bold text-mist-200">The long tail.</span> {outsideShot.team.short} won{" "}
          {outsideShot.champion > 0 ? pct(outsideShot.champion, 2) : "<0.1%"} of simulations. With a{" "}
          {SIM.runs.toLocaleString()}-run simulation, anything under roughly 0.1% is statistical dust — the
          difference between {outsideShot.team.short} and the clubs below it is not meaningful.{" "}
          <Link href={`/knockout/${outsideShot.team.id}`} className="font-semibold text-teal-400 hover:underline">
            See their path →
          </Link>
        </div>
      ) : null}

      <div className="panel px-4 py-3 text-[11.5px] leading-relaxed text-mist-500">
        <span className="font-bold text-mist-200">What this inherits.</span> The knockout model is the
        league-phase model, with the same strengths and the same blind spots. Availability and sentiment are
        the matchday-6 snapshot, held constant across the bracket — in reality squads change by February. Five
        completed matches is the evidence base for every rating here.{" "}
        <Link href="/model" className="font-semibold text-teal-400 hover:underline">
          Methodology →
        </Link>
      </div>
    </div>
  );
}
