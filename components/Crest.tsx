import type { Team } from "@/data/ucl";
import { crest } from "@/data/ucl";

export function Crest({
  team,
  size = 28,
  ring,
}: {
  team: Team;
  size?: number;
  ring?: boolean;
}) {
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 25%, ${team.primary}55, #0b0f18 72%)`,
        boxShadow: ring ? `0 0 0 1.5px ${team.primary}88, 0 0 12px ${team.primary}33` : `0 0 0 1px rgba(255,255,255,0.08)`,
      }}
      title={team.name}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={crest(team)}
        alt={team.name}
        width={size}
        height={size}
        loading="lazy"
        className="h-[78%] w-[78%] object-contain"
        style={{ filter: "drop-shadow(0 1px 2px rgba(0,0,0,0.55))" }}
      />
    </span>
  );
}

export function CrestPair({
  home,
  away,
  size = 30,
}: {
  home: Team;
  away: Team;
  size?: number;
}) {
  return (
    <span className="flex items-center">
      <Crest team={home} size={size} ring />
      <span className="-ml-2">
        <Crest team={away} size={size} />
      </span>
    </span>
  );
}
