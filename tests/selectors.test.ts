import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyFilters, DEFAULT_FILTERS, filtersToParams, paramsToFilters, sortDecisions, spendingDecisions } from '../src/domain/selectors';
import { decisionsToCsv } from '../src/components/dao/exportCsv';
import { Dataset } from '../src/domain/types';

const dataset: Dataset = JSON.parse(readFileSync(join(__dirname, '../src/data/generated/dataset.json'), 'utf8'));
const all = dataset.decisions;

describe('decision filters', () => {
  it('returns everything by default', () => {
    expect(applyFilters(all, DEFAULT_FILTERS)).toHaveLength(112);
  });
  it('filters by DAO, class and row kind', () => {
    expect(applyFilters(all, { ...DEFAULT_FILTERS, daos: ['sky'], cls: 'B' })).toHaveLength(26);
    expect(applyFilters(all, { ...DEFAULT_FILTERS, rowKind: 'line_item_change' })).toHaveLength(21);
    expect(applyFilters(all, { ...DEFAULT_FILTERS, cls: 'A', rowKind: 'decision' })).toHaveLength(58);
  });
  it('filters by measurability and outcome availability', () => {
    expect(applyFilters(all, { ...DEFAULT_FILTERS, measurable: 'yes' })).toHaveLength(17);
    expect(applyFilters(all, { ...DEFAULT_FILTERS, outcome: 'observed', horizon: 12 })).toHaveLength(13);
    expect(applyFilters(all, { ...DEFAULT_FILTERS, outcome: 'not_yet', horizon: 12 })).toHaveLength(4);
    expect(applyFilters(all, { ...DEFAULT_FILTERS, outcome: 'observed', horizon: 24 })).toHaveLength(7);
  });
  it('treats missing amounts as missing, not zero', () => {
    const none = applyFilters(all, { ...DEFAULT_FILTERS, amount: 'none' });
    expect(none.every((d) => d.amount.usd === null)).toBe(true);
    const big = applyFilters(all, { ...DEFAULT_FILTERS, amount: 'gte10m' });
    expect(big.every((d) => d.amount.usd !== null && Math.abs(d.amount.usd) >= 1e7)).toBe(true);
    expect(none.length + applyFilters(all, { ...DEFAULT_FILTERS, amount: 'stated' }).length).toBe(112);
  });
  it('searches ids, titles and goals', () => {
    expect(applyFilters(all, { ...DEFAULT_FILTERS, query: 'merit' }).map((d) => d.id)).toEqual(
      expect.arrayContaining(['AAVE-2024-A2', 'AAVE-2024-A3', 'AAVE-2025-A1'])
    );
  });
});

describe('sorting', () => {
  it('sorts by outcome with unobserved rows last', () => {
    const sorted = sortDecisions(all, 'outcome', 'desc', 12);
    expect(sorted[0].id).toBe('UNI-2025-A1');
    const observed = sorted.filter((d) => d.primaryMetric && d.outcomes[d.primaryMetric][12].status === 'observed');
    expect(observed).toHaveLength(13);
    expect(sorted.slice(0, 13).map((d) => d.id)).toEqual(observed.map((d) => d.id));
  });
  it('sorts by amount descending with nulls last', () => {
    const sorted = sortDecisions(all, 'amount', 'desc', 12);
    expect(sorted[0].id).toBe('UNI-2025-A1');
    expect(sorted[sorted.length - 1].amount.usd).toBeNull();
  });
});

describe('url round trip', () => {
  it('serialises and parses filters without loss', () => {
    const f = { ...DEFAULT_FILTERS, daos: ['lido', 'aave'] as const, years: [2024], cls: 'A' as const, groups: ['incentives'] as const, measurable: 'yes' as const, horizon: 24 as const, query: 'lol' };
    const params = filtersToParams({ ...f, daos: [...f.daos], groups: [...f.groups] });
    expect(params.get('dao')).toBe('lido,aave');
    const back = paramsToFilters(params);
    expect(back).toEqual({ ...f, daos: [...f.daos], groups: [...f.groups] });
  });
  it('ignores unknown values', () => {
    const back = paramsToFilters(new URLSearchParams('dao=foo,sky&cls=Z&h=99&group=nope'));
    expect(back.daos).toEqual(['sky']);
    expect(back.cls).toBe('any');
    expect(back.horizon).toBe(12);
    expect(back.groups).toEqual([]);
  });
});

describe('csv export', () => {
  it('writes one row per decision with empty cells for missing values', () => {
    const csv = decisionsToCsv(spendingDecisions(all), 12);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(59);
    expect(lines[0]).toContain('amount_usd');
    const trp = lines.find((l) => l.startsWith('LIDO-2023-A1'))!;
    expect(trp).toContain(',not_stated,,');
  });
});
