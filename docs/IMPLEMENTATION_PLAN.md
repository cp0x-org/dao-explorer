# Implementation plan

## Architecture

Static single-page application. Research CSV → pipeline (Node + TypeScript, deterministic) → `dataset.json` →
React UI (MUI 7, Berry theme, Recharts). No runtime fetches.

```
data/research/06-dao-resource-allocation/   vendored study files (CC BY 4.0) + SOURCE.md
data/annotations/                            curated annotations with citations (dao metadata, scale notes,
                                             reviewer notes, published figures for reconciliation)
scripts/pipeline/                            csv.ts, schema.ts (zod), normalize.ts, scorecard.ts, build.ts
src/data/generated/dataset.json              generated; committed so the app builds without running the pipeline
src/data/generated/validation-report.json    diagnostics
src/domain/                                  types, lineItemGroups, labels, formatters, selectors (pure)
src/views/dao/                               pages: Overview, Daos, DaoProfile, Decisions, DecisionDetail,
                                             Outcomes, Accountability, Compare, Methodology
src/components/dao/                          charts and shared UI (StatTile, StatusChip, OutcomeCell, SourceList...)
```

## Routes
`/overview`, `/daos`, `/daos/:dao`, `/decisions?dao=&year=&cls=&group=&goal=&measurable=&amount=&outcome=&h=&q=`,
`/decisions/:id`, `/outcomes?h=12&measure=base`, `/accountability`, `/compare`, `/methodology`. `/` redirects to
`/overview`. Unknown decision id → not-found state.

## Charts (Recharts, theme colours only)
- Overview: stacked bars decisions by DAO × class; bars by year; horizontal bars class A by line-item group;
  measurability funnel as horizontal bars.
- DAOs: small multiples per metric (spend, revenue, fees, spend/revenue) across years, one hue, gaps for nulls.
- Outcomes: horizontal diverging bars of log change per measurable decision, frozen vs fixed coverage; table twin.
- Compare: stacked horizontal bars of decision counts by group per DAO; lines of spend-to-revenue per DAO with direct
  labels and legend.
Tooltips on every mark; every chart has a table twin or accompanying table.

## Validation and error handling
Pipeline: zod schemas for every CSV; hash check; join completeness; reconciliation against `published_figures.json`;
diagnostics written to `validation-report.json`; the build fails on any hard error. UI: explicit empty states for
missing values, route-level error boundary (template), not-found pages.

## Testing
Vitest: csv parser, date parsing (t0 equality for 112 rows), amount parsing, line-item grouping (matches research
`type_line_item` for the 10 usage decisions), scorecard rules, reconciliation of counts and scale ratios, selectors
(filters/sort). Playwright-core smoke script drives every route headlessly and checks key figures and deep links.

## Milestones / task checklist
- [x] M0 Investigation (docs/PHASE0_INVESTIGATION.md)
- [x] M1 Specification (PRODUCT.md, DATA_MODEL.md)
- [x] M2 Vendor data, annotations, pipeline + tests, generated dataset
- [x] M3 App shell: remove wallet/mock pages, tabs, header, routes
- [x] M4 Overview, DAOs + profile
- [x] M5 Decisions explorer + detail
- [x] M6 Outcomes, Accountability, Compare
- [x] M7 Methodology & sources, CSV export
- [x] M8 Verification: typecheck, lint, tests, build, responsive + a11y pass, smoke script
- [x] M9 Documentation (README, dataset update instructions)

## Risks
- Theme palette is bright; categorical DAO colours are limited to theme hues, so every multi-series chart carries a
  legend and direct labels (documented deviation from the dataviz lightness band).
- Heuristic scorecard dimensions could be over-read; each is labelled "heuristic" with the matched text.
- Stated amounts invite summation; the UI never sums them and says why.

## Verification record (2026-10-19)
- `pnpm typecheck`, `pnpm lint`, `pnpm test` (27 tests), `pnpm build` all pass.
- Pipeline: 32/32 reconciliation checks, 0 errors, 40 warnings (rows without USD figures; CRLF hash note).
- Headless smoke run: 15 routes × 2 viewports (1280, 375), 0 console errors, no horizontal page scroll; explorer filter →
  URL, row → detail, outcomes horizon toggle verified.
- Bug found and fixed during the visual pass: Recharts ignores axes wrapped in React fragments (default axes were used,
  which broke horizontal bars and hid category labels).
