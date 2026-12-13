import type { Metadata } from "next";
import Link from "next/link";
import {
  DAY_ONE,
  DAY_TWO,
  GRADED,
  LIVE_TABLE,
  MOVERS,
  NIGHT,
  PLAYED,
  REPRICED,
  TONIGHT,
  TONIGHT_CARD,
  TRENDS,
} from "@/lib/matchday";
import { MARKET_STUDY } from "@/lib/backtest";
import { LEAGUE, pct } from "@/lib/model";
import { formatUtcDate } from "@/lib/fixtures";
import { Crest } from "@/components/Crest";
import { Meter, SectionHeading, Stat, Tone } from "@/components/ui";
import { squadPressure } from "@/data/injuries";
import { ALL_RESULTS } from "@/data/ucl";

export const metadata: Metadata = {
  title: "Matchday 6 review · all 18 fixtures graded · UCL Edge",
  description:
    "Matchday 6 is half played. Every night-one result graded against the model's published pick, the refit folded into the ratings, tonight's nine fixtures re-priced, and a market study covering 30 settled markets.",
};

const fmt =
  (format: "percent" | "perMatch") =>
  (v: number) =>
    format === "percent" ? `${(v * 100).toFixed(0)}%` : v.toFixed(2);

export default function LivePage() {
  const avgConfidence =
    TONIGHT_CARD.reduce((s, a) => s + a.confidence, 0) / (TONIGHT_CARD.length || 1);
  const bestPick = TONIGHT_CARD[0];
  const biggestMove = MOVERS[0];
  const vulnerable = REPRICED.filter((r) => r.before.homeWin > 0.5 && r.after.homeWin < r.before.homeWin);
  const coverage = MARKET_STUDY.filter((m) => m.group !== "result").sort(
    (a, b) => a.offered - b.offered || Math.abs(a.gap) - Math.abs(b.gap)
  );
  const reliable = [...MARKET_STUDY]
    .filter((m) => m.offered >= 40)
    .sort((a, b) => Math.abs(a.gap) - Math.abs(b.gap))
    .slice(0, 6);

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow={`Matchday 6 · complete · ${formatUtcDate(DAY_ONE)} and ${formatUtcDate(DAY_TWO)}`}
        title="Matchday 6, graded as it happened"
        sub="Both nights are in. Each fixture is graded against the pick the site published before kick-off — priced off matchdays 1–5 only, so no result leaks into its own grade — then the ratings are refitted on the night-one scores to show how much the board moved before night two. Prices remain model estimates, not live bookmaker quotes."
        right={
          <div className="flex flex-wrap gap-1.5">
            <Tone tone="bad" size="xs">
              {PLAYED.length} played
            </Tone>
            <Tone tone="neutral" size="xs">
              {TONIGHT.length} tonight
            </Tone>
          </div>
        }
      />

      {/* ── Night-one summary ── */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat
          label="Night one, model picks"
          value={`${NIGHT.hits}/${NIGHT.graded}`}
          accent={NIGHT.hitRate >= NIGHT.expectedHitRate ? "lime" : "amber"}
          sub={`${(NIGHT.hitRate * 100).toFixed(0)}% landed vs ${(NIGHT.expectedHitRate * 100).toFixed(0)}% expected`}
        />
        <Stat
          label="Calibration"
          value={`${NIGHT.calibration > 0 ? "+" : ""}${NIGHT.calibration.toFixed(1)}`}
          accent={Math.abs(NIGHT.calibration) <= 2 ? "lime" : "amber"}
          sub="Hits minus the model's own probabilities. Within ±2 on nine picks is noise."
        />
        <Stat
          label="Upsets"
          value={`${NIGHT.upsets}/${PLAYED.length}`}
          accent="rose"
          sub={`${NIGHT.upsetsCovered} of them still landed the headline pick`}
          hint="An upset here means the model's favourite did not win. A pick can still land if it was a goals or BTTS market."
        />
        <Stat
          label="Goals on the night"
          value={String(NIGHT.goals)}
          accent="teal"
          sub={`${(NIGHT.goals / PLAYED.length).toFixed(2)} per match vs ${LEAGUE.goalsPerMatch.toFixed(2)} season`}
        />
      </div>

      {/* ── Graded night one ── */}
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/8 px-4 py-2.5">
          <h2 className="text-[13.5px] font-bold text-white">Night one, graded</h2>
          <Tone tone="neutral" size="xs">
            {GRADED.length} fixtures
          </Tone>
          <span className="ml-auto text-[10.5px] text-mist-500">
            pick vs result · coverage leg shown for context
          </span>
        </div>
        <div className="hidden gap-2 border-b border-white/6 px-4 py-1.5 text-[9px] font-bold uppercase tracking-wider text-mist-500 sm:flex">
          <span className="flex-1">Fixture</span>
          <span className="w-10 text-center">Score</span>
          <span className="w-[150px]">Model pick</span>
          <span className="w-10 text-right">Prob</span>
          <span className="w-12 text-right">Result</span>
          <span className="w-[140px]">Coverage leg</span>
          <span className="w-10 text-right">Held</span>
        </div>
        <div className="divide-y divide-white/5">
          {GRADED.map((g) => (
            <div key={g.fixture.id} className="flex flex-wrap items-center gap-2 px-4 py-1.5 sm:flex-nowrap">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <Crest team={g.home} size={15} />
                <Link
                  href={`/teams/${g.home.id}`}
                  className="truncate text-[11.5px] font-semibold text-mist-200 hover:text-white"
                >
                  {g.home.short}
                </Link>
                <span className="text-[9px] text-mist-600">v</span>
                <Link
                  href={`/teams/${g.away.id}`}
                  className="truncate text-[11.5px] font-semibold text-mist-200 hover:text-white"
                >
                  {g.away.short}
                </Link>
                <Crest team={g.away} size={15} />
                {g.upset && (
                  <Tone tone="bad" size="xs">
                    upset
                  </Tone>
                )}
              </div>
              <span className="num w-10 text-center text-[11.5px] font-bold text-white">
                {g.hg}–{g.ag}
              </span>
              <span className="w-[150px] truncate text-[11px] text-mist-300">{g.pick.short}</span>
              <span className="num w-10 text-right text-[11px] text-mist-400">{pct(g.pick.probability)}</span>
              <span className="w-12 text-right">
                <Tone tone={g.hit ? "good" : "bad"} size="xs">
                  {g.hit ? "HIT" : "MISS"}
                </Tone>
              </span>
              <span className="w-[140px] truncate text-[11px] text-mist-400">{g.cover.short}</span>
              <span className="w-10 text-right">
                <Tone tone={g.coverHit ? "good" : "neutral"} size="xs">
                  {g.coverHit ? "yes" : "no"}
                </Tone>
              </span>
            </div>
          ))}
        </div>
        <div className="border-t border-white/8 px-4 py-2 text-[10.5px] leading-relaxed text-mist-500">
          Graded against the board the site published before kick-off, priced off MD1–5 only. The coverage leg is
          the likeliest non-overlapping market on the same match — the pick a reader can hold <em>instead</em> when
          they think the headline edge is too aggressive.
        </div>
      </div>

      {/* ── What changed ── */}
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="panel overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/8 px-4 py-2.5">
            <h2 className="text-[13.5px] font-bold text-white">Refit: biggest rating moves</h2>
            <Tone tone="neutral" size="xs">{MOVERS.length} clubs</Tone>
          </div>
          <div className="divide-y divide-white/5">
            {MOVERS.length === 0 && (
              <div className="px-4 py-4 text-[11.5px] text-mist-400">No material rating movement.</div>
            )}
            {MOVERS.map((m) => (
              <div key={m.team.id} className="flex items-center gap-2 px-4 py-1.5 text-[11.5px]">
                <Crest team={m.team} size={16} />
                <span className="min-w-0 flex-1 truncate font-semibold text-mist-200">{m.team.short}</span>
                <span className="num text-[10px] text-mist-500">{Math.round(m.before)}</span>
                <span className="text-[9px] text-mist-600">→</span>
                <span className="num text-[10px] text-mist-300">{Math.round(m.after)}</span>
                <span
                  className={
                    "num w-14 text-right font-bold " + (m.delta > 0 ? "text-lime-400" : "text-rose-400")
                  }
                >
                  {m.delta > 0 ? "+" : ""}
                  {m.delta.toFixed(1)}
                </span>
                <span className="w-16 text-right text-[9.5px] text-mist-500">
                  {m.tonight ? "plays tonight" : "done"}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-white/8 px-4 py-2 text-[10.5px] leading-relaxed text-mist-500">
            Elo after folding in the nine night-one results, against the rating the site showed before the
            matchday.{" "}
            <span className="text-mist-300">
              Every one of these 18 clubs played last night, so none of them appears in tonight&apos;s fixtures —
              a club plays once per matchday. The refit therefore moves tonight&apos;s prices only slightly; its
              real effect lands on matchday 7, where these ratings are used again.
            </span>
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="flex items-center gap-2 border-b border-white/8 px-4 py-2.5">
            <h2 className="text-[13.5px] font-bold text-white">The trend read-across</h2>
            <span className="ml-auto text-[10px] text-mist-500">night one vs season</span>
          </div>
          <div className="divide-y divide-white/5">
            {TRENDS.map((t) => {
              const f = fmt(t.format);
              const up = t.nightOne >= t.baseline;
              return (
                <div key={t.label} className="px-4 py-2">
                  <div className="flex items-center gap-2 text-[11.5px]">
                    <span className="min-w-0 flex-1 font-semibold text-mist-200">{t.label}</span>
                    <span className={"num font-bold " + (up ? "text-lime-400" : "text-rose-400")}>
                      {f(t.nightOne)}
                    </span>
                    <span className="text-[9px] text-mist-600">vs</span>
                    <span className="num text-mist-400">{f(t.baseline)}</span>
                  </div>
                  <div className="mt-1">
                    <Meter
                      value={
                        t.format === "percent"
                          ? Math.min(1, t.nightOne)
                          : Math.min(1, t.nightOne / 6)
                      }
                      tone={up ? "lime" : "rose"}
                      height={3}
                    />
                  </div>
                  <div className="mt-1 text-[10px] leading-snug text-mist-500">{t.note}</div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-white/8 px-4 py-2 text-[10.5px] leading-relaxed text-mist-500">
            Nine matches cannot establish a trend. These are descriptive: they show what moved, and the notes say
            plainly whether that movement is distinguishable from noise.
          </div>
        </div>
      </div>

      {/* ── Night two, re-priced off the refitted model ── */}
      <SectionHeading
        eyebrow={`${formatUtcDate(DAY_TWO)} · ${TONIGHT.length} fixtures`}
        title="Night two, priced off the refitted model"
        sub="A historical record of the second night's board: ratings, attack and defence recomputed on matchdays 1–5 plus the nine night-one results. The live board has since moved on to matchday 7, which prices off all 108 completed results."
        right={
          <div className="flex flex-wrap gap-1.5">
            <Tone tone="neutral" size="xs">
              avg conf {avgConfidence.toFixed(0)}%
            </Tone>
            {bestPick && (
              <Tone tone="good" size="xs">
                top edge {bestPick.best.edge > 0 ? "+" : ""}
                {bestPick.best.edge.toFixed(1)}%
              </Tone>
            )}
          </div>
        }
      />

      <div className="panel overflow-hidden">
        <div className="hidden gap-2 border-b border-white/6 px-4 py-1.5 text-[9px] font-bold uppercase tracking-wider text-mist-500 sm:flex">
          <span className="flex-1">Fixture</span>
          <span className="w-24 text-center">1X2</span>
          <span className="w-16 text-right">xG</span>
          <span className="w-[130px]">Model pick</span>
          <span className="w-10 text-right">Prob</span>
          <span className="w-11 text-right">Edge</span>
          <span className="w-16 text-right">Avail.</span>
        </div>
        <div className="divide-y divide-white/5">
          {TONIGHT_CARD.map((a) => {
            const before = REPRICED.find((r) => r.fixture.id === a.fixture.id)?.before;
            const shift = before ? a.homeWin - before.homeWin : 0;
            return (
              <div key={a.fixture.id} className="flex flex-wrap items-center gap-2 px-4 py-2 sm:flex-nowrap">
                <div className="flex min-w-0 flex-1 items-center gap-1.5">
                  <Crest team={a.home} size={16} />
                  <span className="truncate text-[11.5px] font-semibold text-mist-200">{a.home.short}</span>
                  <span className="text-[9px] text-mist-600">v</span>
                  <span className="truncate text-[11.5px] font-semibold text-mist-200">{a.away.short}</span>
                  <Crest team={a.away} size={16} />
                  <span className="num ml-1 hidden text-[9px] text-mist-500 sm:inline">
                    {a.fixture.kickoffUtc} UTC
                  </span>
                </div>
                <span className="num w-24 text-center text-[10.5px]">
                  <span className={a.homeWin >= a.awayWin ? "font-bold text-lime-400" : "text-mist-400"}>
                    {pct(a.homeWin)}
                  </span>
                  <span className="text-mist-600"> / </span>
                  <span className="text-mist-400">{pct(a.draw)}</span>
                  <span className="text-mist-600"> / </span>
                  <span className={a.awayWin > a.homeWin ? "font-bold text-rose-400" : "text-mist-400"}>
                    {pct(a.awayWin)}
                  </span>
                  {Math.abs(shift) >= 0.005 && (
                    <span
                      className={
                        "num ml-1 text-[8.5px] " + (shift > 0 ? "text-lime-400/80" : "text-rose-400/80")
                      }
                      title="Home-win probability, refitted model vs pre-matchday board"
                    >
                      {shift > 0 ? "▲" : "▼"}
                      {Math.abs(shift * 100).toFixed(1)}
                    </span>
                  )}
                </span>
                <span className="num w-16 text-right text-[10px] text-mist-500">
                  {a.xg.home.toFixed(2)}–{a.xg.away.toFixed(2)}
                </span>
                <span className="w-[130px] truncate text-[11px] text-mist-300">{a.best.short}</span>
                <span className="num w-10 text-right text-[11px] text-mist-300">{pct(a.best.probability)}</span>
                <span
                  className={
                    "num w-11 text-right text-[11px] font-bold " +
                    (a.best.edge > 0 ? "text-lime-400" : "text-mist-500")
                  }
                >
                  {a.best.edge > 0 ? "+" : ""}
                  {a.best.edge.toFixed(1)}
                </span>
                <span className="w-16 text-right text-[9.5px]">
                  <span
                    className={
                      "num " +
                      (squadPressure(a.fixture.home, a.fixture.date) > 0.3
                        ? "text-rose-400"
                        : "text-lime-400/80")
                    }
                  >
                    {Math.round(squadPressure(a.fixture.home, a.fixture.date) * 100)}%
                  </span>
                  <span className="text-mist-600"> / </span>
                  <span className="num text-mist-400">
                    {Math.round(squadPressure(a.fixture.away, a.fixture.date) * 100)}%
                  </span>
                </span>
              </div>
            );
          })}
        </div>
        <div className="border-t border-white/8 px-4 py-2 text-[10.5px] leading-relaxed text-mist-500">
          The small ▲/▼ beside the 1X2 row is the movement in the home-win probability caused by the night-one
          refit. Availability is squad pressure per side at kick-off (own / opponent); the xG column is the pair of
          Poisson means behind the grid.
        </div>
      </div>

      <div className="panel px-4 py-3">
        <div className="label-xs mb-1.5 text-teal-400">Why tonight&apos;s prices barely moved</div>
        <p className="text-[11.5px] leading-relaxed text-mist-400">
          Each club plays once per matchday, so the 18 clubs that played last night are <em>not</em> in
          tonight&apos;s nine fixtures. The refit updates their ratings — Bayern fell 41 Elo points, Slavia rose the
          same — but those numbers only re-enter the model when those clubs next play, on matchday 7. Tonight&apos;s
          card is genuinely a fresh set of 18 clubs priced off MD1–5 ratings, with the night-one results affecting it
          only through the league scoring environment (the goals average) rather than through individual ratings.
          Saying otherwise would be dressing up a rounding difference as an insight.
        </p>
      </div>

      {vulnerable.length > 0 && (
        <div className="panel px-4 py-3">
          <div className="label-xs mb-1.5 text-amber-400">Favourites the refit has dented</div>
          <div className="flex flex-wrap gap-2">
            {vulnerable.slice(0, 6).map((r) => (
              <span
                key={r.fixture.id}
                className="rounded-md border border-amber-400/25 bg-amber-400/8 px-2 py-1 text-[11px] text-amber-300"
              >
                {r.after.home.short} {pct(r.before.homeWin)} → {pct(r.after.homeWin)}
              </span>
            ))}
          </div>
          <p className="mt-2 text-[10.5px] leading-relaxed text-mist-500">
            Home favourites that were priced above 50% before the matchday and have been trimmed by last night&apos;s
            results. This is the mechanism behind an upset like Bayern&apos;s: a rating that had not yet absorbed how
            badly the squad is depleted.
          </p>
        </div>
      )}

      {/* ── Market study ── */}
      <SectionHeading
        eyebrow="Beyond 1X2 and goals"
        title="Thirty markets, graded on the same 54 matches"
        sub="Everything the scoreline grid can settle, priced by the same walk-forward model and checked against the real score. The gap column is hit rate minus mean probability: a market that lands as often as it claims is honestly priced. These are settled markets only — no corners, throws or cards, because the repo holds no per-match data for them and an unvalidated number is worse than none."
      />

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/8 px-4 py-2.5">
          <h2 className="text-[13.5px] font-bold text-white">Best-calibrated markets</h2>
          <Tone tone="neutral" size="xs">
            offered in 40+ of 54 fixtures
          </Tone>
        </div>
        <div className="divide-y divide-white/5">
          {reliable.map((m) => (
            <div key={m.key} className="flex items-center gap-2 px-4 py-2">
              <span className="label-xs w-16">{m.group}</span>
              <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold text-mist-200">{m.label}</span>
              <span className="num text-[10.5px] text-mist-500">
                {m.hits}/{m.offered}
              </span>
              <span className="num w-12 text-right text-[11px] text-mist-300">{pct(m.hitRate)}</span>
              <span className="text-[9px] text-mist-600">vs</span>
              <span className="num w-12 text-right text-[11px] text-mist-400">{pct(m.meanProbability)}</span>
              <span
                className={
                  "num w-14 text-right text-[11px] font-bold " +
                  (Math.abs(m.gap) <= 3 ? "text-lime-400" : Math.abs(m.gap) <= 6 ? "text-amber-400" : "text-rose-400")
                }
              >
                {m.gap > 0 ? "+" : ""}
                {m.gap.toFixed(1)}
              </span>
              <span className="num w-12 text-right text-[10.5px] text-mist-500">{m.meanFairOdds.toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-white/8 px-4 py-2 text-[10.5px] leading-relaxed text-mist-500">
          Fair odds is the modelled price with no margin. A market whose gap is inside ±3 points is priced about
          right for a 54-match sample; anything wider is flagged, not hidden. The full 30-market table is below.
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-white/8 px-4 py-2.5">
          <h2 className="text-[13.5px] font-bold text-white">Full market study</h2>
          <Tone tone="neutral" size="xs">{MARKET_STUDY.length} markets</Tone>
          <span className="ml-auto hidden text-[10px] text-mist-500 sm:inline">group · hits · hit rate vs modelled</span>
        </div>
        <div className="max-h-[520px] divide-y divide-white/5 overflow-y-auto">
          {MARKET_STUDY.map((m) => (
            <div key={m.key} className="flex items-center gap-2 px-4 py-1.5">
              <span className="label-xs w-16 shrink-0">{m.group}</span>
              <span className="min-w-0 flex-1 truncate text-[11.5px] text-mist-200">{m.label}</span>
              <span className="num w-12 text-right text-[10.5px] text-mist-500">
                {m.hits}/{m.offered}
              </span>
              <span className="num w-11 text-right text-[11px] text-mist-300">{pct(m.hitRate)}</span>
              <span className="num w-11 text-right text-[10.5px] text-mist-500">{pct(m.meanProbability)}</span>
              <span
                className={
                  "num w-14 text-right text-[11px] font-bold " +
                  (Math.abs(m.gap) <= 3 ? "text-lime-400" : Math.abs(m.gap) <= 6 ? "text-amber-400" : "text-rose-400")
                }
              >
                {m.gap > 0 ? "+" : ""}
                {m.gap.toFixed(1)}
              </span>
            </div>
          ))}
        </div>
        <div className="border-t border-white/8 px-4 py-2 text-[10.5px] leading-relaxed text-mist-500">
          Markets that were not offered in a fixture (a probability under 1% or over 99%) are excluded from that
          fixture, which is why the denominators vary. A positive gap means the market landed more often than the
          model claimed — the model is too pessimistic there, not necessarily that the price is beatable.
        </div>
      </div>

      {/* ── Live table ── */}
      <SectionHeading
        eyebrow={`After ${ALL_RESULTS.length} results`}
        title="The table, as it stands"
        sub="Matchday 6 night one folded in. The other nine fixtures are still to be played, so this is a genuine in-progress table — clubs have played different numbers of games."
      />
      <div className="panel overflow-hidden">
        <div className="max-h-[420px] divide-y divide-white/5 overflow-y-auto">
          {LIVE_TABLE.map((r, i) => (
            <div key={r.team.id} className="flex items-center gap-2 px-4 py-1.5">
              <span className="num w-6 text-[10px] text-mist-500">{i + 1}</span>
              <Crest team={r.team} size={16} />
              <Link
                href={`/teams/${r.team.id}`}
                className="min-w-0 flex-1 truncate text-[11.5px] font-semibold text-mist-200 hover:text-white"
              >
                {r.team.short}
              </Link>
              <span className="num w-8 text-right text-[10.5px] text-mist-500">{r.played}</span>
              <span className="num w-10 text-right text-[10.5px] text-mist-400">
                {r.won}-{r.drawn}-{r.lost}
              </span>
              <span className="num w-12 text-right text-[10.5px] text-mist-400">
                {r.gf}:{r.ga}
              </span>
              <span className="num w-8 text-right text-[10.5px] text-mist-400">
                {r.gd > 0 ? "+" : ""}
                {r.gd}
              </span>
              <span className="num w-8 text-right text-[11.5px] font-bold text-white">{r.points}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link href="/" className="text-[11.5px] font-semibold text-teal-400 hover:underline">
          ← Terminal
        </Link>
        <Link href="/results" className="text-[11.5px] font-semibold text-teal-400 hover:underline">
          Full results & backtest
        </Link>
        <Link href="/model" className="text-[11.5px] font-semibold text-teal-400 hover:underline">
          Methodology
        </Link>
        <span className="ml-auto text-[10.5px] text-mist-500">
          Night-one scores cross-checked against two published scoreboards · availability read at each kick-off
        </span>
      </div>
    </div>
  );
}
