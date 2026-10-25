// material-ui
import { Box, Button, Stack, Theme, useMediaQuery, useTheme } from '@mui/material';

import { dataset } from 'domain/data';

// Menu button styling as an object for reuse (template style)
const menuButtonStyle = (theme: Theme) => ({
  color: theme.palette.text.primary,
  fontWeight: 500,
  fontSize: '15px',
  textTransform: 'none',
  padding: '6px 16px',
  borderRadius: '8px',
  '&:hover': {
    backgroundColor: theme.palette.primary.light,
    color: theme.palette.primary.main
  }
});

export const EXTERNAL_LINKS = [
  { title: 'Research article', href: dataset.version.articleUrl },
  { title: 'Dataset on GitHub', href: `${dataset.version.repository}/tree/main/${dataset.version.studyPath}` },
  { title: 'cp0x', href: 'https://cp0x.com' }
];

const MenuItems = () => {
  const theme = useTheme();
  const matchDownMd = useMediaQuery(theme.breakpoints.down('md'));

  if (matchDownMd) return null;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', ml: 2 }}>
      <Stack direction="row" spacing={1}>
        {EXTERNAL_LINKS.map((l) => (
          <Button key={l.title} href={l.href} target="_blank" rel="noopener noreferrer" sx={menuButtonStyle(theme)}>
            {l.title}
          </Button>
        ))}
      </Stack>
    </Box>
  );
};

export default MenuItems;
