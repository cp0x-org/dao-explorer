import { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import { IconInfoCircle } from '@tabler/icons-react';

interface Props {
  label: string;
  value: ReactNode;
  secondary?: ReactNode;
  help?: string;
}

/** A single headline number with its definition. Numbers come straight from the dataset. */
export default function StatTile({ label, value, secondary, help }: Props) {
  const theme = useTheme();
  return (
    <Box
      sx={{
        p: 2,
        height: '100%',
        borderRadius: '12px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.default'
      }}
    >
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mb: 1 }}>
        <Typography variant="h6" sx={{ color: 'text.secondary', fontWeight: 400 }}>
          {label}
        </Typography>
        {help && (
          <Tooltip title={help} placement="top" arrow>
            <Box component="span" sx={{ display: 'inline-flex', color: theme.palette.grey[500], cursor: 'help' }} aria-label={help}>
              <IconInfoCircle size={14} />
            </Box>
          </Tooltip>
        )}
      </Stack>
      <Typography variant="h2" component="div" sx={{ fontWeight: 600, lineHeight: 1.1 }}>
        {value}
      </Typography>
      {secondary && (
        <Typography variant="caption" sx={{ display: 'block', mt: 0.75 }}>
          {secondary}
        </Typography>
      )}
    </Box>
  );
}
