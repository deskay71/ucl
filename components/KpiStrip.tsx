import { ANALYSES, UPCOMING_ANALYSES, CARD_EDGE, LEAGUE, PROJECTIONS, TABLE } from "@/lib/model";
import { INJURIES } from "@/data/injuries";
import { SENTIMENT } from "@/data/sentiment";
import { Tone } from "./ui";

export function KpiStrip() {
  const elite = UPCOMING_ANALYSES.filter((a) => a.confidence >= 60).length;
  // Averaged over every remaining fixture, so the strip describes the whole
  // forward calendar rather than the immediate card alone.
  const positiveEdge = UPCOMING_ANALYSES.filter((a) => a.best.edge > 0).length;
  const avgEdge =
    UPCOMING_ANALYSES.reduce((s, a) => s + a.best.edge, 0) / UPCOMING_ANALYSES.length;
  const avgConfidence =
    UPCOMING_ANALYSES.reduce((s, a) => s + a.confidence, 0) / UPCOMING_ANALYSES.length;

  // Matches the hero copy on the terminal: the headline number is the size of
  // the compiled injury dataset, and the footer breaks it down.
  const records = INJURIES.length;
  const flagged = INJURIES.filter((i) => i.status !== "returned").length;
  const doubts = INJURIES.filter((i) => i.status === "doubtful").length;
  const teamsAffected = new Set(
    INJURIES.filter((i) => i.status !== "returned").map((i) => i.teamId)
  ).size;

  const negative = SENTIMENT.filter((s) => s.score < -0.2).length;
  const positive = SENTIMENT.filter((s) => s.score > 0.2).length;

  const byeRace = [...PROJECTIONS].filter((p) => p.top8 > 0.25).length;

  return (
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
      <Kpi
        label="Analysed fixtures"
        value={String(UPCOMING_ANALYSES.length)}
        accent="plain"
        footer={<span>{elite} rated high conviction or better, MD6–8</span>}
      />
      <Kpi
        label="Model avg. confidence"
        value={`${avgConfidence.toFixed(1)}%`}
        accent="lime"
        footer={
          <span className="flex items-center gap-1.5">
            <Tone tone={avgEdge >= 0 ? "good" : "bad"} size="xs">
              {avgEdge > 0 ? "+" : ""}{avgEdge.toFixed(1)}% EV
            </Tone>
            <span>avg edge</span>
          </span>
        }
      />
      <Kpi
        label="Injury list"
        value={String(records)}
        accent="rose"
        footer={<span>{flagged} live · {doubts} doubts · {teamsAffected}/36 clubs</span>}
      />
      <Kpi
        label="Sentiment signals"
        value={String(SENTIMENT.length)}
        accent="violet"
        footer={<span><span className="text-rose-400">{negative} bearish</span> · <span className="text-lime-400">{positive} bullish</span></span>}
      />
      <Kpi
        label="Top-8 bye in play"
        value={String(byeRace)}
        accent="teal"
        footer={<span>{LEAGUE.goalsPerMatch} goals/match · {LEAGUE.bttsPct}% BTTS</span>}
      />
    </div>
  );
}

function Kpi({
  label,
  value,
  accent,
  footer,
}: {
  label: string;
  value: string;
  accent: "lime" | "teal" | "rose" | "violet" | "plain";
  footer: React.ReactNode;
}) {
  const colors: Record<string, string> = {
    lime: "text-lime-400",
    teal: "text-teal-400",
    rose: "text-rose-400",
    violet: "text-violet-400",
    plain: "text-white",
  };
  return (
    <div className="panel px-3.5 py-3">
      <div className="label-xs">{label}</div>
      <div className={"num mt-2 text-[26px] font-bold leading-none " + colors[accent]}>{value}</div>
      <div className="mt-2 text-[11px] leading-snug text-mist-400">{footer}</div>
    </div>
  );
}
