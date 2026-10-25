import { Link as RouterLink } from 'react-router-dom';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';

interface Props {
  id: string;
  title?: string;
  maxTitleLength?: number;
}

export default function DecisionLink({ id, title, maxTitleLength = 110 }: Props) {
  const text = title && title.length > maxTitleLength ? `${title.slice(0, maxTitleLength)}…` : title;
  return (
    <Link component={RouterLink} to={`/decisions/${id}`} underline="hover" sx={{ color: 'primary.main', display: 'block' }}>
      <Typography component="span" variant="body2" sx={{ fontWeight: 500, fontVariantNumeric: 'tabular-nums', color: 'inherit' }}>
        {id}
      </Typography>
      {text && (
        <Typography component="span" variant="body2" sx={{ display: 'block', color: 'text.primary' }} title={title}>
          {text}
        </Typography>
      )}
    </Link>
  );
}
