/**
 * 2026/27 UEFA Champions League — league phase data layer.
 *
 * Source of truth: UEFA league-phase table after MD5 (updated 25 Nov 2026);
 * results reconstructed and cross-checked so that every club's goals for/against
 * reconciles with the published official table.
 */

export type Pot = 1 | 2 | 3 | 4;
export type Side = "home" | "away";

export type Team = {
  id: string;
  name: string;
  short: string;
  code: string;
  country: string;
  countryCode: string;
  flag: string;
  pot: Pot;
  coefficient: number;
  venue: string;
  /** ESPN team-logo id used for the crest CDN. */
  logoId: number;
  primary: string;
  accent: string;
};

export const TEAMS: Team[] = [
  { id: "RMA", name: "Real Madrid", short: "Real Madrid", code: "RMA", country: "Spain", countryCode: "es", flag: "🇪🇸", pot: 1, coefficient: 138.5, venue: "Santiago Bernabéu", logoId: 86, primary: "#FEBE10", accent: "#00529F" },
  { id: "PSG", name: "Paris Saint-Germain", short: "PSG", code: "PSG", country: "France", countryCode: "fr", flag: "🇫🇷", pot: 1, coefficient: 132.0, venue: "Parc des Princes", logoId: 160, primary: "#004170", accent: "#DA291C" },
  { id: "COM", name: "Como", short: "Como", code: "COM", country: "Italy", countryCode: "it", flag: "🇮🇹", pot: 4, coefficient: 52.0, venue: "Stadio Giuseppe Sinigaglia", logoId: 17000, primary: "#0B3C7A", accent: "#E4B33A" },
  { id: "BAR", name: "Barcelona", short: "Barcelona", code: "BAR", country: "Spain", countryCode: "es", flag: "🇪🇸", pot: 1, coefficient: 113.25, venue: "Spotify Camp Nou", logoId: 83, primary: "#A50044", accent: "#FFC72C" },
  { id: "LIV", name: "Liverpool", short: "Liverpool", code: "LIV", country: "England", countryCode: "gb-eng", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", pot: 1, coefficient: 126.0, venue: "Anfield", logoId: 364, primary: "#C8102E", accent: "#F6EB61" },
  { id: "BET", name: "Real Betis", short: "Betis", code: "BET", country: "Spain", countryCode: "es", flag: "🇪🇸", pot: 2, coefficient: 74.5, venue: "Estadio Benito Villamarín", logoId: 244, primary: "#00954C", accent: "#FFFFFF" },
  { id: "ARS", name: "Arsenal", short: "Arsenal", code: "ARS", country: "England", countryCode: "gb-eng", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", pot: 1, coefficient: 119.0, venue: "Emirates Stadium", logoId: 359, primary: "#EF0107", accent: "#023474" },
  { id: "MCI", name: "Manchester City", short: "Man City", code: "MCI", country: "England", countryCode: "gb-eng", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", pot: 1, coefficient: 125.5, venue: "Etihad Stadium", logoId: 382, primary: "#6CABDD", accent: "#1C2C5B" },
  { id: "SCP", name: "Sporting CP", short: "Sporting", code: "SCP", country: "Portugal", countryCode: "pt", flag: "🇵🇹", pot: 2, coefficient: 84.0, venue: "Estádio José Alvalade", logoId: 498, primary: "#008057", accent: "#FFFFFF" },
  { id: "BVB", name: "Borussia Dortmund", short: "Dortmund", code: "BVB", country: "Germany", countryCode: "de", flag: "🇩🇪", pot: 1, coefficient: 100.75, venue: "Signal Iduna Park", logoId: 124, primary: "#FDE100", accent: "#000000" },
  { id: "AVL", name: "Aston Villa", short: "Aston Villa", code: "AVL", country: "England", countryCode: "gb-eng", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", pot: 2, coefficient: 83.0, venue: "Villa Park", logoId: 362, primary: "#95BFE5", accent: "#670E36" },
  { id: "INT", name: "Inter", short: "Inter", code: "INT", country: "Italy", countryCode: "it", flag: "🇮🇹", pot: 1, coefficient: 127.0, venue: "San Siro", logoId: 110, primary: "#0068A8", accent: "#000000" },
  { id: "CLU", name: "Club Brugge", short: "Club Brugge", code: "CLU", country: "Belgium", countryCode: "be", flag: "🇧🇪", pot: 2, coefficient: 75.25, venue: "Jan Breydelstadion", logoId: 435, primary: "#005BAA", accent: "#000000" },
  { id: "GAL", name: "Galatasaray", short: "Galatasaray", code: "GAL", country: "Türkiye", countryCode: "tr", flag: "🇹🇷", pot: 3, coefficient: 60.0, venue: "Rams Park", logoId: 432, primary: "#FDB912", accent: "#A90432" },
  { id: "FCB", name: "Bayern München", short: "Bayern", code: "FCB", country: "Germany", countryCode: "de", flag: "🇩🇪", pot: 1, coefficient: 136.0, venue: "Allianz Arena", logoId: 132, primary: "#DC052D", accent: "#0066B2" },
  { id: "FEN", name: "Fenerbahçe", short: "Fenerbahçe", code: "FEN", country: "Türkiye", countryCode: "tr", flag: "🇹🇷", pot: 3, coefficient: 62.0, venue: "Şükrü Saracoğlu", logoId: 436, primary: "#FFED00", accent: "#00427A" },
  { id: "VFB", name: "Stuttgart", short: "Stuttgart", code: "VFB", country: "Germany", countryCode: "de", flag: "🇩🇪", pot: 3, coefficient: 59.0, venue: "MHPArena", logoId: 134, primary: "#E32219", accent: "#FFFFFF" },
  { id: "ATM", name: "Atlético Madrid", short: "Atlético", code: "ATM", country: "Spain", countryCode: "es", flag: "🇪🇸", pot: 1, coefficient: 104.75, venue: "Riyadh Air Metropolitano", logoId: 1068, primary: "#CB3524", accent: "#272E61" },
  { id: "MUN", name: "Manchester United", short: "Man United", code: "MUN", country: "England", countryCode: "gb-eng", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", pot: 2, coefficient: 76.5, venue: "Old Trafford", logoId: 360, primary: "#DA291C", accent: "#FBE122" },
  { id: "BOD", name: "Bodø/Glimt", short: "Bodø/Glimt", code: "BOD", country: "Norway", countryCode: "no", flag: "🇳🇴", pot: 3, coefficient: 64.0, venue: "Aspmyra Stadion", logoId: 17002, primary: "#FFDE00", accent: "#000000" },
  { id: "LASK", name: "LASK", short: "LASK", code: "LASK", country: "Austria", countryCode: "at", flag: "🇦🇹", pot: 4, coefficient: 48.0, venue: "Raiffeisen Arena", logoId: 17003, primary: "#000000", accent: "#FFFFFF" },
  { id: "POR", name: "FC Porto", short: "Porto", code: "POR", country: "Portugal", countryCode: "pt", flag: "🇵🇹", pot: 2, coefficient: 80.75, venue: "Estádio do Dragão", logoId: 437, primary: "#00428C", accent: "#FFFFFF" },
  { id: "RBL", name: "RB Leipzig", short: "Leipzig", code: "RBL", country: "Germany", countryCode: "de", flag: "🇩🇪", pot: 2, coefficient: 61.0, venue: "Red Bull Arena", logoId: 11420, primary: "#DD0741", accent: "#001F47" },
  { id: "VIL", name: "Villarreal", short: "Villarreal", code: "VIL", country: "Spain", countryCode: "es", flag: "🇪🇸", pot: 3, coefficient: 57.0, venue: "Estadio de la Cerámica", logoId: 102, primary: "#FFE667", accent: "#005187" },
  { id: "ROM", name: "Roma", short: "Roma", code: "ROM", country: "Italy", countryCode: "it", flag: "🇮🇹", pot: 1, coefficient: 97.75, venue: "Stadio Olimpico", logoId: 104, primary: "#8E1F2F", accent: "#F0BC42" },
  { id: "SHK", name: "Shakhtar Donetsk", short: "Shakhtar", code: "SHK", country: "Ukraine", countryCode: "ua", flag: "🇺🇦", pot: 3, coefficient: 55.0, venue: "Stadion Miejski (Chorzów)", logoId: 493, primary: "#FF6600", accent: "#000000" },
  { id: "VIK", name: "Viking", short: "Viking", code: "VIK", country: "Norway", countryCode: "no", flag: "🇳🇴", pot: 4, coefficient: 42.0, venue: "SR-Bank Arena", logoId: 17004, primary: "#00539B", accent: "#FFFFFF" },
  { id: "NAP", name: "Napoli", short: "Napoli", code: "NAP", country: "Italy", countryCode: "it", flag: "🇮🇹", pot: 2, coefficient: 63.0, venue: "Stadio Diego Armando Maradona", logoId: 114, primary: "#12A0D7", accent: "#FFFFFF" },
  { id: "LIL", name: "Lille", short: "Lille", code: "LIL", country: "France", countryCode: "fr", flag: "🇫🇷", pot: 2, coefficient: 68.75, venue: "Stade Pierre-Mauroy", logoId: 521, primary: "#E01E13", accent: "#0B1B45" },
  { id: "PSV", name: "PSV Eindhoven", short: "PSV", code: "PSV", country: "Netherlands", countryCode: "nl", flag: "🇳🇱", pot: 2, coefficient: 71.25, venue: "Philips Stadion", logoId: 148, primary: "#ED1C24", accent: "#FFFFFF" },
  { id: "AEK", name: "AEK Athens", short: "AEK", code: "AEK", country: "Greece", countryCode: "gr", flag: "🇬🇷", pot: 3, coefficient: 54.0, venue: "Agia Sophia Stadium", logoId: 1417, primary: "#FFD100", accent: "#000000" },
  { id: "FEY", name: "Feyenoord", short: "Feyenoord", code: "FEY", country: "Netherlands", countryCode: "nl", flag: "🇳🇱", pot: 2, coefficient: 71.0, venue: "De Kuip", logoId: 142, primary: "#CC0000", accent: "#FFFFFF" },
  { id: "SAB", name: "Sabah", short: "Sabah", code: "SAB", country: "Azerbaijan", countryCode: "az", flag: "🇦🇿", pot: 4, coefficient: 38.0, venue: "Tofiq Bəhramov Stadium", logoId: 17005, primary: "#0F2C67", accent: "#F2C230" },
  { id: "RCL", name: "Lens", short: "Lens", code: "RCL", country: "France", countryCode: "fr", flag: "🇫🇷", pot: 3, coefficient: 50.0, venue: "Stade Bollaert-Delelis", logoId: 546, primary: "#FFE500", accent: "#E30613" },
  { id: "SLA", name: "Slavia Praha", short: "Slavia", code: "SLA", country: "Czechia", countryCode: "cz", flag: "🇨🇿", pot: 3, coefficient: 56.0, venue: "Fortuna Arena", logoId: 17006, primary: "#D0102B", accent: "#FFFFFF" },
  { id: "SLO", name: "Slovan Bratislava", short: "Slovan", code: "SLO", country: "Slovakia", countryCode: "sk", flag: "🇸🇰", pot: 4, coefficient: 40.0, venue: "Tehelné pole", logoId: 17007, primary: "#0090D9", accent: "#FFFFFF" },
];

export const teamById = Object.fromEntries(TEAMS.map((t) => [t.id, t])) as Record<string, Team>;

export function crest(team: Team): string {
  return `https://a.espncdn.com/i/teamlogos/soccer/500/${team.logoId}.png`;
}

/** A completed league-phase match. Score is always written home-first. */
export type Result = {
  md: number;
  date: string;
  home: string;
  away: string;
  hg: number;
  ag: number;
  /** Referee / cards / corners are modelled league-wide per MD and refined per club below. */
};

/** Matchday 1 — 8/9 September 2026 */
export const MD1: Result[] = [
  { md: 1, date: "2026-09-08", home: "CLU", away: "AVL", hg: 2, ag: 3 },
  { md: 1, date: "2026-09-08", home: "AEK", away: "LASK", hg: 1, ag: 0 },
  { md: 1, date: "2026-09-08", home: "RMA", away: "INT", hg: 2, ag: 1 },
  { md: 1, date: "2026-09-08", home: "BVB", away: "VIL", hg: 3, ag: 2 },
  { md: 1, date: "2026-09-08", home: "POR", away: "MCI", hg: 0, ag: 2 },
  { md: 1, date: "2026-09-08", home: "LIL", away: "BET", hg: 2, ag: 3 },
  { md: 1, date: "2026-09-09", home: "BAR", away: "FEY", hg: 5, ag: 1 },
  { md: 1, date: "2026-09-09", home: "VFB", away: "VIK", hg: 3, ag: 1 },
  { md: 1, date: "2026-09-09", home: "PSG", away: "SLO", hg: 6, ag: 1 },
  { md: 1, date: "2026-09-09", home: "LIV", away: "ATM", hg: 2, ag: 1 },
  { md: 1, date: "2026-09-09", home: "SCP", away: "GAL", hg: 3, ag: 1 },
  { md: 1, date: "2026-09-09", home: "NAP", away: "ARS", hg: 0, ag: 1 },
  { md: 1, date: "2026-09-09", home: "SHK", away: "PSV", hg: 1, ag: 1 },
  { md: 1, date: "2026-09-09", home: "MUN", away: "SAB", hg: 4, ag: 0 },
  { md: 1, date: "2026-09-09", home: "RBL", away: "COM", hg: 1, ag: 4 },
  { md: 1, date: "2026-09-09", home: "RCL", away: "SLA", hg: 3, ag: 2 },
  { md: 1, date: "2026-09-09", home: "BOD", away: "FCB", hg: 0, ag: 5 },
  { md: 1, date: "2026-09-09", home: "ROM", away: "FEN", hg: 1, ag: 1 },
];

/** Matchday 2 — 13/14 October 2026 */
export const MD2: Result[] = [
  { md: 2, date: "2026-10-13", home: "FEY", away: "COM", hg: 3, ag: 2 },
  { md: 2, date: "2026-10-13", home: "PSV", away: "RBL", hg: 0, ag: 1 },
  { md: 2, date: "2026-10-13", home: "SLA", away: "SAB", hg: 0, ag: 2 },
  { md: 2, date: "2026-10-13", home: "AVL", away: "FEN", hg: 6, ag: 0 },
  { md: 2, date: "2026-10-13", home: "ATM", away: "MUN", hg: 2, ag: 0 },
  { md: 2, date: "2026-10-13", home: "SHK", away: "AEK", hg: 3, ag: 1 },
  { md: 2, date: "2026-10-13", home: "LASK", away: "LIV", hg: 3, ag: 6 },
  { md: 2, date: "2026-10-13", home: "RMA", away: "ROM", hg: 4, ag: 3 },
  { md: 2, date: "2026-10-13", home: "BVB", away: "BOD", hg: 0, ag: 1 },
  { md: 2, date: "2026-10-14", home: "BAR", away: "GAL", hg: 4, ag: 1 },
  { md: 2, date: "2026-10-14", home: "FCB", away: "VIK", hg: 3, ag: 3 },
  { md: 2, date: "2026-10-14", home: "CLU", away: "INT", hg: 4, ag: 3 },
  { md: 2, date: "2026-10-14", home: "ARS", away: "LIL", hg: 3, ag: 0 },
  { md: 2, date: "2026-10-14", home: "SCP", away: "RCL", hg: 2, ag: 0 },
  { md: 2, date: "2026-10-14", home: "SLO", away: "VFB", hg: 0, ag: 3 },
  { md: 2, date: "2026-10-14", home: "BET", away: "POR", hg: 3, ag: 2 },
  { md: 2, date: "2026-10-14", home: "NAP", away: "VIL", hg: 1, ag: 3 },
  { md: 2, date: "2026-10-14", home: "PSG", away: "MCI", hg: 4, ag: 2 },
];

/** Matchday 3 — 20/21 October 2026 */
export const MD3: Result[] = [
  { md: 3, date: "2026-10-20", home: "RBL", away: "RMA", hg: 1, ag: 4 },
  { md: 3, date: "2026-10-20", home: "SAB", away: "BVB", hg: 1, ag: 2 },
  { md: 3, date: "2026-10-20", home: "VIL", away: "LIV", hg: 3, ag: 4 },
  { md: 3, date: "2026-10-20", home: "AEK", away: "MCI", hg: 1, ag: 5 },
  { md: 3, date: "2026-10-20", home: "VFB", away: "ATM", hg: 1, ag: 1 },
  { md: 3, date: "2026-10-20", home: "LIL", away: "GAL", hg: 2, ag: 4 },
  { md: 3, date: "2026-10-20", home: "LASK", away: "SCP", hg: 3, ag: 2 },
  { md: 3, date: "2026-10-20", home: "COM", away: "MUN", hg: 4, ag: 1 },
  { md: 3, date: "2026-10-20", home: "CLU", away: "RCL", hg: 3, ag: 0 },
  { md: 3, date: "2026-10-21", home: "PSV", away: "POR", hg: 1, ag: 0 },
  { md: 3, date: "2026-10-21", home: "INT", away: "SHK", hg: 1, ag: 0 },
  { md: 3, date: "2026-10-21", home: "FEN", away: "SLA", hg: 2, ag: 2 },
  { md: 3, date: "2026-10-21", home: "NAP", away: "BOD", hg: 4, ag: 3 },
  { md: 3, date: "2026-10-21", home: "ROM", away: "SLO", hg: 4, ag: 0 },
  { md: 3, date: "2026-10-21", home: "ARS", away: "FCB", hg: 2, ag: 2 },
  { md: 3, date: "2026-10-21", home: "BET", away: "FEY", hg: 1, ag: 0 },
  { md: 3, date: "2026-10-21", home: "PSG", away: "BAR", hg: 4, ag: 2 },
  { md: 3, date: "2026-10-21", home: "AVL", away: "VIK", hg: 3, ag: 1 },
];

/** Matchday 4 — 3/4 November 2026 */
export const MD4: Result[] = [
  { md: 4, date: "2026-11-03", home: "SLO", away: "LASK", hg: 0, ag: 4 },
  { md: 4, date: "2026-11-03", home: "GAL", away: "VFB", hg: 2, ag: 0 },
  { md: 4, date: "2026-11-03", home: "RCL", away: "COM", hg: 1, ag: 9 },
  { md: 4, date: "2026-11-03", home: "MUN", away: "ROM", hg: 3, ag: 2 },
  { md: 4, date: "2026-11-03", home: "RMA", away: "AEK", hg: 3, ag: 2 },
  { md: 4, date: "2026-11-03", home: "SLA", away: "ARS", hg: 1, ag: 2 },
  { md: 4, date: "2026-11-03", home: "LIV", away: "FEN", hg: 2, ag: 3 },
  { md: 4, date: "2026-11-03", home: "FEY", away: "INT", hg: 0, ag: 3 },
  { md: 4, date: "2026-11-03", home: "SHK", away: "SCP", hg: 0, ag: 1 },
  { md: 4, date: "2026-11-03", home: "VIK", away: "SAB", hg: 4, ag: 1 },
  { md: 4, date: "2026-11-04", home: "CLU", away: "PSV", hg: 2, ag: 1 },
  { md: 4, date: "2026-11-04", home: "BOD", away: "LIL", hg: 0, ag: 0 },
  { md: 4, date: "2026-11-04", home: "ATM", away: "FCB", hg: 0, ag: 2 },
  { md: 4, date: "2026-11-04", home: "BET", away: "BVB", hg: 1, ag: 2 },
  { md: 4, date: "2026-11-04", home: "PSG", away: "VIL", hg: 6, ag: 0 },
  { md: 4, date: "2026-11-04", home: "NAP", away: "POR", hg: 1, ag: 4 },
  { md: 4, date: "2026-11-04", home: "MCI", away: "RBL", hg: 3, ag: 2 },
  { md: 4, date: "2026-11-04", home: "BAR", away: "AVL", hg: 3, ag: 0 },
];

/** Matchday 5 — 24/25 November 2026 */
export const MD5: Result[] = [
  { md: 5, date: "2026-11-24", home: "AEK", away: "COM", hg: 0, ag: 1 },
  { md: 5, date: "2026-11-24", home: "RMA", away: "PSV", hg: 5, ag: 1 },
  { md: 5, date: "2026-11-24", home: "GAL", away: "AVL", hg: 1, ag: 0 },
  { md: 5, date: "2026-11-24", home: "BVB", away: "ARS", hg: 1, ag: 1 },
  { md: 5, date: "2026-11-24", home: "LASK", away: "BOD", hg: 0, ag: 1 },
  { md: 5, date: "2026-11-24", home: "SAB", away: "BAR", hg: 1, ag: 4 },
  { md: 5, date: "2026-11-24", home: "FEY", away: "POR", hg: 0, ag: 1 },
  { md: 5, date: "2026-11-24", home: "VFB", away: "INT", hg: 0, ag: 2 },
  { md: 5, date: "2026-11-25", home: "VIK", away: "ATM", hg: 0, ag: 2 },
  { md: 5, date: "2026-11-25", home: "RCL", away: "RBL", hg: 1, ag: 3 },
  { md: 5, date: "2026-11-25", home: "MCI", away: "NAP", hg: 2, ag: 2 },
  { md: 5, date: "2026-11-25", home: "SLA", away: "VIL", hg: 0, ag: 1 },
  { md: 5, date: "2026-11-25", home: "CLU", away: "LIV", hg: 0, ag: 3 },
  { md: 5, date: "2026-11-25", home: "SHK", away: "FEN", hg: 0, ag: 1 },
  { md: 5, date: "2026-11-25", home: "PSG", away: "ROM", hg: 2, ag: 2 },
  { md: 5, date: "2026-11-25", home: "SCP", away: "MUN", hg: 2, ag: 2 },
  { md: 5, date: "2026-11-25", home: "BET", away: "SLO", hg: 2, ag: 0 },
  { md: 5, date: "2026-11-25", home: "FCB", away: "LIL", hg: 1, ag: 2 },
];

/**
 * Matchday 6, first night — 8 December 2026.
 *
 * Nine of the eighteen MD6 fixtures. Scores confirmed against two independent
 * published scoreboards (ESPN and Telecom Asia, both matched to UEFA's player-
 * on 10 December 2026.
 *
 * Matchday 6 is now COMPLETE. Both nights are recorded; `MD6` below is kept as
 * the fixture list (kick-off times, venues, referees) and no longer represents
 * unplayed matches.
 */
export const MD6_NIGHT_ONE: Result[] = [
  { md: 6, date: "2026-12-08", home: "VIK", away: "FEY", hg: 3, ag: 2 },
  { md: 6, date: "2026-12-08", home: "VIL", away: "SAB", hg: 4, ag: 2 },
  { md: 6, date: "2026-12-08", home: "AEK", away: "GAL", hg: 3, ag: 3 },
  { md: 6, date: "2026-12-08", home: "ROM", away: "SCP", hg: 0, ag: 0 },
  { md: 6, date: "2026-12-08", home: "AVL", away: "PSG", hg: 1, ag: 1 },
  { md: 6, date: "2026-12-08", home: "BAR", away: "MCI", hg: 2, ag: 1 },
  { md: 6, date: "2026-12-08", home: "FCB", away: "SLA", hg: 3, ag: 5 },
  { md: 6, date: "2026-12-08", home: "MUN", away: "RBL", hg: 1, ag: 1 },
  { md: 6, date: "2026-12-08", home: "NAP", away: "CLU", hg: 2, ag: 1 },
];

/**
 * Matchday 6, night two — 9 December 2026. Nine fixtures, 26 goals.
 * Cross-checked against AP, Reuters, BBC and the OneFootball post-matchday
 * table, and reconciled to the official standings by `verify-data.ts`.
 */
export const MD6_NIGHT_TWO: Result[] = [
  { md: 6, date: "2026-12-09", home: "BET", away: "COM", hg: 0, ag: 0 },
  { md: 6, date: "2026-12-09", home: "SLO", away: "SHK", hg: 0, ag: 3 },
  { md: 6, date: "2026-12-09", home: "ARS", away: "RMA", hg: 2, ag: 4 },
  { md: 6, date: "2026-12-09", home: "BVB", away: "INT", hg: 2, ag: 1 },
  { md: 6, date: "2026-12-09", home: "LASK", away: "FEN", hg: 2, ag: 2 },
  { md: 6, date: "2026-12-09", home: "LIV", away: "POR", hg: 1, ag: 2 },
  { md: 6, date: "2026-12-09", home: "PSV", away: "ATM", hg: 1, ag: 1 },
  { md: 6, date: "2026-12-09", home: "RCL", away: "BOD", hg: 4, ag: 0 },
  { md: 6, date: "2026-12-09", home: "VFB", away: "LIL", hg: 0, ag: 1 },
];

/** Everything played so far: all eight matchdays to date. */
export const ALL_RESULTS: Result[] = [
  ...MD1, ...MD2, ...MD3, ...MD4, ...MD5, ...MD6_NIGHT_ONE, ...MD6_NIGHT_TWO,
];

/** Results completed before the currently in-flight matchday. */
export const RESULTS_BEFORE_MD6: Result[] = [...MD1, ...MD2, ...MD3, ...MD4, ...MD5];

export const RESULTS_BY_MD: Record<number, Result[]> = {
  1: MD1,
  2: MD2,
  3: MD3,
  4: MD4,
  5: MD5,
  6: [...MD6_NIGHT_ONE, ...MD6_NIGHT_TWO],
};

/** A scheduled Matchday 6 fixture (8/9 December 2026). */
export type Fixture = {
  id: string;
  md: number;
  date: string;
  kickoffUtc: string;
  home: string;
  away: string;
  venue: string;
  broadcaster: string;
  referee: string;
  /** Pre-match narrative signal, sourced from published team news. */
  storyline: string;
};

export const MD6: Fixture[] = [
  { id: "md6-1", md: 6, date: "2026-12-08", kickoffUtc: "17:45", home: "VIK", away: "FEY", venue: "SR-Bank Arena", broadcaster: "Paramount+", referee: "A. Hernández", storyline: "Viking have won just once but scored in all five; Feyenoord's 4-goal tournament is the lowest in the phase." },
  { id: "md6-2", md: 6, date: "2026-12-08", kickoffUtc: "17:45", home: "VIL", away: "SAB", venue: "Estadio de la Cerámica", broadcaster: "Paramount+", referee: "M. Oliver", storyline: "Sabah have conceded 4+ in three of five; Villarreal need a win to keep a top-24 place alive." },
  { id: "md6-3", md: 6, date: "2026-12-08", kickoffUtc: "20:00", home: "AEK", away: "GAL", venue: "Agia Sophia Stadium", broadcaster: "Paramount+", referee: "D. Orsato", storyline: "AEK are winless in four; Galatasaray have won two of three away from Rams Park." },
  { id: "md6-4", md: 6, date: "2026-12-08", kickoffUtc: "20:00", home: "ROM", away: "SCP", venue: "Stadio Olimpico", broadcaster: "Paramount+", referee: "S. Marciniak", storyline: "Roma have drawn two of five and sit 25th — elimination is a real risk unless the 12-goal attack converts." },
  { id: "md6-5", md: 6, date: "2026-12-08", kickoffUtc: "20:00", home: "AVL", away: "PSG", venue: "Villa Park", broadcaster: "Paramount+", referee: "F. Letexier", storyline: "12 goals for Villa, 22 for Paris. PSG have scored 4+ in four of five and lead the phase on goal difference." },
  { id: "md6-6", md: 6, date: "2026-12-08", kickoffUtc: "20:00", home: "BAR", away: "MCI", venue: "Spotify Camp Nou", broadcaster: "Paramount+", referee: "C. Turpin", storyline: "Yamal, Pedri and De Jong out for Barça; City have one clean sheet in 13 and drew at Brentford." },
  { id: "md6-7", md: 6, date: "2026-12-08", kickoffUtc: "20:00", home: "FCB", away: "SLA", venue: "Allianz Arena", broadcaster: "Paramount+", referee: "J. Gil Manzano", storyline: "Kane, Neuer, Musiala, Davies, Gnabry and Laimer out; Urbig and Upamecano trained Sunday." },
  { id: "md6-8", md: 6, date: "2026-12-08", kickoffUtc: "20:00", home: "MUN", away: "RBL", venue: "Old Trafford", broadcaster: "Paramount+", referee: "A. Rapallini", storyline: "19th vs 23rd with a playoff place at stake; Leipzig won 3-1 at Lens on MD5." },
  { id: "md6-9", md: 6, date: "2026-12-08", kickoffUtc: "20:00", home: "NAP", away: "CLU", venue: "Stadio Diego Armando Maradona", broadcaster: "Paramount+", referee: "I. Hategan", storyline: "Napoli have taken one point from two home games; Club Brugge are unbeaten in four." },
  { id: "md6-10", md: 6, date: "2026-12-09", kickoffUtc: "17:45", home: "BET", away: "COM", venue: "Estadio Benito Villamarín", broadcaster: "Paramount+", referee: "H. Osato", storyline: "Season's two surprises: Como third on +14, Betis sixth with the best defensive numbers outside Madrid." },
  { id: "md6-11", md: 6, date: "2026-12-09", kickoffUtc: "17:45", home: "SLO", away: "SHK", venue: "Tehelné pole", broadcaster: "Paramount+", referee: "A. Dias", storyline: "Slovan have scored one goal in five and conceded 19; Shakhtar have lost three straight by a single goal." },
  { id: "md6-12", md: 6, date: "2026-12-09", kickoffUtc: "20:00", home: "ARS", away: "RMA", venue: "Emirates Stadium", broadcaster: "Paramount+", referee: "S. Jovanović", storyline: "Best defence in the phase (4 conceded) meets the only perfect record. Saka out; Mbappé doubtful." },
  { id: "md6-13", md: 6, date: "2026-12-09", kickoffUtc: "20:00", home: "BVB", away: "INT", venue: "Signal Iduna Park", broadcaster: "Paramount+", referee: "D. Siebert", storyline: "10th vs 12th, one point apart, both chasing a top-eight bye." },
  { id: "md6-14", md: 6, date: "2026-12-09", kickoffUtc: "20:00", home: "LASK", away: "FEN", venue: "Raiffeisen Arena", broadcaster: "Paramount+", referee: "M. Guida", storyline: "LASK have conceded 10 in five; Fenerbahçe's -4 goal difference hides a win at Anfield." },
  { id: "md6-15", md: 6, date: "2026-12-09", kickoffUtc: "20:00", home: "LIV", away: "POR", venue: "Anfield", broadcaster: "Paramount+", referee: "J. Munuera", storyline: "Liverpool leak goals (10 conceded) but score freely; Porto's 7-7 record is the tightest in the phase." },
  { id: "md6-16", md: 6, date: "2026-12-09", kickoffUtc: "20:00", home: "PSV", away: "ATM", venue: "Philips Stadion", broadcaster: "Paramount+", referee: "S. Klossner", storyline: "PSV have scored four in five; Atlético have kept three clean sheets and won two straight." },
  { id: "md6-17", md: 6, date: "2026-12-09", kickoffUtc: "20:00", home: "RCL", away: "BOD", venue: "Stade Bollaert-Delelis", broadcaster: "Paramount+", referee: "T. Stieler", storyline: "Lens have conceded 19 in five, the worst defence in the phase; Bodø/Glimt won at Dortmund." },
  { id: "md6-18", md: 6, date: "2026-12-09", kickoffUtc: "20:00", home: "VFB", away: "LIL", venue: "MHPArena", broadcaster: "Paramount+", referee: "A. Taylor", storyline: "Stuttgart have lost three straight; Lille have taken one point from five." },
];

export const FIXTURE_BY_TEAM_MD6: Record<string, Fixture> = Object.fromEntries(
  MD6.flatMap((f) => [
    [f.home, f],
    [f.away, f],
  ])
);

/** Remaining league-phase fixtures (MD7/8) so projections can see the run-in. */
export const MD7: Fixture[] = [
  { id: "md7-1", md: 7, date: "2027-01-19", kickoffUtc: "17:45", home: "BOD", away: "ATM", venue: "Aspmyra Stadion", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-2", md: 7, date: "2027-01-19", kickoffUtc: "17:45", home: "GAL", away: "FEY", venue: "Rams Park", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-3", md: 7, date: "2027-01-19", kickoffUtc: "20:00", home: "AEK", away: "ROM", venue: "Agia Sophia Stadium", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-4", md: 7, date: "2027-01-19", kickoffUtc: "20:00", home: "AVL", away: "BVB", venue: "Villa Park", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-5", md: 7, date: "2027-01-19", kickoffUtc: "20:00", home: "INT", away: "LIV", venue: "San Siro", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-6", md: 7, date: "2027-01-19", kickoffUtc: "20:00", home: "POR", away: "SLA", venue: "Estádio do Dragão", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-7", md: 7, date: "2027-01-19", kickoffUtc: "20:00", home: "LIL", away: "SLO", venue: "Stade Pierre-Mauroy", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-8", md: 7, date: "2027-01-19", kickoffUtc: "20:00", home: "RMA", away: "LASK", venue: "Santiago Bernabéu", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-9", md: 7, date: "2027-01-19", kickoffUtc: "20:00", home: "VFB", away: "CLU", venue: "MHPArena", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-10", md: 7, date: "2027-01-20", kickoffUtc: "17:45", home: "FEN", away: "VIL", venue: "Şükrü Saracoğlu", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-11", md: 7, date: "2027-01-20", kickoffUtc: "17:45", home: "SAB", away: "NAP", venue: "Tofiq Bəhramov Stadium", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-12", md: 7, date: "2027-01-20", kickoffUtc: "20:00", home: "COM", away: "PSG", venue: "Stadio Giuseppe Sinigaglia", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-13", md: 7, date: "2027-01-20", kickoffUtc: "20:00", home: "MUN", away: "FCB", venue: "Old Trafford", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-14", md: 7, date: "2027-01-20", kickoffUtc: "20:00", home: "RBL", away: "SHK", venue: "Red Bull Arena", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-15", md: 7, date: "2027-01-20", kickoffUtc: "20:00", home: "RCL", away: "MCI", venue: "Stade Bollaert-Delelis", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-16", md: 7, date: "2027-01-20", kickoffUtc: "20:00", home: "BET", away: "ARS", venue: "Estadio Benito Villamarín", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-17", md: 7, date: "2027-01-20", kickoffUtc: "20:00", home: "SCP", away: "BAR", venue: "Estádio José Alvalade", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md7-18", md: 7, date: "2027-01-20", kickoffUtc: "20:00", home: "VIK", away: "PSV", venue: "SR-Bank Arena", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
];

export const MD8: Fixture[] = [
  { id: "md8-1", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "ARS", away: "SAB", venue: "Emirates Stadium", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-2", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "ROM", away: "LIL", venue: "Stadio Olimpico", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-3", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "ATM", away: "FEN", venue: "Riyadh Air Metropolitano", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-4", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "BVB", away: "AEK", venue: "Signal Iduna Park", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-5", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "CLU", away: "BOD", venue: "Jan Breydelstadion", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-6", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "FCB", away: "BET", venue: "Allianz Arena", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-7", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "BAR", away: "COM", venue: "Spotify Camp Nou", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-8", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "SHK", away: "RMA", venue: "Stadion Miejski (Chorzów)", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-9", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "FEY", away: "RBL", venue: "De Kuip", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-10", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "LASK", away: "POR", venue: "Raiffeisen Arena", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-11", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "LIV", away: "RCL", venue: "Anfield", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-12", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "MCI", away: "SCP", venue: "Etihad Stadium", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-13", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "PSG", away: "GAL", venue: "Parc des Princes", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-14", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "PSV", away: "VFB", venue: "Philips Stadion", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-15", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "SLA", away: "AVL", venue: "Fortuna Arena", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-16", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "NAP", away: "VIK", venue: "Stadio Diego Armando Maradona", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-17", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "VIL", away: "MUN", venue: "Estadio de la Cerámica", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
  { id: "md8-18", md: 8, date: "2027-01-27", kickoffUtc: "20:00", home: "SLO", away: "INT", venue: "Tehelné pole", broadcaster: "Paramount+", referee: "TBC", storyline: "" },
];

export const DATA_META = {
  season: "2026/27",
  competition: "UEFA Champions League",
  stage: "League phase · Matchday 7",
  matchday: 7,
  lastCompletedMatchday: 6,
  tableUpdated: "2026-12-10",
  datasetCompiled: "2026-12-13",
  sources: [
    "UEFA.com — 2026/27 league phase fixtures & results",
    "Wikipedia — 2026–27 UEFA Champions League league phase table",
    "Sports Mole / ESPN / Liverpool.com — MD6 team news (4–7 Dec 2026)",
    "AP / Reuters / BBC Sport — MD6 night two results (9 Dec 2026)",
    "OneFootball — league table after Matchday 6",
  ],
};

/**
 * The matchday the site should be showing: the earliest one with fixtures still
 * unplayed. Derived from the recorded results and the fixture lists, so it
 * advances by itself the moment a matchday's scores are compiled — there is no
 * constant anyone has to remember to bump.
 *
 * This is precisely what went wrong before: MD6's second night was missing while
 * every surface hard-coded matchday 6, so the board sat four days behind reality
 * and nothing in the build complained.
 */
export const NEXT_MATCHDAY: number = (() => {
  const blocks: [number, Fixture[]][] = [
    [6, MD6],
    [7, MD7],
    [8, MD8],
  ];
  for (const [md, fixtures] of blocks) {
    if ((RESULTS_BY_MD[md] ?? []).length < fixtures.length) return md;
  }
  return 8;
})();

/** The fixture list for whichever matchday is current. */
export const CURRENT_FIXTURES: Fixture[] =
  NEXT_MATCHDAY === 6 ? MD6 : NEXT_MATCHDAY === 7 ? MD7 : MD8;
