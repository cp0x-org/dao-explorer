import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import { alpha, useTheme } from '@mui/material/styles';
import { GOAL_CATEGORY_SHORT, OUTCOME_STATUS_HELP, outcomeStatusLabel } from 'domain/labels';
import { DecisionClass, GoalCategory, ObservedOutcome } from 'domain/types';

export function ClassChip({ cls }: { cls: DecisionClass }) {
  const theme = useTheme();
  return (
    <Tooltip
      title={cls === 'A' ? 'Class A: investment in the protocol' : 'Class B: value distribution (buybacks, burns, payouts, fee switch)'}
    >
      <Chip
        size="small"
        label={`Class ${cls}`}
        sx={{
          fontWeight: 500,
          bgcolor: cls === 'A' ? alpha(theme.palette.primary.main, 0.15) : alpha(theme.palette.grey[500], 0.2),
          color: cls === 'A' ? theme.palette.primary.main : theme.palette.text.primary
        }}
      />
    </Tooltip>
  );
}

export function GoalChip({ category, measurable }: { category: GoalCategory; measurable: boolean }) {
  const theme = useTheme();
  return (
    <Chip
      size="small"
      variant={measurable ? 'filled' : 'outlined'}
      label={GOAL_CATEGORY_SHORT[category]}
      sx={{
        borderColor: 'divider',
        ...(measurable && { bgcolor: alpha(theme.palette.primary.main, 0.15), color: theme.palette.primary.main, fontWeight: 500 })
      }}
    />
  );
}

export function OutcomeStatusChip({ outcome }: { outcome: ObservedOutcome }) {
  const theme = useTheme();
  const label = outcomeStatusLabel(outcome);
  const observed = outcome.status === 'observed';
  const color = observed ? (outcome.logChange >= 0 ? theme.palette.primary.main : theme.palette.orange.main) : theme.palette.text.secondary;
  return (
    <Tooltip title={OUTCOME_STATUS_HELP[outcome.status]}>
      <Chip
        size="small"
        variant="outlined"
        label={label}
        sx={{ borderColor: observed ? alpha(color, 0.5) : 'divider', color, fontWeight: observed ? 500 : 400 }}
      />
    </Tooltip>
  );
}

export function KindChip({ kind }: { kind: 'decision' | 'line_item_change' }) {
  if (kind === 'decision') return null;
  return (
    <Tooltip title="Year-on-year change of a reported line item (no decision text by construction)">
      <Chip size="small" variant="outlined" label="Line-item change" sx={{ borderColor: 'divider', color: 'text.secondary' }} />
    </Tooltip>
  );
}
