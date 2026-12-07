import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  SEASON_SIMULATION,
  TABLE,
  tableById,
  ELO,
  attackRate,
  defenceRate,
} from "@/lib/model";
import { simulateTournament, nameOf } from "@/lib/knockout";
import { KO_ROUNDS, ordinal, phaseStatus, trophyPath } from "@/lib/calendar";
import { TEAMS, teamById } from "@/data/ucl";
import { Crest } from "@/components/Crest";
import { Meter, SectionHeading, Stat, Tone } from "@/components/ui";

const SIM = simulateTournament(SEASON_SIMULATION.tables);

export function generateStaticParams() {
  return TEAMS.map((t) => ({ id: t.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const team = teamById[id];
  if (!team) return { title: "Club not found · UCL Edge" };
  const reach = SIM.reach[id];
  return {
    title: `${team.name} — road to the final · UCL Edge`,
    description: `Simulated knockout route for ${team.name}: probability of reaching the playoff, round of 16, quarter-finals, semi-finals and the final, plus their chance of winning the 2026/27 Champions League.`,
  };
}

function pct(v: number, digits = 0) {
  return `${(v * 100).toFixed(digits)}%`;
}

export default async function ClubPathPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const team = teamById[id];
  if (!team) notFound();

  const reach = SIM.reach[id];
  const row = tableById[id];
  const rank = TABLE.findIndex((r) => r.team.id === id) + 1;
  const status = phaseStatus(id);
  const path = trophyPath(id, SIM);
  const ranking = [...TABLE]
    .map((r) => ({ id: r.team.id, champion: SIM.reach[r.team.id].champion }))
    .sort((a, b) => b.champion - a.champion);
  const championRank = ranking.findIndex((r) => r.id === id) + 1;

  const modalFinal = SIM.topFinals.find((f) => f.home === id || f.away === id);

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow={`${ordinal(rank)} in the league phase · ${row.points} pts · ${row.gd > 0 ? "+" : ""}${row.gd}`}
        title={
          <span className="flex items-center gap-3">
            <Crest team={team} size={34} />
            {team.name}
          </span>
        }
        sub={`Seeded ${ordinal(rank)} after matchday 5. Every probability below comes from ${SIM.runs.toLocaleString()} simulated tournaments, each of which finishes the league phase and then plays out the real 2027 bracket.`}
        right={
          <div className="flex gap-1.5">
            <Tone tone={status.tone} size="xs">{status.label}</Tone>
            <Tone tone="neutral" size="xs">Elo {Math.round(ELO[id])}</Tone>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Stat
          label="Win the Champions League"
          value={reach.champion > 0 ? pct(reach.champion, 1) : "—"}
          accent="lime"
          sub={`${ordinal(championRank)} of 36 clubs by simulated chance`}
        />
        <Stat label="Reach the final" value={pct(reach.final, 1)} accent="teal" sub="5 June 2027, neutral venue" />
        <Stat label="Reach the semi-finals" value={pct(reach.semi, 1)} accent="amber" sub="Two legs, no seeding" />
        <Stat label="Reach the last 16" value={pct(reach.r16, 1)} accent="violet" sub={`Chance of needing the playoff: ${pct(reach.playoff)}`} />
      </div>

      {/* ── Route ladder ── */}
      <div className="panel overflow-hidden">
        <div className="border-b border-white/8 px-4 py-2.5">
          <h2 className="text-[13.5px] font-bold text-white">Most likely route</h2>
          <p className="mt-0.5 text-[11px] text-mist-500">
            Each bar is the probability of <em>reaching</em> that round, so the ladder narrows as the rounds
            get later.
          </p>
        </div>
        <div className="divide-y divide-white/6">
          {path.map((step) => (
            <div key={step.round.key} className="grid gap-2 px-4 py-2.5 sm:grid-cols-[150px_minmax(0,1fr)_70px]">
              <div>
                <div className="text-[12px] font-bold text-white">{step.round.short}</div>
                <div className="num mt-0.5 text-[10px] text-mist-500">{step.round.legDates}</div>
              </div>
              <div>
                <Meter
                  value={step.probability}
                  tone={step.probability > 0.6 ? "lime" : step.probability > 0.25 ? "teal" : "amber"}
                  height={5}
                />
                <div className="mt-1 text-[10.5px] leading-snug text-mist-500">{step.note}</div>
              </div>
              <div className="num text-right text-[13px] font-bold text-mist-200">
                {step.probability > 0 ? pct(step.probability, 1) : "—"}
              </div>
            </div>
          ))}
        </div>
        {modalFinal ? (
          <div className="border-t border-white/8 px-4 py-2.5 text-[11px] leading-relaxed text-mist-400">
            <span className="font-semibold text-mist-200">Most simulated final involving {team.short}:</span>{" "}
            {nameOf(modalFinal.home)} v {nameOf(modalFinal.away)} — {pct(modalFinal.share, 1)} of all
            tournaments. That is a statement about the bracket, not a prediction of the draw.
          </div>
        ) : null}
      </div>

      {/* ── Two-column detail ── */}
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="panel overflow-hidden">
          <div className="border-b border-white/8 px-4 py-2.5">
            <h2 className="text-[13px] font-bold text-white">Where the rating comes from</h2>
          </div>
          <div className="space-y-2 px-4 py-3">
            {[
              { label: "Elo rating", value: Math.round(ELO[id]), note: "Seeded from the 2026 UEFA coefficient, updated across 90 matches" },
              { label: "Attack rate", value: `×${attackRate(id).toFixed(2)}`, note: "Goals per game against the league mean, shrunk 72% toward 1.00" },
              { label: "Defence rate", value: `×${defenceRate(id).toFixed(2)}`, note: "Goals conceded per game against the league mean, shrunk 72%" },
              { label: "League position", value: ordinal(rank), note: `${row.points} points from ${row.played} matches` },
              { label: "Goal difference", value: `${row.gd > 0 ? "+" : ""}${row.gd}`, note: `${row.gf} scored, ${row.ga} conceded` },
            ].map((m) => (
              <div key={m.label} className="flex items-start gap-2 border-b border-white/5 pb-2 last:border-0 last:pb-0">
                <span className="w-28 shrink-0 text-[11px] font-semibold text-mist-300">{m.label}</span>
                <span className="num w-14 shrink-0 text-[12px] font-bold text-white">{m.value}</span>
                <span className="text-[10.5px] leading-snug text-mist-500">{m.note}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="border-b border-white/8 px-4 py-2.5">
            <h2 className="text-[13px] font-bold text-white">The draw mechanics</h2>
          </div>
          <div className="divide-y divide-white/6">
            {KO_ROUNDS.map((r) => (
              <div key={r.key} className="px-4 py-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[11.5px] font-semibold text-mist-200">{r.name}</span>
                  <span className="num text-[10px] text-mist-500">{r.legDates}</span>
                </div>
                <div className="mt-0.5 text-[10.5px] leading-snug text-mist-500">{r.drawNote}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="panel px-4 py-3 text-[11px] leading-relaxed text-mist-500">
        Availability and sentiment for this club are the matchday-6 snapshot, held constant through the
        bracket. Squads will change before February.{" "}
        <Link href="/knockout" className="font-semibold text-teal-400 hover:underline">
          All 36 routes →
        </Link>{" "}
        <Link href={`/teams/${id}`} className="ml-2 font-semibold text-teal-400 hover:underline">
          Club page →
        </Link>
      </div>
    </div>
  );
}
