"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV = [
  { href: "/", label: "Terminal" },
  { href: "/standings", label: "Table" },
  { href: "/live", label: "MD6 review" },
  { href: "/markets", label: "Side markets" },
  { href: "/results", label: "Results" },
  { href: "/knockout", label: "Road to final" },
  { href: "/teams", label: "Teams" },
  { href: "/injuries", label: "Injuries" },
  { href: "/sentiment", label: "Sentiment" },
  { href: "/model", label: "Model" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-ink-950/85 backdrop-blur-xl">
      <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center gap-4">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-lime-400/25 to-teal-400/15 ring-1 ring-lime-400/30">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-lime-400">
                <path d="M3 17V9m4 8V5m4 12v-6m4 6V8m4 9v-4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </span>
            <span className="leading-none">
              <span className="block text-[15px] font-bold tracking-tight text-white">
                UCL<span className="text-lime-400">Edge</span>
              </span>
              <span className="mt-0.5 block text-[9px] font-semibold tracking-[0.16em] text-mist-400">
                2026/27 · LEAGUE PHASE
              </span>
            </span>
          </Link>

          <nav className="ml-4 hidden items-center gap-0.5 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={
                  "rounded-md px-2.5 py-1.5 text-[12.5px] font-semibold transition-colors " +
                  (isActive(item.href)
                    ? "bg-white/8 text-white"
                    : "text-mist-400 hover:bg-white/5 hover:text-mist-200")
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-rose-400/25 bg-rose-400/10 px-2.5 py-1 text-[10px] font-bold tracking-wide text-rose-400 sm:inline-flex">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-rose-400" />
              MD6 COMPLETE
            </span>
            <button
              onClick={() => setOpen((v) => !v)}
              className="grid h-8 w-8 place-items-center rounded-md text-mist-300 hover:bg-white/5 md:hidden"
              aria-label="Toggle navigation"
              aria-expanded={open}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M3 6h18M3 12h18M3 18h18" />}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/8 md:hidden">
          <nav className="mx-auto grid w-full max-w-[1400px] grid-cols-2 gap-1 px-4 py-2 sm:px-6">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={
                  "rounded-md px-3 py-2 text-[13px] font-semibold " +
                  (isActive(item.href) ? "bg-white/8 text-white" : "text-mist-300")
                }
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
