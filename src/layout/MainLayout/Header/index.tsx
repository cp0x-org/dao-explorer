// material-ui
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';

// project imports
import LogoSection from '../LogoSection';
import HeaderMenu from './HeaderMenu';
import { dataset } from 'domain/data';

// ==============================|| MAIN NAVBAR / HEADER ||============================== //

export default function Header() {
  const theme = useTheme();
  const downMD = useMediaQuery(theme.breakpoints.down('md'));
  const { version } = dataset;

  return (
    <>
      <Box sx={{ width: downMD ? 'auto' : 228, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <LogoSection />
        {!downMD && (
          <Typography variant="h4" sx={{ whiteSpace: 'nowrap', fontWeight: 500 }}>
            DAO Accountability Explorer
          </Typography>
        )}
      </Box>

      <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'flex-start', ml: { xs: 0, md: 4 } }}>
        <HeaderMenu />
      </Box>

      <Tooltip
        title={`${version.studyShortName} v${version.version}, published ${version.publishedAt}. Outcomes measured to ${version.outcomesCutoff}.`}
      >
        <Chip
          size="small"
          variant="outlined"
          label={
            downMD
              ? `cutoff ${version.outcomesCutoff}`
              : `${version.studyShortName} v${version.version} · outcomes to ${version.outcomesCutoff}`
          }
          sx={{ borderColor: 'divider', color: 'text.secondary' }}
        />
      </Tooltip>
    </>
  );
}
