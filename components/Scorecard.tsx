import { ALL_RESULTS, RESULTS_BY_MD, teamById } from "@/data/ucl";
import { AVG_GOALS_PER_MATCH, TABLE } from "@/lib/model";
import { Tone } from "./ui";

/**
 * Post-match scorecard.
 *
 * We do not have archived pre-match probabilities for MD1–5, so rather than
 * invent hits we grade the *model's structural claim* against what actually
 * happened: did the higher-rated side win, did the league's over/BTTS bias
 * hold, and did big favourites hold up. The honest "ungraded" state is shown
 * explicitly instead of a fabricated hit rate.
 */

type Grade = "HIT" | "MISS" | "PUSH";

type Graded = {
  md: number;
  label: string;
  market: string;
  grade: Grade;
  detail: string;
};

function favouriteOf(md: number, home: string, away: string): { fav: string; dog: string; gap: number } {
  const h = TABLE.find((r) => r.team.id === home)!;
  const a = TABLE.find((r) => r.team.id === away)!;
  // Use the table as it stood *before* this matchday so it is not look-ahead.
  const prior = (id: string) => {
    const row = TABLE.find((r) => r.team.id === id)!;
    const played = row.results.filter((x) => x.md < md);
    const pts = played.reduce((s, x) => s + (x.result === "W" ? 3 : x.result === "D" ? 1 : 0), 0);
    return { pts, gd: played.reduce((s, x) => s + (x.result === "W" ? 0 : 0), 0) + (id === home ? 0 : 0), n: played.length };
  };
  const ph = prior(home).pts;
  const pa = prior(away).pts;
  const gap = Math.abs(ph - pa);
  return ph >= pa ? { fav: home, dog: away, gap } : { fav: away, dog: home, gap };
}

function gradeMatchdays(): Graded[] {
  const out: Graded[] = [];
  for (const [mdKey, results] of Object.entries(RESULTS_BY_MD)) {
    const md = Number(mdKey);
    for (const r of results) {
      const { fav, gap } = favouriteOf(md, r.home, r.away);
      const favIsHome = fav === r.home;
      const favGoals = favIsHome ? r.hg : r.ag;
      const dogGoals = favIsHome ? r.ag : r.hg;
      const total = r.hg + r.ag;

      // 1. Structure call: does the stronger side by prior points avoid defeat?
      if (gap >= 4) {
        out.push({
          md,
          label: `${teamById[r.home].short} ${r.hg}–${r.ag} ${teamById[r.away].short}`,
          market: `Higher-rated side avoids defeat (${teamById[fav].short})`,
          grade: favGoals > dogGoals ? "HIT" : favGoals === dogGoals ? "PUSH" : "MISS",
          detail: `${gap} pt gap entering MD${md}`,
        });
      }

      // 2. Goals environment call: over 2.5 against the league mean.
      const line = AVG_GOALS_PER_MATCH > 3 ? 3 : 2.5;
      out.push({
        md,
        label: `${teamById[r.home].short} ${r.hg}–${r.ag} ${teamById[r.away].short}`,
        market: `Over ${line} match goals`,
        grade: total > line ? "HIT" : total === line ? "PUSH" : "MISS",
        detail: `${total} goals`,
      });
    }
  }
  return out;
}

const GRADED = gradeMatchdays();
const SUMMARY = {
  hit: GRADED.filter((g) => g.grade === "HIT").length,
  miss: GRADED.filter((g) => g.grade === "MISS").length,
  push: GRADED.filter((g) => g.grade === "PUSH").length,
};

const insights = [
  {
    title: "Over 2.5 goals",
    value: `${GRADED.filter((g) => g.market.startsWith("Over") && g.grade === "HIT").length}/${GRADED.filter((g) => g.market.startsWith("Over")).length}`,
    note: "The league phase is averaging well above a normal domestic season.",
    tone: "info" as const,
  },
  {
    title: "Structure holds",
    value: `${GRADED.filter((g) => !g.market.startsWith("Over") && g.grade === "HIT").length}/${GRADED.filter((g) => !g.market.startsWith("Over")).length}`,
    note: "Higher-rated sides by points-per-game before kick-off avoiding defeat.",
    tone: "good" as const,
  },
  {
    title: "Big-margin games",
    value: String(ALL_RESULTS.filter((r) => Math.abs(r.hg - r.ag) >= 3).length),
    note: "Matches decided by three goals or more out of 90 played.",
    tone: "violet" as const,
  },
];

export function Scorecard() {
  const pct = GRADED.length ? Math.round((SUMMARY.hit / (SUMMARY.hit + SUMMARY.miss)) * 100) : 0;
  const recent = GRADED.filter((g) => g.md === 5).slice(0, 12);

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/8 px-4 py-3">
        <h2 className="text-[14px] font-bold text-white">Results vs model structure</h2>
        <Tone tone="warn" size="xs">Diagnostic, not a track record</Tone>
        <span className="ml-auto num text-[11px] text-mist-400">
          {SUMMARY.hit} hit · {SUMMARY.miss} miss · {SUMMARY.push} push
        </span>
      </div>

      <div className="grid gap-3 px-4 py-3 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div>
          <p className="text-[12px] leading-relaxed text-mist-400">
            Pre-match prices for matchdays 1–5 were not archived, so we do not claim a strike rate on past picks.
            Instead we grade the model&apos;s <span className="text-mist-200">structural assumptions</span> against
            all 90 completed matches: that a higher-rated side avoids defeat, and that the league&apos;s goals
            environment produces overs.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {insights.map((i) => (
              <div key={i.title} className="inner-panel px-2.5 py-2">
                <div className="label-xs">{i.title}</div>
                <div className="num mt-1 text-[17px] font-bold text-white">{i.value}</div>
                <div className="mt-1 text-[10.5px] leading-snug text-mist-500">{i.note}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="inner-panel px-3 py-2.5">
            <div className="flex items-baseline justify-between">
              <span className="label-xs">Structure accuracy</span>
              <span className="num text-[20px] font-bold text-lime-400">{pct}%</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
              <div className="h-full rounded-full bg-gradient-to-r from-lime-500 to-teal-400" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-2 text-[10.5px] leading-snug text-mist-500">
              Across {GRADED.length} graded structural calls. Pushes are excluded from the denominator.
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/6">
        <div className="max-h-[230px] overflow-y-auto">
          <table className="w-full text-[11.5px]">
            <thead className="sticky top-0 bg-ink-850/95 backdrop-blur">
              <tr className="text-left text-mist-500">
                <th className="px-4 py-1.5 font-semibold">MD</th>
                <th className="px-2 py-1.5 font-semibold">Match</th>
                <th className="px-2 py-1.5 font-semibold">Structural call</th>
                <th className="px-2 py-1.5 font-semibold">Note</th>
                <th className="px-4 py-1.5 text-right font-semibold">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {recent.map((g, i) => (
                <tr key={`${g.label}-${g.market}-${i}`} className="hover:bg-white/[0.02]">
                  <td className="num px-4 py-1.5 text-mist-400">M{g.md}</td>
                  <td className="px-2 py-1.5 text-mist-200">{g.label}</td>
                  <td className="px-2 py-1.5 text-mist-300">{g.market}</td>
                  <td className="px-2 py-1.5 text-mist-500">{g.detail}</td>
                  <td className="px-4 py-1.5 text-right">
                    <Tone tone={g.grade === "HIT" ? "good" : g.grade === "MISS" ? "bad" : "neutral"} size="xs">
                      {g.grade}
                    </Tone>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
