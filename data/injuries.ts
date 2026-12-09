/**
 * Injury & availability records — 2026/27 UCL league phase, pre-Matchday 6.
 *
 * Compiled from published team news (Sports Mole, ESPN, Transfermarkt match
 * sheets, Liverpool.com, Goal.com, club briefings) dated 4–7 December 2026.
 * `impact` is the modelled share of on-pitch value removed, 0–1.
 */

export type Availability = "out" | "doubtful" | "suspended" | "ineligible" | "returned";

export type Injury = {
  teamId: string;
  player: string;
  position: "GK" | "DF" | "MF" | "FW";
  status: Availability;
  issue: string;
  /** Expected return window, as published. */
  eta: string;
  /**
   * Day the player is expected back, when the published ETA supports one
   * ("~27 December", "Jan–Feb 2027"). `null` means open-ended — a long-term
   * injury with no firm date, which the date banding treats as still out.
   */
  etaDate?: string | null;
  /** Share of team strength removed while unavailable (0–1). */
  impact: number;
  /** True when the player is a nailed-on starter. */
  starter: boolean;
  source: string;
};

export const INJURIES: Injury[] = [
  // ── Real Madrid ────────────────────────────────────────────────────────────
  { teamId: "RMA", player: "Kylian Mbappé", position: "FW", status: "doubtful", issue: "Left thigh discomfort", eta: "Assessed before kick-off", etaDate: null, impact: 0.85, starter: true, source: "Sports Mole, 6 Dec" },
  { teamId: "RMA", player: "Ibrahima Konaté", position: "DF", status: "out", issue: "Calf strain (training)", eta: "No return date", etaDate: null, impact: 0.6, starter: true, source: "Sports Mole, 6 Dec" },
  { teamId: "RMA", player: "Rodrygo", position: "FW", status: "out", issue: "Cruciate ligament tear", eta: "Early 2027", etaDate: '2027-02-01', impact: 0.45, starter: false, source: "Transfermarkt match sheet" },
  { teamId: "RMA", player: "Raúl Asencio", position: "DF", status: "out", issue: "Tibial stress fracture (surgery)", eta: "Jan–Feb 2027", etaDate: '2027-02-15', impact: 0.25, starter: false, source: "AS / now.arsenal" },
  { teamId: "RMA", player: "Ferland Mendy", position: "DF", status: "ineligible", issue: "Not registered for league phase", eta: "—", etaDate: null, impact: 0.3, starter: false, source: "Transfermarkt match sheet" },
  { teamId: "RMA", player: "Endrick", position: "FW", status: "out", issue: "Muscle injury", eta: "Unknown", etaDate: null, impact: 0.2, starter: false, source: "Transfermarkt match sheet" },

  // ── Arsenal ───────────────────────────────────────────────────────────────
  { teamId: "ARS", player: "Bukayo Saka", position: "FW", status: "out", issue: "Quadriceps injury (sustained vs Bayern)", eta: "~27 December", etaDate: '2026-12-27', impact: 0.8, starter: true, source: "Arsenal Core, 7 Dec" },
  { teamId: "ARS", player: "Martín Zubimendi", position: "MF", status: "out", issue: "Hamstring", eta: "Possible 13 December", etaDate: '2026-12-13', impact: 0.5, starter: true, source: "Arsenal Core, 7 Dec" },
  { teamId: "ARS", player: "William Saliba", position: "DF", status: "returned", issue: "Back injury — 5 months out, 90 mins at Brentford", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Arsenal Core, 7 Dec" },
  { teamId: "ARS", player: "Declan Rice", position: "MF", status: "returned", issue: "Dead leg — played full derby", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Arsenal Core, 7 Dec" },

  // ── Barcelona ─────────────────────────────────────────────────────────────
  { teamId: "BAR", player: "Pedri", position: "MF", status: "out", issue: "Right adductor strain (10–15 days)", eta: "~19 December", etaDate: '2026-12-19', impact: 0.7, starter: true, source: "Mundo Deportivo, 7 Dec" },
  { teamId: "BAR", player: "Lamine Yamal", position: "FW", status: "out", issue: "Right hamstring", eta: "After festive break", etaDate: '2027-01-10', impact: 0.75, starter: true, source: "Club medical update, 3 Dec" },
  { teamId: "BAR", player: "Frenkie de Jong", position: "MF", status: "out", issue: "Left calf", eta: "No return date", etaDate: null, impact: 0.55, starter: true, source: "Club statement, 1 Dec" },
  { teamId: "BAR", player: "João Cancelo", position: "DF", status: "doubtful", issue: "Muscle discomfort after Celta (full 90)", eta: "Awaiting scan results", etaDate: null, impact: 0.4, starter: true, source: "Goal.com, 6 Dec" },
  { teamId: "BAR", player: "Andreas Christensen", position: "DF", status: "doubtful", issue: "Calf problems", eta: "Assessed", etaDate: null, impact: 0.25, starter: false, source: "ESPN, 6 Dec" },
  { teamId: "BAR", player: "Marc Bernal", position: "MF", status: "doubtful", issue: "Muscular problem — trained with group Sunday", eta: "Unlikely to start", etaDate: null, impact: 0.2, starter: false, source: "ESPN, 6 Dec" },
  { teamId: "BAR", player: "Roony Bardghji", position: "FW", status: "ineligible", issue: "Cruciate ligament tear / not registered", eta: "—", etaDate: null, impact: 0.1, starter: false, source: "Transfermarkt match sheet" },
  { teamId: "BAR", player: "Xavi Espart", position: "DF", status: "out", issue: "Ankle injury", eta: "Unknown", etaDate: null, impact: 0.1, starter: false, source: "ESPN, 6 Dec" },
  { teamId: "BAR", player: "Hamza Abdelkarim", position: "FW", status: "out", issue: "Thigh injury", eta: "Unknown", etaDate: null, impact: 0.1, starter: false, source: "ESPN, 6 Dec" },

  // ── Manchester City ───────────────────────────────────────────────────────
  { teamId: "MCI", player: "Matheus Nunes", position: "DF", status: "out", issue: "Unknown injury", eta: "Unknown", etaDate: null, impact: 0.4, starter: true, source: "Transfermarkt match sheet" },
  { teamId: "MCI", player: "Antoine Semenyo", position: "FW", status: "returned", issue: "Knee — back in the XI at Brentford", eta: "Available", etaDate: null, impact: 0, starter: true, source: "ESPN, 6 Dec" },

  // ── Bayern München ────────────────────────────────────────────────────────
  { teamId: "FCB", player: "Harry Kane", position: "FW", status: "out", issue: "Ankle ligament damage", eta: "Multi-week", etaDate: null, impact: 0.9, starter: true, source: "Sports Mole, 6 Dec" },
  { teamId: "FCB", player: "Manuel Neuer", position: "GK", status: "out", issue: "Foot injury", eta: "Long-term", etaDate: null, impact: 0.7, starter: true, source: "Sports Mole, 6 Dec" },
  { teamId: "FCB", player: "Jamal Musiala", position: "MF", status: "out", issue: "Muscle injury", eta: "Unknown", etaDate: null, impact: 0.6, starter: true, source: "Sports Mole, 6 Dec" },
  { teamId: "FCB", player: "Alphonso Davies", position: "DF", status: "out", issue: "Hamstring", eta: "Pushing to return", etaDate: null, impact: 0.45, starter: true, source: "Sports Mole, 6 Dec" },
  { teamId: "FCB", player: "Serge Gnabry", position: "FW", status: "out", issue: "Muscle / fitness", eta: "Pushing to return", etaDate: null, impact: 0.4, starter: false, source: "Sports Mole, 6 Dec" },
  { teamId: "FCB", player: "Konrad Laimer", position: "MF", status: "out", issue: "Ankle injury", eta: "Unknown", etaDate: null, impact: 0.4, starter: true, source: "Kicker, 6 Dec" },
  { teamId: "FCB", player: "Ismael Saibari", position: "MF", status: "out", issue: "Ankle", eta: "Unknown", etaDate: null, impact: 0.3, starter: false, source: "Sports Mole, 6 Dec" },
  { teamId: "FCB", player: "Dayot Upamecano", position: "DF", status: "doubtful", issue: "Knee — partial training Sunday", eta: "Assessed", etaDate: null, impact: 0.45, starter: true, source: "Sport1, 6 Dec" },
  { teamId: "FCB", player: "Jonas Urbig", position: "GK", status: "doubtful", issue: "Skull contusion — partial training Sunday", eta: "Assessed", etaDate: null, impact: 0.2, starter: false, source: "Sport1, 6 Dec" },
  { teamId: "FCB", player: "Joshua Kimmich", position: "MF", status: "returned", issue: "Domestic suspension served", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Yahoo Sports, 6 Dec" },

  // ── Liverpool ─────────────────────────────────────────────────────────────
  { teamId: "LIV", player: "Cody Gakpo", position: "FW", status: "doubtful", issue: "Sole injury", eta: "Late test", etaDate: null, impact: 0.5, starter: true, source: "Liverpool.com, 6 Dec" },
  { teamId: "LIV", player: "Ryan Gravenberch", position: "MF", status: "doubtful", issue: "Heel injury", eta: "Late test", etaDate: null, impact: 0.55, starter: true, source: "Liverpool.com, 6 Dec" },
  { teamId: "LIV", player: "Hugo Ekitike", position: "FW", status: "out", issue: "Injury — eligible but not ready", eta: "Next month", etaDate: '2027-01-10', impact: 0.35, starter: false, source: "Liverpool.com, 6 Dec" },
  { teamId: "LIV", player: "Giovanni Leoni", position: "DF", status: "out", issue: "Knee — building minutes with U21s", eta: "No return date", etaDate: null, impact: 0.25, starter: false, source: "Liverpool.com, 6 Dec" },
  { teamId: "LIV", player: "Conor Bradley", position: "DF", status: "out", issue: "Rehab — U21 minutes first", eta: "No return date", etaDate: null, impact: 0.2, starter: false, source: "Liverpool.com, 6 Dec" },
  { teamId: "LIV", player: "Alexis Mac Allister", position: "MF", status: "returned", issue: "League suspension only — free in UCL", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Liverpool.com, 6 Dec" },

  // ── Paris Saint-Germain ───────────────────────────────────────────────────
  // Added 9 Dec 2026. PSG had no records at all, which made the board read
  // "Full strength" for a club that had lost both first-choice wingers to ACL
  // tears. They already played MD6 (1-1 at Villa) with this squad, so these
  // records affect MD7 (Como, 20 Jan) and MD8 (Galatasaray, 27 Jan).
  // Both ACLs carry etaDate null: the published return is "season-ending" /
  // 2027, and the date banding treats an open-ended absence as still out.
  { teamId: "PSG", player: "Désiré Doué", position: "FW", status: "out", issue: "Ruptured right ACL — surgery late Dec", eta: "Season (2027)", etaDate: null, impact: 0.8, starter: true, source: "BBC Sport / AP, 22 Nov" },
  { teamId: "PSG", player: "Khvicha Kvaratskhelia", position: "FW", status: "out", issue: "Ruptured right ACL (vs Barcelona, 20 Oct)", eta: "Season (2027)", etaDate: null, impact: 0.8, starter: true, source: "AP, 22 Nov" },
  { teamId: "PSG", player: "Fabián Ruiz", position: "MF", status: "out", issue: "Left thigh muscle strain — individual programme", eta: "No return date", etaDate: null, impact: 0.45, starter: true, source: "PSG medical update, 4 Dec" },
  { teamId: "PSG", player: "Alessandro Longoni", position: "GK", status: "out", issue: "Medical protocol", eta: "No return date", etaDate: null, impact: 0.15, starter: false, source: "PSG medical update, 4 Dec" },
  { teamId: "PSG", player: "Ousmane Dembélé", position: "FW", status: "returned", issue: "Thigh tear (20 Oct) — started at Villa", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Confirmed XI, 8 Dec" },
  { teamId: "PSG", player: "Marquinhos", position: "DF", status: "returned", issue: "Thigh tear (20 Oct) — on the bench at Villa", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Confirmed XI, 8 Dec" },

  // ── Porto ─────────────────────────────────────────────────────────────────
  { teamId: "POR", player: "Santiago Giménez", position: "FW", status: "doubtful", issue: "Ankle knock vs Santa Clara", eta: "Tests before Anfield", etaDate: null, impact: 0.6, starter: true, source: "Liverpool.com, 6 Dec" },

  // ── Inter ─────────────────────────────────────────────────────────────────
  { teamId: "INT", player: "Aleksandar Stanković", position: "MF", status: "out", issue: "Hamstring", eta: "Late December", etaDate: '2026-12-28', impact: 0.3, starter: false, source: "Serie A injury report, 4 Dec" },
  { teamId: "INT", player: "Piotr Zieliński", position: "MF", status: "returned", issue: "Foot injury — returned 26 Nov", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Serie A injury report" },
  { teamId: "INT", player: "Marcus Thuram", position: "FW", status: "returned", issue: "Muscle fatigue — returned 17 Nov", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Serie A injury report" },

  // ── Borussia Dortmund ─────────────────────────────────────────────────────
  { teamId: "BVB", player: "Carney Chukwuemeka", position: "MF", status: "returned", issue: "Hamstring — returned 22 Nov", eta: "Available", etaDate: null, impact: 0, starter: false, source: "Bundesliga injury report" },
  { teamId: "BVB", player: "Serhou Guirassy", position: "FW", status: "returned", issue: "Hamstring strain — returned 22 Nov", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Bundesliga injury report" },

  // ── Slavia Praha ──────────────────────────────────────────────────────────
  { teamId: "SLA", player: "Tomáš Chorý", position: "FW", status: "suspended", issue: "Excluded for disciplinary reasons", eta: "Indefinite", etaDate: null, impact: 0.4, starter: false, source: "Sports Mole, 6 Dec" },
  { teamId: "SLA", player: "Lukáš Provod", position: "MF", status: "doubtful", issue: "Knee surgery recovery", eta: "Assessed", etaDate: null, impact: 0.45, starter: true, source: "Sports Mole, 6 Dec" },
  { teamId: "SLA", player: "Štěpán Chaloupek", position: "DF", status: "out", issue: "Muscle injury", eta: "Unknown", etaDate: null, impact: 0.3, starter: false, source: "Sports Mole, 6 Dec" },
  { teamId: "SLA", player: "Danijel Sturm", position: "FW", status: "out", issue: "Muscle injury", eta: "Unknown", etaDate: null, impact: 0.5, starter: true, source: "Sports Mole, 6 Dec" },
  { teamId: "SLA", player: "David Moses", position: "FW", status: "out", issue: "Hamstring", eta: "Unknown", etaDate: null, impact: 0.25, starter: false, source: "Sports Mole, 6 Dec" },
  { teamId: "SLA", player: "Igoh Ogbu", position: "DF", status: "ineligible", issue: "Not registered for league phase", eta: "—", etaDate: null, impact: 0.2, starter: false, source: "Transfermarkt match sheet" },
  { teamId: "SLA", player: "Toumani Diakité", position: "MF", status: "doubtful", issue: "Assessed before kick-off", eta: "Assessed", etaDate: null, impact: 0.2, starter: false, source: "Sports Mole, 6 Dec" },
];

export const injuriesFor = (teamId: string) => INJURIES.filter((i) => i.teamId === teamId);

/**
 * Clubs whose availability has actually been compiled from published team news.
 *
 * This exists because "no records" and "no injuries" are different claims, and
 * the model cannot tell them apart on its own. PSG sat on zero records for a
 * month while missing both first-choice wingers to ACL tears, and every surface
 * read that as "Full strength" — a false claim, not a neutral default. Anything
 * outside this list is reported as NOT COMPILED rather than as fit.
 */
export const INJURY_COVERAGE: readonly string[] = [
  "RMA", "ARS", "BAR", "MCI", "FCB", "LIV", "PSG", "POR", "INT", "BVB", "SLA",
];

export const hasInjuryCoverage = (teamId: string) => INJURY_COVERAGE.includes(teamId);

/**
 * Availability pressure: 0 = full strength, 1 = decimated. Capped for readability.
 *
 * Returns 0 for an uncompiled club only because the model needs a number; call
 * `hasInjuryCoverage` before presenting that zero as fitness.
 */
export function squadPressure(teamId: string, asOf?: string): number {
  const list = injuriesFor(teamId).filter((i) => i.status !== "returned");
  const raw = list.reduce((sum, i) => sum + impactAt(i, asOf), 0);
  // Divisor 4.0 keeps a genuine crisis (Bayern, Barcelona) near 1.0 while
  // still grading a two-injury club in the 0.2–0.4 band.
  return Math.min(1, raw / 4);
}

/**
 * Weight of a record on a given date.
 *
 * The compiled team news describes matchday 6. Reusing it unchanged for a
 * fixture in March would claim a January injury is still active, so a record
 * whose published return date has passed by `asOf` is progressively wound down:
 * full weight until the ETA, a quarter weight in the month after it (the player
 * is back in training and rotation, not yet at full value), and nothing beyond.
 * Records without a firm date keep their weight, which is the honest reading of
 * "no return date" as published.
 */
export function impactAt(injury: Injury, asOf?: string): number {
  if (!asOf || injury.status === "returned") return injury.impact;
  if (!injury.etaDate) return injury.impact;

  const days = (Date.parse(asOf) - Date.parse(injury.etaDate)) / 86_400_000;
  if (days <= 0) return injury.impact; // still inside the published ETA
  if (days <= 28) return injury.impact * 0.25; // back, but not fully up to speed
  return 0;
}

export function pressureLabel(value: number): { label: string; tone: string } {
  if (value < 0.08) return { label: "Full strength", tone: "good" };
  if (value < 0.22) return { label: "Minor absences", tone: "good" };
  if (value < 0.4) return { label: "Depleted", tone: "warn" };
  if (value < 0.6) return { label: "Heavily rotated", tone: "bad" };
  return { label: "Crisis", tone: "bad" };
}
