# Data model

All entities live in `src/data/generated/dataset.json` (produced by `scripts/pipeline`). TypeScript types are in
`src/domain/types.ts`. Raw research fields are never read by UI components.

## Entities

### DatasetVersion
`study`, `version`, `publishedAt`, `repository`, `commit`, `methodFrozenAt`, `methodSha256`, `tablesFrozenAt`,
`outcomesCutoff` (2026-10-05), `generatedAt`, `license` (CC BY 4.0 data, MIT code), `attribution`.

### Dao
`id` (lido | aave | sky | uniswap), `name`, `token`, `category` (DefiLlama main category used for category fee share),
`governanceModel` (from METHOD_R6 "Случаи"), `links` (forum, snapshot/governance, DefiLlama), `counts` (rows, decisions,
lineItems, classA, classB, spendingDecisions, statedGoal, measurable).

### GovernanceDecision (one per row in the decision tables)
| Field | Source | Notes |
|---|---|---|
| `id`, `dao`, `title` | table | verbatim |
| `rowKind` | id | `decision` or `line_item_change` (`-LI` ids) |
| `cls` | `class` | `A` investment in the protocol, `B` value distribution |
| `lineItem.raw`, `lineItem.group` | `line_item` | group is a documented normalisation (`src/domain/lineItemGroups.ts`) |
| `approved.date`, `approved.raw` | `approved` | first ISO date in the text, else null |
| `executedStart.date` | `executed_start` | first `YYYY-MM-DD` or `YYYY-MM` (→ day 1), identical to research t0 (D5) |
| `executedEnd.date`, `.raw` | `executed_end` | first date expression, else null |
| `amount.kind` | `amount_usd` | `stated_usd` (decision), `line_item_delta_usd`, `not_stated`, `not_applicable`, `described` |
| `amount.usd` | `amount_usd` | number only for the two USD kinds; signed for deltas |
| `amount.tokenAmount` | `token_amount` | verbatim |
| `materiality.ratio`, `.raw` | `materiality` | number or null |
| `denominator.year`, `.usd` | table | materiality denominator (level 1 + 2 spending of the previous year or flagged budget) |
| `selection.rule`, `.flags` | `selection_rule` | flags: provisional, circularDenominator, ufInternal, flagged |
| `statedGoal` | `stated_goal` | verbatim DAO wording as quoted by the research |
| `expectedMetric` | `expected_metric` | verbatim |
| `goal.category`, `.metrics`, `.justification` | goal_map | frozen CP0x classification |
| `goal.measurable` | derived | category ∈ {usage_market, monetization, capital, token_price} |
| `goal.stated` | derived | category ≠ not_named |
| `sources[]` | `sources` | `{ url?, label }` split on `" ; "`; URLs extracted by regex |
| `t0` | outcomes | window start, null when no date |
| `primaryMetric`, `primary12mSign` | outcomes | as published |
| `outcomes[metric][horizon]` | outcomes | see ObservedOutcome |
| `fixedCoverage` | data_usage_decisions | `{ typeLineItem, base12m, fixedcov12m }` for 10 decisions |
| `relatedIds` | derived | rows that share a programme or a t0 (overlapping windows) |
| `reviewerNotes[]` | annotations | citations of REVIEW_R6 §2/§3 for this id |
| `scorecard` | derived | see AccountabilityScorecard |

### ObservedOutcome
`{ status: 'observed', logChange, pctChange } | { status: 'not_yet_observable' } | { status: 'no_data' } |
{ status: 'not_measured' }`.
`no_data`: metric was mapped for the decision but no value could be computed (no t0, no price series, non-positive
values). `not_measured`: metric is not mapped to the decision's goal (only token_vs_eth is reported descriptively for
every decision). Percent = e^logChange − 1.

Metric definitions (METHOD_R6, CHANGES D4): fees and revenue are 90-day sums ending on the date (DefiLlama);
take rate = revenue / fees of those sums; category fee share = protocol's 90-day fees / category's 90-day fees (study 4
breakdown, frozen category); TVL = DefiLlama value on the date; token vs ETH = 7-day median price ratio. Horizons are
calendar months after t0; a window counts only when it ended by the cutoff.

### FinancialPeriod (data_scale.csv)
`dao, year, spendUsdM, feesUsdM, revenueUsdM, liquidTreasuryEndUsdM, spendToRevenue, spendToFees, runwayYears`
(all nullable) plus `notes[]` (curated from REPORT_R6/REVIEW_R6 §6 with citation). Spend = level 1 + level 2 reported
spending; revenue and fees = DefiLlama calendar year.

### PatternReading (data_pattern_sensitivity.csv)
`type, counting, measure, daos, n, negative, positive, meetsRule` + readable labels.

### AccountabilityScorecard
Dimensions, each `{ level, basis: 'fact' | 'heuristic', rule, evidence }`:
- `objectiveClarity`: goal stated (fact, goal_map ≠ not_named); DAO named an expected metric (heuristic on
  `expected_metric` text: not starting with "not named"/"no ").
- `metricSpecificity`: metric exists in public data (fact, goal_map measurable); numeric target in text (heuristic
  regex on expected_metric/stated_goal); execution window recorded (fact: executedEnd parsed).
- `outcomeObservability`: baseline value exists at t0 (fact: any primary-metric window is observed or not yet
  observable); 12-month primary outcome observed (fact).
- `evidenceCompleteness`: sources count ≥ 1, USD amount stated, approval date parsed, execution start parsed (facts).
No aggregate score is computed.

## Joins
- decisions ⨝ goal_map ⨝ data_outcomes on (protocol, id): 112 = 112 = 112, enforced by the pipeline.
- data_usage_decisions → decisions on id (10 rows must exist).
- data_scale keyed by (protocol, year).

## Provenance
`data/research/` is a byte-for-byte copy of the study files with `SOURCE.md` (commit, date) and the study's
`MANIFEST.sha256`; the pipeline verifies the hashes of every file it reads before parsing.
