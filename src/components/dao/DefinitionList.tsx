import { ReactNode } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

export interface DefinitionItem {
  term: string;
  value: ReactNode;
  help?: string;
}

interface Props {
  items: DefinitionItem[];
  columns?: { xs?: number; md?: number };
}

export default function DefinitionList({ items, columns = { xs: 1, md: 2 } }: Props) {
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gridTemplateColumns: { xs: `repeat(${columns.xs ?? 1}, minmax(0, 1fr))`, md: `repeat(${columns.md ?? 2}, minmax(0, 1fr))` },
        columnGap: 3,
        rowGap: 1.5
      }}
    >
      {items.map((it) => (
        <Box key={it.term} sx={{ minWidth: 0 }}>
          <Typography component="dt" variant="h6" sx={{ color: 'text.secondary', fontWeight: 400 }} title={it.help}>
            {it.term}
          </Typography>
          <Typography component="dd" variant="body1" sx={{ m: 0, mt: 0.25, overflowWrap: 'anywhere' }}>
            {it.value}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
