import { Theme } from '@mui/material/styles';
import { DaoId } from 'domain/types';

/**
 * Chart colours are taken from the template theme only (no new palette).
 * DAO identity uses four theme hues; every multi-series chart also carries a legend and direct labels because the
 * theme's bright accents sit outside the dark-mode lightness band recommended for categorical palettes.
 */
export function daoColors(theme: Theme): Record<DaoId, string> {
  return {
    lido: theme.palette.primary.main,
    aave: theme.palette.orange.main,
    sky: theme.palette.warning.main,
    uniswap: theme.palette.grey[500]
  };
}

export function chartInk(theme: Theme) {
  return {
    axis: theme.palette.text.secondary,
    grid: theme.palette.divider,
    accent: theme.palette.primary.main,
    accentMuted: theme.palette.primary.dark,
    neutral: theme.palette.grey[500],
    positive: theme.palette.primary.main,
    negative: theme.palette.orange.main,
    tooltipBg: theme.palette.background.default,
    tooltipBorder: theme.palette.divider,
    text: theme.palette.text.primary
  };
}

export const tooltipStyle = (theme: Theme) => ({
  backgroundColor: theme.palette.background.default,
  border: `1px solid ${theme.palette.divider}`,
  borderRadius: 8,
  color: theme.palette.text.primary,
  fontSize: 12,
  padding: '8px 10px'
});
