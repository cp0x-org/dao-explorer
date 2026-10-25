/**
 * Research CSV → validation → normalised domain model → generated application dataset.
 * Run with `pnpm data:build`. Deterministic: the same inputs always produce the same JSON (except generatedAt).
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseCsvRecords } from './csv';
import {
  decisionRowSchema,
  goalMapRowSchema,
  outcomeRowSchema,
  scaleRowSchema,
  usageRowSchema,
  patternRowSchema,
  parseAll,
  DecisionRow,
  GoalMapRow,
  OutcomeRow
} from './schema';
import {
  parseAmount,
  parseDateField,
  parseMateriality,
  parseOptionalNumber,
  parseSelection,
  parseSources,
  rowKindFromId,
  splitMetrics,
  yearFromId
} from './normalize';
import { buildScorecard } from './scorecard';
import { classifyLineItem } from '../../src/domain/lineItemGroups';
import {
  DAO_IDS,
  Dao,
  DaoCounts,
  DaoId,
  Dataset,
  FinancialPeriod,
  GoalCategory,
  GovernanceDecision,
  HORIZONS,
  Horizon,
  MEASURABLE_GOAL_CATEGORIES,
  OUTCOME_METRICS,
  ObservedOutcome,
  OutcomeMetric,
  OutcomeTable,
  PatternReading,
  ReviewerNote,
  ValidationSummary
} from '../../src/domain/types';

const ROOT = resolve(__dirname, '../..');
const STUDY = join(ROOT, 'data/research/06-dao-resource-allocation');
const ANN = join(ROOT, 'data/annotations');
const OUT_DIR = join(ROOT, 'src/data/generated');

const PRIMARY: Partial<Record<GoalCategory, OutcomeMetric>> = {
  usage_market: 'category_fee_share',
  monetization: 'take_rate',
  capital: 'tvl',
  token_price: 'token_vs_eth'
};

const errors: string[] = [];
const warnings: string[] = [];
const reconciliation: ValidationSummary['reconciliation'] = [];

function check(name: string, expected: number | string, actual: number | string) {
  const ok = expected === actual;
  reconciliation.push({ check: name, expected, actual, ok });
  if (!ok) errors.push(`Reconciliation failed: ${name} expected ${expected}, got ${actual}`);
}

function sha256(buf: Buffer): string {
  return createHash('sha256').update(buf).digest('hex');
}

/** Verify every vendored file we read against the study MANIFEST before parsing it. */
function readVerified(relPath: string): string {
  const manifest = readFileSync(join(STUDY, 'MANIFEST.sha256'), 'utf8');
  const line = manifest.split('\n').find((l) => l.trim().endsWith(`  ./${relPath}`));
  const buf = readFileSync(join(STUDY, relPath));
  if (!line) {
    errors.push(`No manifest entry for ${relPath}`);
  } else {
    const expected = line.trim().split(/\s+/)[0];
    const actual = sha256(buf);
    if (expected !== actual) {
      // Three frozen files (lido_decisions, sky_decisions, goal_map) were hashed by CP0x with CRLF line endings and
      // are stored in git with LF. The content is identical; we accept the CRLF-normalised hash and record it.
      const crlf = sha256(Buffer.from(buf.toString('utf8').replace(/\r?\n/g, '\r\n')));
      if (crlf === expected) {
        warnings.push(`${relPath}: manifest hash matches only after CRLF normalisation (content identical, line endings differ)`);
      } else {
        errors.push(`Hash mismatch for ${relPath}: manifest ${expected}, file ${actual}`);
      }
    }
  }
  return buf.toString('utf8');
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, 'utf8')) as T;
}

function parseOutcomeCell(raw: string, reported: boolean): ObservedOutcome {
  if (!reported) {
    if (raw !== '') errors.push(`Unexpected outcome value for a metric that is not reported: ${raw}`);
    return { status: 'not_measured' };
  }
  if (raw === '') return { status: 'no_data' };
  if (raw === 'not yet observable') return { status: 'not_yet_observable' };
  const logChange = Number(raw);
  return { status: 'observed', logChange, pctChange: Math.exp(logChange) - 1 };
}

function main() {
  // ---- load & validate -------------------------------------------------------------------------------------
  const decisionRows: (DecisionRow & { dao: DaoId })[] = [];
  for (const dao of DAO_IDS) {
    const rows = parseAll(decisionRowSchema, parseCsvRecords(readVerified(`data/decisions/${dao}_decisions.csv`)), `${dao}_decisions.csv`);
    rows.forEach((r) => decisionRows.push({ ...r, dao }));
  }
  const goalRows = parseAll(goalMapRowSchema, parseCsvRecords(readVerified('data/decisions/goal_map.csv')), 'goal_map.csv');
  const outcomeRows = parseAll(outcomeRowSchema, parseCsvRecords(readVerified('data/data_outcomes.csv')), 'data_outcomes.csv');
  const scaleRows = parseAll(scaleRowSchema, parseCsvRecords(readVerified('data/data_scale.csv')), 'data_scale.csv');
  const usageRows = parseAll(usageRowSchema, parseCsvRecords(readVerified('data/data_usage_decisions.csv')), 'data_usage_decisions.csv');
  const patternRows = parseAll(patternRowSchema, parseCsvRecords(readVerified('data/data_pattern_sensitivity.csv')), 'data_pattern_sensitivity.csv');
  const cutoff = readJson<{ cutoff: string }>(join(STUDY, 'data/outcomes_cutoff.json')).cutoff;

  const published = readJson<Record<string, any>>(join(ANN, 'published_figures.json'));
  const daoMeta = readJson<Omit<Dao, 'counts'>[]>(join(ANN, 'daos.json'));
  const scaleNotes = readJson<{ dao: DaoId; year: number; citation: string; text: string }[]>(join(ANN, 'scale_notes.json'));
  const reviewerNotes = readJson<{ id: string; citation: string; text: string }[]>(join(ANN, 'reviewer_notes.json'));
  const related = readJson<{ ids: string[]; reason: string; citation: string }[]>(join(ANN, 'related_decisions.json'));

  // ---- integrity: unique ids & complete joins ---------------------------------------------------------------
  const ids = decisionRows.map((r) => r.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) errors.push(`Duplicate decision ids: ${dupes.join(', ')}`);

  const goalById = new Map<string, GoalMapRow>();
  goalRows.forEach((g) => goalById.set(`${g.protocol}:${g.id}`, g));
  const outcomeById = new Map<string, OutcomeRow>();
  outcomeRows.forEach((o) => outcomeById.set(`${o.protocol}:${o.id}`, o));
  for (const r of decisionRows) {
    if (!goalById.has(`${r.dao}:${r.id}`)) errors.push(`goal_map missing ${r.id}`);
    if (!outcomeById.has(`${r.dao}:${r.id}`)) errors.push(`data_outcomes missing ${r.id}`);
  }
  if (goalRows.length !== decisionRows.length) errors.push(`goal_map has ${goalRows.length} rows, decisions ${decisionRows.length}`);
  if (outcomeRows.length !== decisionRows.length) errors.push(`data_outcomes has ${outcomeRows.length} rows, decisions ${decisionRows.length}`);
  const usageById = new Map(usageRows.map((u) => [u.id, u]));
  for (const u of usageRows) if (!ids.includes(u.id)) errors.push(`data_usage_decisions references unknown id ${u.id}`);
  for (const n of reviewerNotes) if (!ids.includes(n.id)) errors.push(`reviewer note references unknown id ${n.id}`);
  for (const g of related) for (const id of g.ids) if (!ids.includes(id)) errors.push(`related group references unknown id ${id}`);

  // ---- normalise decisions ------------------------------------------------------------------------------------
  const decisions: GovernanceDecision[] = decisionRows.map((r) => {
    const goal = goalById.get(`${r.dao}:${r.id}`)!;
    const out = outcomeById.get(`${r.dao}:${r.id}`)!;
    const rowKind = rowKindFromId(r.id);
    const executedStart = parseDateField(r.executed_start);
    const t0 = out.t0 === '' ? null : out.t0;
    if ((executedStart.date ?? null) !== t0) errors.push(`t0 mismatch for ${r.id}: parsed ${executedStart.date}, published ${out.t0}`);
    if (goal.goal_category !== out.goal_category) errors.push(`goal_category mismatch for ${r.id}`);
    if (r.class !== out.cls) errors.push(`class mismatch for ${r.id}`);

    const measurable = MEASURABLE_GOAL_CATEGORIES.includes(goal.goal_category);
    const metrics = splitMetrics(goal.metrics);
    const primaryMetric = (PRIMARY[goal.goal_category] ?? null) as OutcomeMetric | null;
    if ((out.primary_metric || null) !== primaryMetric) errors.push(`primary_metric mismatch for ${r.id}`);

    // metrics the join script reported: primary, mapped metrics (except category_tvl_share), token_vs_eth
    const reported: OutcomeMetric[] = [];
    const pushMetric = (m: string) => {
      if (m === 'category_tvl_share') return;
      if (!OUTCOME_METRICS.includes(m as OutcomeMetric)) {
        errors.push(`Unknown metric ${m} for ${r.id}`);
        return;
      }
      if (!reported.includes(m as OutcomeMetric)) reported.push(m as OutcomeMetric);
    };
    if (primaryMetric) pushMetric(primaryMetric);
    if (measurable) metrics.forEach(pushMetric);
    pushMetric('token_vs_eth');

    const outcomes = {} as OutcomeTable;
    for (const m of OUTCOME_METRICS) {
      outcomes[m] = {} as Record<Horizon, ObservedOutcome>;
      for (const h of HORIZONS) {
        const cell = (out as unknown as Record<string, string>)[`${m}_${h}m`];
        outcomes[m][h] = parseOutcomeCell(cell, reported.includes(m));
      }
    }

    const sign = out.primary_12m_sign === '' ? null : out.primary_12m_sign === 'not yet observable' ? 'not_yet_observable' : out.primary_12m_sign;
    const usage = usageById.get(r.id);
    const relatedIds = related.filter((g) => g.ids.includes(r.id)).flatMap((g) => g.ids.filter((x) => x !== r.id));
    const notes: ReviewerNote[] = reviewerNotes.filter((n) => n.id === r.id).map(({ citation, text }) => ({ citation, text }));
    related
      .filter((g) => g.ids.includes(r.id))
      .forEach((g) => notes.push({ citation: g.citation, text: `Related rows: ${g.ids.filter((x) => x !== r.id).join(', ')} — ${g.reason}.` }));

    const base: Omit<GovernanceDecision, 'scorecard'> = {
      id: r.id,
      dao: r.dao,
      title: r.title,
      rowKind,
      cls: r.class,
      year: yearFromId(r.id),
      lineItem: { raw: r.line_item, group: classifyLineItem(r.line_item, r.class) },
      approved: parseDateField(r.approved),
      executedStart,
      executedEnd: parseDateField(r.executed_end),
      amount: parseAmount(r.amount_usd, r.token_amount, rowKind),
      materiality: parseMateriality(r.materiality),
      denominator: { year: Number(r.denominator_year), usd: Number(r.denominator_usd) },
      selection: parseSelection(r.selection_rule),
      statedGoal: r.stated_goal,
      expectedMetric: r.expected_metric,
      goal: {
        category: goal.goal_category,
        metrics,
        justification: goal.justification,
        measurable,
        stated: goal.goal_category !== 'not_named'
      },
      sources: parseSources(r.sources),
      t0,
      primaryMetric,
      primary12mSign: sign,
      outcomes,
      reportedMetrics: reported,
      fixedCoverage: usage ? { typeLineItem: usage.type_line_item, base12m: Number(usage.base_12m), fixedcov12m: Number(usage.fixedcov_12m) } : null,
      relatedIds: Array.from(new Set(relatedIds)),
      reviewerNotes: notes
    };
    if (usage) {
      const published12 = outcomes.category_fee_share[12];
      if (published12.status !== 'observed' || Math.abs(published12.logChange - Number(usage.base_12m)) > 1e-3) {
        errors.push(`fixed-coverage base_12m for ${r.id} does not match data_outcomes`);
      }
    }
    return { ...base, scorecard: buildScorecard(base) };
  });

  // ---- financial periods --------------------------------------------------------------------------------------
  const financialPeriods: FinancialPeriod[] = scaleRows.map((s) => ({
    dao: s.protocol,
    year: Number(s.year),
    spendUsdM: parseOptionalNumber(s.spend),
    feesUsdM: parseOptionalNumber(s.fees),
    revenueUsdM: parseOptionalNumber(s.revenue),
    liquidTreasuryEndUsdM: parseOptionalNumber(s.liquid_treasury_end),
    spendToRevenue: parseOptionalNumber(s.spend_to_rev),
    spendToFees: parseOptionalNumber(s.spend_to_fees),
    runwayYears: parseOptionalNumber(s.runway_years),
    notes: scaleNotes.filter((n) => n.dao === s.protocol && n.year === Number(s.year)).map(({ citation, text }) => ({ citation, text }))
  }));

  const patternReadings: PatternReading[] = patternRows.map((p) => ({
    type: p.type,
    counting: p.counting,
    measure: p.measure,
    daos: Number(p.daos),
    n: Number(p.n),
    negative: Number(p.negative),
    positive: Number(p.positive),
    meetsRule: p.meets_rule === 'True'
  }));

  // ---- DAO counts ----------------------------------------------------------------------------------------------
  const countsFor = (rows: GovernanceDecision[]): DaoCounts => {
    const spending = rows.filter((d) => d.cls === 'A' && d.rowKind === 'decision');
    return {
      rows: rows.length,
      decisions: rows.filter((d) => d.rowKind === 'decision').length,
      lineItems: rows.filter((d) => d.rowKind === 'line_item_change').length,
      classA: rows.filter((d) => d.cls === 'A').length,
      classB: rows.filter((d) => d.cls === 'B').length,
      spendingDecisions: spending.length,
      spendingWithStatedGoal: spending.filter((d) => d.goal.stated).length,
      spendingMeasurable: spending.filter((d) => d.goal.measurable).length,
      measurable: rows.filter((d) => d.goal.measurable).length,
      observed12m: rows.filter((d) => d.primaryMetric && d.outcomes[d.primaryMetric][12].status === 'observed').length
    };
  };
  const daos: Dao[] = DAO_IDS.map((id) => {
    const meta = daoMeta.find((m) => m.id === id);
    if (!meta) throw new Error(`Missing DAO metadata for ${id}`);
    return { ...meta, counts: countsFor(decisions.filter((d) => d.dao === id)) };
  });
  const total = countsFor(decisions);

  // ---- reconciliation against published figures -----------------------------------------------------------------
  check('rows total', published.rows_total, total.rows);
  for (const id of DAO_IDS) check(`rows ${id}`, published.rows_per_dao[id], daos.find((d) => d.id === id)!.counts.rows);
  check('class A rows', published.class_a_rows, total.classA);
  check('class B rows', published.class_b_rows, total.classB);
  check('line-item rows', published.line_item_rows, total.lineItems);
  check('class A decisions', published.class_a_decisions, total.spendingDecisions);
  check('class A decisions with stated goal', published.class_a_decisions_with_stated_goal, total.spendingWithStatedGoal);
  check('class A decisions measurable', published.class_a_decisions_measurable, total.spendingMeasurable);
  check('measurable total', published.measurable_total, total.measurable);
  check(
    'class B decisions measurable',
    published.class_b_decisions_measurable,
    decisions.filter((d) => d.cls === 'B' && d.goal.measurable).length
  );
  for (const id of DAO_IDS) check(`class A decisions ${id}`, published.class_a_decisions_per_dao[id], daos.find((d) => d.id === id)!.counts.spendingDecisions);
  const signs = { negative: 0, positive: 0, not_yet_observable: 0 };
  decisions.forEach((d) => {
    if (d.primary12mSign === '-') signs.negative += 1;
    if (d.primary12mSign === '+') signs.positive += 1;
    if (d.primary12mSign === 'not_yet_observable') signs.not_yet_observable += 1;
  });
  check('primary 12m negative', published.primary_12m_signs.negative, signs.negative);
  check('primary 12m positive', published.primary_12m_signs.positive, signs.positive);
  check('primary 12m not yet observable', published.primary_12m_signs.not_yet_observable, signs.not_yet_observable);
  check('pattern readings', published.pattern_readings_total, patternReadings.length);
  check('pattern readings meeting rule', published.pattern_readings_meeting_rule, patternReadings.filter((p) => p.meetsRule).length);
  check('usage decisions with observed 12m', published.usage_decisions_with_observed_12m, usageRows.length);
  check('outcomes cutoff', published.outcomes_cutoff, cutoff);
  for (const [dao, years] of Object.entries(published.scale as Record<string, Record<string, { spend_to_rev: number }>>)) {
    for (const [year, v] of Object.entries(years)) {
      const fp = financialPeriods.find((f) => f.dao === dao && f.year === Number(year));
      check(`spend/revenue ${dao} ${year}`, v.spend_to_rev, fp?.spendToRevenue ?? 'missing');
    }
  }

  // sanity warnings
  decisions.forEach((d) => {
    if (d.sources.filter((s) => s.url).length === 0) warnings.push(`${d.id}: no URL in sources`);
    if (d.rowKind === 'decision' && d.amount.usd === null) warnings.push(`${d.id}: amount not stated in USD (${d.amount.kind})`);
  });

  const version: Dataset['version'] = {
    study: 'How DAOs allocate resources: Lido, Aave, Sky and Uniswap, 2023–2025',
    studyShortName: 'CP0x Research 6',
    version: '1.0',
    publishedAt: '2026-10-08',
    repository: 'https://github.com/cp0x-org/cp0x-defi-token-value-research',
    studyPath: '06-dao-resource-allocation',
    commit: '597d1749f870b29445fb93ed964d183e93c5e115',
    methodFrozenAt: readFileSync(join(STUDY, 'method/METHOD_R6.frozen_at'), 'utf8').trim(),
    methodSha256: readFileSync(join(STUDY, 'method/METHOD_R6.sha256'), 'utf8').trim().split(/\s+/)[0],
    tablesFrozenAt: '2026-10-07T15:06:47Z',
    outcomesCutoff: cutoff,
    generatedAt: new Date().toISOString(),
    dataLicense: 'CC BY 4.0',
    codeLicense: 'MIT',
    attribution: 'Source: cp0x DeFi token value research (2026), https://github.com/cp0x-org/cp0x-defi-token-value-research, CC BY 4.0',
    articleUrl: 'https://cp0x.com/blog/how-daos-allocate-resources-lido-aave-sky-and-uniswap-20232025'
  };

  const dataset: Dataset = {
    version,
    daos,
    decisions,
    financialPeriods,
    patternReadings,
    validation: { errors, warnings, reconciliation }
  };

  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, 'dataset.json'), JSON.stringify(dataset, null, 2));
  writeFileSync(join(OUT_DIR, 'validation-report.json'), JSON.stringify({ errors, warnings, reconciliation }, null, 2));

  const md = [
    `# Validation report (${version.generatedAt})`,
    '',
    `Errors: ${errors.length}, warnings: ${warnings.length}, reconciliation checks: ${reconciliation.length} (${reconciliation.filter((r) => r.ok).length} ok)`,
    '',
    '| Check | Expected | Actual | OK |',
    '|---|---|---|---|',
    ...reconciliation.map((r) => `| ${r.check} | ${r.expected} | ${r.actual} | ${r.ok ? 'yes' : 'NO'} |`),
    '',
    errors.length ? ['## Errors', ...errors.map((e) => `- ${e}`)].join('\n') : '',
    warnings.length ? ['## Warnings', ...warnings.map((w) => `- ${w}`)].join('\n') : ''
  ].join('\n');
  writeFileSync(join(OUT_DIR, 'validation-report.md'), md);

  console.log(`decisions: ${decisions.length}, periods: ${financialPeriods.length}, readings: ${patternReadings.length}`);
  console.log(`reconciliation: ${reconciliation.filter((r) => r.ok).length}/${reconciliation.length} ok; warnings: ${warnings.length}`);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
}

main();
