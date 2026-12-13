import type { Metadata } from "next";
import Link from "next/link";
import { SENTIMENT, CATEGORY_META, netSentiment, type SentimentCategory } from "@/data/sentiment";
import { teamById, TEAMS } from "@/data/ucl";
import { analysisForTeam, pct, TABLE } from "@/lib/model";
import { Crest } from "@/components/Crest";
import { Meter, SectionHeading, Tone } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sentiment feed · UCL Edge",
  description:
    "Published stories shaping the matchday-7 board across the Champions League league phase, scored and weighted.",
};

export default function SentimentPage() {
  const sorted = [...SENTIMENT].sort((a, b) => Math.abs(b.score * b.weight) - Math.abs(a.score * a.weight));

  const categories = Object.keys(CATEGORY_META) as SentimentCategory[];

  const ranked = TEAMS.map((t) => ({
    team: t,
    score: netSentiment(t.id),
    count: SENTIMENT.filter((s) => s.teamId === t.id).length,
  }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.score - a.score);

  const bullish = ranked.slice(0, 6);
  const bearish = ranked.slice(-6).reverse();

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow={`${SENTIMENT.length} scored stories · 4–7 Dec 2026`}
        title="Pre-stake sentiment feed"
        sub="Each story is a real, published headline about this season's league phase. The score is directional for the club (−1 to +1) and the weight reflects how much the model trusts it. Net sentiment drifts expected goals by up to 5% per fixture."
        right={
          <div className="flex flex-wrap gap-1.5">
            {categories.slice(0, 4).map((c) => (
              <Tone key={c} tone={CATEGORY_META[c].tone as "good" | "bad" | "warn" | "info"} size="xs">
                {CATEGORY_META[c].label}
              </Tone>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/8 px-4 py-2.5">
            <h2 className="text-[13px] font-bold text-white">Feed, ordered by signal strength</h2>
            <span className="ml-auto text-[10.5px] text-mist-500">|score × weight|</span>
          </div>
          <div className="divide-y divide-white/5">
            {sorted.map((s) => {
              const team = teamById[s.teamId];
              const meta = CATEGORY_META[s.category];
              const next = analysisForTeam(s.teamId);
              return (
                <article key={s.id} className="px-4 py-2.5 hover:bg-white/[0.02]">
                  <div className="flex flex-wrap items-center gap-2">
                    <Crest team={team} size={20} />
                    <Link href={`/teams/${s.teamId}`} className="text-[11px] font-bold text-mist-200 hover:text-white">
                      {team.short}
                    </Link>
                    <Tone tone={meta.tone as "good" | "bad" | "warn" | "info"} size="xs">{meta.label}</Tone>
                    <span className="ml-auto flex items-center gap-2">
                      <span className="text-[9.5px] text-mist-500">weight {s.weight.toFixed(2)}</span>
                      <span className={"num rounded px-1.5 py-0.5 text-[10.5px] font-bold " + (s.score > 0 ? "bg-lime-400/12 text-lime-400" : "bg-rose-400/12 text-rose-400")}>
                        {s.score > 0 ? "+" : ""}{s.score.toFixed(2)}
                      </span>
                    </span>
                  </div>
                  <h3 className="mt-1 text-[12.5px] font-semibold leading-snug text-white">{s.headline}</h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-mist-400">{s.detail}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[9.5px] text-mist-500">
                    <span>{s.source}</span>
                    <span>·</span>
                    <span>{s.published}</span>
                    {next && (
                      <>
                        <span>·</span>
                        <span>
                          MD{next.fixture.md}: {next.fixture.home === s.teamId ? `v ${next.away.short}` : `at ${next.home.short}`} —
                          {" "}{pct(next.fixture.home === s.teamId ? next.homeWin : next.awayWin)} model win
                        </span>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <section className="panel overflow-hidden">
            <div className="border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[13px] font-bold text-white">Most bullish</h2>
            </div>
            <div className="divide-y divide-white/5">
              {bullish.map((r) => (
                <div key={r.team.id} className="flex items-center gap-2 px-3 py-1.5">
                  <Crest team={r.team} size={17} />
                  <Link href={`/teams/${r.team.id}`} className="w-[76px] truncate text-[11px] font-semibold text-mist-200 hover:text-white">
                    {r.team.short}
                  </Link>
                  <div className="flex-1">
                    <Meter value={(r.score + 1) / 2} tone="lime" height={4} />
                  </div>
                  <span className="num w-9 text-right text-[10px] text-lime-400">+{r.score.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel overflow-hidden">
            <div className="border-b border-white/8 px-4 py-2.5">
              <h2 className="text-[13px] font-bold text-white">Most bearish</h2>
            </div>
            <div className="divide-y divide-white/5">
              {bearish.map((r) => (
                <div key={r.team.id} className="flex items-center gap-2 px-3 py-1.5">
                  <Crest team={r.team} size={17} />
                  <Link href={`/teams/${r.team.id}`} className="w-[76px] truncate text-[11px] font-semibold text-mist-200 hover:text-white">
                    {r.team.short}
                  </Link>
                  <div className="flex-1">
                    <Meter value={(r.score + 1) / 2} tone="rose" height={4} />
                  </div>
                  <span className="num w-9 text-right text-[10px] text-rose-400">{r.score.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel px-4 py-3">
            <h2 className="text-[13px] font-bold text-white">Scorecard by source type</h2>
            <div className="mt-2 space-y-1.5">
              {(["team-news", "form", "narrative", "schedule"] as SentimentCategory[]).map((c) => {
                const items = SENTIMENT.filter((s) => s.category === c);
                if (!items.length) return null;
                const avg = items.reduce((s, i) => s + i.score, 0) / items.length;
                return (
                  <div key={c} className="flex items-center gap-2 text-[10.5px]">
                    <span className="w-[70px] text-mist-400">{CATEGORY_META[c].label}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/8">
                      <div className="h-full bg-gradient-to-r from-teal-400 to-violet-400" style={{ width: `${((avg + 1) / 2) * 100}%` }} />
                    </div>
                    <span className={"num w-9 text-right " + (avg > 0 ? "text-lime-400" : "text-rose-400")}>
                      {avg > 0 ? "+" : ""}{avg.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-2.5 text-[10px] leading-relaxed text-mist-500">
              Sentiment is deliberately capped in influence: even a −0.8 weighted score only shifts a club&apos;s
              expected goals by about 4%. It is a tie-breaker, not a driver.
            </p>
          </section>

          <section className="panel px-4 py-3">
            <h2 className="text-[13px] font-bold text-white">Clubs with no signal</h2>
            <p className="mt-1 text-[10.5px] leading-relaxed text-mist-400">
              {TEAMS.length - ranked.length} clubs have no material story in the current window — their sentiment
              drift is exactly zero rather than assumed positive.
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {TEAMS.filter((t) => !ranked.find((r) => r.team.id === t.id)).map((t) => (
                <Link key={t.id} href={`/teams/${t.id}`} className="rounded bg-white/5 px-1.5 py-0.5 text-[9.5px] text-mist-400 hover:text-white">
                  {t.short}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
