# Phase 0 — Repository investigation and dataset validation

Date: 2026-10-19. Source: `cp0x-org/cp0x-defi-token-value-research`, study `06-dao-resource-allocation`
(version 1.0, published 2026-10-08, outcomes cutoff 2026-10-05).

## 1. Existing codebase

- Berry MUI template: React 19, TypeScript, Vite 6, MUI 7, Redux Toolkit (snackbar only), react-intl, notistack.
- Dark mode by default, preset colour `cp0x` (cyan accent `#28e5e5` on `#16161f` / `#1e1e26` surfaces). Horizontal
  tab navigation rendered inside `MainCard` in `src/layout/MainLayout/index.tsx`.
- Wallet stack (wagmi, RainbowKit, viem) and mocked DeFi pages (`/earn`, `/borrow`, `/dashboard`) are template demo
  content and out of scope for this product (section 9 of the brief). They are removed; theme, layout, cards,
  typography and colours are kept unchanged.
- No chart library, no test runner, no data pipeline. `pnpm` 10 and Node 24 are available.

## 2. Dataset inventory (study 6)

| File | Rows | Notes |
|---|---|---|
| `data/decisions/lido_decisions.csv` | 14 | 13 class A, 1 class B |
| `data/decisions/aave_decisions.csv` | 23 | 19 A, 4 B |
| `data/decisions/sky_decisions.csv` | 45 | 19 A, 26 B (SBE parameter changes) |
| `data/decisions/uniswap_decisions.csv` | 30 | 28 A, 2 B |
| `data/decisions/goal_map.csv` | 112 | 1:1 join on (protocol, id); no orphans either way |
| `data/data_outcomes.csv` | 112 | 1:1 join on (protocol, id); final run after change D6 |
| `data/data_usage_decisions.csv` | 10 | usage-goal decisions with observed 12m window; frozen vs fixed-coverage share |
| `data/data_pattern_sensitivity.csv` | 20 | pattern rule under 20 readings (D7) |
| `data/data_scale.csv` | 16 | 4 DAOs × 2022–2025; several cells empty |
| `data/outcomes_cutoff.json` | — | `2026-10-05` |
| `data/decisions/*_card_inputs.md` | — | denominators, mapping tables, rejected lists (narrative, not parsed) |

Row structure: 112 rows = 91 decisions + 21 line-item changes (`-LI` ids). Class A rows = 79 (58 decisions + 21
line items), class B = 33. Published headline: 54 of 58 class A spending decisions state a goal, 14 map to a
public metric; 3 class B decisions map to a metric; 17 measurable in total.

### Schemas

Decision tables (16 columns, frozen byte for byte, so numeric columns also contain text):
`id, title, approved, executed_start, executed_end, amount_usd, token_amount, class, line_item, denominator_year,
denominator_usd, materiality, selection_rule, stated_goal, expected_metric, sources`.

- `amount_usd`: integer USD for 75 rows (positive for decisions, signed deltas for line-item rows); text for 37 rows
  (`not stated in source`, `n/a (class B ...)`, one descriptive value for SKY-2025-B14). Amounts are **as stated in the
  source**: approved budgets, grant ceilings, foundation funding transfers, incentive allocations. They are not realised
  spending and are not mutually exclusive (Uniswap Foundation internal grants sit inside the UF budget rows).
- `approved`, `executed_start`, `executed_end`: ISO dates or free text containing dates. The research takes the first
  date expression in `executed_start` as t0 (change D5). One row (SKY-2025-B14, "2025-H2") has no t0.
- `materiality`: ratio or text; `selection_rule` carries flags (PROVISIONAL, circular denominator, UF-internal).
- `sources`: `" ; "`-separated list of URLs and textual references.

`goal_map.csv`: `protocol, id, goal_category (usage_market | monetization | capital | token_price |
no_metric_in_data | not_named), metrics (semicolon list), justification`. Distribution: no_metric_in_data 55,
not_named 40, usage_market 11, monetization 4, token_price 1, capital 1.

`data_outcomes.csv`: `t0, protocol, id, title, cls, line_item, executed_start, goal_category, primary_metric`,
then `{token_vs_eth, category_fee_share, fees, take_rate, revenue, tvl}_{6,12,24}m` (log change, `not yet observable`,
or empty) and `primary_12m_sign` (`+`, `-`, `not yet observable`, empty).

- 12m coverage: token_vs_eth 84 numeric / 12 not yet observable / 16 empty (Sky before 2024-09-24 has no SKY price
  series; one row has no t0); category_fee_share 10 numeric, 1 not yet observable; take_rate 2 / 2; tvl 5 / 0.
- Values are natural-log changes. Percent = e^x − 1. Only aggregate start/end changes exist; no time series.
- `primary_12m_sign`: 10 negative, 3 positive, 4 not yet observable (of 17 measurable).

`data_scale.csv`: USD millions; `spend` empty for Lido 2023 and Uniswap 2022; `liquid_treasury_end` empty for 2022;
Uniswap `spend_to_rev` is 126.06 in 2025 on revenue of $0.2M (not meaningful) and empty otherwise.

## 3. Data integrity findings

- Unique ids per table; (protocol, id) unique across tables; all three joins are complete (112 = 112 = 112).
- Reconciled against README/REPORT: 112 rows (14/23/45/30), 79 A + 33 B, 58 class A decisions, 17 measurable, 2 of 20
  pattern readings met, scale ratios (Lido 1.07/1.19, Aave 0.92/0.54/0.44, Sky ≈0.5).
- Overlapping windows: UNI-2024-A1/A2 (URGP waves), AAVE-2024-A2/A3 and AAVE-2025-A1 (Merit), UNI-2025-A1/A2 share
  t0 2025-03-21; LIDO-2025-A3/A4/A5 share approval. Per-decision counts treat them as independent (REVIEW §3).
- Classification caveats recorded by the reviewer (REVIEW §2): SKY-2024-A6, AAVE-2025-A2, SKY-2023-A3, AAVE-2025-A3,
  LIDO-2024-A2/A4 and LIDO-2025-A2 vs A5, AAVE-2025-B3, AAVE-2024-A3/2025-A1 wording. goal_map is frozen; the product
  shows these as reviewer notes and never re-classifies.
- Sign rule has no dead zone: LIDO-2025-A4 −0.0008 counts as negative.
- DefiLlama coverage: fixed-coverage recomputation flips two signs (UNI-2024-A5, SKY-2024-A3) and halves Uniswap
  magnitudes. Exposed as an alternative calculation, not a replacement.
- No treasury-outflow based spending anywhere (study 5 showed outflows fail as a proxy). Only reported spending.

## 4. Features supported by evidence

| Feature | Evidence | Limitation |
|---|---|---|
| Overview counts and shares | decision tables + goal_map | amounts are not summed across rows |
| DAO financial scale comparison | data_scale.csv | reporting methodologies differ; empty cells preserved |
| Decision explorer and detail | decision tables, goal_map, outcomes | text fields shown verbatim with provenance |
| Outcome explorer (6/12/24m) | data_outcomes.csv | aggregate changes only; no trajectories |
| Fixed-coverage sensitivity | data_usage_decisions.csv | 10 decisions only |
| Pattern rule sensitivity | data_pattern_sensitivity.csv | hypothesis-generating only |
| Accountability scorecard | facts from tables + documented text heuristics | heuristics labelled as such |

Not supported (deferred): realised spending per decision (not in data), category TVL share (not computable, D4),
daily/monthly metric trajectories, token price effects for class B decisions (covered by studies 1–2).

## 5. Architectural recommendation

Static-first: a reproducible TypeScript pipeline (`scripts/pipeline`) reads the vendored research CSVs, validates
schemas, normalises into a typed domain model, and writes `src/data/generated/dataset.json` plus a validation report.
The React app imports the generated JSON only. Charts with Recharts, tables with MUI Table (112 rows do not need a
virtualised grid). Vitest for pipeline, reconciliation and selector tests. No backend.
