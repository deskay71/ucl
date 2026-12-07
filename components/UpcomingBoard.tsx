"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ANALYSES_BY_MD, MATCHDAYS, pct } from "@/lib/model";
import { formatUtcDate } from "@/lib/fixtures";
import { CrestPair } from "./Crest";
import { Empty, Tone } from "./ui";

const MD_META: Record<number, { label: string; dates: string }> = {
  6: { label: "Matchday 6", dates: "8–9 Dec 2026" },
  7: { label: "Matchday 7", dates: "19–20 Jan 2027" },
  8: { label: "Matchday 8", dates: "27 Jan 2027" },
};

/**
 * Every remaining league-phase fixture, priced.
 *
 * The terminal's ranked card covers matchday 6 because that is the immediate
 * card. This board exists so a fixture in January is reachable without waiting
 * for the matchday to become "next" — and so a club's next match is always
 * somewhere on the site.
 */
export function UpcomingBoard() {
  const [md, setMd] = useState<number | "all">("all");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const base =
      md === "all"
        ? [...ANALYSES_BY_MD[6], ...ANALYSES_BY_MD[7], ...ANALYSES_BY_MD[8]]
        : ANALYSES_BY_MD[md];
    const sorted = base.sort((a, b) =>
      (a.fixture.date + a.fixture.kickoffUtc).localeCompare(b.fixture.date + b.fixture.kickoffUtc)
    );
    if (!query.trim()) return sorted;
    const q = query.toLowerCase();
    return sorted.filter(
      (a) =>
        a.home.name.toLowerCase().includes(q) ||
        a.away.name.toLowerCase().includes(q) ||
        a.fixture.venue.toLowerCase().includes(q)
    );
  }, [md, query]);

  const counts = {
    all: Object.values(ANALYSES_BY_MD).reduce((s, list) => s + list.length, 0),
    6: ANALYSES_BY_MD[6].length,
    7: ANALYSES_BY_MD[7].length,
    8: ANALYSES_BY_MD[8].length,
  };

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/8 px-4 py-2.5">
        <h2 className="text-[13.5px] font-bold text-white">Remaining fixtures</h2>
        <Tone tone="neutral" size="xs">{counts.all} priced</Tone>
        <span className="text-[11px] text-mist-500">
          Priced at each fixture&apos;s own date — injuries with a published return are wound down
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-1">
          {(["all", ...MATCHDAYS] as const).map((k) => (
            <button
              key={k}
              onClick={() => setMd(k as number | "all")}
              className={
                "rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors " +
                (md === k
                  ? "border-teal-400/40 bg-teal-400/12 text-teal-400"
                  : "border-white/8 bg-white/[0.025] text-mist-300 hover:border-white/15 hover:text-white")
              }
            >
              {k === "all" ? "All" : `MD${k}`}
              <span className="num ml-1 text-[9.5px] text-mist-500">
                {k === "all" ? counts.all : counts[k as 6 | 7 | 8]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="border-b border-white/6 px-4 py-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter by club or venue — e.g. Real Madrid"
          className="w-full max-w-[340px] rounded-lg border border-white/8 bg-white/[0.025] px-2.5 py-1.5 text-[11.5px] text-mist-200 placeholder:text-mist-500 focus:border-teal-400/40 focus:outline-none"
        />
      </div>

      {rows.length === 0 ? (
        <div className="px-4 py-6">
          <Empty>No remaining fixtures match that filter.</Empty>
        </div>
      ) : (
        <div className="max-h-[560px] divide-y divide-white/5 overflow-y-auto">
          {rows.map((a) => {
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
        Home / draw / away probabilities, then the edge on the model&apos;s best pick. Matchday 7 and 8 prices
        carry more uncertainty than matchday 6: they assume the current strength ratings and the matchday-6
        team news, with only published return dates applied.{" "}
        <Link href="/model" className="font-semibold text-teal-400 hover:underline">
          Methodology →
        </Link>
      </div>
    </div>
  );
}
