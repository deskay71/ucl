import type { Metadata } from "next";
import Link from "next/link";
import { ALL_RESULTS, RESULTS_BY_MD, teamById, crest, type Result } from "@/data/ucl";
import { BACKTEST } from "@/lib/backtest";
import { Crest } from "@/components/Crest";
import { SectionHeading, Stat, Tone } from "@/components/ui";

export const metadata: Metadata = {
  title: "Results & model scorecard · UCL Edge",
  description:
    "All 99 completed 2026/27 Champions League league-phase matches — matchdays 1–5 plus matchday 6 night one — plus a walk-forward backtest grading the model's own picks on matchdays 3–5.",
};

const MD_DATES: Record<number, string> = {
  1: "8–9 Sep 2026",
  2: "15–16 Sep 2026",
  3: "29–30 Sep 2026",
  4: "3–4 Nov 2026",
  5: "24–25 Nov 2026",
  6: "8 Dec 2026 · night one",
};

function dayLabel(iso: string) {
  // Same timezone-free formatting used on the fixture cards.
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [y, m, d] = iso.split("-").map(Number);
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]} ${d} ${MONTHS[m - 1]}`;
}

function ResultRow({ r }: { r: Result }) {
  const home = teamById[r.home];
  const away = teamById[r.away];
  const tone = r.hg > r.ag ? "good" : r.hg === r.ag ? "neutral" : "bad";
  return (
    <div className="flex items-center gap-2 rounded-md border border-white/8 bg-white/[0.02] px-2.5 py-1.5">
      <Link href={`/teams/${home.id}`} className="flex min-w-0 flex-1 items-center gap-1.5 hover:text-white">
        <Crest team={home} size={16} />
        <span className="truncate text-[12px] font-semibold text-mist-200">{home.short}</span>
      </Link>
      <span className="num shrink-0 rounded bg-white/6 px-1.5 py-0.5 text-[11.5px] font-bold text-white">
        {r.hg}–{r.ag}
      </span>
      <Link href={`/teams/${away.id}`} className="flex min-w-0 flex-1 items-center justify-end gap-1.5 hover:text-white">
        <span className="truncate text-[12px] font-semibold text-mist-200">{away.short}</span>
        <Crest team={away} size={16} />
      </Link>
      <span className="w-8 shrink-0 text-right">
        <Tone tone={tone} size="xs">
          {r.hg > r.ag ? "H" : r.hg === r.ag ? "D" : "A"}
        </Tone>
      </span>
    </div>
  );
}

export default function ResultsPage() {
  const b = BACKTEST;
  const nightOne = RESULTS_BY_MD[6] ?? [];
  // Every matchday contributes the same 18 fixtures, so the evidence available
  // before MD(n) is (n − 1) × 18 results.
  const priorCount = ALL_RESULTS.filter((r) => r.md < b.fromMd).length;

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="Matchdays 1–5 · 90 results · matchday 6 in progress"
        title="Results & model scorecard"
        sub="Every completed league-phase match, plus an honest out-of-sample test: each matchday was re-priced by a model fitted only on the results available before it kicked off, then graded against what actually happened."
        right={
          <div className="flex gap-1.5">
            <Tone tone={b.hitRate >= b.expectedHitRate - 0.05 ? "good" : "warn"} size="xs">
              {(b.hitRate * 100).toFixed(0)}% hit rate
            </Tone>
            <Tone tone="neutral" size="xs">{b.graded} graded picks</Tone>
          </div>
        }
      />

      {nightOne.length > 0 && (
        <Link
          href="/live"
          className="panel flex flex-wrap items-center gap-2 px-4 py-2.5 transition-colors hover:border-teal-400/30"
        >
          <Tone tone="bad" size="xs">live</Tone>
          <span className="text-[12px] font-semibold text-mist-200">
            Matchday 6 is half played — {nightOne.length} of 18 fixtures are in
          </span>
          <span className="text-[11px] text-mist-400">
            Night one graded against the model, ratings refitted, tonight&apos;s nine re-priced →
          </span>
        </Link>
      )}

      {/* ── Backtest summary ── */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat
          label="Walk-forward hit rate"
          value={`${(b.hitRate * 100).toFixed(1)}%`}
          accent="lime"
          sub={`${b.hits} of ${b.graded} picks landed across MD${b.fromMd}–${b.toMd}`}
        />
        <Stat
          label="Expected by the model"
          value={`${(b.expectedHitRate * 100).toFixed(1)}%`}
          accent="teal"
          sub={
            <>
              {b.hits} actual vs {b.expectedHits.toFixed(1)} expected
            </>
          }
          hint="The sum of the model's own probabilities for the picks it made. A hit rate close to this means the probabilities were honestly stated."
        />
        <Stat
          label="Calibration gap"
          value={`${b.calibrationGap > 0 ? "+" : ""}${b.calibrationGap.toFixed(1)}`}
          accent={Math.abs(b.calibrationGap) <= 3 ? "lime" : "amber"}
          sub="Actual minus expected wins. Within ±3 on 54 picks is noise."
        />
        <Stat
          label="Return on 1u stakes"
          value={`${b.roi > 0 ? "+" : ""}${(b.roi * 100).toFixed(1)}%`}
          accent={b.roi > 0 ? "lime" : "rose"}
          sub="Flat 1-unit stake on every pick, at the modelled price"
          hint="These are the model's own estimated prices, not real bookmaker quotes. This figure measures internal consistency, not profit."
        />
      </div>

      <div className="panel p-4">
        <p className="text-[12px] leading-relaxed text-mist-400">
          <span className="font-bold text-mist-200">How this test works.</span> For MD{b.fromMd} the model
          is refitted from scratch on the {priorCount} results of MD1–{b.fromMd - 1}: Elo ratings, attack and
          defence multipliers and the league scoring environment all start over with no knowledge of the
          matchday being priced. It then picks, using the same rule as the
          live card — the highest-edge eligible market. Availability and sentiment are deliberately switched
          off here, because the injury and headline boards describe matchday 6 and would leak the future into
          the past. <span className="text-mist-300">54 graded picks is a small sample; treat this as a
          sanity check, not a track record.</span>
        </p>
      </div>

      {/* ── Per-matchday and per-market splits ── */}
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="panel overflow-hidden">
          <div className="border-b border-white/8 px-4 py-2.5">
            <h2 className="text-[13px] font-bold text-white">By matchday</h2>
          </div>
          <div className="divide-y divide-white/6">
            {b.byMatchday.map((d) => (
              <div key={d.md} className="flex items-center gap-3 px-4 py-2">
                <span className="label-xs w-10">MD{d.md}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
                  <div
                    className="h-full rounded-full bg-lime-400/70"
                    style={{ width: `${(d.hitRate * 100).toFixed(1)}%` }}
                  />
                </div>
                <span className="num w-14 text-right text-[12px] text-mist-200">
                  {d.hits}/{d.graded}
                </span>
                <span className="num w-11 text-right text-[12px] font-bold text-lime-400">
                  {(d.hitRate * 100).toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-white/8 px-4 py-2 text-[11px] text-mist-500">
            MD{b.fromMd} was priced off {b.fromMd - 1} matchdays of evidence, MD{b.toMd} off {b.toMd - 1}.
            The spread across three matchdays — 16/18 then 11/18 then 7/18 — is larger than any real
            difference between the model at those points, and is the clearest argument that 54 picks
            cannot separate a good model from a lucky one.
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="border-b border-white/8 px-4 py-2.5">
            <h2 className="text-[13px] font-bold text-white">By market</h2>
          </div>
          <div className="divide-y divide-white/6">
            {b.byMarket.map((m) => (
              <div key={m.key} className="flex items-center gap-3 px-4 py-2">
                <span className="min-w-0 flex-1 truncate text-[12px] text-mist-200">{m.label}</span>
                <span className="num w-10 text-right text-[11px] text-mist-500">
                  {(m.expectedHitRate * 100).toFixed(0)}% exp
                </span>
                <span className="num w-14 text-right text-[12px] text-mist-300">
                  {m.hits}/{m.graded}
                </span>
                <Tone tone={m.hitRate >= m.expectedHitRate ? "good" : "warn"} size="xs">
                  {(m.hitRate * 100).toFixed(0)}%
                </Tone>
              </div>
            ))}
          </div>
          <div className="border-t border-white/8 px-4 py-2 text-[11px] text-mist-500">
            Small counts per market — a single 3/8 row is not evidence about home wins.
          </div>
        </div>
      </div>

      {/* ── Graded picks ── */}
      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/8 px-4 py-2.5">
          <h2 className="text-[13px] font-bold text-white">Graded picks, match by match</h2>
          <Link href="/model" className="text-[11px] font-semibold text-teal-400 hover:text-teal-300">
            Model methodology →
          </Link>
        </div>
        <div className="hidden gap-2 border-b border-white/6 px-4 py-1.5 text-[9.5px] font-bold uppercase tracking-wider text-mist-500 sm:flex">
          <span className="w-10">MD</span>
          <span className="w-20">Fixture</span>
          <span className="w-12 text-center">Score</span>
          <span className="flex-1">Model pick</span>
          <span className="w-14 text-right">Prob</span>
          <span className="w-12 text-right">Odds</span>
          <span className="w-14 text-right">Edge</span>
          <span className="w-12 text-right">Result</span>
        </div>
        <div className="max-h-[520px] divide-y divide-white/5 overflow-y-auto">
          {b.picks.map((p) => (
            <div key={`${p.md}-${p.home}-${p.away}`} className="flex flex-wrap items-center gap-2 px-4 py-1.5 sm:flex-nowrap">
              <span className="label-xs w-10">M{p.md}</span>
              <span className="w-20 truncate text-[11.5px] font-semibold text-mist-200">
                {p.homeCode} v {p.awayCode}
              </span>
              <span className="num w-12 text-center text-[11.5px] text-mist-300">{p.score}</span>
              <span className="min-w-0 flex-1 truncate text-[11.5px] text-mist-300">{p.marketLabel}</span>
              <span className="num w-14 text-right text-[11.5px] text-mist-300">
                {(p.probability * 100).toFixed(0)}%
              </span>
              <span className="num w-12 text-right text-[11.5px] text-mist-400">{p.marketOdds.toFixed(2)}</span>
              <span
                className={
                  "num w-14 text-right text-[11.5px] " + (p.edge > 0 ? "text-lime-400" : "text-mist-500")
                }
              >
                {p.edge > 0 ? "+" : ""}
                {(p.edge * 100).toFixed(1)}%
              </span>
              <span className="w-12 text-right">
                <Tone tone={p.hit ? "good" : "bad"} size="xs">
                  {p.hit ? "HIT" : "MISS"}
                </Tone>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Full results by matchday ── */}
      <SectionHeading
        eyebrow={`All ${ALL_RESULTS.length} results`}
        title="Matchday by matchday"
        sub="Scores as played. Home side first. Matchday 6 shows the nine fixtures already played; the other nine have not kicked off."
      />
      <div className="grid gap-3 lg:grid-cols-2">
        {Object.entries(RESULTS_BY_MD).map(([md, results]) => (
          <div key={md} className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/8 px-3.5 py-2">
              <h3 className="text-[12.5px] font-bold text-white">Matchday {md}</h3>
              <span className="num text-[10.5px] text-mist-500">
                {MD_DATES[Number(md)]} · {results.length} matches
              </span>
            </div>
            <div className="space-y-1 p-2">
              {results.map((r) => (
                <ResultRow key={`${r.home}-${r.away}-${r.date}`} r={r} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="panel px-4 py-3 text-[11.5px] leading-relaxed text-mist-500">
        Scores are the official UEFA results, reconciled line-by-line so every club's record matches the
        published table. Run <code className="rounded bg-white/8 px-1 py-0.5 text-mist-300">npm run verify</code>{" "}
        to reproduce the {ALL_RESULTS.length}-match reconciliation.
      </div>
    </div>
  );
}
