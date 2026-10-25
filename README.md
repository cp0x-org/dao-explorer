# DAO Accountability Explorer

> Where did DAO resources go, what was promised, and what can we actually verify?

An interactive, static research application built on CP0x Research 6, *How DAOs allocate resources: Lido, Aave, Sky
and Uniswap, 2023–2025* ([article](https://cp0x.com/blog/how-daos-allocate-resources-lido-aave-sky-and-uniswap-20232025),
[data and code](https://github.com/cp0x-org/cp0x-defi-token-value-research/tree/main/06-dao-resource-allocation)).
It lets a governance delegate or researcher pick a DAO, find a material spending decision, read what it promised,
see whether that promise is checkable in public data, inspect the observed outcomes and follow every figure back to
its source. It never claims causal impact.

## Stack

- React 19 + TypeScript + Vite 6, MUI 7 (Berry template, `cp0x` dark preset, unchanged)
- Recharts for charts, Redux Toolkit (snackbar only), react-intl
- Data pipeline in TypeScript (`tsx`, `zod`), tests with Vitest
- No backend, no wallet, no runtime fetches: the app ships one generated JSON dataset

## Getting started

```bash
pnpm install
pnpm start          # dev server on http://localhost:3000
pnpm build          # tsc + vite build → dist/
pnpm preview        # serve dist/
```

Quality gates:

```bash
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint + prettier
pnpm test           # vitest: pipeline, reconciliation, selectors, csv export
pnpm data:build     # regenerate src/data/generated from data/research (hash check + reconciliation)
```

Headless UI smoke test (needs a Playwright Chromium headless shell in `~/Library/Caches/ms-playwright`):

```bash
pnpm preview --port 4173 --strictPort &
node scripts/smoke/smoke.mjs      # drives every route at 1280px and 375px, saves screenshots to scripts/smoke/shots
```

## Docker

```bash
docker compose up --build                        # multi-stage build, served by `serve` on http://localhost:8080
docker compose --profile test run --rm checks    # typecheck + lint + tests inside the builder stage
docker compose down
```

## Pages

| Route | Content |
|---|---|
| `/overview` | Headline counts (112 rows, 58 class A spending decisions, 54 with a goal, 14 checkable, 13 observed at 12 m), distributions by DAO, year and line item, measurability funnel, spending vs revenue table |
| `/daos`, `/daos/:dao` | Financial scale 2022–2025 (reported spending, fees, revenue, ratios, liquid treasury, runway) with per-cell caveats; DAO profiles with their decisions and checkable outcomes |
| `/decisions` | Filterable, sortable explorer of all rows; filters live in the URL; CSV export of the current view |
| `/decisions/:id` | Decision facts, verbatim stated goal and expected metric, frozen CP0x classification, outcomes by metric and horizon, fixed-coverage alternative, reviewer notes, row-specific limitations, sources, accountability scorecard |
| `/outcomes` | 17 checkable decisions, 6/12/24-month horizons, frozen vs fixed-coverage category, descriptive token-vs-ETH distribution |
| `/accountability` | Multidimensional verifiability scorecard per DAO and per decision (facts vs text heuristics, no single score) |
| `/compare` | Decision types across DAOs, categories with checkable goals, incentive programmes side by side, the pattern rule under all 20 readings, spend-to-revenue over time |
| `/methodology` | Dataset version, freeze hashes, cutoff, definitions, statuses, limitations, licence, links to every research file |

## Architecture

```
data/research/06-dao-resource-allocation/   vendored study files (CC BY 4.0) + SOURCE.md (commit, update steps)
data/annotations/                            curated notes with citations (DAO metadata, scale caveats, reviewer notes,
                                             related rows, published figures used for reconciliation)
scripts/pipeline/                            csv.ts → schema.ts (zod) → normalize.ts → scorecard.ts → build.ts
src/data/generated/dataset.json              the only data the UI reads (committed; regenerate with pnpm data:build)
src/data/generated/validation-report.{json,md}
src/domain/                                  types, line-item groups, labels, formatters, data access, pure selectors
src/components/dao/                          charts and shared UI (stat tiles, chips, outcome values, scorecard, notes)
src/views/dao/                               one component per route
docs/                                        PHASE0_INVESTIGATION, PRODUCT, DATA_MODEL, IMPLEMENTATION_PLAN
```

Pipeline guarantees: every vendored file is hash-checked against the study `MANIFEST.sha256`; every CSV column is
schema-validated; joins across decision tables, goal map and outcomes must be complete; t0 is recomputed and must equal
the published t0 for all 112 rows; 32 reconciliation checks against the published figures must pass or the build fails.
Three frozen files (`lido_decisions.csv`, `sky_decisions.csv`, `goal_map.csv`) are stored in git with LF endings while
CP0x hashed them with CRLF; the pipeline accepts the CRLF-normalised hash and records a warning.

## Research-integrity rules implemented

- Amounts are shown as stated (authorised, not spent) with their kind; they are never summed across rows.
  Realised spending appears only as annual reported totals from `data_scale.csv`.
- Missing values are explicit states, never zero: `not stated`, `not applicable`, `no available observation`,
  `not yet observable`, `not directly measurable`.
- Outcomes are natural-log changes; percent is shown as e^x − 1 next to the log value.
- Neutral wording only (observed increase / decrease). No success or failure labels, no causal language.
- Published classifications are shown verbatim; reviewer disagreements appear as cited notes, never as changes.
- The scorecard is multidimensional, labels each criterion as a fact or a text heuristic, and computes no total.
- Sensitivity readings (fixed category coverage, 20 pattern-rule readings) are exposed, not hidden.

## Updating the dataset

1. Clone the research repository, copy the files listed in `data/research/SOURCE.md`, update the commit there.
2. If CP0x publishes revised headline figures, update `data/annotations/published_figures.json`.
3. Run `pnpm data:build`, read `src/data/generated/validation-report.md`, then `pnpm test`.
4. New free-text line items that match no group make the pipeline fail: extend `src/domain/lineItemGroups.ts`.

## Known issues and limitations

- Chart colours come from the template theme; four DAO hues are bright and sit outside the dark-mode lightness band
  recommended for categorical palettes, so every multi-series chart also carries a legend and direct labels.
- Line-item groups are an app-side normalisation of free text; the raw line item is always shown alongside.
- Scorecard heuristics (metric named, numeric target) are regular-expression reads of quoted text and can misread it;
  the matched snippet is displayed for every decision.
- The main bundle is about 1.4 MB uncompressed (MUI + Recharts + dataset); pages are code-split, the dataset is not.
- No per-decision realised spending exists in the research, so none is shown.

## Suggested next iterations

Proposal auditor (paste a proposal URL, extract goal, metric, timeframe and compare with historical rows);
reporting-deadline monitoring; additional DAOs once their reported spending exists for two years; a published JSON
"research API" (the generated dataset already has a documented, stable shape).

## Attribution and licences

Data and text: cp0x DeFi token value research (2026), https://github.com/cp0x-org/cp0x-defi-token-value-research,
CC BY 4.0 (see `data/research/LICENSE-DATA.md`). DefiLlama-derived values as published by DefiLlama; token prices
derived from CoinGecko data. Research code: MIT. This application: see `LICENSE`.
