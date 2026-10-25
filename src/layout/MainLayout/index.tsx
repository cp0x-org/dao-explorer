import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

// material-ui
import { styled, useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import AppBar from '@mui/material/AppBar';
import Container from '@mui/material/Container';
import Toolbar from '@mui/material/Toolbar';
import Box from '@mui/material/Box';
import Tabs from '@mui/material/Tabs';
import Tab, { TabProps } from '@mui/material/Tab';

// project imports
import Footer from './Footer';
import Header from './Header';
import MainContentStyled from './MainContentStyled';
import MainCard from 'ui-component/cards/MainCard';
import { MenuOrientation, ThemeMode } from 'config';
import useConfig from 'hooks/useConfig';

// ==============================|| MAIN LAYOUT ||============================== //

export const APP_TABS = [
  { label: 'Overview', path: 'overview' },
  { label: 'DAOs', path: 'daos' },
  { label: 'Decisions', path: 'decisions' },
  { label: 'Outcomes', path: 'outcomes' },
  { label: 'Accountability', path: 'accountability' },
  { label: 'Compare', path: 'compare' },
  { label: 'Methodology', path: 'methodology' }
];

// icon tab style (template style, unchanged)
const AntTabs = styled(Tabs)(({ theme }) => ({
  background: theme.palette.mode === ThemeMode.DARK ? theme.palette.dark[800] : theme.palette.primary.light,
  width: 'fit-content',
  maxWidth: '100%',
  borderBottom: 'none',
  '& .MuiTabs-flexContainer': {
    border: '1px solid',
    borderRadius: '12px',
    borderColor: '#3F3F3F',
    height: '61px'
  },
  '& .MuiTabs-scroller': {
    borderBottom: 'none'
  },
  borderRadius: '12px',
  boxShadow: 'none',
  '& .MuiTabs-indicator': {
    backgroundColor: theme.palette.secondary.main,
    height: 0
  }
}));

const AntTab = styled((props: TabProps) => <Tab disableRipple {...props} />)(({ theme }) => ({
  textTransform: 'none',
  minWidth: 0,
  fontWeight: theme.typography.fontWeightRegular,
  fontFamily: 'Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif',
  fontSize: '16px',
  color: theme.palette.grey[100],
  '&.MuiTab-root': {
    borderRight: '1px solid #3F3F3F',
    borderColor: '#3F3F3F',
    minWidth: '125px'
  },
  '&:last-of-type.MuiTab-root': {
    borderRight: 'none'
  },
  '&:hover': {
    color: theme.palette.grey[500],
    opacity: 1
  },
  '&.Mui-selected': {
    color: theme.palette.background.default,
    backgroundColor: theme.palette.secondary.main,
    fontWeight: theme.typography.fontWeightMedium
  },
  '&.Mui-focusVisible': {
    backgroundColor: theme.palette.secondary.main
  }
}));

export default function MainLayout() {
  const theme = useTheme();
  const downMD = useMediaQuery(theme.breakpoints.down('md'));
  const { borderRadius, container } = useConfig();

  const navigate = useNavigate();
  const location = useLocation();
  const currentTabIndex = APP_TABS.findIndex((tab) => location.pathname.startsWith(`/${tab.path}`));

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar enableColorOnDark position="fixed" color="inherit" elevation={0} sx={{ bgcolor: 'background.default' }}>
        <Toolbar sx={{ p: downMD ? 2 : 1.25 }}>
          <Header />
        </Toolbar>
      </AppBar>

      <MainContentStyled {...{ borderRadius, menuOrientation: MenuOrientation.HORIZONTAL, open: false, marginTop: 80 }}>
        <Container
          maxWidth="lg"
          sx={{
            ...(!container && { px: { xs: 0 } }),
            minHeight: 'calc(100vh - 228px)',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          <MainCard contentSX={{ p: { xs: 1.5, sm: 3 } }}>
            <AntTabs
              value={currentTabIndex === -1 ? false : currentTabIndex}
              onChange={(_e, v: number) => navigate(`/${APP_TABS[v].path}`)}
              variant="scrollable"
              scrollButtons="auto"
              allowScrollButtonsMobile
              aria-label="Sections"
            >
              {APP_TABS.map((tab) => (
                <AntTab key={tab.path} label={tab.label} id={`tab-${tab.path}`} />
              ))}
            </AntTabs>
            <Box sx={{ pt: 3 }}>
              <Outlet />
            </Box>
          </MainCard>
        </Container>
        <Footer />
      </MainContentStyled>
    </Box>
  );
}
