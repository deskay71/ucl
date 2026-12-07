/**
 * Sentiment layer — pre-Matchday 6.
 *
 * Each headline is a real, published story about this season's league phase.
 * `score` is the modelled directional signal for the club (−1 … +1) and
 * `weight` scales the confidence the model places in that story.
 * `category` drives the colour coding in the terminal.
 */

export type SentimentCategory =
  | "team-news"
  | "form"
  | "manager"
  | "market"
  | "schedule"
  | "disciplinary"
  | "narrative";

export type SentimentItem = {
  id: string;
  teamId: string;
  headline: string;
  category: SentimentCategory;
  /** −1 (strongly negative) … +1 (strongly positive) for the club. */
  score: number;
  weight: number;
  published: string;
  source: string;
  detail: string;
};

export const SENTIMENT: SentimentItem[] = [
  {
    id: "s-ars-1", teamId: "ARS", category: "form",
    headline: "Five straight draws — Arsenal's longest stalemate run since 1998",
    score: -0.55, weight: 0.9, published: "2026-12-06", source: "ByteWire News",
    detail: "1-1 at Tottenham made it five draws in a row in all competitions. Arteta called the Madrid fixture the moment to \"break the cycle\", but only one win since the November international break.",
  },
  {
    id: "s-ars-2", teamId: "ARS", category: "team-news",
    headline: "Saka and Zubimendi both ruled out; Saliba ready to start",
    score: -0.3, weight: 0.85, published: "2026-12-07", source: "Arsenal Core",
    detail: "Saka (quad) is still weeks from team training and Zubimendi (hamstring) is targeting Bournemouth. Saliba played 90 minutes at Brentford on his return from a five-month back problem and should partner Gabriel.",
  },
  {
    id: "s-ars-3", teamId: "ARS", category: "narrative",
    headline: "Best defensive record in the phase — four goals conceded in five",
    score: 0.6, weight: 0.8, published: "2026-12-06", source: "NBC Sports",
    detail: "Arsenal have conceded fewer than any side in the league phase and are unbeaten, but three of their five games have finished level.",
  },
  {
    id: "s-rma-1", teamId: "RMA", category: "team-news",
    headline: "Mbappé a doubt after thigh discomfort at San Mamés",
    score: -0.5, weight: 0.95, published: "2026-12-06", source: "Sports Mole",
    detail: "Mbappé was left out of the XI against Athletic and only appeared from the bench. Madrid are monitoring him ahead of the trip to the Emirates. Konaté (calf) is already out.",
  },
  {
    id: "s-rma-2", teamId: "RMA", category: "form",
    headline: "Only perfect record left in the league phase — 5 wins from 5",
    score: 0.7, weight: 0.9, published: "2026-12-06", source: "UEFA.com",
    detail: "18 scored, 8 conceded, +10. A result in London effectively secures a top-eight bye and a seeded round-of-16 place.",
  },
  {
    id: "s-bar-1", teamId: "BAR", category: "team-news",
    headline: "Pedri out 10–15 days with adductor strain — first match missed all season",
    score: -0.7, weight: 0.95, published: "2026-12-07", source: "Mundo Deportivo",
    detail: "Pedri had logged 1,460 minutes this season, third-most in the squad. Rodri and Gavi are the only fully fit midfielders to start against City.",
  },
  {
    id: "s-bar-2", teamId: "BAR", category: "team-news",
    headline: "Yamal and De Jong already sidelined; Cancelo awaiting scan results",
    score: -0.6, weight: 0.9, published: "2026-12-06", source: "Goal.com",
    detail: "Yamal is not expected back until after the festive break. Cancelo played the full 90 against Celta in discomfort and Barcelona have delayed any statement.",
  },
  {
    id: "s-bar-3", teamId: "BAR", category: "form",
    headline: "Eight straight wins before Celta; Raphinha has 20 La Liga goals",
    score: 0.65, weight: 0.85, published: "2026-12-05", source: "ESPN",
    detail: "Flick's attack has been the hallmark of the campaign. Raphinha reached 100 Barcelona goals in his 196th appearance and scored twice off the bench on Saturday.",
  },
  {
    id: "s-mci-1", teamId: "MCI", category: "form",
    headline: "One clean sheet in 13 matches — and a late collapse at Brentford",
    score: -0.45, weight: 0.85, published: "2026-12-06", source: "ESPN",
    detail: "City led through a Haaland penalty but conceded an 88th-minute equaliser via a deflection. Maresca's side have won just one of their last six.",
  },
  {
    id: "s-mci-2", teamId: "MCI", category: "team-news",
    headline: "Semenyo back in the XI; Nunes still missing",
    score: 0.15, weight: 0.6, published: "2026-12-06", source: "ESPN",
    detail: "Antoine Semenyo returned to the starting lineup at Brentford after his knee injury. Matheus Nunes remains out with an unspecified problem.",
  },
  {
    id: "s-fcb-1", teamId: "FCB", category: "team-news",
    headline: "Kane, Neuer, Musiala, Davies, Gnabry and Laimer all unavailable",
    score: -0.85, weight: 0.95, published: "2026-12-06", source: "Sports Mole",
    detail: "Kane (ankle) had four goals and three assists in the phase. Third-choice keeper Sven Ulreich, 38, kept a clean sheet against Paderborn. Kimmich returns from domestic suspension.",
  },
  {
    id: "s-fcb-2", teamId: "FCB", category: "schedule",
    headline: "Four games in nine days — Kompany concedes fatigue is a factor",
    score: -0.5, weight: 0.8, published: "2026-12-04", source: "Bavarian Football Works",
    detail: "Kompany described the squad as \"a bit tired\" after a 1-0 win over Paderborn. Urbig and Upamecano trained partially on Sunday, raising hopes of a return for Slavia.",
  },
  {
    id: "s-liv-1", teamId: "LIV", category: "form",
    headline: "3-0 down at Chelsea — Iraola's side \"simply didn't show up\"",
    score: -0.6, weight: 0.9, published: "2026-12-06", source: "Liverpool.com",
    detail: "Liverpool have scored 17 in five UCL games but conceded 10. The weekend performance was their worst of the campaign and came with the top-eight race on the line.",
  },
  {
    id: "s-liv-2", teamId: "LIV", category: "team-news",
    headline: "Gakpo and Gravenberch face late tests; Mac Allister and Barcola return",
    score: 0.1, weight: 0.7, published: "2026-12-06", source: "Liverpool.com",
    detail: "Both Gakpo (sole) and Gravenberch (heel) have been out for weeks. Mac Allister and Barcola missed Leeds through league suspensions only and are free for Porto.",
  },
  {
    id: "s-por-1", teamId: "POR", category: "team-news",
    headline: "Giménez an ankle doubt after hobbling through the Santa Clara draw",
    score: -0.4, weight: 0.75, published: "2026-12-06", source: "Liverpool.com",
    detail: "Porto let a two-goal lead slip for a 2-2 draw. Tests will decide whether the striker travels to Anfield.",
  },
  {
    id: "s-psg-1", teamId: "PSG", category: "form",
    headline: "22 goals in five — only Real Madrid have more points",
    score: 0.7, weight: 0.9, published: "2026-12-06", source: "UEFA.com",
    detail: "6-1, 4-2, 4-2, 6-0 and a 2-2 with Roma. PSG lead the phase on goal difference (+15) and have scored four or more in four of five.",
  },
  {
    id: "s-com-1", teamId: "COM", category: "narrative",
    headline: "Fabregas has Como third on +14 in their first league phase",
    score: 0.75, weight: 0.9, published: "2026-12-03", source: "Paramount+",
    detail: "Including a 9-1 win at Lens. Como's only defeat was a 3-2 reverse at Feyenoord in October.",
  },
  {
    id: "s-bet-1", teamId: "BET", category: "narrative",
    headline: "Betis sixth on 12 points with Isco pulling the strings",
    score: 0.5, weight: 0.8, published: "2026-12-03", source: "Paramount+",
    detail: "Four goal contributions from the veteran playmaker. Betis have lost once — 2-1 at Dortmund on MD4.",
  },
  {
    id: "s-rom-1", teamId: "ROM", category: "narrative",
    headline: "Roma 25th and facing elimination with 12 goals already scored",
    score: -0.5, weight: 0.85, published: "2026-12-03", source: "Paramount+",
    detail: "The joint-third-highest scorers in the phase are outside the playoff places. Two draws and a 4-0 win over Slovan have not been enough.",
  },
  {
    id: "s-nap-1", teamId: "NAP", category: "form",
    headline: "Napoli have taken one point from two home UCL games",
    score: -0.45, weight: 0.8, published: "2026-12-03", source: "UEFA.com",
    detail: "A 0-1 loss to Arsenal and a 2-2 with City. Napoli are 28th and need to beat Club Brugge at the Maradona to stay alive.",
  },
  {
    id: "s-gal-1", teamId: "GAL", category: "form",
    headline: "Galatasaray have won two of three away from Rams Park",
    score: 0.4, weight: 0.7, published: "2026-12-03", source: "UEFA.com",
    detail: "Wins at Lille and at Aston Villa, plus a 3-1 MD1 loss at Sporting. The away record is doing the heavy lifting.",
  },
  {
    id: "s-fen-1", teamId: "FEN", category: "market",
    headline: "Fenerbahçe: −4 goal difference, yet a win at Anfield",
    score: 0.3, weight: 0.65, published: "2026-12-03", source: "UEFA.com",
    detail: "A 6-0 defeat at Villa Park skews the numbers. Fener have won two of five and sit 16th, in a seeded playoff spot.",
  },
  {
    id: "s-clu-1", teamId: "CLU", category: "form",
    headline: "Club Brugge unbeaten in four after losing MD1 to Villa",
    score: 0.45, weight: 0.75, published: "2026-12-03", source: "UEFA.com",
    detail: "Wins over Inter, Lens, PSV and a narrow 3-0 loss at Liverpool. 11 goals scored from a 13th-place berth.",
  },
  {
    id: "s-mun-1", teamId: "MUN", category: "narrative",
    headline: "United 19th and clinging to the last playoff spot",
    score: -0.4, weight: 0.8, published: "2026-12-03", source: "Paramount+",
    detail: "A 4-0 win over Sabah is the high point. Since then: losses to Atlético and Como, then draws with Roma and Sporting.",
  },
  {
    id: "s-rbl-1", teamId: "RBL", category: "form",
    headline: "Leipzig won 3-1 at Lens to stay in the playoff places",
    score: 0.35, weight: 0.7, published: "2026-11-25", source: "UEFA.com",
    detail: "A response to back-to-back defeats by Real Madrid and City. Leipzig are 23rd, level on points with United.",
  },
  {
    id: "s-bvb-1", teamId: "BVB", category: "form",
    headline: "Dortmund unbeaten in four and within reach of a top-eight bye",
    score: 0.5, weight: 0.8, published: "2026-11-25", source: "UEFA.com",
    detail: "The 1-1 with Arsenal followed wins over Villarreal, Sabah and Betis. Only a 1-0 home loss to Bodø/Glimt blemishes the run.",
  },
  {
    id: "s-int-1", teamId: "INT", category: "form",
    headline: "Inter have won three straight and conceded twice in five",
    score: 0.55, weight: 0.8, published: "2026-11-25", source: "UEFA.com",
    detail: "A 3-0 win over Feyenoord made it three in a row, all with clean sheets except the 2-0 over Stuttgart. 10 goals scored.",
  },
  {
    id: "s-scp-1", teamId: "SCP", category: "form",
    headline: "Sporting have taken 10 points but lost twice to LASK and Shakhtar-adjacent rivals",
    score: 0.1, weight: 0.6, published: "2026-11-25", source: "UEFA.com",
    detail: "Wins over Galatasaray, Lens and Shakhtar. Defeats at LASK (3-2) and at Bayern (1-2) leave them ninth, one point off a bye.",
  },
  {
    id: "s-lask-1", teamId: "LASK", category: "form",
    headline: "LASK have conceded 10 in five and lost three of their last four",
    score: -0.5, weight: 0.75, published: "2026-11-24", source: "UEFA.com",
    detail: "A 6-3 defeat at Liverpool and a 4-0 win over Slovan are the extremes. LASK sit 21st.",
  },
  {
    id: "s-bod-1", teamId: "BOD", category: "narrative",
    headline: "Bodø/Glimt won at Dortmund and at LASK without conceding",
    score: 0.4, weight: 0.7, published: "2026-11-24", source: "UEFA.com",
    detail: "5-0 down at Bayern in MD1, then 7 points from four. Eight goals conceded in five.",
  },
  {
    id: "s-vil-1", teamId: "VIL", category: "form",
    headline: "Villarreal have conceded 14 — only Lens and Slovan are worse",
    score: -0.55, weight: 0.8, published: "2026-11-25", source: "UEFA.com",
    detail: "The 6-0 at PSG and a 4-3 home defeat to Liverpool bookend a leaky campaign. 24th, one point from the last playoff place.",
  },
  {
    id: "s-sab-1", teamId: "SAB", category: "form",
    headline: "Sabah have conceded four or more in three of five",
    score: -0.6, weight: 0.75, published: "2026-11-24", source: "UEFA.com",
    detail: "The 4-0 win over 10-man Slavia is their only points return. −9 goal difference.",
  },
  {
    id: "s-sla-1", teamId: "SLA", category: "form",
    headline: "Slavia's xG edge over Arsenal in defeat showed the gap is not technical",
    score: -0.3, weight: 0.7, published: "2026-12-06", source: "FreeTips",
    detail: "2.11–1.49 xG and an 18–12 shot edge in a 2-1 home loss to Arsenal. Slavia are 35th with one point, but create chances.",
  },
  {
    id: "s-slo-1", teamId: "SLO", category: "form",
    headline: "One goal scored, 19 conceded in five games",
    score: -0.85, weight: 0.9, published: "2026-11-25", source: "UEFA.com",
    detail: "Bottom of the phase with zero points. A 1-6, 0-3, 0-4, 0-4 and 0-2.",
  },
  {
    id: "s-rcl-1", teamId: "RCL", category: "form",
    headline: "Lens have conceded 19 — the worst defence in the league phase",
    score: -0.8, weight: 0.85, published: "2026-11-25", source: "UEFA.com",
    detail: "A 9-1 defeat at Como is the low point. Their only win was 3-2 over Slavia in MD1.",
  },
  {
    id: "s-fey-1", teamId: "FEY", category: "form",
    headline: "Feyenoord have scored four goals in five games",
    score: -0.6, weight: 0.8, published: "2026-11-24", source: "UEFA.com",
    detail: "Nine conceded against Barcelona in MD1 alone. A 3-2 win over Como is the only bright spot.",
  },
  {
    id: "s-psv-1", teamId: "PSV", category: "form",
    headline: "PSV have scored four in five and sit 30th",
    score: -0.55, weight: 0.8, published: "2026-11-24", source: "UEFA.com",
    detail: "A 5-1 loss in Madrid followed a 1-0 home win over Porto. The Dutch champions have not scored more than once in a game.",
  },
  {
    id: "s-aek-1", teamId: "AEK", category: "form",
    headline: "AEK are winless in four since beating LASK in MD1",
    score: -0.5, weight: 0.75, published: "2026-11-24", source: "UEFA.com",
    detail: "Goals in four straight games but 12 conceded. 31st and needing a win over Galatasaray to keep hope alive.",
  },
  {
    id: "s-atl-1", teamId: "ATM", category: "form",
    headline: "Atlético have kept three clean sheets and won two straight",
    score: 0.45, weight: 0.75, published: "2026-11-25", source: "UEFA.com",
    detail: "Five goals conceded in five — the second-best defensive record in the phase after Arsenal. Only 6 scored, though.",
  },
  {
    id: "s-shk-1", teamId: "SHK", category: "form",
    headline: "Shakhtar have lost three straight by a single goal",
    score: -0.35, weight: 0.7, published: "2026-11-25", source: "UEFA.com",
    detail: "1-0 to Inter, 1-0 to Sporting, 1-0 to Fenerbahçe. Four goals scored all campaign.",
  },
  {
    id: "s-vik-1", teamId: "VIK", category: "narrative",
    headline: "Viking drew 3-3 with Bayern and scored in all five",
    score: 0.25, weight: 0.65, published: "2026-11-25", source: "UEFA.com",
    detail: "Nine goals scored from 27th place, including four against Sabah. Nine conceded in the first two games.",
  },
  {
    id: "s-stu-1", teamId: "VFB", category: "form",
    headline: "Stuttgart have lost three straight after a 3-1 MD1 win",
    score: -0.5, weight: 0.75, published: "2026-11-24", source: "UEFA.com",
    detail: "Galatasaray, Atlético and Inter have all taken points off them. Seven goals scored and six conceded.",
  },
  {
    id: "s-lil-1", teamId: "LIL", category: "form",
    headline: "Lille have one point from five and lost 3-0 at Arsenal",
    score: -0.6, weight: 0.8, published: "2026-11-25", source: "UEFA.com",
    detail: "Their only point was a 1-1 in Bodø. A 2-1 win at Bayern is the anomaly of the entire phase.",
  },
];

export const sentimentFor = (teamId: string) => SENTIMENT.filter((s) => s.teamId === teamId);

/** Weighted net sentiment, clamped to −1 … +1. */
export function netSentiment(teamId: string): number {
  const items = sentimentFor(teamId);
  if (!items.length) return 0;
  const totalWeight = items.reduce((s, i) => s + i.weight, 0);
  const weighted = items.reduce((s, i) => s + i.score * i.weight, 0);
  return Math.max(-1, Math.min(1, weighted / (totalWeight || 1)));
}

export const CATEGORY_META: Record<SentimentCategory, { label: string; tone: string }> = {
  "team-news": { label: "Team news", tone: "bad" },
  form: { label: "Form", tone: "info" },
  manager: { label: "Manager", tone: "warn" },
  market: { label: "Market", tone: "info" },
  schedule: { label: "Schedule", tone: "warn" },
  disciplinary: { label: "Disciplinary", tone: "bad" },
  narrative: { label: "Narrative", tone: "good" },
};
