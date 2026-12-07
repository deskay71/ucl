import type { Metadata } from "next";
import Link from "next/link";
import { TABLE, PROJECTIONS, LEAGUE, ELO, AVG_GOALS_PER_MATCH } from "@/lib/model";
import { INJURIES } from "@/data/injuries";
import { DATA_META } from "@/data/ucl";
import { Crest } from "@/components/Crest";
import { SectionHeading, Tone, Meter } from "@/components/ui";
import { DataNotice } from "@/components/DataNotice";

export const metadata: Metadata = {
  title: "League table & qualification projections · UCL Edge",
  description:
    "The verified 2026/27 Champions League league-phase table after matchday 5, with Monte Carlo qualification projections for all 36 clubs.",
};

function band(pos: number) {
  if (pos <= 8) return { label: "R16 bye", tone: "good" as const, bar: "bg-lime-400" };
  if (pos <= 24) return { label: "Playoff", tone: "info" as const, bar: "bg-teal-400" };
  return { label: "Out", tone: "bad" as const, bar: "bg-rose-400" };
}

export default function StandingsPage() {
  const sorted = PROJECTIONS.slice().sort(
    (a, b) =>
      (TABLE.findIndex((r) => r.team.id === a.teamId)) -
      (TABLE.findIndex((r) => r.team.id === b.teamId))
  );

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="Verified · MD1–5"
        title="2026/27 league phase table"
        sub={`Reconstructed from all ${LEAGUE.matches} completed matches and reconciled line-by-line against UEFA's published table (updated ${DATA_META.tableUpdated}). Positions 1–8 go straight to the round of 16; 9–24 enter the knockout playoff; 25–36 are eliminated.`}
        right={<Tone tone="good" size="xs">{LEAGUE.goals} goals · {LEAGUE.goalsPerMatch}/match</Tone>}
      />

      <DataNotice />

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-[12px]">
            <thead>
              <tr className="border-b border-white/8 text-left text-mist-500">
                <th className="px-3 py-2 font-semibold">#</th>
                <th className="px-2 py-2 font-semibold">Club</th>
                <th className="px-1.5 py-2 text-center font-semibold">P</th>
                <th className="px-1.5 py-2 text-center font-semibold">W</th>
                <th className="px-1.5 py-2 text-center font-semibold">D</th>
                <th className="px-1.5 py-2 text-center font-semibold">L</th>
                <th className="px-1.5 py-2 text-center font-semibold">GF</th>
                <th className="px-1.5 py-2 text-center font-semibold">GA</th>
                <th className="px-1.5 py-2 text-center font-semibold">GD</th>
                <th className="px-1.5 py-2 text-center font-semibold">Pts</th>
                <th className="px-2 py-2 font-semibold">Form</th>
                <th className="px-2 py-2 text-center font-semibold" title="Elo rating after MD5">Elo</th>
                <th className="px-2 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 text-right font-semibold">Top-8 bye</th>
              </tr>
            </thead>
            <tbody>
              {TABLE.map((r, i) => {
                const pos = i + 1;
                const b = band(pos);
                const proj = PROJECTIONS.find((p) => p.teamId === r.team.id)!;
                const pressure =
                  INJURIES.filter((x) => x.teamId === r.team.id && x.status !== "returned").reduce(
                    (s, x) => s + x.impact,
                    0
                  ) / 3;
                const boundary = pos === 8 || pos === 24;
                return (
                  <tr
                    key={r.team.id}
                    className={
                      "group border-b border-white/5 transition-colors hover:bg-white/[0.03] " +
                      (boundary ? "border-b-white/20" : "")
                    }
                  >
                    <td className="px-3 py-2">
                      <span className="flex items-center gap-1.5">
                        <span className={"h-3.5 w-[2px] rounded-full " + b.bar} />
                        <span className="num text-mist-400">{pos}</span>
                      </span>
                    </td>
                    <td className="px-2 py-2">
                      <Link href={`/teams/${r.team.id}`} className="flex items-center gap-2 hover:text-white">
                        <Crest team={r.team} size={20} />
                        <span className="font-semibold text-mist-100">{r.team.name}</span>
                        {pressure > 0.3 && (
                          <span title="High squad pressure" className="text-[9px] text-rose-400">●</span>
                        )}
                      </Link>
                    </td>
                    <td className="num px-1.5 py-2 text-center text-mist-400">{r.played}</td>
                    <td className="num px-1.5 py-2 text-center text-mist-200">{r.won}</td>
                    <td className="num px-1.5 py-2 text-center text-mist-400">{r.drawn}</td>
                    <td className="num px-1.5 py-2 text-center text-mist-400">{r.lost}</td>
                    <td className="num px-1.5 py-2 text-center text-mist-300">{r.gf}</td>
                    <td className="num px-1.5 py-2 text-center text-mist-300">{r.ga}</td>
                    <td className={"num px-1.5 py-2 text-center " + (r.gd > 0 ? "text-lime-400" : r.gd < 0 ? "text-rose-400" : "text-mist-400")}>
                      {r.gd > 0 ? "+" : ""}{r.gd}
                    </td>
                    <td className="num px-1.5 py-2 text-center text-[13px] font-bold text-white">{r.points}</td>
                    <td className="px-2 py-2">
                      <span className="flex gap-[2px]">
                        {r.form.map((f, k) => (
                          <span
                            key={k}
                            className={
                              "grid h-[14px] w-[14px] place-items-center rounded-[3px] text-[8px] font-black " +
                              (f === "W" ? "bg-lime-400/18 text-lime-400" : f === "D" ? "bg-white/10 text-mist-300" : "bg-rose-400/18 text-rose-400")
                            }
                          >
                            {f}
                          </span>
                        ))}
                      </span>
                    </td>
                    <td className="num px-2 py-2 text-center text-mist-300">{Math.round(ELO[r.team.id])}</td>
                    <td className="px-2 py-2">
                      <Tone tone={b.tone} size="xs">{b.label}</Tone>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-14">
                          <Meter value={proj.top8} tone="teal" height={4} />
                        </div>
                        <span className="num w-8 text-right text-[11px] text-teal-400">
                          {(proj.top8 * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/8 px-3 py-2 text-[10.5px] text-mist-500">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-lime-400" /> Round-of-16 bye (1–8)</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-teal-400" /> Knockout playoff (9–24)</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-rose-400" /> Eliminated (25–36)</span>
          <span className="ml-auto">● marks clubs at ≥30% modelled squad pressure</span>
        </div>
      </div>

      <section id="projection" className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/8 px-4 py-3">
          <h2 className="text-[14px] font-bold text-white">Qualification projections</h2>
          <span className="text-[11px] text-mist-400">
            4,000 Monte Carlo seasons over the remaining 54 fixtures (MD6–8)
          </span>
          <Tone tone="info" size="xs" >Seed 20261208</Tone>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-[12px]">
            <thead>
              <tr className="border-b border-white/8 text-left text-mist-500">
                <th className="px-3 py-2 font-semibold">Club</th>
                <th className="px-2 py-2 text-center font-semibold">Now</th>
                <th className="px-2 py-2 text-center font-semibold">Projected</th>
                <th className="px-2 py-2 font-semibold">Top-8 bye</th>
                <th className="px-2 py-2 font-semibold">Knockout playoff</th>
                <th className="px-2 py-2 font-semibold">Eliminated</th>
                <th className="px-3 py-2 text-right font-semibold">Run-in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sorted.map((p) => {
                const row = TABLE.find((r) => r.team.id === p.teamId)!;
                return (
                  <tr key={p.teamId} className="hover:bg-white/[0.02]">
                    <td className="px-3 py-1.5">
                      <Link href={`/teams/${p.teamId}`} className="flex items-center gap-2 hover:text-white">
                        <Crest team={row.team} size={18} />
                        <span className="font-semibold text-mist-200">{row.team.short}</span>
                      </Link>
                    </td>
                    <td className="num px-2 py-1.5 text-center text-mist-300">{p.points}</td>
                    <td className="num px-2 py-1.5 text-center font-semibold text-white">{p.projectedPoints.toFixed(1)}</td>
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-2">
                        <div className="w-20"><Meter value={p.top8} tone="lime" height={4} /></div>
                        <span className="num text-[10.5px] text-lime-400">{(p.top8 * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-2">
                        <div className="w-20"><Meter value={p.playoff} tone="teal" height={4} /></div>
                        <span className="num text-[10.5px] text-teal-400">{(p.playoff * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="px-2 py-1.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16"><Meter value={p.eliminated} tone="rose" height={4} /></div>
                        <span className="num text-[10.5px] text-rose-400">{(p.eliminated * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-1.5 text-right text-[10.5px] text-mist-500">
                      {row.results.length === 5 ? "3 to play" : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="border-t border-white/8 px-4 py-2 text-[10.5px] leading-relaxed text-mist-500">
          Projections simulate MD6–8 with the same Poisson means used across the terminal, including current
          injury state. They assume no further squad changes, so treat clubs with ongoing injury crises as
          slightly optimistic. League scoring environment: {AVG_GOALS_PER_MATCH.toFixed(2)} goals per match.
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Highest scoring club" value={`${TABLE.slice().sort((a, b) => b.gf - a.gf)[0].team.short}`} sub={`${TABLE.slice().sort((a, b) => b.gf - a.gf)[0].gf} goals in 5`} />
        <Fact label="Best defence" value={`${TABLE.slice().sort((a, b) => a.ga - b.ga)[0].team.short}`} sub={`${TABLE.slice().sort((a, b) => a.ga - b.ga)[0].ga} conceded in 5`} />
        <Fact label="Worst defence" value={`${TABLE.slice().sort((a, b) => b.ga - a.ga)[0].team.short}`} sub={`${TABLE.slice().sort((a, b) => b.ga - a.ga)[0].ga} conceded in 5`} />
        <Fact label="Draws in the phase" value={String(LEAGUE.draws)} sub={`of ${LEAGUE.matches} matches · ${Math.round((LEAGUE.draws / LEAGUE.matches) * 100)}%`} />
      </section>
    </div>
  );
}

function Fact({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="panel px-3.5 py-3">
      <div className="label-xs">{label}</div>
      <div className="mt-1.5 text-[15px] font-bold text-white">{value}</div>
      <div className="mt-0.5 num text-[11px] text-mist-400">{sub}</div>
    </div>
  );
}
