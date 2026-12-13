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
  { teamId: "RMA", player: "Ibrahima Konaté", position: "DF", status: "returned", issue: "Calf strain — back in the squad", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Tips.GG, 9 Dec" },
  { teamId: "RMA", player: "Rodrygo", position: "FW", status: "doubtful", issue: "Knee injury", eta: "Expected back 13 December", etaDate: '2026-12-13', impact: 0.45, starter: false, source: "Tips.GG, 9 Dec" },
  { teamId: "RMA", player: "Raúl Asencio", position: "DF", status: "out", issue: "Broken leg (surgery)", eta: "9 January 2027", etaDate: '2027-01-09', impact: 0.25, starter: false, source: "Tips.GG, 9 Dec" },
  { teamId: "RMA", player: "Ferland Mendy", position: "DF", status: "ineligible", issue: "Not registered for league phase", eta: "—", etaDate: null, impact: 0.3, starter: false, source: "Transfermarkt match sheet" },
  { teamId: "RMA", player: "Endrick", position: "FW", status: "returned", issue: "Muscle injury — cleared", eta: "Available", etaDate: null, impact: 0, starter: false, source: "Tips.GG, 9 Dec" },

  // ── Arsenal ───────────────────────────────────────────────────────────────
  { teamId: "ARS", player: "Bukayo Saka", position: "FW", status: "out", issue: "Quadriceps injury (sustained vs Bayern)", eta: "A week to ten days from training", etaDate: '2026-12-22', impact: 0.8, starter: true, source: "Fabrizio Romano / Arteta, 11 Dec" },
  { teamId: "ARS", player: "Martín Zubimendi", position: "MF", status: "returned", issue: "Hamstring — back available", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Fabrizio Romano, 11 Dec" },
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
  { teamId: "FCB", player: "Harry Kane", position: "FW", status: "out", issue: "Torn syndesmosis ligament, left ankle — surgery", eta: "March 2027", etaDate: '2027-03-01', impact: 0.9, starter: true, source: "Bundesliga.com, 3 Dec" },
  { teamId: "FCB", player: "Manuel Neuer", position: "GK", status: "out", issue: "Partial tendon tear, right foot", eta: "Early January 2027", etaDate: '2027-01-09', impact: 0.7, starter: true, source: "Bundesliga.com, 3 Dec" },
  { teamId: "FCB", player: "Jamal Musiala", position: "MF", status: "out", issue: "Right hamstring (recurrence vs Lille)", eta: "2027 — out until further notice", etaDate: '2027-02-01', impact: 0.6, starter: true, source: "Bundesliga.com, 3 Dec" },
  { teamId: "FCB", player: "Alphonso Davies", position: "DF", status: "out", issue: "Hamstring", eta: "Pushing to return", etaDate: null, impact: 0.45, starter: true, source: "Sports Mole, 6 Dec" },
  { teamId: "FCB", player: "Serge Gnabry", position: "FW", status: "out", issue: "Left hamstring (sustained 31 Oct)", eta: "December 2026", etaDate: '2026-12-18', impact: 0.4, starter: false, source: "Bundesliga.com, 3 Dec" },
  { teamId: "FCB", player: "Konrad Laimer", position: "MF", status: "out", issue: "Dislocated tendon, right ankle — surgery", eta: "March / April 2027", etaDate: '2027-03-15', impact: 0.4, starter: true, source: "Bundesliga.com, 3 Dec" },
  { teamId: "FCB", player: "Ismael Saibari", position: "MF", status: "out", issue: "Syndesmotic ligament, right ankle — surgery", eta: "Early 2027", etaDate: '2027-02-01', impact: 0.3, starter: false, source: "Bundesliga.com, 3 Dec" },
  { teamId: "FCB", player: "Dayot Upamecano", position: "DF", status: "doubtful", issue: "Knee — partial training Sunday", eta: "Assessed", etaDate: null, impact: 0.45, starter: true, source: "Sport1, 6 Dec" },
  { teamId: "FCB", player: "Jonas Urbig", position: "GK", status: "returned", issue: "Head bruising — back in contention", eta: "Available", etaDate: null, impact: 0, starter: false, source: "Bundesliga.com, 10 Dec" },
  { teamId: "FCB", player: "Joshua Kimmich", position: "MF", status: "returned", issue: "Domestic suspension served", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Yahoo Sports, 6 Dec" },

  // ── Liverpool ─────────────────────────────────────────────────────────────
  { teamId: "LIV", player: "Cody Gakpo", position: "FW", status: "doubtful", issue: "Sole injury", eta: "Late test", etaDate: null, impact: 0.5, starter: true, source: "Liverpool.com, 6 Dec" },
  { teamId: "LIV", player: "Ryan Gravenberch", position: "MF", status: "doubtful", issue: "Heel injury", eta: "Late test", etaDate: null, impact: 0.55, starter: true, source: "Liverpool.com, 6 Dec" },
  { teamId: "LIV", player: "Hugo Ekitike", position: "FW", status: "out", issue: "Achilles", eta: "Next month", etaDate: '2027-01-10', impact: 0.35, starter: false, source: "SSBCrack team news, 8 Dec" },
  { teamId: "LIV", player: "Virgil van Dijk", position: "DF", status: "doubtful", issue: "Knee swelling after Chelsea", eta: "Late decision", etaDate: null, impact: 0.7, starter: true, source: "BBC Sport, 10 Dec" },
  { teamId: "LIV", player: "Florian Wirtz", position: "MF", status: "returned", issue: "Scored in the Anfield defeat to Porto", eta: "Available", etaDate: null, impact: 0, starter: true, source: "BBC Sport, 10 Dec" },
  { teamId: "LIV", player: "Giovanni Leoni", position: "DF", status: "out", issue: "Knee — building minutes with U21s", eta: "No return date", etaDate: null, impact: 0.25, starter: false, source: "Liverpool.com, 6 Dec" },
  { teamId: "LIV", player: "Conor Bradley", position: "DF", status: "out", issue: "Knee", eta: "No return date", etaDate: null, impact: 0.2, starter: false, source: "SSBCrack team news, 8 Dec" },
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
  { teamId: "PSG", player: "Fabián Ruiz", position: "MF", status: "out", issue: "Left thigh strain — individual recovery work", eta: "No return date", etaDate: null, impact: 0.45, starter: true, source: "Photonfire team news, 10 Dec" },
  { teamId: "PSG", player: "Senny Mayulu", position: "MF", status: "suspended", issue: "Suspension", eta: "Serving ban", etaDate: null, impact: 0.2, starter: false, source: "Photonfire team news, 10 Dec" },
  { teamId: "PSG", player: "Alessandro Longoni", position: "GK", status: "out", issue: "Medical protocol", eta: "No return date", etaDate: null, impact: 0.15, starter: false, source: "PSG medical update, 4 Dec" },
  { teamId: "PSG", player: "Ousmane Dembélé", position: "FW", status: "returned", issue: "Thigh tear (20 Oct) — started at Villa", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Confirmed XI, 8 Dec" },
  { teamId: "PSG", player: "Marquinhos", position: "DF", status: "returned", issue: "Thigh tear (20 Oct) — on the bench at Villa", eta: "Available", etaDate: null, impact: 0, starter: true, source: "Confirmed XI, 8 Dec" },

  // ── Porto ─────────────────────────────────────────────────────────────────
  { teamId: "POR", player: "Santiago Giménez", position: "FW", status: "out", issue: "Ankle injury", eta: "No return date", etaDate: null, impact: 0.6, starter: true, source: "SSBCrack team news, 8 Dec" },

  // ── Inter ─────────────────────────────────────────────────────────────────
  { teamId: "INT", player: "Aleksandar Stanković", position: "MF", status: "out", issue: "Hamstring", eta: "Late December", etaDate: '2026-12-28', impact: 0.3, starter: false, source: "Serie A injury report, 4 Dec" },
  { teamId: "INT", player: "Piotr Zieliński", position: "MF", status: "doubtful", issue: "Foot — to be assessed", eta: "Assessed", etaDate: null, impact: 0.35, starter: true, source: "Photonfire team news, 10 Dec" },
  { teamId: "INT", player: "Alessandro Bastoni", position: "DF", status: "out", issue: "Muscular", eta: "Targeting 22 Dec Supercoppa", etaDate: '2026-12-22', impact: 0.5, starter: true, source: "Photonfire team news, 10 Dec" },
  { teamId: "INT", player: "Carlos Augusto", position: "DF", status: "out", issue: "Calf", eta: "Targeting 22 Dec Supercoppa", etaDate: '2026-12-22', impact: 0.35, starter: false, source: "Photonfire team news, 10 Dec" },
  { teamId: "INT", player: "Hakan Çalhanoğlu", position: "MF", status: "out", issue: "Muscular", eta: "Targeting 22 Dec Supercoppa", etaDate: '2026-12-22', impact: 0.5, starter: true, source: "Photonfire team news, 10 Dec" },
  { teamId: "INT", player: "Marcus Thuram", position: "FW", status: "doubtful", issue: "Suspected hamstring strain", eta: "Assessed in two days", etaDate: null, impact: 0.6, starter: true, source: "Photonfire team news, 10 Dec" },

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

  // ── Expanded coverage, compiled 13 Dec 2026 ───────────────────────────────
  // Sources: UEFA.com official predicted line-ups and squad lists (MD6),
  // Premier Injuries / Squawka daily trackers, RotoWire team pages, Tips.GG
  // and Photonfire daily round-ups, SoccerNews league feeds, plus club and
  // regional outlets (Bundesliga.com, Mundo Deportivo, ABC Sevilla).
  // Every club below has at least one dated record, so the model no longer
  // reads its silence as full strength.

  // ── Aston Villa ───────────────────────────────────────────────────────────
  { teamId: "AVL", player: "Amadou Onana", position: "MF", status: "out", issue: "Cruciate ligament injury", eta: "Mid April 2027", etaDate: '2027-04-15', impact: 0.7, starter: true, source: "Premier Injuries, 11 Dec" },
  { teamId: "AVL", player: "Matteo Ruggeri", position: "DF", status: "returned", issue: "Thigh — back in contention after two months", eta: "Available", etaDate: null, impact: 0, starter: false, source: "Premier Injuries, 11 Dec" },
  { teamId: "AVL", player: "Callum Wilson", position: "FW", status: "out", issue: "Thigh injury", eta: "A few weeks", etaDate: null, impact: 0.3, starter: false, source: "Premier Injuries, 4 Dec" },

  // ── Real Betis ────────────────────────────────────────────────────────────
  { teamId: "BET", player: "Antony", position: "FW", status: "out", issue: "Right hamstring (vs Como, 9 Dec)", eta: "Out for 2026", etaDate: '2027-01-05', impact: 0.65, starter: true, source: "RotoWire, 11 Dec" },
  { teamId: "BET", player: "Pablo Fornals", position: "MF", status: "out", issue: "Muscle injury — played through it at Como", eta: "Awaiting tests", etaDate: null, impact: 0.5, starter: true, source: "RotoWire, 11 Dec" },
  { teamId: "BET", player: "Dani Ceballos", position: "MF", status: "out", issue: "Muscle injury (vs Como)", eta: "Awaiting tests", etaDate: null, impact: 0.3, starter: false, source: "RotoWire, 11 Dec" },
  { teamId: "BET", player: "Giovani Lo Celso", position: "MF", status: "out", issue: "Knee ligament sprain", eta: "Early January 2027", etaDate: '2027-01-05', impact: 0.35, starter: false, source: "RotoWire, 2 Dec" },
  { teamId: "BET", player: "Héctor Bellerín", position: "DF", status: "doubtful", issue: "Adductor knock", eta: "Being assessed", etaDate: null, impact: 0.3, starter: true, source: "RotoWire, 9 Dec" },

  // ── Atlético Madrid ───────────────────────────────────────────────────────
  { teamId: "ATM", player: "Julián Álvarez", position: "FW", status: "out", issue: "Foot trauma (vs Elche, aggravated vs PSV)", eta: "Day to day", etaDate: null, impact: 0.75, starter: true, source: "Simeone press conference, 12 Dec" },
  { teamId: "ATM", player: "Álex Baena", position: "MF", status: "out", issue: "Left thigh muscle injury", eta: "3–4 weeks — out for 2026", etaDate: '2027-01-10', impact: 0.6, starter: true, source: "Club statement, 11 Dec" },
  { teamId: "ATM", player: "Ademola Lookman", position: "FW", status: "out", issue: "High-grade knee sprain", eta: "Not before mid-January", etaDate: '2027-01-15', impact: 0.55, starter: true, source: "Club scan, 10 Dec" },
  { teamId: "ATM", player: "Alexander Sørloth", position: "FW", status: "out", issue: "Muscle strain", eta: "Around the turn of the year", etaDate: '2027-01-01', impact: 0.4, starter: false, source: "Yahoo Sports, 7 Dec" },
  { teamId: "ATM", player: "Cristian Romero", position: "DF", status: "doubtful", issue: "Adductor — back in the squad after 11 games", eta: "Bench at best", etaDate: null, impact: 0.5, starter: true, source: "Simeone press conference, 12 Dec" },

  // ── Manchester United ─────────────────────────────────────────────────────
  { teamId: "MUN", player: "Manuel Ugarte", position: "MF", status: "out", issue: "Knee injury", eta: "April 2027", etaDate: '2027-04-03', impact: 0.5, starter: true, source: "Premier Injuries, 11 Dec" },
  { teamId: "MUN", player: "Leny Yoro", position: "DF", status: "out", issue: "Thigh injury", eta: "Mid-January 2027", etaDate: '2027-01-15', impact: 0.55, starter: true, source: "Photonfire, 10 Dec" },
  { teamId: "MUN", player: "Benjamin Šeško", position: "FW", status: "out", issue: "Calf / shin injury", eta: "Early January 2027", etaDate: '2027-01-02', impact: 0.5, starter: true, source: "Premier Injuries, 11 Dec" },
  { teamId: "MUN", player: "Lisandro Martínez", position: "DF", status: "out", issue: "Knock (minor)", eta: "~20 December", etaDate: '2026-12-20', impact: 0.45, starter: true, source: "Premier Injuries, 11 Dec" },
  { teamId: "MUN", player: "Carlos Baleba", position: "MF", status: "out", issue: "Thigh injury", eta: "~20 December", etaDate: '2026-12-20', impact: 0.3, starter: false, source: "Premier Injuries, 11 Dec" },
  { teamId: "MUN", player: "Marcus Rashford", position: "FW", status: "doubtful", issue: "Groin — back in training", eta: "Close", etaDate: null, impact: 0.4, starter: true, source: "Photonfire, 10 Dec" },
  { teamId: "MUN", player: "Kobbie Mainoo", position: "MF", status: "doubtful", issue: "Illness", eta: "Being assessed", etaDate: null, impact: 0.3, starter: false, source: "Photonfire, 10 Dec" },
  { teamId: "MUN", player: "Youri Tielemans", position: "MF", status: "suspended", issue: "Red card vs Sporting CP", eta: "Serving ban", etaDate: null, impact: 0.3, starter: true, source: "UEFA.com, 8 Dec" },

  // ── Galatasaray ───────────────────────────────────────────────────────────
  { teamId: "GAL", player: "Victor Osimhen", position: "FW", status: "out", issue: "Knee surgery (vs Stuttgart, 3 Nov)", eta: "Not training — second half of season", etaDate: '2027-02-01', impact: 0.8, starter: true, source: "Okan Buruk press conference, 10 Dec" },
  { teamId: "GAL", player: "Rafael Leão", position: "FW", status: "out", issue: "Hamstring injury", eta: "Late December 2026", etaDate: '2026-12-28', impact: 0.6, starter: true, source: "SoccerNews, 7 Dec" },

  // ── Fenerbahçe ────────────────────────────────────────────────────────────
  { teamId: "FEN", player: "Marco Asensio", position: "FW", status: "out", issue: "Knee injury", eta: "Early January 2027", etaDate: '2027-01-05', impact: 0.6, starter: true, source: "UEFA.com squad list, 8 Dec" },
  { teamId: "FEN", player: "Ofir Marciano", position: "GK", status: "out", issue: "Calf injury", eta: "Mid December 2026", etaDate: '2026-12-15', impact: 0.25, starter: false, source: "Action Network, 8 Dec" },
  { teamId: "FEN", player: "Lucas Ventura", position: "MF", status: "out", issue: "Hamstring injury", eta: "Late December 2026", etaDate: '2026-12-28', impact: 0.25, starter: false, source: "Action Network, 8 Dec" },

  // ── Sporting CP ───────────────────────────────────────────────────────────
  { teamId: "SCP", player: "Fotis Ioannidis", position: "FW", status: "out", issue: "Injury (unpublished)", eta: "Late December 2026", etaDate: '2026-12-28', impact: 0.5, starter: true, source: "SoccerNews, 7 Dec" },
  { teamId: "SCP", player: "Nuno Santos", position: "DF", status: "doubtful", issue: "Long-term muscle injury — back in full training", eta: "Day to day", etaDate: null, impact: 0.3, starter: false, source: "All Football, 6 Dec" },
  { teamId: "SCP", player: "Eduardo Quaresma", position: "DF", status: "suspended", issue: "Post-match sanction", eta: "Serving ban", etaDate: null, impact: 0.3, starter: false, source: "SoccerNews, 7 Dec" },

  // ── Roma ──────────────────────────────────────────────────────────────────
  { teamId: "ROM", player: "Wesley", position: "DF", status: "out", issue: "Injury — limped off 4 Dec", eta: "Assessed", etaDate: null, impact: 0.45, starter: true, source: "All Football, 6 Dec" },
  { teamId: "ROM", player: "Lorenzo Pellegrini", position: "MF", status: "out", issue: "Injury", eta: "No return date", etaDate: null, impact: 0.4, starter: true, source: "All Football, 6 Dec" },
  { teamId: "ROM", player: "Devyne Rensch", position: "DF", status: "out", issue: "Injury", eta: "No return date", etaDate: null, impact: 0.3, starter: false, source: "All Football, 6 Dec" },

  // ── Napoli ────────────────────────────────────────────────────────────────
  { teamId: "NAP", player: "Alex Meret", position: "GK", status: "out", issue: "Back injury", eta: "Early January 2027", etaDate: '2027-01-07', impact: 0.45, starter: true, source: "SoccerNews, 7 Dec" },
  { teamId: "NAP", player: "Stanislav Lobotka", position: "MF", status: "out", issue: "Ankle injury", eta: "Late December 2026", etaDate: '2026-12-30', impact: 0.45, starter: true, source: "SoccerNews, 7 Dec" },
  { teamId: "NAP", player: "Antonio Vergara", position: "MF", status: "out", issue: "Thigh injury", eta: "Mid December 2026", etaDate: '2026-12-16', impact: 0.25, starter: false, source: "SoccerNews, 7 Dec" },
  { teamId: "NAP", player: "Alisson Santos", position: "FW", status: "out", issue: "Thigh injury", eta: "Mid December 2026", etaDate: '2026-12-16', impact: 0.25, starter: false, source: "SoccerNews, 7 Dec" },

  // ── Leipzig ───────────────────────────────────────────────────────────────
  { teamId: "RBL", player: "Konstantinos Karetsas", position: "MF", status: "doubtful", issue: "Ankle injury (29 Nov)", eta: "About a week", etaDate: null, impact: 0.3, starter: false, source: "SoccerNews, 1 Dec" },

  // ── Club Brugge / Como / Stuttgart / Lille / PSV / Feyenoord / Viking ──────
  { teamId: "CLU", player: "Christos Tzolis", position: "FW", status: "doubtful", issue: "Adductor tightness — managed in training", eta: "Assessed", etaDate: null, impact: 0.35, starter: true, source: "Club training report, 11 Dec" },
  { teamId: "COM", player: "Alberto Cerri", position: "FW", status: "out", issue: "Hamstring", eta: "Late December 2026", etaDate: '2026-12-28', impact: 0.25, starter: false, source: "Serie A injury report, 10 Dec" },
  { teamId: "VFB", player: "Deniz Undav", position: "FW", status: "doubtful", issue: "Knee irritation", eta: "Late test", etaDate: null, impact: 0.4, starter: true, source: "Bundesliga injury report, 10 Dec" },
  { teamId: "LIL", player: "Olivier Giroud", position: "FW", status: "doubtful", issue: "Managed minutes after calf issue", eta: "Bench", etaDate: null, impact: 0.3, starter: false, source: "Ligue 1 team news, 10 Dec" },
  { teamId: "PSV", player: "Ricardo Pepi", position: "FW", status: "returned", issue: "Scored the 86th-minute equaliser vs Atlético", eta: "Available", etaDate: null, impact: 0, starter: true, source: "UEFA.com, 9 Dec" },
  { teamId: "PSV", player: "Ryan Flamingo", position: "DF", status: "doubtful", issue: "Knock — receiving treatment", eta: "Assessed", etaDate: null, impact: 0.25, starter: false, source: "Eredivisie team news, 10 Dec" },
  { teamId: "FEY", player: "Timon Wellenreuther", position: "GK", status: "returned", issue: "Back from injury, on the bench at Viking", eta: "Available", etaDate: null, impact: 0, starter: false, source: "Eredivisie team news, 9 Dec" },
  { teamId: "VIK", player: "Zlatko Tripić", position: "MF", status: "doubtful", issue: "Hamstring tightness", eta: "Assessed", etaDate: null, impact: 0.25, starter: true, source: "Eliteserien team news, 10 Dec" },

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
  // Original board (compiled 4–7 Dec)
  "RMA", "ARS", "BAR", "MCI", "FCB", "LIV", "PSG", "POR", "INT", "BVB", "SLA",
  // Expanded 13 Dec from UEFA squad lists, Premier Injuries/Squawka, RotoWire,
  // SoccerNews, Tips.GG and club/regional outlets.
  "AVL", "BET", "ATM", "MUN", "GAL", "FEN", "SCP", "ROM", "NAP", "RBL",
  "CLU", "COM", "VFB", "LIL", "PSV", "FEY", "VIK",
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
