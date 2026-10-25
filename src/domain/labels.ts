import { AmountKind, DaoId, GoalCategory, Horizon, ObservedOutcome, OutcomeMetric } from './types';

export const DAO_LABELS: Record<DaoId, string> = {
  lido: 'Lido',
  aave: 'Aave',
  sky: 'Sky',
  uniswap: 'Uniswap'
};

export const GOAL_CATEGORY_LABELS: Record<GoalCategory, string> = {
  usage_market: 'Usage and market share',
  monetization: 'Monetisation',
  capital: 'Capital attraction',
  token_price: 'Token price',
  no_metric_in_data: 'Goal stated, no public metric',
  not_named: 'Goal not named'
};

export const GOAL_CATEGORY_SHORT: Record<GoalCategory, string> = {
  usage_market: 'Usage / market',
  monetization: 'Monetisation',
  capital: 'Capital',
  token_price: 'Token price',
  no_metric_in_data: 'No public metric',
  not_named: 'Not named'
};

export const METRIC_LABELS: Record<OutcomeMetric, string> = {
  category_fee_share: 'Share of category fees',
  fees: 'Protocol fees (90-day)',
  take_rate: 'Take rate (revenue / fees)',
  revenue: 'Protocol revenue (90-day)',
  tvl: 'TVL',
  token_vs_eth: 'Token vs ETH'
};

export const METRIC_DEFINITIONS: Record<OutcomeMetric, string> = {
  category_fee_share:
    "Protocol's 90-day fees divided by the 90-day fees of its DefiLlama category (frozen category composition, study 4 breakdown).",
  fees: 'Sum of DefiLlama daily protocol fees over the 90 days ending on the date.',
  take_rate: 'Revenue divided by fees, both as 90-day sums (the share of fees the protocol keeps).',
  revenue: 'Sum of DefiLlama daily protocol revenue over the 90 days ending on the date.',
  tvl: 'DefiLlama total value locked on the date (last value on or before it).',
  token_vs_eth: 'Token price divided by ETH price, 7-day median around the date (CoinGecko). Reported descriptively for every decision.'
};

export const HORIZON_LABELS: Record<Horizon, string> = { 6: '6 months', 12: '12 months', 24: '24 months' };

export const AMOUNT_KIND_LABELS: Record<AmountKind, string> = {
  stated_usd: 'Amount as stated in the source (authorised, not spent)',
  line_item_delta_usd: 'Year-on-year change of the reported line item',
  not_stated: 'Not stated in USD in the source',
  not_applicable: 'Not applicable (policy decision, not a spend)',
  described: 'Described in the source without a single USD figure'
};

export const CLASS_LABELS: Record<'A' | 'B', string> = {
  A: 'Class A — investment in the protocol',
  B: 'Class B — value distribution'
};

export function outcomeStatusLabel(o: ObservedOutcome): string {
  switch (o.status) {
    case 'observed':
      if (o.logChange > 0) return 'Observed increase';
      if (o.logChange < 0) return 'Observed decrease';
      return 'No change observed';
    case 'not_yet_observable':
      return 'Not yet observable';
    case 'no_data':
      return 'No available observation';
    case 'not_measured':
    default:
      return 'Not directly measurable';
  }
}

export const OUTCOME_STATUS_HELP: Record<ObservedOutcome['status'], string> = {
  observed: 'Both start and end values exist; the window ended before the data cutoff.',
  not_yet_observable: 'The window ends after the outcome data cutoff (2026-10-05). It is not shortened or annualised.',
  no_data:
    'The metric is mapped to this decision but no value could be computed (no start date, no price series, or a non-positive value).',
  not_measured: 'The metric is not mapped to the stated goal of this decision, so no outcome is reported for it.'
};
