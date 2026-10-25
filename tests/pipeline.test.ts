import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv, parseCsvRecords } from '../scripts/pipeline/csv';
import { parseAmount, parseDateField, parseSources, rowKindFromId, yearFromId } from '../scripts/pipeline/normalize';
import { metricNamedByDao, numericTarget } from '../scripts/pipeline/scorecard';
import { classifyLineItem, RESEARCH_TYPE_LABELS } from '../src/domain/lineItemGroups';
import { Dataset } from '../src/domain/types';

const dataset: Dataset = JSON.parse(readFileSync(join(__dirname, '../src/data/generated/dataset.json'), 'utf8'));

describe('csv parser', () => {
  it('handles quotes, embedded commas, doubled quotes and newlines', () => {
    const text = 'a,b,c\n1,"x, y","say ""hi""\nthere"\n';
    expect(parseCsv(text)).toEqual([
      ['a', 'b', 'c'],
      ['1', 'x, y', 'say "hi"\nthere']
    ]);
    expect(parseCsvRecords(text)).toEqual([{ a: '1', b: 'x, y', c: 'say "hi"\nthere' }]);
  });
  it('rejects ragged rows', () => {
    expect(() => parseCsvRecords('a,b\n1\n')).toThrow();
  });
});

describe('normalisation', () => {
  it('parses the first date expression like the research script (change D5)', () => {
    expect(parseDateField('2024-05 (funded through monthly AIPs, e.g. AIP 146 executed 2024-08-12)')).toMatchObject({
      date: '2024-05-01',
      monthPrecision: true
    });
    expect(parseDateField('2023-07-14 (executive vote / spell date; streams start 2023-03-01)').date).toBe('2023-07-14');
    expect(parseDateField('2025-H2 (exact dates not collected)').date).toBeNull();
    expect(parseDateField('n/a').date).toBeNull();
  });
  it('classifies amounts without treating text as zero', () => {
    expect(parseAmount('20500000', '20.5m DAI', 'decision')).toMatchObject({ kind: 'stated_usd', usd: 20500000 });
    expect(parseAmount('-87400000', '', 'line_item_change')).toMatchObject({ kind: 'line_item_delta_usd', usd: -87400000 });
    expect(parseAmount('not stated in source', '', 'decision')).toMatchObject({ kind: 'not_stated', usd: null });
    expect(parseAmount('n/a (class B)', '', 'decision')).toMatchObject({ kind: 'not_applicable', usd: null });
    expect(parseAmount('45.1M USD of SKY purchases (as reported)', '', 'decision')).toMatchObject({ kind: 'described', usd: null });
  });
  it('derives row kind and year from ids', () => {
    expect(rowKindFromId('AAVE-2024-LI3')).toBe('line_item_change');
    expect(rowKindFromId('AAVE-2024-A3')).toBe('decision');
    expect(yearFromId('UNI-2025-B1')).toBe(2025);
  });
  it('splits sources into links and textual references', () => {
    const refs = parseSources('https://a.org/x ; Aragon vote 2023-02-21 per github.com/foo ; https://b.org/y (ended 2024-04-22)');
    expect(refs).toHaveLength(3);
    expect(refs[0].url).toBe('https://a.org/x');
    expect(refs[1].url).toBeNull();
    expect(refs[2]).toEqual({ url: 'https://b.org/y', label: 'ended 2024-04-22' });
  });
  it('classifies line items into documented groups', () => {
    expect(classifyLineItem('incentives to users/integrations (liquidity)', 'A')).toBe('incentives');
    expect(classifyLineItem('UF funding = level-2 budget (transfer to UF is funding, not spending)', 'A')).toBe('foundation_funding');
    expect(classifyLineItem('value distribution - fee switch to programmatic UNI burn', 'B')).toBe('fee_switch');
    expect(classifyLineItem('distribution to stakers (USDS rewards) + buyback split', 'B')).toBe('staker_distribution');
    expect(() => classifyLineItem('something new', 'A')).toThrow();
  });
});

describe('scorecard heuristics', () => {
  it('detects whether the DAO named a metric', () => {
    expect(metricNamedByDao('not named (deliverables listed)')).toBe(false);
    expect(metricNamedByDao('no stated goal')).toBe(false);
    expect(metricNamedByDao('KPIs named: "stETH share in Ethereum staking"')).toBe(true);
  });
  it('detects numeric targets conservatively', () => {
    expect(numericTarget('not named', '"support development"')).toBeNull();
    expect(numericTarget('"Target: Onboard 500+ new developers"')).toBe('500+');
    expect(numericTarget('KPIs named: "stETH share in Ethereum staking"', 'Objectives: "1. 30%+ of stakers use Lido"')).toBe('30%+');
    expect(numericTarget('not named', '"This proposal suggests a renewal of the same grant ($8.5m)"')).toBeNull();
  });
});

describe('generated dataset reconciles with the published study', () => {
  it('has no pipeline errors and every reconciliation check passes', () => {
    expect(dataset.validation.errors).toEqual([]);
    expect(dataset.validation.reconciliation.every((r) => r.ok)).toBe(true);
    expect(dataset.validation.reconciliation.length).toBeGreaterThanOrEqual(30);
  });
  it('reproduces headline counts', () => {
    const d = dataset.decisions;
    expect(d).toHaveLength(112);
    const spending = d.filter((x) => x.cls === 'A' && x.rowKind === 'decision');
    expect(spending).toHaveLength(58);
    expect(spending.filter((x) => x.goal.stated)).toHaveLength(54);
    expect(spending.filter((x) => x.goal.measurable)).toHaveLength(14);
    expect(d.filter((x) => x.goal.measurable)).toHaveLength(17);
    expect(d.filter((x) => x.rowKind === 'line_item_change')).toHaveLength(21);
    expect(d.filter((x) => x.cls === 'B')).toHaveLength(33);
    expect(dataset.daos.map((x) => x.counts.rows)).toEqual([14, 23, 45, 30]);
  });
  it('reproduces t0 for every row', () => {
    for (const x of dataset.decisions) expect(x.executedStart.date).toBe(x.t0);
  });
  it('matches the research type labels for the ten usage decisions', () => {
    const withFixed = dataset.decisions.filter((x) => x.fixedCoverage);
    expect(withFixed).toHaveLength(10);
    for (const x of withFixed) {
      expect(RESEARCH_TYPE_LABELS[x.lineItem.group]).toBe(x.fixedCoverage!.typeLineItem);
      expect(x.outcomes.category_fee_share[12]).toMatchObject({ status: 'observed' });
    }
  });
  it('converts log changes to percent correctly', () => {
    const uni = dataset.decisions.find((x) => x.id === 'UNI-2024-A1')!;
    const o = uni.outcomes.category_fee_share[12];
    expect(o.status).toBe('observed');
    if (o.status === 'observed') {
      expect(o.logChange).toBeCloseTo(-0.7165, 4);
      expect(o.pctChange).toBeCloseTo(-0.512, 3);
    }
    const lido = dataset.decisions.find((x) => x.id === 'LIDO-2025-B1')!;
    expect(lido.outcomes.take_rate[12]).toEqual({ status: 'not_yet_observable' });
    const tr6 = lido.outcomes.take_rate[6];
    if (tr6.status === 'observed') expect(tr6.pctChange).toBeCloseTo(0.268, 2);
    else throw new Error('expected observed');
  });
  it('keeps not-measured metrics distinct from missing data', () => {
    const trp = dataset.decisions.find((x) => x.id === 'LIDO-2023-A1')!;
    expect(trp.primaryMetric).toBeNull();
    expect(trp.outcomes.category_fee_share[12]).toEqual({ status: 'not_measured' });
    expect(trp.outcomes.token_vs_eth[12].status).toBe('observed');
    const skyEarly = dataset.decisions.find((x) => x.id === 'SKY-2023-B1')!;
    expect(skyEarly.outcomes.token_vs_eth[12]).toEqual({ status: 'no_data' });
  });
  it('preserves nulls in the financial scale table', () => {
    const lido2023 = dataset.financialPeriods.find((f) => f.dao === 'lido' && f.year === 2023)!;
    expect(lido2023.spendUsdM).toBeNull();
    expect(lido2023.spendToRevenue).toBeNull();
    const lido2024 = dataset.financialPeriods.find((f) => f.dao === 'lido' && f.year === 2024)!;
    expect(lido2024.spendToRevenue).toBe(1.07);
    const uni2023 = dataset.financialPeriods.find((f) => f.dao === 'uniswap' && f.year === 2023)!;
    expect(uni2023.spendToRevenue).toBeNull();
    expect(uni2023.revenueUsdM).toBe(0);
  });
  it('exposes the pattern rule under 20 readings with 2 meeting it', () => {
    expect(dataset.patternReadings).toHaveLength(20);
    expect(dataset.patternReadings.filter((p) => p.meetsRule)).toHaveLength(2);
  });
});
