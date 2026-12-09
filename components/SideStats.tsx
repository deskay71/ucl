import Link from "next/link";
import { Tone } from "@/components/ui";
import {
  SIDE_META,
  sideMarketsFor,
  type MarketKey,
  type SideMarketView,
  type WalkForward,
  SIDE_BACKTESTS,
  MARKETS,
} from "@/lib/side-stats";

const VERDICT_TONE = {
  validated: "good",
  promising: "warn",
  "not-better-than-base-rate": "neutral",
} as const;

const VERDICT_LABEL = {
  validated: "Validated",
  promising: "Promising",
  "not-better-than-base-rate": "Not validated",
} as const;

function pct(v: number, digits = 0) {
  return `${(v * 100).toFixed(digits)}%`;
}

/** Exposed for the verification script and the API route. */
export function marketRows(homeId: string, awayId: string) {
  return sideMarketsFor(homeId, awayId);
}

function LineRow({ view }: { view: SideMarketView }) {
  if (!view.available) {
    return (
      <div className="rounded-md border border-white/8 bg-white/[0.02] px-2.5 py-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-mist-300">{view.label}</span>
          <Tone tone="neutral" size="xs">
            unavailable
          </Tone>
        </div>
        <p className="mt-1 text-[10.5px] leading-snug text-mist-500">{view.reason}</p>
      </div>
    );
  }

  const priced = view.verdict !== "not-better-than-base-rate";

  return (
    <div className="rounded-md border border-white/8 bg-white/[0.02] px-2.5 py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-white">{view.label}</span>
        <div className="flex items-center gap-1">
          <Tone tone={VERDICT_TONE[view.verdict]} size="xs">
            {VERDICT_LABEL[view.verdict]}
          </Tone>
        </div>
      </div>

      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className="num text-[17px] font-bold leading-none text-white">
          {view.expected!.total.toFixed(1)}
        </span>
        <span className="text-[10px] text-mist-400">
          expected {view.label.toLowerCase()} · {view.expected!.home.toFixed(1)} home / {view.expected!.away.toFixed(1)} away
        </span>
      </div>

      <div className="mt-1.5 flex flex-wrap gap-1">
        {view.lines!.map((l) => (
          <span
            key={l.line}
            className={
              "num rounded border px-1.5 py-[2px] text-[10px] " +
              (priced
                ? "border-white/10 bg-white/[0.03] text-mist-200"
                : "border-white/6 bg-transparent text-mist-500")
            }
            title={priced ? `Model probability the total beats ${l.line}` : "Statistic only — this market has not beaten a base rate out of sample, so no price is offered."}
          >
            {l.line}: {pct(l.over)}
          </span>
        ))}
      </div>

      {!priced ? (
        <p className="mt-1.5 text-[10px] leading-snug text-amber-400/80">
          Failed out-of-sample testing — shown as a statistic, not a price.
        </p>
      ) : null}
    </div>
  );
}

export function SideStatBoard({
  homeId,
  awayId,
  homeName,
  awayName,
  compact = false,
}: {
  homeId: string;
  awayId: string;
  homeName: string;
  awayName: string;
  compact?: boolean;
}) {
  const views = sideMarketsFor(homeId, awayId);
  return (
    <div>
      <div className={"flex flex-wrap items-center justify-between gap-2 " + (compact ? "mb-1.5" : "mb-2")}>
        {compact ? null : (
          <div className="label-xs">
            Side markets · {homeName} v {awayName}
          </div>
        )}
        <span className="text-[10px] text-mist-500">
          Source: {SIDE_META.source} · {SIDE_META.matches.toLocaleString()} matches
        </span>
      </div>
      <div className={compact ? "grid gap-1.5" : "grid gap-1.5 sm:grid-cols-3"}>
        {views.map((v) => (
          <LineRow key={v.market} view={v} />
        ))}
      </div>
      {compact ? null : (
        <p className="mt-1.5 text-[10px] leading-snug text-mist-500">
          Separate engine from the goals model. Over/under probabilities only — no correct-score or
          handicap derivations. Where a club has thin history the market reads &ldquo;unavailable&rdquo;
          rather than falling back to a league average.
        </p>
      )}
    </div>
  );
}

export function ValidationTable() {
  const keys: MarketKey[] = ["cards", "fouls", "corners"];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[11.5px]">
        <thead>
          <tr className="border-b border-white/10 text-left">
            <th className="py-1.5 pr-3 font-semibold text-mist-300">Market</th>
            <th className="py-1.5 pr-3 font-semibold text-mist-300">Verdict</th>
            <th className="py-1.5 pr-3 text-right font-semibold text-mist-300">Brier skill</th>
            <th className="py-1.5 pr-3 text-right font-semibold text-mist-300">Seasons won</th>
            <th className="py-1.5 pr-3 text-right font-semibold text-mist-300">Calibration</th>
            <th className="py-1.5 pr-3 text-right font-semibold text-mist-300">Bias</th>
            <th className="py-1.5 text-right font-semibold text-mist-300">Accuracy</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => {
            const b: WalkForward = SIDE_BACKTESTS[k];
            return (
              <tr key={k} className="border-b border-white/6">
                <td className="py-2 pr-3 font-semibold text-white">{MARKETS[k].label}</td>
                <td className="py-2 pr-3">
                  <Tone tone={VERDICT_TONE[b.verdict]} size="xs">
                    {VERDICT_LABEL[b.verdict]}
                  </Tone>
                </td>
                <td className={"num py-2 pr-3 text-right " + (b.summary.skill > 0 ? "text-lime-400" : "text-rose-400")}>
                  {(b.summary.skill * 100).toFixed(1)}%
                </td>
                <td className="num py-2 pr-3 text-right text-mist-200">
                  {b.seasonsWon}/{b.seasons.length}
                </td>
                <td className="num py-2 pr-3 text-right text-mist-200">
                  {(b.summary.calibrationGap * 100).toFixed(1)} pts
                </td>
                <td className="num py-2 pr-3 text-right text-mist-200">
                  {b.summary.bias > 0 ? "+" : ""}
                  {b.summary.bias.toFixed(1)}
                </td>
                <td className="num py-2 text-right text-mist-200">{(b.summary.accuracy * 100).toFixed(1)}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-[10.5px] leading-snug text-mist-500">
        Walk-forward across the eight most recent seasons, model refit before each one. Half-life and
        pooled-vs-home/away were chosen on an older inner window and never on the seasons shown here.
        &ldquo;Brier skill&rdquo; is improvement over a no-information baseline (the fitted league mean
        applied to every match); zero or below means the market carries no usable edge.
      </p>
    </div>
  );
}

export function ProvenancePanel() {
  const c = SIDE_META.coverage;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="inner-panel px-3.5 py-3">
        <div className="label-xs">Dataset</div>
        <ul className="mt-2 space-y-1.5 text-[11.5px] leading-snug text-mist-300">
          <li>
            <span className="text-white">{SIDE_META.matches.toLocaleString()}</span> matches ·{" "}
            {SIDE_META.seasons}
          </li>
          <li>
            <span className="text-white">{c.corners.toLocaleString()}</span> with corner counts ·{" "}
            <span className="text-white">{c.fouls.toLocaleString()}</span> fouls ·{" "}
            <span className="text-white">{c.cards.toLocaleString()}</span> cards
          </li>
          <li>
            Built from {SIDE_META.pulledFiles} source files · {SIDE_META.duplicatesDropped} duplicates
            dropped on (date, home, away, competition, season)
          </li>
          <li className="text-mist-400">{SIDE_META.licence}</li>
        </ul>
      </div>
      <div className="inner-panel px-3.5 py-3">
        <div className="label-xs">Why not SofaScore or Flashscore</div>
        <p className="mt-2 text-[11.5px] leading-snug text-mist-300">
          Neither publishes a supported API. SofaScore&rsquo;s own FAQ says it cannot share API access
          because its data is licensed from Opta and Stats Perform, and both sites&rsquo; terms
          prohibit automated collection. Building on undocumented endpoints would breach those terms
          and break without notice, so this dataset uses a publisher we are allowed to read:{" "}
          <a
            href={SIDE_META.sourceUrl}
            className="text-teal-400 underline decoration-teal-400/30 underline-offset-2"
            target="_blank"
            rel="noreferrer"
          >
            {SIDE_META.source}
          </a>
          , read through a public mirror.
        </p>
      </div>
    </div>
  );
}
