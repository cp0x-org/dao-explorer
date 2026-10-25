# DAO Accountability Explorer — product specification

## Objective

Turn CP0x Research 6 ("How DAOs allocate resources: Lido, Aave, Sky and Uniswap, 2023–2025") into an interactive,
evidence-based explorer that answers one question:

> Where did DAO resources go, what was promised, and what can we actually verify?

The application separates six concepts and never collapses them: spending authorisation, actual (reported) spending,
stated objective, measurable objective, observed outcome, and causal effectiveness. The last one is never claimed.

## Target users

- Governance delegates evaluating a new budget or incentive proposal against historical precedent.
- Researchers and analysts who want the study's data without navigating CSVs, forums and reports.
- DAO contributors preparing proposals who want to see what "a checkable goal" looks like.

## Primary user journeys

1. **Orient**: open Overview, see how many decisions exist, how many state a goal, how many are checkable in public
   data, and how spending compares to revenue per DAO.
2. **Pick a DAO**: open its profile, read its resource-allocation model, financial scale by year (with reporting
   caveats), and its list of material decisions.
3. **Find a decision**: filter by DAO, year, class, line-item group, goal category, measurability, amount, outcome
   availability; sort; open the detail page (deep-linkable URL).
4. **Inspect a decision**: read the original stated goal and expected metric verbatim, the CP0x goal classification and
   justification, the amount as stated (clearly labelled as authorised/stated, not spent), the selection rule and flags.
5. **Examine evidence**: see observed 6/12/24-month changes per metric with neutral labels, the baseline definition,
   the fixed-coverage alternative where it exists, and reviewer notes.
6. **Compare**: compare decision types across DAOs, incentive programmes with usage goals, spending-to-revenue over time,
   and the pattern rule under its 20 readings.
7. **Verify**: follow links to governance posts, votes, reports, dataset files, method, review and change log.

## Key research questions the UI must answer

- How many material decisions did each DAO take, of which class and type?
- What share of spending decisions stated a goal, and what share stated it in public metrics?
- What happened to the mapped metric after each measurable decision, over 6, 12 and 24 months?
- How sensitive are those readings to category coverage and to the counting rule?
- How does reported spending compare with fees, revenue and liquid treasury per DAO and year?

## MVP scope

- Overview dashboard, DAO comparison and DAO profiles, decision explorer with detail pages, outcome explorer,
  accountability scorecards, comparative analysis, methodology and sources page.
- Static dataset generated from the vendored research CSVs by a reproducible pipeline.
- Deep links for every DAO, decision and filtered explorer view (query string).
- CSV export of the filtered decision table.

## Non-goals

Wallet connection, on-chain voting, proposal execution, voting recommendations, trading, price prediction, real-time
treasury monitoring, arbitrary-DAO analysis, user accounts, any backend or database.

## Functional requirements (abridged)

- FR1 Every figure on screen is derived from `src/data/generated/dataset.json`, which is produced only by the pipeline.
- FR2 Amounts are shown with their kind: stated USD, line-item delta, not stated, not applicable. No totals of stated
  amounts across heterogeneous rows are shown; reported annual spending comes only from `data_scale.csv`.
- FR3 Missing values are rendered as explicit states ("not stated in source", "no observation", "not yet observable",
  "not directly measurable"), never as zero.
- FR4 Outcome values are natural-log changes; the UI shows both log and percent (e^x − 1), labelled.
- FR5 Outcome language is neutral: observed increase / observed decrease / no available observation /
  not yet observable / not directly measurable. No success or failure labels, no causal language.
- FR6 The accountability scorecard is multidimensional, every dimension names its rule and whether it is a fact from the
  frozen tables or a text heuristic. No single score, no causal-impact score.
- FR7 Published classifications (class, line item, goal category, metrics) are shown verbatim; reviewer disagreements
  are shown as notes with a citation.
- FR8 Source links, dataset version, freeze hashes, cutoff and licence are reachable from every page via the
  Methodology tab and from each decision detail page.

## Acceptance criteria

- Pipeline reproduces published counts: 112 rows, 14/23/45/30 per DAO, 79 A / 33 B, 58 class A decisions,
  54 with a stated goal, 14 measurable, 17 measurable overall, 2 of 20 readings meeting the pattern rule.
- t0 computed by the pipeline equals `t0` in `data_outcomes.csv` for all 112 rows.
- `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` pass.
- Every route renders at 375px and 1280px without horizontal page scroll.
- A delegate can go from Overview to a decision detail page in two clicks and reach the original proposal in one more.

## Future extensions

Proposal auditor (compare a new proposal's goal/metric/timeframe with historical decisions), reporting-deadline
monitoring, additional DAOs, benchmarking by programme type, a read-only JSON "research API" (the generated dataset
is already a stable, documented JSON file).
