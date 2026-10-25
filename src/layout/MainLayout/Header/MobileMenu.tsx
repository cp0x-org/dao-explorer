import React, { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';

// material-ui
import { Box, Divider, IconButton, Drawer, List, ListItemButton, ListItemText, Typography, useTheme } from '@mui/material';
import { IconMenu2, IconX } from '@tabler/icons-react';

import { APP_TABS } from '../index';
import { EXTERNAL_LINKS } from './MenuItems';

const MobileMenu = () => {
  const theme = useTheme();
  const [open, setOpen] = useState(false);

  const handleToggleDrawer = () => {
    setOpen(!open);
  };

  return (
    <Box sx={{ display: { xs: 'block', md: 'none' } }}>
      <IconButton color="inherit" onClick={handleToggleDrawer} edge="start" size="large" aria-label="Open menu">
        <IconMenu2 />
      </IconButton>

      <Drawer
        anchor="right"
        open={open}
        onClose={handleToggleDrawer}
        PaperProps={{
          sx: {
            width: '280px',
            background: theme.palette.background.default
          }
        }}
      >
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">Menu</Typography>
          <IconButton color="inherit" onClick={handleToggleDrawer} edge="end" size="small" aria-label="Close menu">
            <IconX />
          </IconButton>
        </Box>

        <List component="nav" sx={{ px: 2, pt: 1 }}>
          {APP_TABS.map((item) => (
            <ListItemButton key={item.path} component={RouterLink} to={`/${item.path}`} onClick={handleToggleDrawer}>
              <ListItemText primary={item.label} />
            </ListItemButton>
          ))}
          <Divider sx={{ my: 1 }} />
          {EXTERNAL_LINKS.map((item) => (
            <React.Fragment key={item.title}>
              <ListItemButton component="a" href={item.href} target="_blank" rel="noopener noreferrer" onClick={handleToggleDrawer}>
                <ListItemText primary={item.title} />
              </ListItemButton>
            </React.Fragment>
          ))}
        </List>
      </Drawer>
    </Box>
  );
};

export default MobileMenu;
