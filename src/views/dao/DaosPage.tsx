import { useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import PageHeader from 'components/dao/PageHeader';
import ChartCard from 'components/dao/ChartCard';
import InfoNote from 'components/dao/InfoNote';
import DaoChip from 'components/dao/DaoChip';
import YearLines from 'components/dao/charts/YearLines';
import { daos, financialPeriods, YEARS } from 'domain/data';
import { formatRatio, formatShare, formatUsdMillions } from 'domain/format';
import { DAO_IDS, DaoId, FinancialPeriod } from 'domain/types';

type MetricKey = 'spendUsdM' | 'feesUsdM' | 'revenueUsdM' | 'liquidTreasuryEndUsdM' | 'spendToRevenue' | 'spendToFees' | 'runwayYears';

const METRICS: { key: MetricKey; label: string; format: (v: number) => string; help: string }[] = [
  {
    key: 'spendUsdM',
    label: 'Reported spending',
    format: (v) => formatUsdMillions(v, 1),
    help: 'Level 1 + level 2 spending from DAO and foundation reports, USD millions.'
  },
  {
    key: 'revenueUsdM',
    label: 'Protocol revenue',
    format: (v) => formatUsdMillions(v, 1),
    help: 'DefiLlama calendar-year revenue (the share of fees the protocol keeps), USD millions.'
  },
  { key: 'feesUsdM', label: 'Protocol fees', format: (v) => formatUsdMillions(v, 0), help: 'DefiLlama calendar-year fees, USD millions.' },
  {
    key: 'spendToRevenue',
    label: 'Spending / revenue',
    format: (v) => formatRatio(v, 2),
    help: 'Reported spending divided by DefiLlama revenue.'
  },
  { key: 'spendToFees', label: 'Spending / fees', format: (v) => formatRatio(v, 3), help: 'Reported spending divided by DefiLlama fees.' },
  {
    key: 'liquidTreasuryEndUsdM',
    label: 'Liquid treasury (year end)',
    format: (v) => formatUsdMillions(v, 1),
    help: 'DefiLlama treasury excluding the DAO’s own token, USD millions at year end.'
  },
  {
    key: 'runwayYears',
    label: 'Treasury runway',
    format: (v) => `${v.toFixed(1)} y`,
    help: 'Liquid treasury divided by reported spending, in years.'
  }
];

function isMeaningless(fp: FinancialPeriod, key: MetricKey): boolean {
  return key === 'spendToRevenue' && fp.revenueUsdM !== null && fp.revenueUsdM < 1;
}

export default function DaosPage() {
  const [metricKey, setMetricKey] = useState<MetricKey>('spendToRevenue');
  const metric = METRICS.find((m) => m.key === metricKey)!;

  const lineData = useMemo(
    () =>
      YEARS.map((year) => {
        const row: { year: number } & Partial<Record<DaoId, number | null>> = { year };
        DAO_IDS.forEach((dao) => {
          const fp = financialPeriods.find((f) => f.dao === dao && f.year === year);
          row[dao] = fp && !isMeaningless(fp, metricKey) ? fp[metricKey] : null;
        });
        return row;
      }),
    [metricKey]
  );

  return (
    <Box>
      <PageHeader
        title="DAO comparison"
        description="Financial scale of the four DAOs, 2022–2025, from their own spending reports and DefiLlama. Spending reports are prepared by different parties under different methodologies; each cell carries its caveats."
      />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {daos.map((dao) => (
          <Grid key={dao.id} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Box
              sx={{
                p: 2,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: '12px',
                bgcolor: 'background.default',
                height: '100%'
              }}
            >
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <DaoChip dao={dao.id} size="medium" />
                <Typography variant="caption">{dao.category}</Typography>
              </Stack>
              <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
                {dao.governanceModel}
              </Typography>
              <Grid container spacing={1}>
                <Grid size={6}>
                  <Typography variant="caption">Rows / class A decisions</Typography>
                  <Typography variant="h4">
                    {dao.counts.rows} / {dao.counts.spendingDecisions}
                  </Typography>
                </Grid>
                <Grid size={6}>
                  <Typography variant="caption">Checkable goals</Typography>
                  <Typography variant="h4">
                    {dao.counts.spendingMeasurable} of {dao.counts.spendingDecisions}{' '}
                    <Typography component="span" variant="caption">
                      ({formatShare(dao.counts.spendingMeasurable / dao.counts.spendingDecisions)})
                    </Typography>
                  </Typography>
                </Grid>
              </Grid>
              <Link component={RouterLink} to={`/daos/${dao.id}`} underline="hover" sx={{ display: 'inline-block', mt: 1.5 }}>
                Open profile
              </Link>
            </Box>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <ChartCard
            title={`${metric.label} by year`}
            subtitle={metric.help}
            height={300}
            actions={
              <TextField
                select
                size="small"
                label="Metric"
                value={metricKey}
                onChange={(e) => setMetricKey(e.target.value as MetricKey)}
                sx={{ minWidth: 200 }}
              >
                {METRICS.map((m) => (
                  <MenuItem key={m.key} value={m.key}>
                    {m.label}
                  </MenuItem>
                ))}
              </TextField>
            }
            footer={
              <Typography variant="caption">
                Gaps are years without a determinable figure. Uniswap spend/revenue is omitted because DAO revenue was almost nil before the
                December 2025 fee switch.
              </Typography>
            }
          >
            <YearLines data={lineData} format={metric.format} valueLabel={metric.label.toLowerCase()} />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Stack spacing={2}>
            <InfoNote title="What spending means here">
              Spending of the DAO itself and of the foundations and committees it funds, including user incentives and token-paid
              compensation, excluding Aave Safety Module rewards and Sky depositor interest. Money the DAO transfers to a foundation is
              funding; what the foundation spends is spending.
            </InfoNote>
            <InfoNote title="Revenue definition">
              DefiLlama protocol revenue is the share of fees the protocol keeps. For Lido it is the DAO treasury share after node
              operators. Uniswap DAO had no revenue until the fee switch executed on 2025-12-28.
            </InfoNote>
            <InfoNote title="Runway" tone="caution">
              Runway is only meaningful for Lido (about 2.5 years in 2024–2025) and Aave (2.9 → 1.4 years). Sky pays from its system surplus
              buffer and moved its treasury to a foundation in 2025; the Uniswap DAO treasury is almost entirely UNI.
            </InfoNote>
          </Stack>
        </Grid>
      </Grid>

      <Typography variant="h3" sx={{ mb: 1 }}>
        All metrics by DAO and year
      </Typography>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
        <Table size="small" aria-label="Financial scale by DAO and year">
          <TableHead>
            <TableRow>
              <TableCell>DAO</TableCell>
              <TableCell>Year</TableCell>
              {METRICS.map((m) => (
                <TableCell key={m.key} align="right">
                  <Tooltip title={m.help}>
                    <span>{m.label}</span>
                  </Tooltip>
                </TableCell>
              ))}
              <TableCell>Notes</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {DAO_IDS.flatMap((dao) =>
              financialPeriods
                .filter((f) => f.dao === dao)
                .sort((a, b) => a.year - b.year)
                .map((fp, idx) => (
                  <TableRow key={`${dao}-${fp.year}`} hover>
                    <TableCell sx={{ borderBottom: idx === 3 ? undefined : 'none' }}>{idx === 0 ? <DaoChip dao={dao} /> : ''}</TableCell>
                    <TableCell>{fp.year}</TableCell>
                    {METRICS.map((m) => {
                      const v = fp[m.key];
                      const nm = isMeaningless(fp, m.key);
                      return (
                        <TableCell
                          key={m.key}
                          align="right"
                          sx={{ fontVariantNumeric: 'tabular-nums', color: nm ? 'text.secondary' : undefined }}
                        >
                          {nm ? 'n/m' : v === null ? '—' : m.format(v)}
                        </TableCell>
                      );
                    })}
                    <TableCell sx={{ maxWidth: 320 }}>
                      {fp.notes.map((n, i) => (
                        <Typography key={i} variant="caption" sx={{ display: 'block' }} title={n.citation}>
                          {n.text}
                        </Typography>
                      ))}
                    </TableCell>
                  </TableRow>
                ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
        — = not determinable from published reports. n/m = ratio not meaningful. Source: data_scale.csv (CP0x Research 6), notes from
        REPORT_R6 and REVIEW_R6 §6.
      </Typography>
    </Box>
  );
}
