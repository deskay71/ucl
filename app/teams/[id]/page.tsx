import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  TABLE, ELO, tableById, projectionById, attackRate, defenceRate,
  fixturesForTeam, pct, expectedGoals, AVG_GOALS_PER_TEAM,
} from "@/lib/model";
import {
  INJURIES, injuriesFor, squadPressure, pressureLabel,
} from "@/data/injuries";
import { sentimentFor, netSentiment, CATEGORY_META } from "@/data/sentiment";
import { TEAMS, teamById, type Team } from "@/data/ucl";
import { Crest } from "@/components/Crest";
import { Meter, SectionHeading, Tone } from "@/components/ui";
import { MiniSeasonChart } from "@/components/MiniSeasonChart";

export function generateStaticParams() {
  return TEAMS.map((t) => ({ id: t.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const team = teamById[id];
  if (!team) return { title: "Club not found · UCL Edge" };
  const row = tableById[id];
  return {
    title: `${team.name} · UCL Edge`,
    description: `${team.name} in the 2026/27 Champions League league phase: ${row.points} points after 5 games, Elo ${Math.round(ELO[id])}, availability and sentiment.`,
  };
}

export default async function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const team = teamById[id];
  if (!team) notFound();

  const row = tableById[id];
  const proj = projectionById[id];
  const fixtures = fixturesForTeam(id);
  const next = fixtures[0];
  // Availability is read at the next fixture's date, so a club whose injuries
  // are all due back before then is not shown as depleted.
  const pressure = squadPressure(id, next?.fixture.date);
  const pl = pressureLabel(pressure);
  const sent = netSentiment(id);
  const injuries = injuriesFor(id);
  const stories = sentimentFor(id);
  const isHome = next?.fixture.home === id;

  const rank = TABLE.findIndex((r) => r.team.id === id) + 1;
  const opponent = next ? (isHome ? next.away : next.home) : null;
  const teamXg = next ? expectedGoals(next.fixture) : null;

  return (
    <div className="space-y-5">
      {/* hero */}
      <section className="panel relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.14]"
          style={{
            background: `radial-gradient(120% 100% at 0% 0%, ${team.primary} 0%, transparent 60%)`,
          }}
        />
        <div className="relative px-4 py-4 sm:px-5">
          <div className="flex flex-wrap items-center gap-3">
            <Crest team={team} size={52} ring />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[22px] font-bold leading-tight tracking-tight text-white sm:text-[26px]">
                  {team.name}
                </h1>
                <span className="text-[11px] text-mist-400">{team.flag} {team.country}</span>
                <Tone tone="neutral" size="xs">Pot {team.pot}</Tone>
                <Tone tone={rank <= 8 ? "good" : rank <= 24 ? "info" : "bad"} size="xs">
                  {rank}{ordinal(rank)} of 36
                </Tone>
              </div>
              <div className="num mt-1 text-[11.5px] text-mist-400">
                Coach data not modelled · Coefficient {team.coefficient.toFixed(1)} · {team.venue}
              </div>
            </div>
            <div className="ml-auto grid grid-cols-3 gap-1.5 sm:grid-cols-4">
              <HeroStat label="Points" value={String(row.points)} sub={`${row.won}W ${row.drawn}D ${row.lost}L`} />
              <HeroStat label="Goals" value={`${row.gf}:${row.ga}`} sub={`${row.gd > 0 ? "+" : ""}${row.gd} GD`} />
              <HeroStat label="Elo" value={String(Math.round(ELO[id]))} sub="post-MD5" />
              <HeroStat label="Top-8" value={pct(proj.top8)} sub="bye odds" tone="teal" />
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* left: results + chart */}
        <div className="space-y-4">
          <section className="panel overflow-hidden">
            <div className="flex items-center gap-3 border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[13.5px] font-bold text-white">League-phase match log</h2>
              <span className="ml-auto text-[10.5px] text-mist-500">MD1–5</span>
            </div>
            <div className="divide-y divide-white/5">
              {row.results.map((r) => {
                const opp: Team = teamById[r.opponent];
                const scored = r.side === "home" ? r.hg : r.ag;
                const conceded = r.side === "home" ? r.ag : r.hg;
                return (
                  <div key={`${r.md}-${r.opponent}`} className="flex items-center gap-2.5 px-4 py-2 text-[12px]">
                    <span className="num w-6 text-[10px] text-mist-500">M{r.md}</span>
                    <span
                      className={
                        "grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[4px] text-[9px] font-black " +
                        (r.result === "W" ? "bg-lime-400/18 text-lime-400" : r.result === "D" ? "bg-white/10 text-mist-300" : "bg-rose-400/18 text-rose-400")
                      }
                    >
                      {r.result}
                    </span>
                    <span className="w-8 text-[9.5px] uppercase text-mist-500">{r.side === "home" ? "home" : "away"}</span>
                    <Crest team={opp} size={18} />
                    <Link href={`/teams/${opp.id}`} className="truncate font-medium text-mist-200 hover:text-white">
                      {opp.name}
                    </Link>
                    <span className="num ml-auto shrink-0 rounded bg-white/6 px-1.5 py-0.5 text-[11.5px] font-bold text-white">
                      {scored}–{conceded}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel px-4 py-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[13.5px] font-bold text-white">Goals for / against by matchday</h2>
              <span className="text-[10px] text-mist-500">bars: scored · line: conceded</span>
            </div>
            <MiniSeasonChart team={team} results={row.results} accent={team.primary} />
          </section>

          <section className="panel px-4 py-3">
            <h2 className="text-[13.5px] font-bold text-white">Model profile</h2>
            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
              <ProfileBar label="Attack multiplier" value={attackRate(id)} min={0.3} max={1.9} tone="lime" baseline={1} note={`${(row.gf / 5).toFixed(2)} goals scored per game`} />
              <ProfileBar label="Defence multiplier" value={defenceRate(id)} min={0.3} max={1.9} tone="rose" baseline={1} note={`${(row.ga / 5).toFixed(2)} conceded per game`} />
              <ProfileBar label="Squad pressure" value={pressure} min={0} max={1} tone="rose" note={pl.label} />
              <ProfileBar label="Net sentiment" value={(sent + 1) / 2} min={0} max={1} tone="violet" note={`${sent > 0 ? "+" : ""}${sent.toFixed(2)} weighted`} />
            </div>
            <div className="mt-2.5 rounded-md bg-white/[0.025] px-2.5 py-2 text-[10.5px] leading-relaxed text-mist-400">
              League mean is {AVG_GOALS_PER_TEAM.toFixed(2)} goals per team per game. A multiplier of 1.00 means the
              club performs exactly at the phase average after shrinkage; higher is better for attack, lower is
              better for defence.
            </div>
          </section>
        </div>

        {/* right: next match, injuries, sentiment */}
        <div className="space-y-4">
          {next && opponent && teamXg && (
            <section className="panel overflow-hidden">
              <div className="border-b border-white/8 px-4 py-2.5">
                <div className="label-xs">Next fixture · MD{next.fixture.md} · {fixtures.length - 1} more to follow</div>
                <div className="mt-1 flex items-center gap-2">
                  <Crest team={next.home} size={20} />
                  <span className="text-[13px] font-bold text-white">{next.home.short}</span>
                  <span className="text-[10px] text-mist-500">v</span>
                  <Crest team={next.away} size={20} />
                  <span className="text-[13px] font-bold text-white">{next.away.short}</span>
                  <span className="num ml-auto text-[10px] text-mist-400">
                    {next.fixture.date.slice(5)} · {next.fixture.kickoffUtc}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 px-4 py-2.5">
                <div className="rounded-md bg-black/25 px-2 py-1.5 text-center">
                  <div className="text-[8.5px] uppercase tracking-wider text-mist-500">Win</div>
                  <div className="num text-[13px] font-bold text-lime-400">{pct(isHome ? next.homeWin : next.awayWin)}</div>
                </div>
                <div className="rounded-md bg-black/25 px-2 py-1.5 text-center">
                  <div className="text-[8.5px] uppercase tracking-wider text-mist-500">Draw</div>
                  <div className="num text-[13px] font-bold text-mist-200">{pct(next.draw)}</div>
                </div>
                <div className="rounded-md bg-black/25 px-2 py-1.5 text-center">
                  <div className="text-[8.5px] uppercase tracking-wider text-mist-500">Loss</div>
                  <div className="num text-[13px] font-bold text-rose-400">{pct(isHome ? next.awayWin : next.homeWin)}</div>
                </div>
              </div>
              <div className="px-4 pb-3">
                <div className="label-xs mb-1">Expected goals</div>
                <div className="flex items-center gap-2 text-[11.5px]">
                  <span className="num text-mist-200">{teamXg.home.toFixed(2)}</span>
                  <div className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
                    <div className="bg-teal-400/70" style={{ width: `${(teamXg.home / (teamXg.home + teamXg.away)) * 100}%` }} />
                    <div className="bg-violet-400/60" style={{ width: `${(teamXg.away / (teamXg.home + teamXg.away)) * 100}%` }} />
                  </div>
                  <span className="num text-mist-200">{teamXg.away.toFixed(2)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[10.5px]">
                  <span className="text-mist-500">{next.fixture.venue}</span>
                  <Link href="/#card" className="font-semibold text-teal-400 hover:underline">Full intel →</Link>
                </div>
              </div>
            </section>
          )}

          <section className="panel overflow-hidden">
            <div className="flex items-center gap-2 border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[13.5px] font-bold text-white">Availability</h2>
              <Tone tone={pl.tone as "good" | "bad" | "warn"} size="xs">{pl.label}</Tone>
              <Link href="/injuries" className="ml-auto text-[10.5px] text-teal-400 hover:underline">Board →</Link>
            </div>
            {injuries.length === 0 ? (
              <div className="px-4 py-4 text-[11.5px] text-mist-400">
                No injury, suspension or eligibility flags recorded for this club in the published team news.
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {injuries.map((i) => (
                  <div key={i.player} className="flex items-start gap-2 px-4 py-1.5 text-[11.5px]">
                    <Tone
                      tone={i.status === "out" ? "bad" : i.status === "doubtful" ? "warn" : i.status === "returned" ? "good" : "neutral"}
                      size="xs"
                    >
                      {i.status}
                    </Tone>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-mist-200">
                        {i.player} <span className="ml-1 text-[9.5px] font-normal text-mist-500">{i.position}</span>
                      </div>
                      <div className="text-[10.5px] text-mist-500">{i.issue} · {i.eta}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {fixtures.length > 0 && (
            <section className="panel overflow-hidden">
              <div className="flex items-center gap-2 border-b border-white/8 px-4 py-2.5">
                <h2 className="text-[13.5px] font-bold text-white">Forward calendar</h2>
                <Tone tone="neutral" size="xs">{fixtures.length} priced</Tone>
                <span className="ml-auto text-[10px] text-mist-500">win % · squad pressure (own / opp)</span>
              </div>
              <div className="divide-y divide-white/5">
                {fixtures.map((f) => {
                  const home = f.fixture.home === id;
                  const own = home ? f.availability.home : f.availability.away;
                  const opp = home ? f.availability.away : f.availability.home;
                  return (
                    <div key={f.fixture.id} className="flex items-center gap-2 px-4 py-1.5 text-[11.5px]">
                      <span className="label-xs w-8">M{f.fixture.md}</span>
                      <span className="num w-10 shrink-0 text-[10px] text-mist-500">
                        {f.fixture.date.slice(5)}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-semibold text-mist-200">
                        {home ? "v" : "at"} {home ? f.away.short : f.home.short}
                      </span>
                      <span className="num w-9 shrink-0 text-right text-[11px] font-bold text-mist-200">
                        {pct(home ? f.homeWin : f.awayWin)}
                      </span>
                      <span className="w-[86px] shrink-0 text-right text-[9.5px] leading-tight">
                        <span
                          className={own > 0.3 ? "num font-semibold text-rose-400" : "num text-lime-400/90"}
                          title={`${team.short} squad pressure at this fixture`}
                        >
                          {Math.round(own * 100)}%
                        </span>
                        <span className="text-mist-600"> / </span>
                        <span
                          className="num text-mist-400"
                          title={`${home ? f.away.short : f.home.short} squad pressure at this fixture`}
                        >
                          {Math.round(opp * 100)}%
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-white/8 px-4 py-2 text-[10px] leading-relaxed text-mist-500">
                Availability is read at each kick-off, not at the day the team news was published — a player with a
                published return date stops counting once that date passes.
              </div>
            </section>
          )}

          <section className="panel overflow-hidden">
            <div className="flex items-center gap-2 border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[13.5px] font-bold text-white">Sentiment feed</h2>
              <span className={"num ml-auto text-[11px] " + (sent > 0 ? "text-lime-400" : sent < 0 ? "text-rose-400" : "text-mist-400")}>
                {sent > 0 ? "+" : ""}{sent.toFixed(2)}
              </span>
            </div>
            {stories.length === 0 ? (
              <div className="px-4 py-4 text-[11.5px] text-mist-400">No material stories in the pre-MD6 feed.</div>
            ) : (
              <div className="divide-y divide-white/5">
                {stories.map((s) => {
                  const meta = CATEGORY_META[s.category];
                  return (
                    <div key={s.id} className="px-4 py-2">
                      <div className="flex items-center gap-1.5">
                        <Tone tone={meta.tone as "good" | "bad" | "warn" | "info"} size="xs">{meta.label}</Tone>
                        <span className={"num ml-auto text-[10px] " + (s.score > 0 ? "text-lime-400" : "text-rose-400")}>
                          {s.score > 0 ? "+" : ""}{s.score.toFixed(2)}
                        </span>
                      </div>
                      <div className="mt-1 text-[11.5px] font-semibold leading-snug text-mist-200">{s.headline}</div>
                      <div className="mt-0.5 text-[10px] leading-snug text-mist-500">{s.detail}</div>
                      <div className="mt-0.5 text-[9.5px] text-mist-500">{s.source} · {s.published}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link href="/teams" className="text-[11.5px] font-semibold text-teal-400 hover:underline">← All clubs</Link>
        <Link href="/standings" className="text-[11.5px] font-semibold text-teal-400 hover:underline">League table</Link>
        <span className="ml-auto text-[10.5px] text-mist-500">
          {INJURIES.filter((i) => i.teamId === id).length} availability records · {stories.length} sentiment items
        </span>
      </div>
    </div>
  );
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

function HeroStat({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: "teal" }) {
  return (
    <div className="rounded-lg bg-black/30 px-2.5 py-1.5 text-center">
      <div className="text-[8.5px] uppercase tracking-wider text-mist-500">{label}</div>
      <div className={"num text-[15px] font-bold leading-tight " + (tone === "teal" ? "text-teal-400" : "text-white")}>{value}</div>
      <div className="num text-[8.5px] text-mist-500">{sub}</div>
    </div>
  );
}

function ProfileBar({
  label, value, min, max, tone, baseline, note,
}: {
  label: string; value: number; min: number; max: number;
  tone: "lime" | "rose" | "violet" | "amber"; baseline?: number; note: string;
}) {
  const norm = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return (
    <div>
      <div className="flex items-baseline justify-between text-[11px]">
        <span className="text-mist-400">{label}</span>
        <span className="num font-semibold text-mist-200">{value.toFixed(2)}</span>
      </div>
      <div className="relative mt-1">
        <Meter value={norm} tone={tone} height={5} />
        {baseline !== undefined && (
          <span
            className="absolute top-[-2px] h-[9px] w-[1.5px] rounded bg-white/50"
            style={{ left: `${Math.max(0, Math.min(100, ((baseline - min) / (max - min)) * 100))}%` }}
          />
        )}
      </div>
      <div className="mt-0.5 text-[9.5px] text-mist-500">{note}</div>
    </div>
  );
}
