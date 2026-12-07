"use client";

import { useMemo, useState } from "react";
import type { MatchAnalysis } from "@/lib/model";
import { MatchCard } from "./MatchCard";
import { Empty, Tone } from "./ui";

const FILTERS = [
  { id: "all", label: "All fixtures", icon: "◈", min: 0 },
  { id: "elite", label: "Elite", icon: "🔥", min: 68 },
  { id: "conviction", label: "High conviction", icon: "🎯", min: 60 },
  { id: "solid", label: "Solid edge", icon: "📐", min: 52 },
  { id: "value", label: "Positive EV only", icon: "⚡", min: 0 },
] as const;

const GROUPS = [
  { id: "all", label: "All markets" },
  { id: "result", label: "1X2" },
  { id: "goals", label: "Goals" },
  { id: "handicap", label: "Handicaps" },
  { id: "defence", label: "Clean sheets" },
] as const;

export function Controls({ analyses }: { analyses: MatchAnalysis[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [group, setGroup] = useState<(typeof GROUPS)[number]["id"]>("all");
  const [sort, setSort] = useState<"edge" | "confidence" | "kickoff">("edge");
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    let rows = [...analyses];
    if (filter === "value") rows = rows.filter((a) => a.best.edge > 0);
    else {
      const min = FILTERS.find((f) => f.id === filter)?.min ?? 0;
      rows = rows.filter((a) => a.confidence >= min);
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      rows = rows.filter(
        (a) =>
          a.home.name.toLowerCase().includes(q) ||
          a.away.name.toLowerCase().includes(q) ||
          a.fixture.venue.toLowerCase().includes(q)
      );
    }
    if (sort === "confidence") rows.sort((a, b) => b.confidence - a.confidence);
    else if (sort === "kickoff")
      rows.sort((a, b) =>
        (a.fixture.date + a.fixture.kickoffUtc).localeCompare(b.fixture.date + b.fixture.kickoffUtc)
      );
    else rows.sort((a, b) => b.best.edge - a.best.edge || b.confidence - a.confidence);
    return rows;
  }, [analyses, filter, sort, query]);

  const counts = {
    all: analyses.length,
    elite: analyses.filter((a) => a.confidence >= 68).length,
    conviction: analyses.filter((a) => a.confidence >= 60).length,
    solid: analyses.filter((a) => a.confidence >= 52).length,
    value: analyses.filter((a) => a.best.edge > 0).length,
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={
                "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors " +
                (filter === f.id
                  ? "border-lime-400/40 bg-lime-400/12 text-lime-400"
                  : "border-white/8 bg-white/[0.025] text-mist-300 hover:border-white/15 hover:text-white")
              }
            >
              <span className="text-[10px]">{f.icon}</span>
              {f.label}
              <span className="num rounded bg-black/30 px-1 text-[9.5px] text-mist-400">{counts[f.id]}</span>
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="relative">
            <svg
              width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-mist-500"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Team or venue"
              className="w-[168px] rounded-lg border border-white/8 bg-white/[0.025] py-1.5 pl-8 pr-2.5 text-[11.5px] text-mist-200 placeholder:text-mist-500 focus:border-teal-400/40 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-white/8 bg-white/[0.025] p-0.5">
            {([
              { id: "edge", label: "Edge" },
              { id: "confidence", label: "Conf." },
              { id: "kickoff", label: "Kick-off" },
            ] as const).map((s) => (
              <button
                key={s.id}
                onClick={() => setSort(s.id)}
                className={
                  "rounded-md px-2 py-1 text-[11px] font-semibold transition-colors " +
                  (sort === s.id ? "bg-white/10 text-white" : "text-mist-400 hover:text-mist-200")
                }
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-3 flex items-center gap-2 text-[10.5px] text-mist-500">
        <span className="label-xs">Market board filter</span>
        {GROUPS.map((g) => (
          <button
            key={g.id}
            onClick={() => setGroup(g.id)}
            className={
              "rounded px-1.5 py-0.5 font-semibold transition-colors " +
              (group === g.id ? "bg-teal-400/15 text-teal-400" : "text-mist-400 hover:text-mist-200")
            }
          >
            {g.label}
          </button>
        ))}
        <Tone tone={visible.length ? "neutral" : "warn"} size="xs">
          {visible.length} shown
        </Tone>
      </div>

      <div className="space-y-2.5">
        {visible.length === 0 ? (
          <Empty>No fixtures match that filter. Try “All fixtures”.</Empty>
        ) : (
          visible.map((a) => (
            <MatchCard key={a.fixture.id} analysis={a} rank={analyses.indexOf(a) + 1} marketGroup={group} />
          ))
        )}
      </div>

      <p className="mt-4 text-[10.5px] leading-relaxed text-mist-500">
        Ranks are ordered by the model&apos;s best available edge, with confidence as the tie-break. A high rank
        means the model disagrees with the consensus price, not that an outcome is likely to happen.
      </p>
    </div>
  );
}
