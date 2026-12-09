import Link from "next/link";
import { DATA_META } from "@/data/ucl";

export function SiteFooter() {
  return (
    <footer className="border-t border-white/8 bg-ink-950/60">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="text-[15px] font-bold text-white">
              UCL<span className="text-lime-400">Edge</span>
            </div>
            <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-mist-400">
              A pre-match research terminal for the {DATA_META.season} UEFA Champions League league phase.
              Every probability on this site is computed from the 90 matchdays 1–5 results (plus the nine played matchday-6 fixtures where the page says so), published
              injury records and the pre-Matchday 6 sentiment feed.
            </p>
            <p className="mt-3 max-w-md text-[11.5px] leading-relaxed text-mist-500">
              Prices are model-estimated, not live bookmaker quotes, and no stake is ever recommended here.
              Football is high-variance: a 65% favourite loses roughly one time in three.
            </p>
          </div>
          <div>
            <div className="label-xs">Data</div>
            <ul className="mt-3 space-y-1.5 text-[12.5px] text-mist-300">
              <li>{DATA_META.sources[0]}</li>
              <li>{DATA_META.sources[1]}</li>
              <li>{DATA_META.sources[2]}</li>
              <li className="pt-1 text-mist-500">Table updated {DATA_META.tableUpdated}</li>
            </ul>
          </div>
          <div>
            <div className="label-xs">Sections</div>
            <ul className="mt-3 space-y-1.5 text-[12.5px] text-mist-300">
              <li><Link className="hover:text-white" href="/">Ranked card</Link></li>
              <li><Link className="hover:text-white" href="/standings">League table</Link></li>
              <li><Link className="hover:text-white" href="/injuries">Availability</Link></li>
              <li><Link className="hover:text-white" href="/sentiment">Sentiment</Link></li>
              <li><Link className="hover:text-white" href="/model">Methodology</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-2 border-t border-white/8 pt-5 text-[11px] text-mist-500 sm:flex-row sm:items-center sm:justify-between">
          <span>Built as an independent research project. Not affiliated with UEFA.</span>
          <span>UEFA Champions League is a trademark of UEFA. For research and entertainment only.</span>
        </div>
      </div>
    </footer>
  );
}
