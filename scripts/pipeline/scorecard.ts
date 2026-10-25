import { AccountabilityScorecard, GovernanceDecision, ScorecardItem } from '../../src/domain/types';

type Input = Omit<GovernanceDecision, 'scorecard'>;

const snippet = (text: string, n = 160) => (text.length > n ? `${text.slice(0, n)}…` : text);

/** Heuristic: the DAO named an expected metric (the research records "not named" variants verbatim). */
export function metricNamedByDao(expectedMetric: string): boolean {
  const t = expectedMetric.trim().toLowerCase();
  if (t === '' || t === 'n/a') return false;
  if (t.startsWith('not named')) return false;
  if (t.startsWith('no ')) return false;
  if (t.startsWith('none')) return false;
  return true;
}

const TARGET_RE = /(\d+(\.\d+)?\s*%|\b\d+\s*\+|[<>]\s*\d|\bover\s+\d|\b\d+\+?\s+(new\s+)?(developers|hooks|integrations|chains|operators)\b|\b(to|of|at)\s+\d{2,}(\.\d+)?\b)/i;

const GOAL_PCT_RE = /\d+(\.\d+)?\s*%\+?/;

/**
 * Heuristic: the named metric text contains a numeric target, threshold or level; failing that, the stated goal
 * contains a percentage target (e.g. "30%+ of stakers use Lido protocol to stake").
 */
export function numericTarget(expectedMetric: string, statedGoal = ''): string | null {
  if (metricNamedByDao(expectedMetric)) {
    const m = TARGET_RE.exec(expectedMetric);
    if (m) return m[0].trim();
  }
  const g = GOAL_PCT_RE.exec(statedGoal);
  return g ? g[0].trim() : null;
}

export function buildScorecard(d: Input): AccountabilityScorecard {
  const goalStated: ScorecardItem = {
    id: 'goal_stated',
    label: 'Objective stated in the proposal',
    met: d.goal.stated,
    basis: 'fact',
    rule: 'goal_map.goal_category is not "not_named" (frozen CP0x classification).',
    evidence: d.goal.stated ? snippet(d.statedGoal) : d.statedGoal
  };
  const named = metricNamedByDao(d.expectedMetric);
  const metricNamed: ScorecardItem = {
    id: 'metric_named_by_dao',
    label: 'DAO named an expected metric or KPI',
    met: named,
    basis: 'heuristic',
    rule: 'expected_metric text does not start with "not named" / "no" / "n/a".',
    evidence: snippet(d.expectedMetric)
  };
  const metricPublic: ScorecardItem = {
    id: 'metric_in_public_data',
    label: 'Objective maps to a public metric',
    met: d.goal.measurable,
    basis: 'fact',
    rule: 'goal_map.goal_category is usage_market, monetization, capital or token_price.',
    evidence: d.goal.measurable ? `${d.goal.category}: ${d.goal.metrics.join(', ')}` : d.goal.category
  };
  const target = numericTarget(d.expectedMetric, d.statedGoal);
  const targetItem: ScorecardItem = {
    id: 'numeric_target',
    label: 'Numeric target or threshold in the named metric',
    met: target !== null,
    basis: 'heuristic',
    rule: 'Regular expression for percentages, "N+", comparison signs or "over N" in expected_metric, or a percentage in stated_goal.',
    evidence: target
  };
  const windowItem: ScorecardItem = {
    id: 'execution_window',
    label: 'Execution end date recorded',
    met: d.executedEnd.date !== null,
    basis: 'fact',
    rule: 'executed_end contains a date expression.',
    evidence: d.executedEnd.raw || null
  };
  const primary = d.primaryMetric ? d.outcomes[d.primaryMetric] : null;
  const baselineExists = primary ? [6, 12, 24].some((h) => ['observed', 'not_yet_observable'].includes(primary[h as 6 | 12 | 24].status)) : false;
  const baselineItem: ScorecardItem = {
    id: 'baseline_exists',
    label: 'Baseline value of the mapped metric exists at t0',
    met: baselineExists,
    basis: 'fact',
    rule: 'A primary-metric window is observed or not yet observable (requires t0 and a positive start value).',
    evidence: d.primaryMetric ? `${d.primaryMetric} at t0 ${d.t0 ?? 'unknown'}` : 'no public metric mapped'
  };
  const observed12 = primary ? primary[12].status === 'observed' : false;
  const outcomeItem: ScorecardItem = {
    id: 'outcome_12m_observed',
    label: '12-month outcome observed for the mapped metric',
    met: observed12,
    basis: 'fact',
    rule: 'primary metric 12m cell is numeric in data_outcomes.csv.',
    evidence: primary ? primary[12].status.replace(/_/g, ' ') : 'no public metric mapped'
  };
  const sensitivityItem: ScorecardItem = {
    id: 'sensitivity_available',
    label: 'Alternative (fixed-coverage) reading available',
    met: d.fixedCoverage !== null,
    basis: 'fact',
    rule: 'Decision appears in data_usage_decisions.csv.',
    evidence: d.fixedCoverage ? `base ${d.fixedCoverage.base12m.toFixed(4)}, fixed coverage ${d.fixedCoverage.fixedcov12m.toFixed(4)}` : null
  };
  const linked = d.sources.filter((s) => s.url).length;
  const sourcesItem: ScorecardItem = {
    id: 'sources_linked',
    label: 'Original governance sources linked',
    met: linked > 0,
    basis: 'fact',
    rule: 'At least one URL in the sources column.',
    evidence: `${linked} link(s), ${d.sources.length - linked} textual reference(s)`
  };
  const amountItem: ScorecardItem = {
    id: 'usd_amount_stated',
    label: 'USD amount available',
    met: d.amount.usd !== null,
    basis: 'fact',
    rule: 'amount_usd is numeric (stated amount or reported year-on-year delta).',
    evidence: d.amount.raw
  };
  const approvedItem: ScorecardItem = {
    id: 'approval_date',
    label: 'Approval date recorded',
    met: d.approved.date !== null,
    basis: 'fact',
    rule: 'approved contains a date expression.',
    evidence: d.approved.raw
  };
  const startItem: ScorecardItem = {
    id: 'execution_start',
    label: 'Execution start date recorded (t0)',
    met: d.executedStart.date !== null,
    basis: 'fact',
    rule: 'executed_start contains a date expression (first expression used, change D5).',
    evidence: d.executedStart.raw
  };
  return {
    dimensions: [
      { id: 'objectiveClarity', label: 'Objective clarity', items: [goalStated, metricNamed] },
      { id: 'metricSpecificity', label: 'Metric specificity', items: [metricPublic, targetItem, windowItem] },
      { id: 'outcomeObservability', label: 'Outcome observability', items: [baselineItem, outcomeItem, sensitivityItem] },
      { id: 'evidenceCompleteness', label: 'Evidence completeness', items: [sourcesItem, amountItem, approvedItem, startItem] }
    ]
  };
}
