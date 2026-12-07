import type { Team } from "@/data/ucl";

/** A tiny dependency-free goals-for/against chart, one group per matchday. */
export function MiniSeasonChart({
  team,
  results,
  accent,
}: {
  team: Team;
  results: { md: number; side: "home" | "away"; hg: number; ag: number }[];
  accent: string;
}) {
  const data = results
    .slice()
    .sort((a, b) => a.md - b.md)
    .map((r) => ({
      md: r.md,
      scored: r.side === "home" ? r.hg : r.ag,
      conceded: r.side === "home" ? r.ag : r.hg,
    }));

  const max = Math.max(4, ...data.map((d) => Math.max(d.scored, d.conceded)));
  const W = 320;
  const H = 96;
  const pad = 6;
  const gap = (W - pad * 2) / data.length;
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);

  const concededPoints = data
    .map((d, i) => `${pad + gap * i + gap / 2},${y(d.conceded)}`)
    .join(" ");

  return (
    <div className="mt-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[104px] w-full" role="img" aria-label={`${team.name} goals by matchday`}>
        {[1, 2, 3, 4].map((line) => (
          <line
            key={line}
            x1={pad} x2={W - pad} y1={y(line)} y2={y(line)}
            stroke="rgba(255,255,255,0.06)" strokeWidth="1"
          />
        ))}
        {data.map((d, i) => {
          const cx = pad + gap * i;
          const barW = Math.min(18, gap * 0.42);
          return (
            <g key={d.md}>
              <rect
                x={cx + gap / 2 - barW / 2}
                y={y(d.scored)}
                width={barW}
                height={Math.max(1, H - pad - y(d.scored))}
                rx={2}
                fill={accent}
                opacity={0.85}
              />
              <text
                x={cx + gap / 2}
                y={H - 1}
                textAnchor="middle"
                fontSize="7"
                fill="rgba(195,205,224,0.45)"
              >
                M{d.md}
              </text>
              <text
                x={cx + gap / 2}
                y={y(d.scored) - 2.5}
                textAnchor="middle"
                fontSize="7.5"
                fill="rgba(255,255,255,0.8)"
              >
                {d.scored}
              </text>
            </g>
          );
        })}
        <polyline points={concededPoints} fill="none" stroke="#ff5f7e" strokeWidth="1.4" strokeDasharray="3 2.5" opacity="0.85" />
        {data.map((d, i) => (
          <circle key={`c-${d.md}`} cx={pad + gap * i + gap / 2} cy={y(d.conceded)} r="1.8" fill="#ff5f7e" />
        ))}
      </svg>
    </div>
  );
}
