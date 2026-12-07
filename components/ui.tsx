import type { ReactNode } from "react";

export function Tone({
  tone,
  children,
  size = "sm",
}: {
  tone: "good" | "bad" | "warn" | "info" | "neutral" | "violet";
  children: ReactNode;
  size?: "xs" | "sm";
}) {
  const map = {
    good: "border-lime-400/30 bg-lime-400/10 text-lime-400",
    bad: "border-rose-400/30 bg-rose-400/10 text-rose-400",
    warn: "border-amber-400/30 bg-amber-400/10 text-amber-400",
    info: "border-teal-400/30 bg-teal-400/10 text-teal-400",
    violet: "border-violet-400/30 bg-violet-400/10 text-violet-400",
    neutral: "border-white/12 bg-white/5 text-mist-300",
  };
  return (
    <span
      className={
        "inline-flex items-center gap-1 rounded-md border font-bold uppercase tracking-wide " +
        (size === "xs" ? "px-1.5 py-[3px] text-[9px] " : "px-2 py-1 text-[10px] ") +
        map[tone]
      }
    >
      {children}
    </span>
  );
}

export function Stat({
  label,
  value,
  sub,
  accent,
  hint,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: "lime" | "teal" | "amber" | "rose" | "violet" | "plain";
  hint?: string;
}) {
  const colors: Record<string, string> = {
    lime: "text-lime-400",
    teal: "text-teal-400",
    amber: "text-amber-400",
    rose: "text-rose-400",
    violet: "text-violet-400",
    plain: "text-white",
  };
  return (
    <div className="inner-panel px-3.5 py-3">
      <div className="label-xs" title={hint}>{label}</div>
      <div className={"num mt-1.5 text-[22px] font-bold leading-none " + colors[accent ?? "plain"]}>
        {value}
      </div>
      {sub ? <div className="mt-1.5 text-[11px] leading-snug text-mist-400">{sub}</div> : null}
    </div>
  );
}

export function Meter({
  value,
  tone = "lime",
  height = 6,
  label,
}: {
  value: number;
  tone?: "lime" | "teal" | "amber" | "rose" | "violet";
  height?: number;
  label?: string;
}) {
  const map = {
    lime: "from-lime-500 to-lime-400",
    teal: "from-teal-400/70 to-teal-400",
    amber: "from-amber-400/70 to-amber-400",
    rose: "from-rose-400/70 to-rose-400",
    violet: "from-violet-400/70 to-violet-400",
  };
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className="w-full">
      {label ? <div className="mb-1 flex justify-between text-[10px] text-mist-400"><span>{label}</span><span className="num">{pct.toFixed(0)}%</span></div> : null}
      <div className="w-full overflow-hidden rounded-full bg-white/7" style={{ height }}>
        <div
          className={"bar-in h-full rounded-full bg-gradient-to-r " + map[tone]}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  sub,
  right,
}: {
  eyebrow?: string;
  title: ReactNode;
  sub?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow ? <div className="label-xs mb-1.5 text-teal-400">{eyebrow}</div> : null}
        <h2 className="text-[19px] font-bold leading-tight tracking-tight text-white sm:text-[21px]">
          {title}
        </h2>
        {sub ? <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mist-400">{sub}</p> : null}
      </div>
      {right}
    </div>
  );
}

export function Scoreline({ home, away }: { home: string; away: string }) {
  return (
    <span className="num text-[12px] text-mist-200">
      <span className="text-white">{home}</span>
      <span className="px-1 text-mist-500">–</span>
      <span className="text-white">{away}</span>
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="inner-panel px-4 py-8 text-center text-[12.5px] text-mist-400">{children}</div>;
}
