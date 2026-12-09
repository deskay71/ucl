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
| `/` | Ranked card for every remaining fixture (MD6–8, matchday selector), delta feed, KPI strip, results-vs-predictions scorecard |
| `/standings` | Verified league table (MD1–5) + 4,000-run Monte Carlo qualification projections |
| `/teams` | Index of all 36 clubs with Elo, attack/defence rates, availability, projections and all three remaining fixtures |
| `/teams/[id]` | Per-club match log, goals chart, availability, sentiment, next fixture and all remaining matchdays |
| `/injuries` | Full availability board grouped by status, with modelled impact weights |
| `/sentiment` | Scored, weighted pre-matchday 6 story feed |
| `/live` | Matchday 6 in progress: night one graded, ratings refitted, tonight's nine re-priced, 30-market study |
| `/results` | All 99 completed matches + walk-forward backtest grading the model's own picks |
| `/knockout` | Simulated playoff → R16 → QF → SF → final bracket, with champion odds |
| `/knockout/[id]` | A club's most likely route to the trophy, round by round |
| `/model` | Methodology, provenance, worked example and limitations |
| `/api/card` | JSON snapshot: table, ranked card, every remaining fixture, each club's forward calendar, projections, knockout odds |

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

## Every remaining fixture, not just the next one

The terminal prices the whole forward calendar: 18 fixtures on each of matchdays 6, 7 and 8,
54 in total, plus the simulated knockout rounds. A matchday selector on `/` switches the
ranked board between them.

It covers **every club, not just one**. The remaining-fixtures board on `/` has two views:

- **By matchday** — the 54 fixtures in kick-off order, with 1X2 and the edge on the model's pick.
- **All 36 clubs** — one row per club, its MD6/MD7/MD8 opponent, the model's win probability in
  each, a red flag when availability is a problem at the next kick-off, and its top-8 bye odds.

Club pages carry a **forward calendar** listing all three remaining fixtures with the club's own
win probability and its own squad pressure at each date. `/api/card` exposes the same data as
`fixtures` (all 54) and `clubs` (36 calendars) alongside the ranked `card`.

The important part is *when* availability is read. The compiled team news is a matchday-6
snapshot, so using it unchanged for a January fixture would have Real Madrid missing Mbappé,
Konaté and Mendy on 19 January as well. Each injury record therefore carries an optional
`etaDate`, and `impactAt(injury, asOf)` weights it by date:

| Distance from the published return date | Weight |
| --- | --- |
| Still inside the ETA (`asOf ≤ etaDate`) | full modelled impact |
| Up to 28 days past it | ×0.25 — back, not yet match-fit |
| More than 28 days past it | 0 |

Records with no firm return date keep their full weight; there is nothing to wind down.

`expectedGoals` and `analyse` both pass `fixture.date` through, so the same club carries a
different squad-pressure multiplier on 9 December and on 19 January. Real Madrid's
availability goes from 33% pressure at Arsenal to 66% before the LASK fixture (Rodrygo and
Asencio still out) and 0% by matchday 8, and the xG means move with it.

Prices for matchdays 7 and 8 are less certain than matchday 6: they assume today's strength
ratings, today's form and today's team news with only published return dates applied. That
caveat is printed on the board itself.

## The matchday in flight

Matchday 6 is not a single event. Nine fixtures were played on 8 December and nine
tonight, so on the evening of the second night the site would be wrong twice over if it
kept serving a pre-matchday board and a complete-results page. `/live` models the real
state:

1. **Night one graded.** Each played fixture is settled against the pick the site
   published before kick-off — the MD1–5 model, not a refit, so the grade is a fair test
   of what a reader actually saw. The headline pick reads 6 of 9 against 6.8 expected,
   with six upsets.
2. **Coverage leg.** Alongside the edge-based pick, each graded row shows the likeliest
   non-overlapping market on the same match. This is the direct answer to a night when
   the favourites go 3 for 9: Bayern at 67% to beat Slavia missed, but a goals or
   double-chance leg on the same match still landed.
3. **Refit.** Elo, attack and defence are rebuilt on MD1–5 plus the nine night-one
   results. Bayern drops 41 Elo points; Slavia gains the same.
4. **Tonight re-priced.** The nine unplayed fixtures are priced off the refitted model.

One honest caveat, printed on the page: because each club plays once per matchday, none
of the 18 clubs that played last night appears tonight. The refit cannot move tonight's
prices much — its real effect lands on matchday 7. The page says that rather than
dressing up a rounding difference as an insight.

## Markets beyond 1X2 and goals

The market board now carries 30 settled markets, all from the same scoreline grid: draw
no bet, double chance, no-draw, two extra handicap bands, team totals, win-to-nil, Asian
handicap 0 and five correct scores. `npm run verify:live` re-settles 1,589 individual
market outcomes across the 54 backtest fixtures and checks the probabilities against how
often they actually landed.

`/live` publishes the whole study — hit rate versus mean modelled probability, per
market, with the calibration gap. The tightest are home win-to-nil (+0.3 pts), home
clean sheet (−1.5) and away team under 2.5 (+2.0); the widest is "favourite or draw"
on the away side (+13.7), which is the market that most directly profits from a night
of upsets.

Deliberately excluded: corners, throw-ins, goal kicks, cards and fouls. The repo holds
no per-match data for them, so any probability would be invented. An unvalidated number
is worse than no number.

## Corners, fouls and cards — a separate engine

`/markets` adds three side-stat markets on top of the goals model, and leaves the goals
model untouched. The dataset is **20,887 matches across 23 seasons** (2003/04–2025/26)
involving the 36 clubs, ingested by `scripts/ingest-side-stats.py` from
[football-data.co.uk](https://www.football-data.co.uk/) by way of a public mirror. Rows carry
source attribution, competition and season, and are de-duplicated on
(date, home, away, competition, season). Blank cells stay blank: a missing count is never
written as zero, and the coverage counters are published so a thin market can say so.

Each market is a multiplicative Poisson total (attack × defence, home and away means,
recency-weighted, shrunk toward parity). The validation protocol is the part that matters:

- **Walk-forward.** For each of the eight most recent seasons the model is refit on matches
  strictly before it, then scored. A club's future never informs its past.
- **Hyper-parameters chosen off-target.** Half-life and pooled-vs-home/away are selected on
  an inner window of older seasons only. The published score is the untouched outer window.
- **Baseline with no team information.** The fitted league mean applied to every match.
  Anything that does not beat that is shown as a statistic and is not priced.

Results of that protocol, which is why only one market carries a "validated" badge:

| Market | Brier skill | Seasons won | Calibration | Bias | Verdict |
|---|---|---|---|---|---|
| Cards | +6.0% | 8/8 | 2.1 pts | −0.0 | **validated** |
| Fouls | +12.2% | 8/8 | 9.9 pts | +1.7 | promising (runs high) |
| Corners | −0.9% | 3/8 | 3.8 pts | +0.0 | not validated — statistic only |

**SofaScore and Flashscore are not used.** Neither publishes a supported API. SofaScore's
own FAQ states it cannot share API access because its data is licensed from Opta and Stats
Perform, and both sites' terms prohibit automated collection, so building on their
undocumented endpoints would breach those terms and break without notice. The publisher
above is the one we are allowed to read, and it is credited on every surface that shows its
numbers.

`npm run verify:side-stats` runs 48 checks: row count against metadata, de-duplication,
chronological order, real club ids, coverage floors, calibration-bin accounting, the
verdict rule restated independently of the engine, probability integrity, and that clubs
with thin history render **unavailable** rather than a league-average guess.

## Running locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npx tsc --noEmit   # types
npm run verify            # re-reconcile the result set against the official table
npm run verify:backtest   # assert the backtest never sees the matchday it prices
npm run verify:knockout   # bracket arithmetic, monotonicity and reproducibility
npm run verify:upcoming   # all 54 fixtures and all 36 club calendars priced, date-banded availability
npm run verify:live       # in-progress matchday: split, grading, refit, tonight's card, market study
```

## Stack

Next.js 16 (app router) · React 19 · Tailwind CSS 4 (CSS-first `@theme` tokens) ·
TypeScript strict · zero runtime data dependencies — every figure is computed at build/request
time from `data/*.ts` and `lib/model.ts`.
