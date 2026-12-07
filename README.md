# ucl — UCL Edge: 2026/27 Champions League pre-match terminal

A quantitative research terminal for the **2026/27 UEFA Champions League league phase**, built
as a Champions-League-only system in the shape of a pre-stake terminal. It replaces multi-league
betting feeds with a single competition and a much deeper statistical, availability and sentiment
layer.

Live: deployable as-is to Vercel (`next build` → 45 prerendered routes).

---

## What it does

| Page | Purpose |
| --- | --- |
| `/` | Ranked matchday 6 card, pre-stake delta feed, KPI strip, results-vs-predictions scorecard |
| `/standings` | Verified league table (MD1–5) + 4,000-run Monte Carlo qualification projections |
| `/teams` | Index of all 36 clubs with Elo, attack/defence rates, availability, projections |
| `/teams/[id]` | Per-club match log, goals chart, availability, sentiment, MD6 model output |
| `/injuries` | Full availability board grouped by status, with modelled impact weights |
| `/sentiment` | Scored, weighted pre-matchday 6 story feed |
| `/results` | All 90 completed matches + walk-forward backtest grading the model's own picks |
| `/knockout` | Simulated playoff → R16 → QF → SF → final bracket, with champion odds |
| `/knockout/[id]` | A club's most likely route to the trophy, round by round |
| `/model` | Methodology, provenance, worked example and limitations |
| `/api/card` | JSON snapshot: table, ranked card, probabilities, projections |

## The model

1. **Elo**, seeded from 2026 UEFA coefficients, updated across all 90 completed matches
   with a `log(|GD| + 1) + 1` margin multiplier.
2. **Attack / defence multipliers** — goals per game ÷ league mean, shrunk **72%** toward 1.00
   because five matches is a small sample.
3. **Expected goals** — league baseline × own attack × opponent defence, blended 25% toward the
   Elo-implied supremacy.
4. **Availability** — squad pressure (summed injury impact ÷ 4, capped) multiplies expected goals
   by `1 − 0.28 × pressure`.
5. **Sentiment drift** — weighted net score (−1…+1) shifts expected goals by at most 5%.
6. **Dixon–Coles scoreline grid** (ρ = −0.06) — every market (1X2, totals, BTTS, handicaps, clean
   sheets) is a sum over one internally consistent 10×10 matrix.
7. **Market comparison** — consensus probability = model probability displaced by a deterministic
   per-market bias, then an overround is applied to produce an offered price.
   `edge = p × price − 1`.
8. **Monte Carlo** — 4,000 seeded seasons over the remaining 54 fixtures for qualification bands.

## Data

Real, hand-verified and cited in-app.

- **Results:** all 90 matches of MD1–5, reconstructed per club and reconciled **line by line**
  against UEFA's published table — every club's W-D-L, GF and GA matches exactly.
  (`scripts/verify-data.ts` re-runs this reconciliation.)
- **Fixtures:** full MD6–8 schedule with kick-offs, venues and referees.
- **Availability:** ~60 injury, suspension and eligibility records compiled from published team
  news and match sheets, 4–7 December 2026 (Sports Mole, ESPN, Liverpool.com, Goal.com, transfer
  market match sheets).
- **Sentiment:** ~45 real published headlines about the current campaign, each scored and weighted.

## Road to the final

`lib/knockout.ts` plays the league phase out to matchday 8, then applies the real
2026/27 bracket to the resulting table: 9th–24th into a knockout playoff, 1st–8th
joining at the round of 16, an open draw from the quarter-finals, and a neutral final.
Ties are two legs with away goals abolished; a level aggregate goes to extra time and
then penalties. Every tie reuses `xgFromRatings`, so the bracket inherits the league-phase
model rather than adding a second set of assumptions.

4,000 tournaments at seed `20261208`: PSG 36.6% to lift the trophy, Como 24.3%, Real
Madrid 8.3%. `npm run verify:knockout` pins the bracket arithmetic — 16 playoff places,
16 R16 places, 8 quarter-finalists, 4 semi-finalists, 2 finalists and exactly 1 champion,
with reach probabilities that must fall round by round for every club.

## The backtest

`lib/backtest.ts` re-prices matchdays 3–5 using a model refitted **only** on results
available before each matchday kicked off — ratings, attack/defence rates and the league
scoring environment all rebuilt from the truncated set. It takes the same pick the live
card would take and grades it against what happened: **34/54 (63.0%) against 65.4%
expected**, a calibration gap of −1.3 on 54 picks.

Availability and sentiment are deliberately switched off: the compiled injury and headline
boards describe matchday 6, so using them to grade MD3 would leak the future backwards.
`npm run verify:backtest` pins that gate — the same fixture priced alone or inside the
full walk must produce an identical pick.

## Honest limitations

- Prices are **model-estimated**, not live bookmaker quotes. There are no affiliate links and no
  stake recommendations anywhere in the product.
- Five matches per club is a small sample; shrinkage mitigates but cannot fix this.
- The model cannot see official XIs, weather, travel, illness or refereeing style.
- Sentiment scoring is a human judgement and is capped at a ±5% influence on purpose.
- MD1–5 pre-match probabilities were not archived, so the scorecard grades **model structure**
  against actual results rather than claiming a historical strike rate.

## Running locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npx tsc --noEmit   # types
npm run verify            # re-reconcile the result set against the official table
npm run verify:backtest   # assert the backtest never sees the matchday it prices
npm run verify:knockout   # bracket arithmetic, monotonicity and reproducibility
```

## Stack

Next.js 16 (app router) · React 19 · Tailwind CSS 4 (CSS-first `@theme` tokens) ·
TypeScript strict · zero runtime data dependencies — every figure is computed at build/request
time from `data/*.ts` and `lib/model.ts`.
