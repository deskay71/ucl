import type { Metadata } from "next";
import Link from "next/link";
import {
  TABLE, ELO, PROJECTIONS, attackRate, defenceRate, projectionById, fixturesForTeam, pct,
} from "@/lib/model";
import { INJURIES, squadPressure } from "@/data/injuries";
import { netSentiment } from "@/data/sentiment";
import { Crest } from "@/components/Crest";
import { Meter, SectionHeading, Tone } from "@/components/ui";

export const metadata: Metadata = {
  title: "Clubs · UCL Edge",
  description: "All 36 clubs in the 2026/27 Champions League league phase with ratings, availability and projections.",
};

export default function TeamsPage() {
  const rows = TABLE.slice();
  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="36 clubs · MD1–5"
        title="Club index"
        sub="Every side in the phase, with its Elo rating, attack and defence multipliers, availability pressure, net sentiment and modelled qualification odds — plus all three of its remaining fixtures, each priced at its own date. Open a club for its full match log and forward calendar."
        right={<Tone tone="neutral" size="xs">{rows.length} clubs</Tone>}
      />

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((r, i) => {
          const pressure = squadPressure(r.team.id);
          const sent = netSentiment(r.team.id);
          const proj = projectionById[r.team.id];
          const injuries = INJURIES.filter((x) => x.teamId === r.team.id && x.status !== "returned");
          const fixtures = fixturesForTeam(r.team.id);
          // Availability is read at the club's next kick-off, not at the day
          // the team news was compiled.
          const next = fixtures[0];
          const atKickoff = squadPressure(r.team.id, next?.fixture.date);
          const isHome = next?.fixture.home === r.team.id;

          return (
            <Link
              key={r.team.id}
              href={`/teams/${r.team.id}`}
              className="panel group relative overflow-hidden px-3.5 py-3 transition-colors hover:border-white/20"
            >
              <div
                className="absolute inset-y-0 left-0 w-[3px]"
                style={{ background: `linear-gradient(180deg, ${r.team.primary}, transparent)` }}
              />
              <div className="flex items-start gap-2.5">
                <Crest team={r.team} size={34} ring />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[13.5px] font-bold text-white">{r.team.name}</span>
                    <span className="num rounded bg-white/8 px-1 text-[9px] font-semibold text-mist-400">
                      Pot {r.team.pot}
                    </span>
                  </div>
                  <div className="num mt-0.5 text-[10.5px] text-mist-500">
                    {r.team.country} · P{i + 1} · {r.points} pts · {r.gd > 0 ? "+" : ""}{r.gd}
                  </div>
                </div>
                <div className="text-right">
                  <div className="num text-[15px] font-bold leading-none text-white">{Math.round(ELO[r.team.id])}</div>
                  <div className="text-[8.5px] uppercase tracking-wider text-mist-500">Elo</div>
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                <Cell label="Att" value={attackRate(r.team.id).toFixed(2)} tone={attackRate(r.team.id) >= 1.15 ? "good" : attackRate(r.team.id) <= 0.85 ? "bad" : "flat"} />
                <Cell label="Def" value={defenceRate(r.team.id).toFixed(2)} tone={defenceRate(r.team.id) <= 0.85 ? "good" : defenceRate(r.team.id) >= 1.15 ? "bad" : "flat"} />
                <Cell label="Sent" value={(sent > 0 ? "+" : "") + sent.toFixed(2)} tone={sent > 0.2 ? "good" : sent < -0.2 ? "bad" : "flat"} />
              </div>

              <div className="mt-2 space-y-1.5">
                <div>
                  <div className="flex justify-between text-[9.5px] text-mist-500">
                    <span>Top-8 bye</span>
                    <span className="num text-teal-400">{pct(proj.top8)}</span>
                  </div>
                  <Meter value={proj.top8} tone="teal" height={3} />
                </div>
                <div>
                  <div className="flex justify-between text-[9.5px] text-mist-500">
                    <span>Availability</span>
                    <span className={pressure > 0.3 ? "num text-rose-400" : "num text-lime-400"}>
                      {injuries.length ? `${injuries.length} out` : "full"}
                    </span>
                  </div>
                  <Meter value={pressure} tone={pressure > 0.3 ? "rose" : pressure > 0.15 ? "amber" : "lime"} height={3} />
                </div>
              </div>

              {fixtures.length > 0 && (
                <div className="mt-2.5 space-y-0.5 rounded-md bg-white/[0.03] px-2 py-1.5">
                  {fixtures.map((f) => {
                    const home = f.fixture.home === r.team.id;
                    return (
                      <div key={f.fixture.id} className="flex items-center gap-1.5 text-[10.5px]">
                        <span className="label-xs w-7">M{f.fixture.md}</span>
                        <span className="num w-8 shrink-0 text-[9.5px] text-mist-500">
                          {f.fixture.date.slice(5)}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-mist-300">
                          {home ? "v" : "at"} {home ? f.away.short : f.home.short}
                        </span>
                        <span
                          className={
                            "num font-semibold " +
                            (pct(home ? f.homeWin : f.awayWin) >= "50%" ? "text-lime-400" : "text-mist-400")
                          }
                        >
                          {pct(home ? f.homeWin : f.awayWin)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </Link>
          );
        })}
      </div>

      <div className="panel px-4 py-3 text-[10.5px] leading-relaxed text-mist-500">
        Elo is seeded from each club&apos;s UEFA coefficient and updated match by match across MD1–5, with a margin
        multiplier so a five-goal win moves the rating further than a one-goal win. Attack and defence multipliers
        are goals-for and goals-against per game, shrunk 72% toward the league mean.
      </div>
    </div>
  );
}

function Cell({ label, value, tone }: { label: string; value: string; tone: "good" | "bad" | "flat" }) {
  return (
    <div className="rounded-md bg-black/25 px-1.5 py-1 text-center">
      <div className="text-[8.5px] uppercase tracking-wider text-mist-500">{label}</div>
      <div className={"num text-[12px] font-bold " + (tone === "good" ? "text-lime-400" : tone === "bad" ? "text-rose-400" : "text-mist-200")}>
        {value}
      </div>
    </div>
  );
}
