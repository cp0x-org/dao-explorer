import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';
import { IconCheck, IconX } from '@tabler/icons-react';
import { AccountabilityScorecard, ScorecardItem } from 'domain/types';

function ItemRow({ item }: { item: ScorecardItem }) {
  const theme = useTheme();
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', py: 0.75 }}>
      <Box
        aria-hidden
        sx={{
          mt: '2px',
          width: 18,
          height: 18,
          borderRadius: '50%',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          color: item.met ? theme.palette.primary.main : theme.palette.text.secondary,
          bgcolor: item.met ? alpha(theme.palette.primary.main, 0.15) : alpha(theme.palette.grey[500], 0.15)
        }}
      >
        {item.met ? <IconCheck size={12} /> : <IconX size={12} />}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {item.label}: {item.met ? 'yes' : 'no'}
          </Typography>
          <Tooltip title={item.rule}>
            <Chip
              size="small"
              variant="outlined"
              label={item.basis === 'fact' ? 'fact' : 'text heuristic'}
              sx={{ height: 18, fontSize: '0.65rem', borderColor: 'divider', color: 'text.secondary' }}
            />
          </Tooltip>
        </Stack>
        {item.evidence && (
          <Typography variant="caption" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
            {item.evidence}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

export default function ScorecardView({ scorecard }: { scorecard: AccountabilityScorecard }) {
  return (
    <Grid container spacing={2}>
      {scorecard.dimensions.map((dim) => {
        const met = dim.items.filter((i) => i.met).length;
        return (
          <Grid key={dim.id} size={{ xs: 12, md: 6 }}>
            <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '12px', height: '100%' }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 0.5 }}>
                <Typography variant="h5">{dim.label}</Typography>
                <Typography variant="caption">
                  {met} of {dim.items.length} criteria
                </Typography>
              </Stack>
              {dim.items.map((it) => (
                <ItemRow key={it.id} item={it} />
              ))}
            </Box>
          </Grid>
        );
      })}
    </Grid>
  );
}
