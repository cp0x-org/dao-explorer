import Link from '@mui/material/Link';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import Typography from '@mui/material/Typography';
import { IconExternalLink } from '@tabler/icons-react';
import { SourceRef } from 'domain/types';

export default function SourceList({ sources }: { sources: SourceRef[] }) {
  if (sources.length === 0) return <Typography variant="body2">No sources recorded.</Typography>;
  return (
    <List dense disablePadding>
      {sources.map((s, i) => (
        <ListItem key={`${s.url ?? s.label}-${i}`} disableGutters sx={{ alignItems: 'flex-start', py: 0.5 }}>
          {s.url ? (
            <Link
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
              sx={{ display: 'inline-flex', alignItems: 'flex-start', gap: 0.5, overflowWrap: 'anywhere', color: 'primary.main' }}
            >
              <IconExternalLink size={14} style={{ marginTop: 3, flexShrink: 0 }} />
              <span>{s.label}</span>
            </Link>
          ) : (
            <Typography variant="body2" sx={{ color: 'text.secondary', overflowWrap: 'anywhere' }}>
              {s.label}
            </Typography>
          )}
        </ListItem>
      ))}
    </List>
  );
}
