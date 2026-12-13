# PROMPT: Upgrade my sports prediction model to the UCL Edge engine standard

You are upgrading an existing sports prediction model. Below is a complete specification of a
reference implementation ("UCL Edge", a Champions League prediction engine) that is known to work.
Your job is to port the transferable parts of it into my model, and to refuse to ship anything that
fails the validation gates described here.

**Read this whole spec before writing code. Then follow the build order at the end.**

---

## 0. Non-negotiable design principles

These are the rules that make the reference engine trustworthy. Violating any one of them breaks it.

1. **One grid, every market.** All markets must be derived by summing over the *same* underlying
   scoreline/joint distribution. Never price two markets independently — they will contradict each
   other. OneX2, totals, handicaps, BTTS and correct score must all come from one matrix.

2. **Unavailable, not estimated.** If you lack the data to price a market honestly, return
   `available: false` with a human-readable `reason`. Never interpolate, never guess, never fill a
   number so the UI looks complete.

3. **Missing information must not be a bonus.** An entity with no researched data gets the
   *population mean* of the researched entities — not a perfect score. Otherwise "nobody looked this
   up" silently becomes a competitive advantage. This is a real bug class; guard against it.

4. **If it doesn't beat a naive baseline, it gets no price.** Not a small price, not a caveated
   price. No price. Show the market as studied-but-unvalidated.

5. **Walk-forward or it doesn't count.** Any historical evaluation must price each event using only
   information available *before* that event started. One shared function must serve both the live
   and historical paths, so they cannot silently diverge.

6. **State your own calibration honestly in the UI.** If live scoring has produced fewer hits than
   the model's own expected hit rate, say so on the page. Do not hide a negative gap.

7. **Every number is traceable** to a source, a formula, or a test. Where it isn't, say so.

---

## 1. Layer 1 — Strength ratings (Elo)

Generic: works for any two-sided sport with a result.

```
HOME_ADVANTAGE_POINTS = 55      // tune per sport/competition
K = 24
INITIAL_RATING = 1450 + (seeding_coefficient_normalised × 200)
```

Rating update after each completed event:

```
expected = 1 / (1 + 10 ** ((opponentRating − (ownRating + HOME_ADVANTAGE_POINTS)) / 400))
delta    = K × marginMultiplier × (actualResult − expected)
```

`actualResult` is 1 for a win, 0.5 for a draw, 0 for a loss.

`marginMultiplier = log(abs(margin) + 1) + 1` — a blowout moves ratings more than a narrow win, with
diminishing returns so one freak result can't dominate.

**Portability:** seed from whatever rating a governing body publishes (UEFA coefficient, FIFA ranking,
league position). Collapse to plain 1500 if the sport has no published rating.

---

## 2. Layer 2 — Scoring rates (attack / defence multipliers)

```
attack  = SHRINK × (goalsFor     / games / leagueAvgPerTeam) + (1 − SHRINK)
defence = SHRINK × (goalsAgainst / games / leagueAvgPerTeam) + (1 − SHRINK)
SHRINK  = 0.72
```

The shrink factor is essential. With only ~6 games of history, multipliers must be pulled back toward
league average, or a lucky result makes a mid-table side look elite. **Tune `SHRINK` to the number of
events actually observed** — fewer events ⇒ shrink harder.

---

## 3. Layer 3 — The scoreline grid (the architectural core)

Combine ratings into two expected scores, then build a full joint matrix.

For goal-like sports, use **Dixon–Coles**: independent Poisson with a low-score correction.

```
P(x, y) = poisson(x; λ_home) × poisson(y; λ_away) × tau(x, y)

tau(x,y) = 1 − (λ_home × λ_away × ρ)   when x=0, y=0
         = 1 + (λ_home × ρ)            when x=0, y=1
         = 1 + (λ_away × ρ)            when x=1, y=0
         = 1 − ρ                       when x=1, y=1
         = 1                           otherwise
ρ = −0.06
```

`ρ` corrects Poisson's known failure: it underestimates 0-0 and 1-1. Build a **10×10 grid** (scores
0–9 each), then normalise so the whole matrix sums to 1.

Before building the grid, blend slightly toward the Elo-implied supremacy so a side that keeps winning
narrowly is not under-rated by raw goal counts:

```
eloRatio = 0.5 + (p_home − 0.5) × 0.9
λ_home = 0.75 × λ_home + 0.25 × (λ_home + λ_away) × eloRatio
λ_away = 0.75 × λ_away + 0.25 × (λ_home + λ_away) × (1 − eloRatio)
```

**For non-goal sports:** keep the architecture, swap the distribution. Basketball needs a
higher-mean, higher-variance model (negative binomial) — but the rule "one matrix, aggregate over
cells" is the piece that matters and it never changes.

### Deriving every market from the grid

Write a single settlement function and a single grid-aggregation function. Structure:

```
settles(marketKey, homeScore, awayScore) -> boolean

P(market) = Σ over all cells where settles(marketKey, x, y) is true, of grid[x][y]
```

Implement **one** `settles()` used by *both* the pricing path and the backtest grading path. This is
the anti-drift pattern: a market is graded by literally the same code that priced it, so a pricing bug
cannot hide behind a matching grading bug. (A real bug this catches: team-total markets computed from
the *match* total but graded on the *team's own* score. Every price wrong, no test failing, because
both sides were consistently wrong.)

---

## 4. Layer 4 — Availability / team news

Per-absentee record: `impact ∈ [0,1]` = share of on-field value removed, plus an optional published
return date.

```
pressure      = min(1, Σ impact / DIVISOR)          // DIVISOR = 4.0 for football
availability  = 1 − SEVERITY × pressure             // SEVERITY = 0.28
λ_team        = λ_team × availability
```

So a full crisis still scores at ~72% of normal rate. It never goes to zero — that would be absurd.

**Record decay against the event date, not today:**

```
if status == "returned":                   return impact
if no published return date:               return impact      // silence ≠ recovery
if eventDate <= returnDate:                return impact      // still inside ETA
if eventDate − returnDate <= 28 days:      return impact × 0.25   // back but not match-fit
else:                                      return 0
```

**Crisis labelling bands** (drives UI colour):

```
< 0.08  "Full strength"   < 0.22  "Minor absences"
< 0.40  "Depleted"        < 0.60  "Heavily rotated"     else "Crisis"
```

**Mandatory guard:** entities with no compiled data must receive the **mean availability of all
compiled entities**, never `1.0`. Display the coverage honestly, e.g. "Team news compiled for 28 of
36 clubs", and list the uncovered ones by name. Do not imply they are fully fit.

**Sourcing discipline** (port the discipline, not the data):
- Prefer official competition squad lists, governing-body injury reports, and club statements.
- Use aggregator/tracker sites for *facts only*: who is out, since when, expected back when.
- Cross-check a journalist's claim against a club or manager statement before encoding it.
- Every record carries its own `source` and `date`. One source = one degree of doubt; say so.
- Capture **returns** ("back in training", "cleared") as first-class records, not just absences.

---

## 5. Layer 5 — Sentiment / narrative drift

A stream of real published headlines, each scored by hand:

```
score  ∈ [−1, +1]   directional signal for the entity
weight ∈ [ 0,  1]   confidence the model places in the story

netSentiment = Σ(score × weight) / Σ(weight)      // clamped to [−1, +1]
```

Enter it as a **small drift on the difference between the two sides**, never on one side:

```
λ_home ×= 1 + (sentiment_home − sentiment_away) × DRIFT     // DRIFT = 0.05
λ_away ×= 1 + (sentiment_away − sentiment_home) × DRIFT
```

The cap is the point: narrative nudges a price, it never dominates one.

**Design insight worth preserving:** keep availability and sentiment as *separate* layers and let them
disagree in public. When a side has a decimated squad but glowing press coverage, that contradiction is
the most informative thing on the board — display both numbers rather than averaging them into one
mushy score. Do **not** let sentiment quietly "cover for" injuries.

Worked contrast from the reference implementation, same date:

| Entity | Availability | Sentiment | Reading |
|---|---|---|---|
| Bayern | 0.720 | −0.69 | Aligned bearish — double penalty |
| Man United | 0.769 | −0.40 | Aligned, milder |
| Atlético | 0.804 | **+0.45** | **Contradiction** — decimated but bullish |
| PSG | 0.832 | **+0.70** | **Strong contradiction** |

Availability dominates the ±5% drift, so a bullish press never rescues a squad in crisis — but the
disagreement is surfaced, not hidden.

---

## 6. Coverage spread (implied companion markets)

**Purpose:** after the headline pick, show which *other* markets follow logically if that pick is
correct — with conditional probability and "lift" over the standalone price.

```
P(leg | pick) = Σ P(cell) where pick AND leg both settle
                ─────────────────────────────────────────────
                Σ P(cell) where pick settles
```

```
lift = P(leg | pick) − P(leg)
```

Classification:

```
entailed     : joint mass == pick mass (within 1e-9)        // implication, e.g. Home win ⇒ No draw
conflicting  : conditional <= 1e-12  OR  lift <= −0.02      // needs the pick to FAIL
reinforcing  : lift >= +0.02
independent  : otherwise
```

**The classification must be driven by lift, never by the raw conditional.** A low-probability leg that
the pick *raises* is reinforcing, not conflicting. (A real bug from the reference build: an early rule
"conditional < 0.2 ⇒ conflicting" labelled Over 3.5 at 17% but **+3 pts lift** as conflicting. Wrong.)

Also: **conditional probability of exactly 0 is legitimate**, not an error — it means the leg is
mutually exclusive with the pick. Classify it `conflicting` and move on.

Sort display order: reinforcing → entailed → independent → conflicting.

**Honesty requirements:**
- The pick must never appear as its own leg.
- Label entailed legs as *already implied* — buying them is paying twice for one opinion.
- State plainly that correlated legs are **one position, not several**. Do not present the spread as
  extra value.
- The spread can never be more reliable than the price it conditions on.

**Required test:** recompute every conditional leg by brute force over the raw grid and assert equality.

---

## 7. Validation harness (the most valuable component — build this early)

### 7a. Walk-forward backtest

- Refit the model as of each historical event, using only prior results.
- Price from that snapshot. Never let the snapshot see its own outcome.
- Use **one** pricing function for live and historical. Two code paths = two behaviours.
- **Leakage rule:** any input board that was compiled *after* the evaluation period must be scored as
  neutral for the backtest, not applied. (The reference engine disables availability and sentiment for
  the backtest specifically because both describe a later matchday and would leak the future backwards.)

Report, at minimum:
```
graded count, hits, hitRate, expectedHitRate, calibrationGap = hits − Σ expectedProb
```
`calibrationGap < 0` means the model is over-confident. **Print it in the UI.**

### 7b. Side-market skill gate

For each market, nested walk-forward:
1. Outer window = held-out seasons; inner window = hyperparameter selection inside it.
2. Baseline = a model with **no entity-specific information** (population home/away means).
3. Score with Brier skill against that baseline.

```
verdict = "validated"                if skill >= 0.02 AND calibrationGap <= 0.05
        | "promising"                if skill >= 0.005
        | "not-better-than-base-rate"
```

Only `validated` gets a price. `promising` is shown as an estimate with the caveat attached.
`not-better-than-base-rate` gets no number at all.

Real spread from the reference engine, to calibrate your expectations:
```
Cards   +6.02% skill, 8/8 seasons won   → priced
Fouls  +12.24% skill, 9.9pt gap         → "promising", estimate only
Corners −0.86% skill                    → no price
```
Note that a *high* skill number with a *large* calibration gap is downgraded. Beating baseline while
being badly calibrated is not a shippable market.

---

## 8. Verification scripts (write these, run them in CI)

Build a `verify:*` script per invariant, each exiting non-zero on failure. Ports directly to any sport.

1. **Data reconciliation** — grade your reconstructed results against the official published table or
   standings. Catches transposed scores that still balance arithmetically.
2. **Staleness guard** — derive "current round/matchday" from the data itself, never hardcode it.
   Assert metadata agrees with the results table. Fail the build on drift. (A stale round is the single
   most common embarrassing failure mode in a seasonal site.)
3. **Availability invariants** — returned players count zero; decay behaves at each date band;
   uncovered entities get the mean, not 1.0; pressure clamps to [0, 1].
4. **Side-market suite** — all study invariants + verdict thresholds.
5. **Walk-forward** — assert the snapshot for event *n* cannot see event *n*.
6. **Coverage** — conditional identity by brute force, determinism, pick never its own leg, grouping
   order, a known implication (Home win ⇒ No draw at 100%), strongest lift positive.
7. **Market settlement round-trip** — for every market key, price it from the grid and grade it from
   `settles()`; assert agreement on a synthetic sweep of scorelines.

---

## 9. What NOT to copy — read this carefully

- **Synthetic odds.** The reference engine's "market" prices are a *seeded pseudo-random* ±7% bias
  around the model's own probability, with a ~1.4–3.6% margin applied. This was deliberate, to avoid
  unlicensed odds data. Consequence: its "edge" and "EV" figures measure **model-vs-simulated-market,
  not model-vs-bookmaker**. If your model is meant to inform real decisions, **replace this with a real
  odds feed before claiming any edge.** Do not port the synthetic generator and then talk about value.

- **Hardcoded sport parameters.** `ρ = −0.06`, `SHRINK = 0.72`, `DIVISOR = 4.0`, `SEVERITY = 0.28`,
  `HOME_ADVANTAGE = 55` are tuned for Champions League football. Refit per sport.

- **Hand-compiled data.** The reference team-news board is manually curated with per-record sourcing.
  There is no scraper. Port the *discipline*, not the data.

- **Do not claim the model beats the market.** The reference implementation scores 63.0% against 65.4%
  expected — honest, slightly under. A model that reports a negative calibration gap is more trustworthy
  than one that reports a suspiciously good one.

---

## 10. Build order

1. Data model: entities, events, results, per-entity rate tables.
2. Elo + attack/defence multipliers, with shrink.
3. `scoreGrid()` + `settles()` + `marketsFor()`. **Write the settlement round-trip test here, before
   adding any more markets.**
4. Availability layer, with decay, mean-fill for uncovered entities, and the pressure bands.
5. Sentiment layer, as a separate capped drift.
6. Coverage spread, with lift-based classification + brute-force test.
7. Walk-forward backtest on a shared analysis function.
8. Side-market skill gate; only validate-markets get prices.
9. Provenance UI: per-number sourcing, "unavailable" states, negative gaps stated plainly.
10. Verification suite + CI wiring + staleness guard.

Ship nothing until every stage above has a passing test.
