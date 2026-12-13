"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ANALYSES_BY_MD,
  MATCHDAYS,
  TABLE,
  fixturesForTeam,
  pct,
  projectionById,
} from "@/lib/model";
import { squadPressure } from "@/data/injuries";
import { formatUtcDate } from "@/lib/fixtures";
import { TEAMS } from "@/data/ucl";
import { Crest, CrestPair } from "./Crest";
import { Empty, Tone } from "./ui";

type View = number | "all" | "teams";

/**
 * The forward calendar, two ways.
 *
 * "Fixtures" lists every remaining match, priced at its own date. "All 36 clubs"
 * lists every club's three remaining fixtures side by side, which is how you
 * answer "what does the model say about my team next" for a side whose next game
 * is in January rather than on the immediate card.
 */
export function UpcomingBoard() {
  const [md, setMd] = useState<View>("all");
  const [query, setQuery] = useState("");

  const fixtures = useMemo(() => {
    const base =
      md === "all"
        ? MATCHDAYS.flatMap((m) => ANALYSES_BY_MD[m] ?? [])
        : typeof md === "number"
          ? ANALYSES_BY_MD[md]
          : [];
    return [...base].sort((a, b) =>
      (a.fixture.date + a.fixture.kickoffUtc).localeCompare(b.fixture.date + b.fixture.kickoffUtc)
    );
  }, [md]);

  const q = query.trim().toLowerCase();
  const matchTeam = (name: string, venue: string) =>
    !q || name.toLowerCase().includes(q) || venue.toLowerCase().includes(q);

  const visibleFixtures = fixtures.filter(
    (a) => matchTeam(a.home.name, a.fixture.venue) || a.away.name.toLowerCase().includes(q)
  );

  const clubs = useMemo(() => {
    const order = new Map(TABLE.map((r, i) => [r.team.id, i]));
    return TEAMS.map((team) => {
      const list = fixturesForTeam(team.id);
      return {
        team,
        fixtures: list,
        next: list[0],
        pressureAtNext: squadPressure(team.id, list[0]?.fixture.date),
        top8: projectionById[team.id]?.top8 ?? 0,
        position: (order.get(team.id) ?? 99) + 1,
      };
    }).sort((a, b) => a.position - b.position);
  }, []);

  const visibleClubs = clubs.filter((c) => matchTeam(c.team.name, c.team.venue));

  // Counts and columns are both driven by the matchdays actually being priced,
  // so a completed matchday vanishes from the board instead of showing dashes.
  const counts = {
    all: MATCHDAYS.reduce((s, m) => s + (ANALYSES_BY_MD[m]?.length ?? 0), 0),
  } as Record<string, number> & Record<number, number>;
  for (const m of MATCHDAYS) counts[m] = ANALYSES_BY_MD[m]?.length ?? 0;

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/8 px-4 py-2.5">
        <h2 className="text-[13.5px] font-bold text-white">Remaining fixtures</h2>
        <Tone tone="neutral" size="xs">
          {md === "teams" ? `${TEAMS.length} clubs` : `${counts.all} priced`}
        </Tone>
        <span className="hidden text-[11px] text-mist-500 sm:inline">
          Each match priced at its own date — injuries with a published return are wound down
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          {(["all", ...MATCHDAYS, "teams"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setMd(k as View)}
              className={
                "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors " +
                (md === k
                  ? "border-teal-400/40 bg-teal-400/12 text-teal-400"
                  : "border-white/8 bg-white/[0.025] text-mist-300 hover:border-white/15 hover:text-white")
              }
            >
              {k === "all" ? "All" : k === "teams" ? "All 36 clubs" : `MD${k}`}
              <span className="num ml-1 text-[9.5px] text-mist-500">
                {k === "all" ? counts.all : k === "teams" ? TEAMS.length : counts[k as number]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="border-b border-white/6 px-4 py-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by club or venue — e.g. Real Madrid, Inter, Bernabéu"
          className="w-full max-w-[360px] rounded-lg border border-white/8 bg-white/[0.025] px-2.5 py-1.5 text-[11.5px] text-mist-200 placeholder:text-mist-500 focus:border-teal-400/40 focus:outline-none"
        />
      </div>

      {md === "teams" ? (
        visibleClubs.length === 0 ? (
          <div className="px-4 py-6">
            <Empty>No club matches that filter.</Empty>
          </div>
        ) : (
          <div className="max-h-[620px] divide-y divide-white/5 overflow-y-auto">
            <div className="hidden items-center gap-2 px-4 py-1.5 text-[9px] uppercase tracking-wider text-mist-500 sm:flex">
              <span className="w-6">#</span>
              <span className="flex-1">Club</span>
              {MATCHDAYS.map((m) => (
                <span key={m} className="w-[72px] text-center">
                  MD{m}
                </span>
              ))}
              <span className="w-14 text-right">Top-8</span>
            </div>
            {visibleClubs.map((c) => (
              <div key={c.team.id} className="flex items-center gap-2 px-4 py-1.5 hover:bg-white/[0.02]">
                <span className="num w-6 text-[10px] text-mist-500">{c.position}</span>
                <Link
                  href={`/teams/${c.team.id}`}
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-[11.5px] font-semibold text-mist-200 hover:text-white"
                >
                  <Crest team={c.team} size={16} />
                  <span className="truncate">{c.team.short}</span>
                  {c.pressureAtNext > 0.3 && (
                    <span className="num hidden text-[9px] text-rose-400 sm:inline">
                      {Math.round(c.pressureAtNext * 100)}% pressure
                    </span>
                  )}
                </Link>
                {MATCHDAYS.map((m) => {
                  const f = c.fixtures.find((x) => x.fixture.md === m);
                  if (!f) {
                    return (
                      <span key={m} className="num w-[72px] shrink-0 text-center text-[10px] text-mist-600">
                        —
                      </span>
                    );
                  }
                  const home = f.fixture.home === c.team.id;
                  const win = home ? f.homeWin : f.awayWin;
                  return (
                    <span
                      key={m}
                      title={`${f.home.name} v ${f.away.name} · ${f.fixture.date}`}
                      className="w-[72px] shrink-0 text-center text-[10px] leading-tight"
                    >
                      <span className={win >= 0.5 ? "num font-bold text-lime-400" : "num text-mist-300"}>
                        {pct(win)}
                      </span>
                      <span className="block truncate text-[9px] text-mist-500">
                        {home ? "v" : "at"} {home ? f.away.short : f.home.short}
                      </span>
                    </span>
                  );
                })}
                <span className="num w-14 shrink-0 text-right text-[10.5px] text-teal-400">{pct(c.top8)}</span>
              </div>
            ))}
          </div>
        )
      ) : visibleFixtures.length === 0 ? (
        <div className="px-4 py-6">
          <Empty>No remaining fixtures match that filter.</Empty>
        </div>
      ) : (
        <div className="max-h-[560px] divide-y divide-white/5 overflow-y-auto">
          {visibleFixtures.map((a) => {
            const isHomeFav = a.homeWin >= a.awayWin;
            return (
              <div key={a.fixture.id} className="flex flex-wrap items-center gap-2 px-4 py-1.5 hover:bg-white/[0.02]">
                <span className="label-xs w-9">M{a.fixture.md}</span>
                <span className="num w-[62px] shrink-0 text-[10.5px] text-mist-500">
                  {formatUtcDate(a.fixture.date)}
                </span>
                <CrestPair home={a.home} away={a.away} size={15} />
                <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold text-mist-200">
                  {a.home.short} v {a.away.short}
                </span>
                <span className="num hidden w-24 text-right text-[10.5px] text-mist-500 sm:inline">
                  {a.fixture.kickoffUtc} UTC
                </span>
                <span className="num w-[104px] shrink-0 text-right text-[10.5px]">
                  <span className={isHomeFav ? "font-bold text-lime-400" : "text-mist-400"}>{pct(a.homeWin)}</span>
                  <span className="text-mist-600"> / </span>
                  <span className="text-mist-400">{pct(a.draw)}</span>
                  <span className="text-mist-600"> / </span>
                  <span className={!isHomeFav ? "font-bold text-rose-400" : "text-mist-400"}>{pct(a.awayWin)}</span>
                </span>
                <span
                  className={
                    "num w-14 shrink-0 text-right text-[11px] font-bold " +
                    (a.best.edge > 0 ? "text-lime-400" : "text-mist-500")
                  }
                >
                  {a.best.edge > 0 ? "+" : ""}
                  {a.best.edge.toFixed(1)}%
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-white/8 px-4 py-2 text-[10.5px] leading-relaxed text-mist-500">
        {md === "teams"
          ? "Every club in the phase, its three remaining fixtures and the model's win probability in each. Percentages are for that club, home or away. Red pressure flags show squad availability at the next kick-off, not at the day the team news was published."
          : "Home / draw / away probabilities, then the edge on the model's best pick. Matchday 7 and 8 prices assume the current strength ratings, built from all six completed matchdays, plus the matchday-6 team news with only published return dates applied."}{" "}
        <Link href="/model" className="font-semibold text-teal-400 hover:underline">
          Methodology →
        </Link>
      </div>
    </div>
  );
}
