import type { Metadata } from "next";
import Link from "next/link";
import { MD7, MD8, teamById, type Fixture } from "@/data/ucl";
import { SideStatBoard, ValidationTable, ProvenancePanel } from "@/components/SideStats";
import { SectionHeading, Tone } from "@/components/ui";
import { SIDE_META, SIDE_BACKTESTS, MARKETS, SIDE_FITS } from "@/lib/side-stats";

export const metadata: Metadata = {
  title: "Side markets · UCL Edge",
  description:
    "Corners, fouls and cards for the Champions League league phase, fitted from 20,000+ historical matches and validated walk-forward season by season.",
};

const NEXT = [...MD7, ...MD8];

export default function MarketsPage() {
  return (
    <div className="space-y-8">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Tone tone="info">Corners · Fouls · Cards</Tone>
          <Tone tone="neutral">{SIDE_META.matches.toLocaleString()} matches</Tone>
          <Tone tone="neutral">{SIDE_META.seasons}</Tone>
        </div>
        <h1 className="text-[26px] font-bold leading-tight text-white sm:text-[32px]">
          Side markets, and the evidence for each one
        </h1>
        <p className="max-w-3xl text-[13px] leading-relaxed text-mist-300">
          A separate engine from the goals model. Every market below was tested walk-forward across
          eight seasons, refit before each one, against a baseline that knows nothing about the clubs.
          One of the three clears the bar. The other two are shown with what they actually achieved.
          The goals model in{" "}
          <Link href="/model" className="text-teal-400 underline decoration-teal-400/30 underline-offset-2">
            Model
          </Link>{" "}
          is unchanged by any of this.
        </p>
      </header>

      <section>
        <SectionHeading title="Validation" sub="Walk-forward, refit each season, scored only on seasons the tuning never saw" />
        <ValidationTable />
      </section>

      <section>
        <SectionHeading title="What each market can and cannot do" sub="Read the verdict before the price" />
        <div className="grid gap-2 sm:grid-cols-3">
          {(["cards", "fouls", "corners"] as const).map((k) => {
            const b = SIDE_BACKTESTS[k];
            const f = SIDE_FITS[k];
            return (
              <div key={k} className="inner-panel px-3.5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-white">{MARKETS[k].label}</span>
                  <Tone
                    tone={b.verdict === "validated" ? "good" : b.verdict === "promising" ? "warn" : "neutral"}
                    size="xs"
                  >
                    {b.verdict === "validated" ? "validated" : b.verdict === "promising" ? "promising" : "not validated"}
                  </Tone>
                </div>
                <p className="mt-1.5 text-[11px] leading-snug text-mist-300">{b.verdictWhy}</p>
                <dl className="mt-2 grid grid-cols-2 gap-1.5 text-[10.5px] text-mist-400">
                  <div>
                    <dt className="label-xs">League mean</dt>
                    <dd className="num text-white">
                      {(f.homeMean + f.awayMean).toFixed(2)}
                    </dd>
                  </div>
                  <div>
                    <dt className="label-xs">Half-life</dt>
                    <dd className="num text-white">{b.halfLife} yr</dd>
                  </div>
                  <div>
                    <dt className="label-xs">Home/away split</dt>
                    <dd className="num text-white">{b.split ? "yes" : "pooled"}</dd>
                  </div>
                  <div>
                    <dt className="label-xs">Outer seasons</dt>
                    <dd className="num text-white">
                      {b.seasonsWon}/{b.seasons.length}
                    </dd>
                  </div>
                </dl>
                <div className="mt-2 flex flex-wrap gap-1">
                  {MARKETS[k].lines.map((l) => (
                    <span key={l} className="num rounded border border-white/10 px-1.5 py-[1px] text-[10px] text-mist-300">
                      {l}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <SectionHeading title="Next fixtures" sub="Expected counts and over/under probabilities where the market earned them" />
        <div className="grid gap-2 lg:grid-cols-2">
          {NEXT.slice(0, 8).map((f: Fixture) => {
            const h = teamById[f.home];
            const a = teamById[f.away];
            return (
              <div key={`${f.md}-${f.home}-${f.away}`} className="inner-panel px-3 py-2.5">
                <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-white">
                    {h?.short ?? f.home} <span className="text-mist-500">v</span> {a?.short ?? f.away}
                  </span>
                  <span className="text-mist-500">
                    MD{f.md} · {f.date}
                  </span>
                </div>
                <SideStatBoard
                  homeId={f.home}
                  awayId={f.away}
                  homeName={h?.short ?? f.home}
                  awayName={a?.short ?? f.away}
                  compact
                />
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <SectionHeading title="Where the numbers come from" sub="Source, licence and the decision not to use SofaScore" />
        <ProvenancePanel />
      </section>
    </div>
  );
}
