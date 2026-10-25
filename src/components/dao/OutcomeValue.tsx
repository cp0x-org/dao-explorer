import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { formatLog, formatPct } from 'domain/format';
import { OUTCOME_STATUS_HELP, outcomeStatusLabel } from 'domain/labels';
import { ObservedOutcome } from 'domain/types';

interface Props {
  outcome: ObservedOutcome;
  /** Show the log value under the percent. */
  showLog?: boolean;
  emphasis?: boolean;
}

/** Renders one observed change: percent (e^x − 1) with the log change, or the neutral status text. */
export default function OutcomeValue({ outcome, showLog = true, emphasis = false }: Props) {
  const theme = useTheme();
  if (outcome.status !== 'observed') {
    return (
      <Tooltip title={OUTCOME_STATUS_HELP[outcome.status]}>
        <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic', cursor: 'help' }}>
          {outcomeStatusLabel(outcome)}
        </Typography>
      </Tooltip>
    );
  }
  const color =
    outcome.logChange > 0 ? theme.palette.primary.main : outcome.logChange < 0 ? theme.palette.orange.main : theme.palette.text.primary;
  return (
    <Box sx={{ display: 'inline-flex', flexDirection: 'column', lineHeight: 1.2 }}>
      <Typography component="span" variant={emphasis ? 'h4' : 'body2'} sx={{ color, fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>
        {formatPct(outcome.pctChange)}
      </Typography>
      {showLog && (
        <Typography component="span" variant="caption" sx={{ fontVariantNumeric: 'tabular-nums' }}>
          log {formatLog(outcome.logChange)}
        </Typography>
      )}
    </Box>
  );
}
