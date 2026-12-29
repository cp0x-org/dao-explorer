// material-ui
import { Box, Button, Stack, Theme, useMediaQuery, useTheme } from '@mui/material';

// The top menu of cp0x.com, the same in every cp0x interface: registers <cp0x-site-menu>.
import '@cp0x/site-menu';
import type {} from '@cp0x/site-menu/react';

import { dataset } from 'domain/data';

// Menu button styling as an object for reuse (template style)
const menuButtonStyle = (theme: Theme) => ({
  color: theme.palette.text.primary,
  fontWeight: 500,
  fontSize: '15px',
  textTransform: 'none',
  // One line where the toolbar has room for it; narrower, a label may wrap as before.
  whiteSpace: { md: 'normal', lg: 'nowrap' },
  flexShrink: { md: 1, lg: 0 },
  padding: '6px 16px',
  borderRadius: '8px',
  '&:hover': {
    backgroundColor: theme.palette.primary.light,
    color: theme.palette.primary.main
  }
});

const STUDY_LINKS = [
  { title: 'Research article', href: dataset.version.articleUrl },
  { title: 'Dataset on GitHub', href: `${dataset.version.repository}/tree/main/${dataset.version.studyPath}` }
];

// The phone drawer lists these; on a wide screen the cp0x link is the site menu below.
export const EXTERNAL_LINKS = [...STUDY_LINKS, { title: 'cp0x', href: 'https://cp0x.com' }];

const MenuItems = () => {
  const theme = useTheme();
  const matchDownMd = useMediaQuery(theme.breakpoints.down('md'));

  if (matchDownMd) return null;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', ml: 2 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        {STUDY_LINKS.map((l) => (
          <Button key={l.title} href={l.href} target="_blank" rel="noopener noreferrer" sx={menuButtonStyle(theme)}>
            {l.title}
          </Button>
        ))}
        {/* cp0x, Permissionless Interfaces and More, with the panel under the toolbar. Up to 1279 px the
            toolbar has no room for the three next to the title and the study links: the element shows
            its burger there. Below 900 px this whole row gives way to the app's own menu button. */}
        <cp0x-site-menu compact mobile-below={1279} />
      </Stack>
    </Box>
  );
};

export default MenuItems;
