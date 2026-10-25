import { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';

interface Props {
  title?: string;
  children: ReactNode;
  tone?: 'neutral' | 'caution';
  dense?: boolean;
}

/** Methodology or limitation note. Uses theme surfaces only. */
export default function InfoNote({ title, children, tone = 'neutral', dense = false }: Props) {
  const theme = useTheme();
  const border = tone === 'caution' ? alpha(theme.palette.warning.dark, 0.6) : theme.palette.divider;
  return (
    <Box
      role="note"
      sx={{
        p: dense ? 1.5 : 2,
        borderLeft: '3px solid',
        borderColor: border,
        bgcolor: 'background.default',
        borderRadius: '0 8px 8px 0'
      }}
    >
      {title && (
        <Typography variant="h5" sx={{ mb: 0.5 }}>
          {title}
        </Typography>
      )}
      <Typography variant="body2" component="div" sx={{ color: 'text.secondary' }}>
        {children}
      </Typography>
    </Box>
  );
}
