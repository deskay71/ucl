import Link from "next/link";
import { ALL_RESULTS, DATA_META } from "@/data/ucl";

export function DataNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={
        "flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-white/8 bg-white/[0.025] px-3 py-2 " +
        (compact ? "text-[11px]" : "text-[11.5px]")
      }
    >
      <span className="inline-flex items-center gap-1.5 font-semibold text-amber-400">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M12 9v4M12 17h.01" strokeLinecap="round" />
          <path d="M10.3 3.9 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinejoin="round" />
        </svg>
        Model-estimated prices
      </span>
      <span className="text-mist-400">
        Not live bookmaker quotes. Results, table and team news are real; odds, edges and probabilities are
        computed by this model.
      </span>
      <span className="ml-auto text-mist-500">
        MD1–6 verified {DATA_META.tableUpdated} · {ALL_RESULTS.length} results reconciled · compiled {DATA_META.datasetCompiled}
      </span>
    </div>
  );
}

export function SourcesLink() {
  return (
    <Link
      href="/model#methodology"
      className="text-[11px] font-semibold text-teal-400 underline decoration-teal-400/30 underline-offset-2 hover:decoration-teal-400"
    >
      How the model works →
    </Link>
  );
}
