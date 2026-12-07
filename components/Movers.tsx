import Link from "next/link";
import { ANALYSES, LEAGUE } from "@/lib/model";
import { INJURIES, squadPressure } from "@/data/injuries";
import { sentimentFor } from "@/data/sentiment";
import { teamById } from "@/data/ucl";
import { Tone } from "./ui";

type Mover = {
  kind: "injury" | "return" | "sentiment" | "market";
  matchId: string;
  home: string;
  away: string;
  headline: string;
  delta: number;
  note: string;
  tags: string[];
};

/**
 * Build the pre-stake delta feed. Every entry is a real signal from the
 * injury or sentiment layer, mapped onto the fixture it affects.
 */
function buildMovers(): Mover[] {
  const out: Mover[] = [];

  for (const a of ANALYSES) {
    const { home, away, fixture } = a;

    for (const side of [home, away] as const) {
      const pressure = squadPressure(side.id);
      const keyInjuries = INJURIES.filter(
        (i) => i.teamId === side.id && (i.status === "out" || i.status === "suspended") && i.starter
      );
      if (pressure >= 0.2 && keyInjuries.length) {
        const biggest = [...keyInjuries].sort((x, y) => y.impact - x.impact)[0];
        // Deltas are expressed as movement in that club's own win probability,
        // so an availability loss is always negative for the club it hits.
        out.push({
          kind: "injury",
          matchId: fixture.id,
          home: home.short,
          away: away.short,
          headline: `${side.short} — ${keyInjuries.length} starter${keyInjuries.length > 1 ? "s" : ""} unavailable`,
          delta: -Math.max(0.4, Math.round(pressure * 100 * 0.1 * 10) / 10),
          note: `${biggest.player} (${biggest.issue.toLowerCase()}, ${biggest.eta.toLowerCase()}) is the headliner. Squad pressure modelled at ${Math.round(pressure * 100)}%.`,
          tags: keyInjuries.slice(0, 3).map((i) => i.player),
        });
      }

      const returning = INJURIES.filter(
        (i) => i.teamId === side.id && i.status === "returned" && i.starter
      );
      if (returning.length) {
        out.push({
          kind: "return",
          matchId: fixture.id,
          home: home.short,
          away: away.short,
          headline: `${side.short} — ${returning.length} starter${returning.length > 1 ? "s" : ""} back available`,
          delta: Math.min(3.4, Math.round(returning.length * 1.4 * 10) / 10),
          note: `${returning.map((i) => `${i.player} (${i.issue.toLowerCase()})`).join("; ")}.`,
          tags: returning.map((i) => i.player),
        });
      }

      const items = sentimentFor(side.id);
      const strongest = [...items].sort((x, y) => Math.abs(y.score * y.weight) - Math.abs(x.score * x.weight))[0];
      if (strongest && Math.abs(strongest.score) >= 0.5) {
        out.push({
          kind: "sentiment",
          matchId: fixture.id,
          home: home.short,
          away: away.short,
          headline: strongest.headline,
          delta: Math.round(strongest.score * 3 * 10) / 10,
          note: strongest.detail,
          tags: [side.short, strongest.source],
        });
      }
    }

    if (a.isTrap && a.trapReason) {
      // The trap is always the short-priced favourite, so the delta is expressed
      // as a markdown on that side rather than on whatever pick won the ranking.
      const fav = a.homeWin >= a.awayWin ? home : away;
      out.push({
        kind: "market",
        matchId: fixture.id,
        home: home.short,
        away: away.short,
        headline: `Trap flag — fade ${fav.short} in the straight-win market`,
        delta: -Math.max(1.5, Math.round(Math.abs(a.best.edge) * 10) / 10),
        note: a.trapReason,
        tags: [`Fade ${fav.code}`, a.best.short],
      });
    }
  }

  const ranked = out.sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));
  const top = ranked.slice(0, 8);
  // A feed that is only bearish misrepresents the week, so make sure at least
  // two positive signals survive the cut.
  const positives = ranked.filter((m) => m.delta > 0);
  const kept = top.filter((m) => m.delta > 0);
  for (const candidate of positives) {
    if (kept.length >= 2) break;
    if (kept.includes(candidate)) continue;
    // Drop the *least* informative negative (smallest magnitude), never a headline.
    let replaceIndex = -1;
    for (let idx = top.length - 1; idx >= 0; idx--) {
      if (top[idx].delta < 0) {
        if (replaceIndex === -1 || Math.abs(top[idx].delta) < Math.abs(top[replaceIndex].delta)) {
          replaceIndex = idx;
        }
      }
    }
    if (replaceIndex === -1) replaceIndex = top.length - 1;
    top[replaceIndex] = candidate;
    kept.push(candidate);
  }
  return top.sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));
}

export function Movers() {
  const movers = buildMovers();
  const injuries = movers.filter((m) => m.kind === "injury").length;
  const sentiment = movers.filter((m) => m.kind === "sentiment").length;
  const markets = movers.filter((m) => m.kind === "market").length;
  const returns = movers.filter((m) => m.kind === "return").length;

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/8 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-md bg-amber-400/15 text-amber-400">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8Z" strokeLinejoin="round" />
            </svg>
          </span>
          <h2 className="text-[14px] font-bold text-white">What changed before the deadline</h2>
        </div>
        <span className="text-[11px] text-mist-400">
          {movers.length} pre-stake signals · {injuries} absence{injuries === 1 ? "" : "s"} · {returns} return{returns === 1 ? "" : "s"} · {sentiment} sentiment · {markets} model flags
        </span>
        <Link href="/model#movers" className="ml-auto text-[11px] font-semibold text-teal-400 hover:underline">
          Delta methodology →
        </Link>
      </div>

      <div className="divide-y divide-white/6">
        {movers.map((m, i) => {
          const positive = m.delta > 0;
          return (
            <div key={`${m.matchId}-${i}`} className="flex flex-wrap items-start gap-x-3 gap-y-1.5 px-4 py-2.5 transition-colors hover:bg-white/[0.025]">
              <span className="mt-0.5 w-6 shrink-0">
                <Tone
                  tone={m.kind === "injury" ? "bad" : m.kind === "return" ? "good" : m.kind === "sentiment" ? "info" : "warn"}
                  size="xs"
                >
                  {m.kind === "injury" ? "INJ" : m.kind === "return" ? "RET" : m.kind === "sentiment" ? "SEN" : "MDL"}
                </Tone>
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="num text-[10.5px] font-semibold text-mist-400">
                    {m.home} <span className="text-mist-500">v</span> {m.away}
                  </span>
                  <span className="text-[12.5px] font-semibold text-mist-200">{m.headline}</span>
                  <span
                    className={
                      "num ml-auto rounded px-1.5 py-0.5 text-[10.5px] font-bold " +
                      (positive ? "bg-lime-400/12 text-lime-400" : "bg-rose-400/12 text-rose-400")
                    }
                  >
                    {positive ? "▲ +" : "▼ "}
                    {Math.abs(m.delta).toFixed(1)}%
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-mist-400">{m.note}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {m.tags.map((t) => (
                    <span key={t} className="rounded bg-white/5 px-1.5 py-0.5 text-[9.5px] font-medium text-mist-400">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-white/8 bg-white/[0.015] px-4 py-2 text-[10.5px] text-mist-500">
        Deltas show modelled probability movement for the named club, not a bookmaker line move. League baseline
        after MD5: {LEAGUE.goalsPerMatch} goals per game, {LEAGUE.bttsPct}% BTTS, {LEAGUE.cleanSheetPct}% clean sheets.
      </div>
    </section>
  );
}
