import { CLASS_A_GROUPS, CLASS_B_GROUPS } from './lineItemGroups';
import { DAO_IDS, DaoId, DecisionClass, GoalCategory, GovernanceDecision, Horizon, LineItemGroup, OutcomeMetric, RowKind } from './types';

// ---------------------------------------------------------------------------------------------------------------
// Decision explorer filters. Pure functions so that they can be unit-tested and serialised to the URL.
// ---------------------------------------------------------------------------------------------------------------

export type AmountFilter = 'any' | 'stated' | 'gte1m' | 'gte10m' | 'none';
export type OutcomeFilter = 'any' | 'observed' | 'not_yet' | 'measurable' | 'not_measurable';
export type MeasurableFilter = 'any' | 'yes' | 'no';

export interface DecisionFilters {
  daos: DaoId[];
  years: number[];
  cls: DecisionClass | 'any';
  rowKind: RowKind | 'any';
  groups: LineItemGroup[];
  goals: GoalCategory[];
  measurable: MeasurableFilter;
  amount: AmountFilter;
  outcome: OutcomeFilter;
  horizon: Horizon;
  query: string;
}

export const DEFAULT_FILTERS: DecisionFilters = {
  daos: [],
  years: [],
  cls: 'any',
  rowKind: 'any',
  groups: [],
  goals: [],
  measurable: 'any',
  amount: 'any',
  outcome: 'any',
  horizon: 12,
  query: ''
};

export function primaryOutcome(d: GovernanceDecision, horizon: Horizon) {
  return d.primaryMetric ? d.outcomes[d.primaryMetric][horizon] : null;
}

export function applyFilters(all: GovernanceDecision[], f: DecisionFilters): GovernanceDecision[] {
  const q = f.query.trim().toLowerCase();
  return all.filter((d) => {
    if (f.daos.length && !f.daos.includes(d.dao)) return false;
    if (f.years.length && !f.years.includes(d.year)) return false;
    if (f.cls !== 'any' && d.cls !== f.cls) return false;
    if (f.rowKind !== 'any' && d.rowKind !== f.rowKind) return false;
    if (f.groups.length && !f.groups.includes(d.lineItem.group)) return false;
    if (f.goals.length && !f.goals.includes(d.goal.category)) return false;
    if (f.measurable === 'yes' && !d.goal.measurable) return false;
    if (f.measurable === 'no' && d.goal.measurable) return false;
    if (f.amount === 'stated' && d.amount.usd === null) return false;
    if (f.amount === 'none' && d.amount.usd !== null) return false;
    if (f.amount === 'gte1m' && !(d.amount.usd !== null && Math.abs(d.amount.usd) >= 1e6)) return false;
    if (f.amount === 'gte10m' && !(d.amount.usd !== null && Math.abs(d.amount.usd) >= 1e7)) return false;
    if (f.outcome !== 'any') {
      const o = primaryOutcome(d, f.horizon);
      if (f.outcome === 'measurable' && !d.goal.measurable) return false;
      if (f.outcome === 'not_measurable' && d.goal.measurable) return false;
      if (f.outcome === 'observed' && !(o && o.status === 'observed')) return false;
      if (f.outcome === 'not_yet' && !(o && o.status === 'not_yet_observable')) return false;
    }
    if (q) {
      const hay = `${d.id} ${d.title} ${d.statedGoal} ${d.expectedMetric} ${d.lineItem.raw}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export type SortKey = 'id' | 'dao' | 'date' | 'amount' | 'materiality' | 'outcome' | 'goal';

export function sortDecisions(list: GovernanceDecision[], key: SortKey, dir: 'asc' | 'desc', horizon: Horizon): GovernanceDecision[] {
  const mul = dir === 'asc' ? 1 : -1;
  const num = (v: number | null) => (v === null ? Number.NEGATIVE_INFINITY : v);
  const sorted = [...list].sort((a, b) => {
    switch (key) {
      case 'dao':
        return (DAO_IDS.indexOf(a.dao) - DAO_IDS.indexOf(b.dao)) * mul || a.id.localeCompare(b.id);
      case 'date':
        return ((a.t0 ?? '').localeCompare(b.t0 ?? '') || a.id.localeCompare(b.id)) * mul;
      case 'amount':
        return (num(a.amount.usd) - num(b.amount.usd)) * mul || a.id.localeCompare(b.id);
      case 'materiality':
        return (num(a.materiality.ratio) - num(b.materiality.ratio)) * mul || a.id.localeCompare(b.id);
      case 'goal':
        return a.goal.category.localeCompare(b.goal.category) * mul || a.id.localeCompare(b.id);
      case 'outcome': {
        const oa = primaryOutcome(a, horizon);
        const ob = primaryOutcome(b, horizon);
        const va = oa && oa.status === 'observed' ? oa.logChange : Number.NEGATIVE_INFINITY;
        const vb = ob && ob.status === 'observed' ? ob.logChange : Number.NEGATIVE_INFINITY;
        return (va - vb) * mul || a.id.localeCompare(b.id);
      }
      case 'id':
      default:
        return a.id.localeCompare(b.id) * mul;
    }
  });
  return sorted;
}

// ---------------------------------------------------------------------------------------------------------------
// URL (de)serialisation for deep links
// ---------------------------------------------------------------------------------------------------------------

export function filtersToParams(f: DecisionFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.daos.length) p.set('dao', f.daos.join(','));
  if (f.years.length) p.set('year', f.years.join(','));
  if (f.cls !== 'any') p.set('cls', f.cls);
  if (f.rowKind !== 'any') p.set('kind', f.rowKind);
  if (f.groups.length) p.set('group', f.groups.join(','));
  if (f.goals.length) p.set('goal', f.goals.join(','));
  if (f.measurable !== 'any') p.set('measurable', f.measurable);
  if (f.amount !== 'any') p.set('amount', f.amount);
  if (f.outcome !== 'any') p.set('outcome', f.outcome);
  if (f.horizon !== 12) p.set('h', String(f.horizon));
  if (f.query) p.set('q', f.query);
  return p;
}

const ALL_GROUPS: LineItemGroup[] = [...CLASS_A_GROUPS, ...CLASS_B_GROUPS];
const ALL_GOALS: GoalCategory[] = ['usage_market', 'monetization', 'capital', 'token_price', 'no_metric_in_data', 'not_named'];

export function paramsToFilters(p: URLSearchParams): DecisionFilters {
  const list = (k: string) => (p.get(k) ?? '').split(',').filter(Boolean);
  const oneOf = <T extends string>(v: string | null, allowed: readonly T[], fallback: T): T =>
    v && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
  const h = Number(p.get('h'));
  return {
    daos: list('dao').filter((x): x is DaoId => (DAO_IDS as string[]).includes(x)),
    years: list('year')
      .map(Number)
      .filter((y) => Number.isInteger(y)),
    cls: oneOf(p.get('cls'), ['A', 'B', 'any'] as const, 'any'),
    rowKind: oneOf(p.get('kind'), ['decision', 'line_item_change', 'any'] as const, 'any'),
    groups: list('group').filter((x): x is LineItemGroup => (ALL_GROUPS as string[]).includes(x)),
    goals: list('goal').filter((x): x is GoalCategory => (ALL_GOALS as string[]).includes(x)),
    measurable: oneOf(p.get('measurable'), ['any', 'yes', 'no'] as const, 'any'),
    amount: oneOf(p.get('amount'), ['any', 'stated', 'gte1m', 'gte10m', 'none'] as const, 'any'),
    outcome: oneOf(p.get('outcome'), ['any', 'observed', 'not_yet', 'measurable', 'not_measurable'] as const, 'any'),
    horizon: h === 6 || h === 24 ? h : 12,
    query: p.get('q') ?? ''
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Aggregations for charts (counts only; stated amounts are never summed across heterogeneous rows)
// ---------------------------------------------------------------------------------------------------------------

export function countBy<K extends string | number>(list: GovernanceDecision[], key: (d: GovernanceDecision) => K): Map<K, number> {
  const m = new Map<K, number>();
  list.forEach((d) => m.set(key(d), (m.get(key(d)) ?? 0) + 1));
  return m;
}

export function spendingDecisions(list: GovernanceDecision[]): GovernanceDecision[] {
  return list.filter((d) => d.cls === 'A' && d.rowKind === 'decision');
}

export function measurableDecisions(list: GovernanceDecision[]): GovernanceDecision[] {
  return list.filter((d) => d.goal.measurable);
}

export function observedAt(list: GovernanceDecision[], horizon: Horizon): GovernanceDecision[] {
  return list.filter((d) => {
    const o = primaryOutcome(d, horizon);
    return o !== null && o.status === 'observed';
  });
}

export function metricValue(d: GovernanceDecision, metric: OutcomeMetric, horizon: Horizon): number | null {
  const o = d.outcomes[metric][horizon];
  return o.status === 'observed' ? o.logChange : null;
}
