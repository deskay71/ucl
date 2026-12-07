import Link from "next/link";
import { BACKTEST } from "@/lib/backtest";
import { Tone } from "./ui";

/**
 * Compact "results vs predictions" strip.
 *
 * This is the one claim on the site that is graded rather than modelled: the
 * model's own picks on matchdays 3–5, priced with no knowledge of the matchday
 * they cover. Keeping it on the terminal means the hit rate sits next to the
 * picks it describes rather than on a page nobody opens.
 */
export function Scorecard() {
  const b = BACKTEST;
  const last = b.byMatchday[b.byMatchday.length - 1];

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/8 px-4 py-3">
        <h2 className="text-[13.5px] font-bold tracking-tight text-white">Results vs predictions</h2>
        <Tone tone={b.hitRate >= b.expectedHitRate - 0.05 ? "good" : "warn"} size="xs">
          {b.hits}/{b.graded} picks landed
        </Tone>
        <span className="text-[11px] text-mist-500">
          Matchdays {b.fromMd}–{b.toMd}, graded out-of-sample
        </span>
        <Link
          href="/results"
          className="ml-auto text-[11.5px] font-semibold text-teal-400 hover:text-teal-300"
        >
          Full scorecard & 90 results →
        </Link>
      </div>

      <div className="grid gap-px bg-white/6 sm:grid-cols-4">
        <div className="bg-ink-950/40 px-4 py-2.5">
          <div className="label-xs">Hit rate</div>
          <div className="num mt-1 text-[19px] font-bold leading-none text-lime-400">
            {(b.hitRate * 100).toFixed(1)}%
          </div>
        </div>
        <div className="bg-ink-950/40 px-4 py-2.5">
          <div className="label-xs">Model expected</div>
          <div className="num mt-1 text-[19px] font-bold leading-none text-teal-400">
            {(b.expectedHitRate * 100).toFixed(1)}%
          </div>
        </div>
        <div className="bg-ink-950/40 px-4 py-2.5">
          <div className="label-xs">Calibration</div>
          <div
            className={
              "num mt-1 text-[19px] font-bold leading-none " +
              (Math.abs(b.calibrationGap) <= 3 ? "text-lime-400" : "text-amber-400")
            }
          >
            {b.calibrationGap > 0 ? "+" : ""}
            {b.calibrationGap.toFixed(1)}
          </div>
        </div>
        <div className="bg-ink-950/40 px-4 py-2.5">
          <div className="label-xs">Last matchday</div>
          <div className="num mt-1 text-[19px] font-bold leading-none text-white">
            {last.hits}/{last.graded}
          </div>
        </div>
      </div>

      <div className="space-y-1.5 px-4 py-3">
        {b.picks.slice(-4).reverse().map((p) => (
          <div
            key={`${p.md}-${p.home}-${p.away}`}
            className="flex items-center gap-2 rounded-md bg-white/[0.025] px-2 py-1.5"
          >
            <span className="label-xs w-8">M{p.md}</span>
            <span className="w-[86px] shrink-0 truncate text-[11.5px] font-semibold text-mist-200">
              {p.homeCode} v {p.awayCode}
            </span>
            <span className="num w-9 shrink-0 text-[11.5px] text-mist-400">{p.score}</span>
            <span className="min-w-0 flex-1 truncate text-[11.5px] text-mist-400">{p.marketLabel}</span>
            <span className="num shrink-0 text-[11px] text-mist-500">{(p.probability * 100).toFixed(0)}%</span>
            <Tone tone={p.hit ? "good" : "bad"} size="xs">
              {p.hit ? "HIT" : "MISS"}
            </Tone>
          </div>
        ))}
      </div>

      <div className="border-t border-white/8 px-4 py-2 text-[10.5px] leading-relaxed text-mist-500">
        Each matchday was priced by a model refitted on only the results available before kick-off.
        Availability and sentiment are excluded here because those boards describe matchday 6. 54 picks is a
        small sample — this is a check that the probabilities are stated honestly, not a track record.
      </div>
    </section>
  );
}
