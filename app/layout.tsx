import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "UCL Edge · 2026/27 Champions League Pre-Match Terminal",
  description:
    "Quantitative pre-match terminal for the 2026/27 UEFA Champions League league phase: Elo + Dixon–Coles model, availability-adjusted expected goals, sentiment feed and Monte Carlo qualification projections.",
  keywords: [
    "Champions League", "UCL", "2026/27", "league phase", "expected goals",
    "injury report", "sentiment", "quantitative model",
  ],
};

export const viewport: Viewport = {
  themeColor: "#06080d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <div className="pointer-events-none fixed inset-0 -z-10 grid-noise opacity-70" />
        <div
          className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[520px] opacity-60"
          style={{
            background:
              "radial-gradient(60% 100% at 50% 0%, rgba(53,224,192,0.10) 0%, rgba(167,139,250,0.06) 45%, transparent 75%)",
          }}
        />
        <SiteHeader />
        <main className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
