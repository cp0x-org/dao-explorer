import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import { useTheme } from '@mui/material/styles';
import { daoColors } from './chartTheme';
import { DAO_LABELS } from 'domain/labels';
import { DaoId } from 'domain/types';

interface Props {
  dao: DaoId;
  link?: boolean;
  size?: 'small' | 'medium';
}

export function DaoDot({ dao, size = 10 }: { dao: DaoId; size?: number }) {
  const theme = useTheme();
  return (
    <Box
      component="span"
      aria-hidden
      sx={{ display: 'inline-block', width: size, height: size, borderRadius: '50%', bgcolor: daoColors(theme)[dao], flexShrink: 0 }}
    />
  );
}

export default function DaoChip({ dao, link = true, size = 'small' }: Props) {
  const chip = (
    <Chip
      size={size}
      variant="outlined"
      icon={<DaoDot dao={dao} />}
      label={DAO_LABELS[dao]}
      clickable={link}
      sx={{ borderColor: 'divider', '& .MuiChip-icon': { ml: 1 } }}
    />
  );
  if (!link) return chip;
  return (
    <RouterLink to={`/daos/${dao}`} style={{ textDecoration: 'none' }} aria-label={`Open ${DAO_LABELS[dao]} profile`}>
      {chip}
    </RouterLink>
  );
}
