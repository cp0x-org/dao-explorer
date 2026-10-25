import { GovernanceDecision, Horizon } from 'domain/types';
import { primaryOutcome } from 'domain/selectors';

function cell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV of the current explorer view. Column names carry units; missing values stay empty, never zero. */
export function decisionsToCsv(list: GovernanceDecision[], horizon: Horizon): string {
  const header = [
    'id',
    'dao',
    'row_kind',
    'class',
    'line_item_group',
    'line_item_raw',
    'year',
    'approved_date',
    'executed_start_date',
    'executed_end_date',
    'amount_kind',
    'amount_usd',
    'token_amount',
    'materiality_ratio',
    'goal_category',
    'goal_measurable',
    'stated_goal',
    'expected_metric',
    'primary_metric',
    `primary_${horizon}m_status`,
    `primary_${horizon}m_log_change`,
    `token_vs_eth_${horizon}m_log_change`,
    'sources'
  ];
  const rows = list.map((d) => {
    const po = primaryOutcome(d, horizon);
    const tv = d.outcomes.token_vs_eth[horizon];
    return [
      d.id,
      d.dao,
      d.rowKind,
      d.cls,
      d.lineItem.group,
      d.lineItem.raw,
      d.year,
      d.approved.date,
      d.executedStart.date,
      d.executedEnd.date,
      d.amount.kind,
      d.amount.usd,
      d.amount.tokenAmount,
      d.materiality.ratio,
      d.goal.category,
      d.goal.measurable ? 'yes' : 'no',
      d.statedGoal,
      d.expectedMetric,
      d.primaryMetric,
      po ? po.status : 'not_measured',
      po && po.status === 'observed' ? po.logChange : null,
      tv.status === 'observed' ? tv.logChange : null,
      d.sources.map((s) => s.url ?? s.label).join(' ; ')
    ]
      .map(cell)
      .join(',');
  });
  return [header.join(','), ...rows].join('\n');
}

export function downloadText(filename: string, text: string, mime = 'text/csv') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
