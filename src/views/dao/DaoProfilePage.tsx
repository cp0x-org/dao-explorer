import { useMemo } from 'react';
import { Link as RouterLink, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import PageHeader from 'components/dao/PageHeader';
import StatTile from 'components/dao/StatTile';
import ChartCard from 'components/dao/ChartCard';
import InfoNote from 'components/dao/InfoNote';
import DecisionLink from 'components/dao/DecisionLink';
import OutcomeValue from 'components/dao/OutcomeValue';
import { ClassChip, GoalChip, KindChip } from 'components/dao/StatusChip';
import SimpleBars from 'components/dao/charts/SimpleBars';
import { chartInk } from 'components/dao/chartTheme';
import NotFoundPage from './NotFoundPage';
import { getDao, getDecisionsForDao, getFinancialPeriods } from 'domain/data';
import { formatDate, formatRatio, formatShare, formatUsdCompact, formatUsdMillions } from 'domain/format';
import { AMOUNT_KIND_LABELS, METRIC_LABELS } from 'domain/labels';
import { LINE_ITEM_GROUP_LABELS } from 'domain/lineItemGroups';
import { countBy, primaryOutcome, spendingDecisions } from 'domain/selectors';

export default function DaoProfilePage() {
  const { dao: daoParam } = useParams<{ dao: string }>();
  const theme = useTheme();
  const ink = chartInk(theme);
  const dao = daoParam ? getDao(daoParam) : undefined;
  const rows = useMemo(() => (dao ? getDecisionsForDao(dao.id) : []), [dao]);
  const periods = useMemo(() => (dao ? getFinancialPeriods(dao.id) : []), [dao]);

  if (!dao) return <NotFoundPage message={`No DAO called "${daoParam}" in the dataset. Available: lido, aave, sky, uniswap.`} />;

  const spending = spendingDecisions(rows);
  const measurable = rows.filter((d) => d.goal.measurable);
  const groups = countBy(spending, (d) => d.lineItem.group);
  const groupData = Array.from(groups.entries())
    .map(([g, n]) => ({ name: LINE_ITEM_GROUP_LABELS[g], value: n }))
    .sort((a, b) => b.value - a.value);
  const spendSeries = periods.map((p) => ({ name: String(p.year), value: p.spendUsdM, detail: 'reported spending', color: ink.accent }));
  const revSeries = periods.map((p) => ({
    name: String(p.year),
    value: p.revenueUsdM,
    detail: 'DefiLlama revenue',
    color: ink.accentMuted
  }));

  return (
    <Box>
      <PageHeader
        eyebrow={
          <Link component={RouterLink} to="/daos" underline="hover">
            ← All DAOs
          </Link>
        }
        title={dao.name}
        description={
          <>
            {dao.token} · {dao.category}. {dao.governanceModel}
          </>
        }
        actions={
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
            {dao.links.map((l) => (
              <Link key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" underline="hover" variant="body2">
                {l.label}
              </Link>
            ))}
          </Stack>
        }
      />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile
            label="Rows in the table"
            value={dao.counts.rows}
            secondary={`${dao.counts.decisions} decisions + ${dao.counts.lineItems} line-item changes`}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile
            label="Class A spending decisions"
            value={dao.counts.spendingDecisions}
            secondary={`${dao.counts.classB} class B decisions`}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile
            label="Goal checkable in public data"
            value={`${dao.counts.spendingMeasurable} of ${dao.counts.spendingDecisions}`}
            secondary={formatShare(dao.counts.spendingMeasurable / dao.counts.spendingDecisions)}
            help="Class A decisions whose goal maps to a public metric (frozen goal map)."
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile
            label="12-month outcomes observed"
            value={`${dao.counts.observed12m} of ${dao.counts.measurable}`}
            help="All measurable rows (class A and B) with a completed 12-month window."
          />
        </Grid>
      </Grid>

      <InfoNote title="Resource allocation model (CP0x report summary)">{dao.allocationSummary}</InfoNote>

      <Grid container spacing={2} sx={{ my: 1 }}>
        <Grid size={{ xs: 12, md: 4 }}>
          <ChartCard title="Reported spending by year" subtitle="USD millions, level 1 + 2. Gap = not determinable." height={220}>
            <SimpleBars data={spendSeries} valueLabel="spending" layout="horizontal" format={(v) => formatUsdMillions(v, 0)} />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <ChartCard title="Protocol revenue by year" subtitle="DefiLlama calendar-year revenue, USD millions." height={220}>
            <SimpleBars data={revSeries} valueLabel="revenue" layout="horizontal" format={(v) => formatUsdMillions(v, 0)} />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <ChartCard title="Spending decisions by line item" subtitle="Class A decisions, counts." height={220}>
            <SimpleBars data={groupData} valueLabel="decisions" layout="vertical" labelWidth={150} />
          </ChartCard>
        </Grid>
      </Grid>

      <Typography variant="h3" sx={{ mt: 2, mb: 1 }}>
        Financial scale
      </Typography>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px', mb: 1 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Year</TableCell>
              <TableCell align="right">Spending</TableCell>
              <TableCell align="right">Revenue</TableCell>
              <TableCell align="right">Fees</TableCell>
              <TableCell align="right">Spend / revenue</TableCell>
              <TableCell align="right">Spend / fees</TableCell>
              <TableCell align="right">Liquid treasury</TableCell>
              <TableCell align="right">Runway</TableCell>
              <TableCell>Notes</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {periods.map((p) => {
              const nm = p.revenueUsdM !== null && p.revenueUsdM < 1;
              return (
                <TableRow key={p.year} hover>
                  <TableCell>{p.year}</TableCell>
                  <TableCell align="right">{formatUsdMillions(p.spendUsdM)}</TableCell>
                  <TableCell align="right">{formatUsdMillions(p.revenueUsdM)}</TableCell>
                  <TableCell align="right">{formatUsdMillions(p.feesUsdM, 0)}</TableCell>
                  <TableCell align="right" sx={{ color: nm ? 'text.secondary' : undefined }}>
                    {nm ? 'n/m' : formatRatio(p.spendToRevenue)}
                  </TableCell>
                  <TableCell align="right">{formatRatio(p.spendToFees, 3)}</TableCell>
                  <TableCell align="right">{formatUsdMillions(p.liquidTreasuryEndUsdM)}</TableCell>
                  <TableCell align="right">{p.runwayYears === null ? '—' : `${p.runwayYears.toFixed(1)} y`}</TableCell>
                  <TableCell sx={{ maxWidth: 360 }}>
                    {p.notes.map((n, i) => (
                      <Typography key={i} variant="caption" sx={{ display: 'block' }} title={n.citation}>
                        {n.text}
                      </Typography>
                    ))}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      {measurable.length > 0 && (
        <>
          <Typography variant="h3" sx={{ mt: 3, mb: 1 }}>
            Decisions with a checkable goal
          </Typography>
          <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px', mb: 1 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Decision</TableCell>
                  <TableCell>Goal</TableCell>
                  <TableCell>Primary metric</TableCell>
                  <TableCell align="right">6 m</TableCell>
                  <TableCell align="right">12 m</TableCell>
                  <TableCell align="right">24 m</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {measurable.map((d) => (
                  <TableRow key={d.id} hover>
                    <TableCell sx={{ maxWidth: 360 }}>
                      <DecisionLink id={d.id} title={d.title} maxTitleLength={80} />
                    </TableCell>
                    <TableCell>
                      <GoalChip category={d.goal.category} measurable={d.goal.measurable} />
                    </TableCell>
                    <TableCell>{d.primaryMetric ? METRIC_LABELS[d.primaryMetric] : '—'}</TableCell>
                    {[6, 12, 24].map((h) => (
                      <TableCell key={h} align="right">
                        <OutcomeValue outcome={primaryOutcome(d, h as 6 | 12 | 24)!} showLog={false} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Typography variant="caption" sx={{ display: 'block', mb: 2 }}>
            Percent change of the primary metric after execution (e^log − 1). Observed changes are not attributed to the decision.
          </Typography>
        </>
      )}

      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mt: 3, mb: 1 }}>
        <Typography variant="h3">All rows ({rows.length})</Typography>
        <Link component={RouterLink} to={`/decisions?dao=${dao.id}`} underline="hover">
          Open in explorer with filters
        </Link>
      </Stack>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Decision</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Executed</TableCell>
              <TableCell align="right">Amount (as stated)</TableCell>
              <TableCell>Goal</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((d) => (
              <TableRow key={d.id} hover>
                <TableCell sx={{ maxWidth: 420 }}>
                  <DecisionLink id={d.id} title={d.title} maxTitleLength={90} />
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap' }}>
                    <ClassChip cls={d.cls} />
                    <KindChip kind={d.rowKind} />
                  </Stack>
                  <Typography variant="caption" sx={{ display: 'block' }}>
                    {LINE_ITEM_GROUP_LABELS[d.lineItem.group]}
                  </Typography>
                </TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDate(d.executedStart.date)}</TableCell>
                <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }} title={AMOUNT_KIND_LABELS[d.amount.kind]}>
                  {d.amount.usd !== null ? (
                    formatUsdCompact(d.amount.usd)
                  ) : (
                    <Typography variant="caption">{d.amount.kind.replace(/_/g, ' ')}</Typography>
                  )}
                </TableCell>
                <TableCell>
                  <GoalChip category={d.goal.category} measurable={d.goal.measurable} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
