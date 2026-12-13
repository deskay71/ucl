"use client";

import { useState } from "react";
import Link from "next/link";
import type { MatchAnalysis } from "@/lib/model";
import { pct, projectionById, tableById } from "@/lib/model";
import { hasInjuryCoverage, impactAt, injuriesFor, pressureLabel, squadPressure } from "@/data/injuries";
import { CATEGORY_META, netSentiment, sentimentFor } from "@/data/sentiment";
import type { Team } from "@/data/ucl";
import { formatUtcDate } from "@/lib/fixtures";
import { Crest } from "./Crest";
import { Meter, Tone } from "./ui";
import { SideStatBoard } from "./SideStats";
import { coverageFor, type CoverageLeg, type CoverageRelation } from "@/lib/coverage";

const TIER_STYLE: Record<string, { tone: "good" | "info" | "warn" | "neutral"; bar: string }> = {
  "ELITE LOCK": { tone: "good", bar: "from-lime-400 to-teal-400" },
  "HIGH CONVICTION": { tone: "info", bar: "from-teal-400 to-teal-400/50" },
  "SOLID EDGE": { tone: "neutral", bar: "from-violet-400 to-violet-400/50" },
  LEAN: { tone: "warn", bar: "from-amber-400 to-amber-400/40" },
};

function formChips(form: ("W" | "D" | "L")[]) {
  return (
    <span className="flex gap-[3px]">
      {form.map((f, i) => (
        <span
          key={i}
          className={
            "grid h-[15px] w-[15px] place-items-center rounded-[3px] text-[8.5px] font-black " +
            (f === "W"
              ? "bg-lime-400/18 text-lime-400"
              : f === "D"
                ? "bg-white/10 text-mist-300"
                : "bg-rose-400/18 text-rose-400")
          }
        >
          {f}
        </span>
      ))}
    </span>
  );
}

function sentimentTone(v: number) {
  if (v > 0.25) return { tone: "good" as const, label: "Bullish" };
  if (v < -0.25) return { tone: "bad" as const, label: "Bearish" };
  return { tone: "neutral" as const, label: "Neutral" };
}

export function MatchCard({
  analysis,
  rank,
  marketGroup = "all",
}: {
  analysis: MatchAnalysis;
  rank: number;
  marketGroup?: "all" | "result" | "goals" | "handicap" | "defence";
}) {
  const [open, setOpen] = useState(rank <= 2);
  const { fixture, home, away, best, xg } = analysis;
  const tier = TIER_STYLE[analysis.tier] ?? TIER_STYLE.LEAN;
  // What else the pick implies. Computed here rather than stored, so the spread
  // can never drift from the price it is derived from.
  const spread = coverageFor(analysis, best, { limit: 7 });

  const favHome = analysis.homeWin >= analysis.awayWin;
  const favProb = favHome ? analysis.homeWin : analysis.awayWin;
  const dogProb = favHome ? analysis.awayWin : analysis.homeWin;
  const dogTeam = favHome ? away : home;
  const favTeam = favHome ? home : away;

  // Availability is evaluated at this fixture's date, not at the day the team
  // news was published: a player with a 13 December return date no longer counts
  // against Real Madrid in January.
  const asOf = analysis.fixture.date;
  const pressureHome = squadPressure(home.id, asOf);
  const pressureAway = squadPressure(away.id, asOf);
  const labelHome = pressureLabel(pressureHome);
  const labelAway = pressureLabel(pressureAway);

  const sHome = netSentiment(home.id);
  const sAway = netSentiment(away.id);

  const activeInjuries = (teamId: string) =>
    injuriesFor(teamId).filter((i) => i.status === "returned" || impactAt(i, asOf) > 0);
  const injuriesH = activeInjuries(home.id);
  const injuriesA = activeInjuries(away.id);

  const projHome = projectionById[home.id];
  const projAway = projectionById[away.id];

  return (
    <article className="panel overflow-hidden">
      {/* rank rail */}
      <div className="flex items-stretch">
        <div className="flex w-[62px] shrink-0 flex-col items-center justify-center gap-1 border-r border-white/8 bg-white/[0.018] px-1 py-3">
          <span className="label-xs">Rank</span>
          <span className="num text-[20px] font-bold leading-none text-white">#{rank}</span>
          <span className="num text-[15px] font-bold leading-none text-lime-400">{analysis.confidence}%</span>
          <span className="mt-1 text-center text-[8.5px] font-bold leading-tight tracking-wide text-mist-500">
            {analysis.tier}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          {/* header */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-white/6 px-3.5 py-2">
            <span className="num text-[10.5px] font-semibold text-mist-400">
              M{fixture.md} · {formatUtcDate(fixture.date)} · {fixture.kickoffUtc} UTC
            </span>
            <span className="rounded bg-white/6 px-1.5 py-0.5 text-[9.5px] font-semibold text-mist-300">
              {fixture.venue}
            </span>
            {analysis.isTrap && <Tone tone="warn" size="xs">⚠ Trap flag</Tone>}
            {best.edge > 0 && <Tone tone="good" size="xs">+{best.edge.toFixed(1)}% EV</Tone>}
            <button
              onClick={() => setOpen((v) => !v)}
              className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-mist-300 hover:bg-white/6 hover:text-white"
              aria-expanded={open}
            >
              {open ? "Hide intel" : "Show intel"}
              <svg
                width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"
                className={"transition-transform " + (open ? "rotate-180" : "")}
              >
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>

          {/* teams */}
          <div className="grid gap-3 px-3.5 py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,290px)]">
            <div className="min-w-0">
              <div className="space-y-1.5">
                <TeamLine team={home} row={formChips} other={away} />
                <TeamLine team={away} row={formChips} other={home} />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                  <span className="label-xs">Model lean</span>
                  <span className="text-[12.5px] font-bold text-white">
                    {analysis.lean ? favTeam.short : "Draw"}
                  </span>
                  <span className="num rounded bg-white/8 px-1.5 py-0.5 text-[11px] font-bold text-mist-200">
                    {pct(Math.max(favProb, 1 - favProb - analysis.draw))}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-mist-400">
                  <span className="num text-mist-200">{pct(analysis.homeWin, 0)}</span>
                  <span className="text-mist-500">H</span>
                  <span className="text-mist-500">·</span>
                  <span className="num text-mist-200">{pct(analysis.draw, 0)}</span>
                  <span className="text-mist-500">D</span>
                  <span className="text-mist-500">·</span>
                  <span className="num text-mist-200">{pct(analysis.awayWin, 0)}</span>
                  <span className="text-mist-500">A</span>
                </div>
                <span className="num rounded bg-white/5 px-1.5 py-0.5 text-[10.5px] text-mist-400" title="Model expected goals">
                  xG {xg.home.toFixed(2)}–{xg.away.toFixed(2)}
                </span>
              </div>

              {/* probability split bar */}
              <div className="mt-2.5 flex h-[7px] w-full overflow-hidden rounded-full bg-white/6">
                <div className="bg-gradient-to-r from-teal-400/80 to-teal-400/40" style={{ width: `${analysis.homeWin * 100}%` }} />
                <div className="bg-white/18" style={{ width: `${analysis.draw * 100}%` }} />
                <div className="bg-gradient-to-l from-violet-400/80 to-violet-400/40" style={{ width: `${analysis.awayWin * 100}%` }} />
              </div>
            </div>

            {/* the pick */}
            <div className="inner-panel flex flex-col justify-between gap-2 px-3 py-2.5">
              <div>
                <div className="label-xs">Model pick</div>
                <div className="mt-1 text-[13px] font-bold leading-snug text-white">{best.label}</div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <MiniStat label="Prob" value={pct(best.probability, 0)} />
                <MiniStat label="Fair" value={best.fairOdds.toFixed(2)} />
                <MiniStat
                  label="Mkt"
                  value={best.marketOdds.toFixed(2)}
                  tone={best.edge > 0 ? "good" : "bad"}
                />
              </div>
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-mist-400">Model edge</span>
                <span className={"num font-bold " + (best.edge > 0 ? "text-lime-400" : "text-rose-400")}>
                  {best.edge > 0 ? "+" : ""}{best.edge.toFixed(1)}% EV
                </span>
              </div>
              <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/8">
                <div className={"h-full rounded-full bg-gradient-to-r " + tier.bar} style={{ width: `${analysis.confidence}%` }} />
              </div>
            </div>
          </div>

          {/* coverage spread — what the pick implies */}
          <CoverageSpread spread={spread} pick={best} />

          {/* expanded intel */}
          {open && (
            <div className="border-t border-white/6 bg-black/15 px-3.5 py-3">
              <div className="grid gap-3 md:grid-cols-3">
                {/* decomposition */}
                <div>
                  <div className="label-xs mb-1.5">Model decomposition</div>
                  <ul className="space-y-1.5 text-[11.5px] leading-snug">
                    <Row label="Elo strength" value={`${xg.homeStrengths.elo} v ${xg.awayStrengths.elo}`}
                      hint={`${home.code} carries a ${xg.homeStrengths.elo - xg.awayStrengths.elo > 0 ? "higher" : "lower"} rating after MD6 Elo updates`} />
                    <Row label="Attack × defence" value={`${xg.homeStrengths.attack.toFixed(2)} / ${xg.homeStrengths.defence.toFixed(2)}`}
                      hint={`${home.short}: attack ${xg.homeStrengths.attack.toFixed(2)}, defence ${xg.homeStrengths.defence.toFixed(2)} — league mean 1.00`} />
                    <Row label={`${away.code} rates`} value={`${xg.awayStrengths.attack.toFixed(2)} / ${xg.awayStrengths.defence.toFixed(2)}`}
                      hint={`${away.short}: attack ${xg.awayStrengths.attack.toFixed(2)}, defence ${xg.awayStrengths.defence.toFixed(2)}`} />
                    <Row label="Poisson mean" value={`${xg.home.toFixed(2)} – ${xg.away.toFixed(2)}`} />
                    <Row
                      label="Availability adj."
                      value={`−${(0.28 * pressureHome * 100).toFixed(1)}% / −${(0.28 * pressureAway * 100).toFixed(1)}%`}
                      hint="Expected goals removed by modelled squad pressure (home / away)"
                    />
                    <Row label="Sentiment drift" value={`${sHome > 0 ? "+" : ""}${(sHome * 5).toFixed(1)}% / ${sAway > 0 ? "+" : ""}${(sAway * 5).toFixed(1)}%`} />
                  </ul>
                </div>

                {/* availability */}
                <div>
                  <div className="label-xs mb-1.5">Availability</div>
                  <AvailabilityBlock team={home} label={labelHome} pressure={pressureHome} injuries={injuriesH} />
                  <AvailabilityBlock team={away} label={labelAway} pressure={pressureAway} injuries={injuriesA} />
                </div>

                {/* market + projections */}
                <div>
                  <div className="label-xs mb-1.5">Market board</div>
                  <div className="space-y-1">
                    {(marketGroup === "all"
                      ? analysis.markets.filter((m) => ["1", "X", "2", "btts", "o25"].includes(m.key))
                      : analysis.markets.filter((m) => m.group === marketGroup)
                    )
                      .slice(0, 6)
                      .map((m) => (
                        <div key={m.key} className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="truncate text-mist-300">{m.short}</span>
                          <span className="flex items-center gap-2">
                            <span className="num text-mist-400">{pct(m.probability, 0)}</span>
                            <span className="num w-10 text-right font-semibold text-white">{m.marketOdds.toFixed(2)}</span>
                            <span className={"num w-14 text-right text-[10.5px] font-bold " + (m.edge > 0 ? "text-lime-400" : "text-rose-400")}>
                              {m.edge > 0 ? "+" : ""}{m.edge.toFixed(1)}%
                            </span>
                          </span>
                        </div>
                      ))}
                  </div>

                  <div className="label-xs mb-1.5 mt-3">Qualification odds</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <ProjMini name={home.short} top8={projHome?.top8 ?? 0} />
                    <ProjMini name={away.short} top8={projAway?.top8 ?? 0} />
                  </div>

                  <div className="label-xs mb-1.5 mt-3">Likely scorelines</div>
                  <div className="flex flex-wrap gap-1">
                    {analysis.scorelines.map((s) => (
                      <span key={s.s} className="num rounded bg-white/6 px-1.5 py-0.5 text-[10.5px] text-mist-200">
                        {s.s} <span className="text-mist-500">{pct(s.p, 0)}</span>
                      </span>
                    ))}
                  </div>

                  {/* A different engine, fitted on a different dataset. Kept in
                      its own block with its own validation badge so nothing here
                      can be mistaken for a goals-model output. */}
                  <div className="mt-3 border-t border-white/6 pt-2.5">
                    <SideStatBoard
                      homeId={home.id}
                      awayId={away.id}
                      homeName={home.short}
                      awayName={away.short}
                      compact
                    />
                  </div>
                </div>
              </div>

              {/* sentiment strip */}
              <div className="mt-3 border-t border-white/6 pt-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="label-xs">Sentiment</span>
                  <SentimentChip team={home.short} value={sHome} />
                  <SentimentChip team={away.short} value={sAway} />
                  <Link href="/sentiment" className="ml-auto text-[10.5px] font-semibold text-teal-400 hover:underline">
                    Full feed →
                  </Link>
                </div>
                <div className="mt-1.5 grid gap-1.5 md:grid-cols-2">
                  {[...sentimentFor(home.id), ...sentimentFor(away.id)]
                    .sort((a, b) => Math.abs(b.score * b.weight) - Math.abs(a.score * a.weight))
                    .slice(0, 2)
                    .map((s) => {
                      const meta = CATEGORY_META[s.category];
                      return (
                        <div key={s.id} className="flex items-start gap-2 rounded-md bg-white/[0.025] px-2 py-1.5">
                          <Tone tone={meta.tone as "good" | "bad" | "warn" | "info"} size="xs">{meta.label}</Tone>
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold leading-snug text-mist-200">{s.headline}</div>
                            <div className="mt-0.5 text-[10px] text-mist-500">{s.source} · {s.published}</div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-mist-500">
                <span className="mt-[2px] shrink-0 text-amber-400/70">◆</span>
                {fixture.storyline}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function TeamLine({
  team,
  row,
  other,
}: {
  team: Team;
  row: (f: ("W" | "D" | "L")[]) => React.ReactNode;
  other: Team;
}) {
  const entry = tableById[team.id];
  return (
    <div className="flex items-center gap-2">
      <Crest team={team} size={26} />
      <div className="min-w-0">
        <div className="truncate text-[13.5px] font-bold leading-tight text-white">{team.name}</div>
        <div className="num text-[10px] text-mist-500">
          {entry ? `${entry.won}W-${entry.drawn}D-${entry.lost}L · ${entry.points} pts · ${entry.gd > 0 ? "+" : ""}${entry.gd}` : "—"}
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2">
        {entry ? row(entry.form) : null}
        <span className="num w-[26px] text-right text-[10px] text-mist-500">{team.code}</span>
      </div>
    </div>
  );
}

function MiniStat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="rounded-md bg-black/25 px-1.5 py-1 text-center">
      <div className="text-[8.5px] font-semibold uppercase tracking-wider text-mist-500">{label}</div>
      <div className={"num text-[12.5px] font-bold " + (tone === "good" ? "text-lime-400" : tone === "bad" ? "text-rose-400" : "text-white")}>
        {value}
      </div>
    </div>
  );
}

function Row({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <li className="flex items-baseline justify-between gap-2 border-b border-white/5 pb-1" title={hint}>
      <span className="text-mist-400">{label}</span>
      <span className="num font-semibold text-mist-200">{value}</span>
    </li>
  );
}

function AvailabilityBlock({
  team, label, pressure, injuries,
}: {
  team: Team;
  label: { label: string; tone: string };
  pressure: number;
  injuries: ReturnType<typeof injuriesFor>;
}) {
  const out = injuries.filter((i) => i.status === "out" || i.status === "suspended");
  const doubts = injuries.filter((i) => i.status === "doubtful");
  // "No records" is not "no injuries". A club we never compiled is shown as
  // such rather than being handed a green tick it did not earn.
  const covered = hasInjuryCoverage(team.id);
  return (
    <div className="mb-2 rounded-md bg-white/[0.025] px-2 py-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-mist-200">{team.short}</span>
        {covered ? (
          <Tone tone={label.tone as "good" | "bad" | "warn"} size="xs">{label.label}</Tone>
        ) : (
          <Tone tone="neutral" size="xs">Not compiled</Tone>
        )}
      </div>
      <div className="mt-1.5">
        <Meter
          value={covered ? pressure : 0}
          tone={covered ? (pressure > 0.4 ? "rose" : pressure > 0.2 ? "amber" : "lime") : "violet"}
          height={4}
        />
      </div>
      <div className="mt-1 text-[10px] leading-snug text-mist-500">
        {!covered ? (
          <span className="text-amber-400/80">
            No team news compiled for this club — absence is unknown, not assumed zero
          </span>
        ) : out.length === 0 && doubts.length === 0 ? (
          <span className="text-lime-400/80">No flagged absences</span>
        ) : (
          <>
            {out.length > 0 && <span>{out.length} out: {out.slice(0, 3).map((i) => i.player).join(", ")}{out.length > 3 ? ` +${out.length - 3}` : ""}</span>}
            {out.length > 0 && doubts.length > 0 && <span> · </span>}
            {doubts.length > 0 && <span className="text-amber-400/80">{doubts.length} doubt{doubts.length > 1 ? "s" : ""}: {doubts.slice(0, 2).map((i) => i.player).join(", ")}</span>}
          </>
        )}
      </div>
    </div>
  );
}

function ProjMini({ name, top8 }: { name: string; top8: number }) {
  return (
    <div className="rounded-md bg-black/25 px-2 py-1.5">
      <div className="truncate text-[10px] font-semibold text-mist-400">{name}</div>
      <div className="num text-[12.5px] font-bold text-teal-400">{pct(top8, 0)}</div>
      <div className="text-[8.5px] uppercase tracking-wide text-mist-500">top-8 bye</div>
    </div>
  );
}

function SentimentChip({ team, value }: { team: string; value: number }) {
  const { tone, label } = sentimentTone(value);
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.03] px-1.5 py-0.5 text-[10px]">
      <span className="font-semibold text-mist-200">{team}</span>
      <Tone tone={tone} size="xs">{label}</Tone>
      <span className={"num " + (value > 0 ? "text-lime-400" : value < 0 ? "text-rose-400" : "text-mist-400")}>
        {value > 0 ? "+" : ""}{value.toFixed(2)}
      </span>
    </span>
  );
}

// ── Coverage spread ─────────────────────────────────────────────────────────

const RELATION_META: Record<
  CoverageRelation,
  { label: string; hint: string; tone: "good" | "info" | "neutral" | "warn"; dot: string }
> = {
  reinforcing: {
    label: "Also more likely",
    hint: "The pick raises this outcome. Genuinely correlated, so it is a real second angle — but you are still taking one position, not two.",
    tone: "good",
    dot: "bg-lime-400",
  },
  entailed: {
    label: "Already implied",
    hint: "If the pick lands this cannot have failed. Buying it separately is paying twice for one opinion.",
    tone: "info",
    dot: "bg-teal-400",
  },
  independent: {
    label: "Barely moved",
    hint: "The pick tells you almost nothing about this one. Treat it as a separate bet.",
    tone: "neutral",
    dot: "bg-mist-500",
  },
  conflicting: {
    label: "Needs the pick to fail",
    hint: "This outcome and the pick pull against each other. Listed so the contradiction is visible, not as a recommendation.",
    tone: "warn",
    dot: "bg-rose-400",
  },
};

function CoverageSpread({ spread, pick }: { spread: CoverageLeg[]; pick: MatchAnalysis["best"] }) {
  const [showAll, setShowAll] = useState(false);
  if (spread.length === 0) return null;

  const reinforcing = spread.filter((l) => l.relation === "reinforcing");
  const visible = showAll ? spread : spread.slice(0, 4);
  const hidden = spread.length - visible.length;

  return (
    <div className="border-t border-white/6 px-3.5 py-2.5">
      <div className="mb-1.5 flex flex-wrap items-center gap-2">
        <span className="label-xs text-teal-400">Coverage spread</span>
        <span className="text-[10.5px] text-mist-500">
          if <span className="font-semibold text-mist-300">{pick.short}</span> lands, what else follows
        </span>
        {reinforcing.length > 0 && (
          <span className="num rounded bg-white/5 px-1.5 py-0.5 text-[9.5px] text-mist-400">
            {reinforcing.length} raised
          </span>
        )}
      </div>

      <div className="grid gap-1 sm:grid-cols-2">
        {visible.map((leg) => {
          const meta = RELATION_META[leg.relation];
          return (
            <div
              key={leg.key}
              title={meta.hint}
              className="flex items-center gap-2 rounded-md border border-white/6 bg-white/[0.02] px-2 py-1"
            >
              <span className={"h-1.5 w-1.5 shrink-0 rounded-full " + meta.dot} />
              <span className="min-w-0 flex-1 truncate text-[11px] text-mist-200">{leg.short}</span>
              <span className="num shrink-0 text-[11px] font-bold text-white">
                {leg.implied ? "100%" : `${Math.round(leg.conditional * 100)}%`}
              </span>
              <span
                className={
                  "num w-[46px] shrink-0 text-right text-[9.5px] " +
                  (leg.relation === "reinforcing"
                    ? "text-lime-400"
                    : leg.relation === "conflicting"
                      ? "text-rose-400"
                      : "text-mist-500")
                }
                title={`unconditional ${(leg.unconditional * 100).toFixed(0)}%`}
              >
                {leg.lift >= 0 ? "+" : ""}
                {Math.round(leg.lift * 100)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[9.5px] text-mist-500">
        <span>
          <span className="num font-bold text-white">%</span> = probability given the pick
        </span>
        <span>
          <span className="num font-bold text-mist-300">lift</span> = points the pick adds
        </span>
        {hidden > 0 && (
          <button
            onClick={() => setShowAll(true)}
            className="font-semibold text-teal-400 underline decoration-teal-400/30 underline-offset-2 hover:decoration-teal-400"
          >
            +{hidden} more
          </button>
        )}
      </div>

      {reinforcing.length === 0 && (
        <p className="mt-1.5 text-[10px] leading-relaxed text-amber-400/80">
          Nothing here is meaningfully raised by this pick — treat it as a standalone bet.
        </p>
      )}
    </div>
  );
}
