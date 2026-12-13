import type { Metadata } from "next";
import Link from "next/link";
import { INJURIES, squadPressure, pressureLabel, hasInjuryCoverage, INJURY_COVERAGE, type Injury } from "@/data/injuries";
import { tableById, nextFixtureFor, pct } from "@/lib/model";
import { TEAMS, teamById } from "@/data/ucl";
import { Crest } from "@/components/Crest";
import { Meter, SectionHeading, Tone } from "@/components/ui";

export const metadata: Metadata = {
  title: "Injury & availability board · UCL Edge",
  description:
    "Every published injury, suspension and eligibility flag across the Champions League league-phase clubs, plus an explicit list of the clubs whose team news has not been compiled.",
};

const GROUP_ORDER: Injury["status"][] = ["out", "suspended", "ineligible", "doubtful", "returned"];

const STATUS_META: Record<Injury["status"], { label: string; tone: "bad" | "warn" | "neutral" | "good" }> = {
  out: { label: "Out", tone: "bad" },
  suspended: { label: "Suspended", tone: "bad" },
  ineligible: { label: "Ineligible", tone: "neutral" },
  doubtful: { label: "Doubtful", tone: "warn" },
  returned: { label: "Returned", tone: "good" },
};

export default function InjuriesPage() {
  const active = INJURIES.filter((i) => i.status !== "returned");
  const byStatus = GROUP_ORDER.map((s) => ({
    status: s,
    items: INJURIES.filter((i) => i.status === s).sort((a, b) => b.impact - a.impact),
  })).filter((g) => g.items.length);

  const pressureRanked = TEAMS.map((t) => ({
    team: t,
    pressure: squadPressure(t.id),
    injuries: INJURIES.filter((i) => i.teamId === t.id && i.status !== "returned"),
  }))
    .filter((x) => x.injuries.length)
    .sort((a, b) => b.pressure - a.pressure);

  // Clubs with no team news compiled. Named explicitly, because an empty list
  // would otherwise read as "nobody is injured" — which is what happened with
  // PSG while both their first-choice wingers were out with ACL tears.
  const uncompiled = TEAMS.filter((t) => !hasInjuryCoverage(t.id));

  const mostValuableMissing = [...active].sort((a, b) => b.impact - a.impact).slice(0, 8);

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="Compiled 4–8 Dec 2026 · PSG added 9 Dec"
        title="Availability board"
        sub={`${INJURIES.length} records — ${active.length} live flags across ${pressureRanked.length} of 36 clubs, plus ${INJURIES.length - active.length} players back available. Each record carries a modelled impact weight (0–1) that feeds directly into expected goals on the terminal — a club at 45% squad pressure loses roughly 12% of its attacking mean and concedes slightly more. Team news is compiled for ${INJURY_COVERAGE.length} clubs; the other ${uncompiled.length} are listed below as not compiled rather than assumed fit.`}
        right={
          <div className="flex gap-1.5">
            <Tone tone="bad" size="xs">{INJURIES.filter((i) => i.status === "out").length} out</Tone>
            <Tone tone="warn" size="xs">{INJURIES.filter((i) => i.status === "doubtful").length} doubtful</Tone>
            <Tone tone="neutral" size="xs">{INJURIES.filter((i) => i.status === "suspended" || i.status === "ineligible").length} other</Tone>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* left: grouped list */}
        <div className="space-y-4">
          {byStatus.map((group) => {
            const meta = STATUS_META[group.status];
            return (
              <section key={group.status} className="panel overflow-hidden">
                <div className="flex items-center gap-2 border-b border-white/8 px-4 py-2.5">
                  <Tone tone={meta.tone} size="xs">{meta.label}</Tone>
                  <h2 className="text-[13px] font-bold text-white">
                    {group.status === "returned" ? "Back available" : `${meta.label} of the matchday squad`}
                  </h2>
                  <span className="num ml-auto text-[10.5px] text-mist-500">{group.items.length}</span>
                </div>
                <div className="divide-y divide-white/5">
                  {group.items.map((i) => {
                    const team = teamById[i.teamId];
                    const next = nextFixtureFor(i.teamId);
                    return (
                      <div key={`${i.teamId}-${i.player}`} className="flex items-start gap-2.5 px-4 py-2">
                        <Crest team={team} size={22} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2">
                            <span className="text-[12px] font-bold text-white">{i.player}</span>
                            <span className="rounded bg-white/7 px-1 text-[9px] font-semibold text-mist-400">{i.position}</span>
                            {i.starter && <span className="text-[9px] font-semibold uppercase tracking-wide text-teal-400">Starter</span>}
                            <Link href={`/teams/${i.teamId}`} className="ml-auto text-[10.5px] text-mist-400 hover:text-white">
                              {team.short} →
                            </Link>
                          </div>
                          <div className="mt-0.5 text-[11px] text-mist-300">{i.issue}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[9.5px] text-mist-500">
                            <span>ETA: {i.eta}</span>
                            <span>·</span>
                            <span>{i.source}</span>
                            {next && (
                              <>
                                <span>·</span>
                                <span>MD{next.fixture.md} {next.fixture.home === i.teamId ? `v ${next.away.short}` : `at ${next.home.short}`}</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="w-14 shrink-0 text-right">
                          <div className={
                            "num text-[11px] font-bold " +
                            (i.impact >= 0.6 ? "text-rose-400" : i.impact >= 0.35 ? "text-amber-400" : "text-mist-300")
                          }>
                            −{(i.impact * 100).toFixed(0)}
                          </div>
                          <div className="text-[8px] uppercase tracking-wider text-mist-500">impact</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* right rail */}
        <div className="space-y-3">
          <section className="panel overflow-hidden">
            <div className="border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[13px] font-bold text-white">Squad pressure table</h2>
              <p className="mt-0.5 text-[10.5px] text-mist-500">Summed impact ÷ 4, capped at 100%</p>
            </div>
            <div className="divide-y divide-white/5">
              {pressureRanked.slice(0, 14).map((p) => {
                const label = pressureLabel(p.pressure);
                return (
                  <div key={p.team.id} className="flex items-center gap-2 px-3 py-1.5">
                    <Crest team={p.team} size={18} />
                    <Link href={`/teams/${p.team.id}`} className="w-[74px] truncate text-[11px] font-semibold text-mist-200 hover:text-white">
                      {p.team.short}
                    </Link>
                    <div className="flex-1">
                      <Meter value={p.pressure} tone={p.pressure > 0.4 ? "rose" : p.pressure > 0.2 ? "amber" : "lime"} height={4} />
                    </div>
                    <span className="num w-8 text-right text-[10px] text-mist-400">{Math.round(p.pressure * 100)}%</span>
                    <span className="w-[52px] text-right text-[8.5px] uppercase tracking-wide text-mist-500">
                      {label.label.split(" ")[0]}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel overflow-hidden">
            <div className="border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[13px] font-bold text-white">Highest-impact absences</h2>
            </div>
            <div className="divide-y divide-white/5">
              {mostValuableMissing.map((i) => (
                <div key={`${i.teamId}-${i.player}`} className="flex items-center gap-2 px-3 py-1.5 text-[11px]">
                  <Crest team={teamById[i.teamId]} size={16} />
                  <span className="truncate font-semibold text-mist-200">{i.player}</span>
                  <span className="num ml-auto text-rose-400">−{(i.impact * 100).toFixed(0)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel px-4 py-3">
            <h2 className="text-[13px] font-bold text-white">How impact is used</h2>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-mist-400">
              Expected goals for a club are multiplied by <span className="num text-mist-200">1 − 0.28 × pressure</span>,
              so a fully fit squad is untouched and a crisis removes up to 28% of the attacking mean. Doubts count
              at half weight, and returned players do not count at all.
            </p>
            <div className="mt-2 space-y-1">
              {[0.1, 0.3, 0.5, 0.8].map((p) => (
                <div key={p} className="flex items-center gap-2 text-[10px]">
                  <span className="num w-8 text-mist-500">{Math.round(p * 100)}%</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
                    <div className="h-full bg-gradient-to-r from-amber-400 to-rose-400" style={{ width: `${(1 - 0.28 * p) * 100}%` }} />
                  </div>
                  <span className="num w-12 text-right text-mist-400">×{(1 - 0.28 * p).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <section className="panel px-4 py-3">
        <h2 className="text-[13px] font-bold text-white">
          Clubs not yet compiled ({uncompiled.length} of 36)
        </h2>
        <p className="mt-1.5 text-[10.5px] leading-relaxed text-mist-400">
          These {uncompiled.length} clubs have no team-news records in this dataset. That is a gap in
          coverage, not evidence that the squad is fit — the model treats their availability as
          unknown and marks them &ldquo;Not compiled&rdquo; wherever squad pressure is shown. They are
          listed here so the gap is visible instead of looking like a clean bill of health.
        </p>
        <p className="mt-2 rounded-md border border-teal-400/20 bg-teal-400/[0.06] px-2.5 py-2 text-[10.5px] leading-relaxed text-mist-300">
          <span className="font-semibold text-teal-400">How this board is sourced.</span> Coverage was
          expanded on 13 December from UEFA.com&rsquo;s official matchday squad lists and predicted
          line-ups, the Premier Injuries and Squawka daily trackers, RotoWire team pages, SoccerNews
          league feeds, and club or regional outlets (Bundesliga.com, Mundo Deportivo, ABC Sevilla).
          Reporting attributed to Fabrizio Romano is used where a club or manager has corroborated it —
          his 11 December update on Zubimendi&rsquo;s return, for example. Each record carries its own
          source and date, and the aggregation sites are only ever used for <em>facts</em>: who is out,
          since when, expected back when. A date is a media estimate unless a club confirmed it.
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {uncompiled.map((t) => (
            <span
              key={t.id}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/8 bg-white/[0.02] px-1.5 py-1 text-[10.5px] text-mist-400"
            >
              <Crest team={t} size={14} />
              {t.short}
            </span>
          ))}
        </div>
      </section>

      <p className="text-[10.5px] leading-relaxed text-mist-500">
        Availability data is compiled from published team news and match sheets. It cannot account for late
        fitness tests, illness, personal leave or rotation decisions announced an hour before kick-off. Treat
        &ldquo;doubtful&rdquo; as genuinely 50/50.
      </p>
    </div>
  );
}
