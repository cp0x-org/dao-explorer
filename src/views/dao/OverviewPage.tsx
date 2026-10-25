import { Fragment, useMemo } from 'react';
import { Link as RouterLink } from 'react-router-dom';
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
import StackedCountBars from 'components/dao/charts/StackedCountBars';
import SimpleBars from 'components/dao/charts/SimpleBars';
import { chartInk } from 'components/dao/chartTheme';
import { daos, dataset, decisions, financialPeriods, YEARS } from 'domain/data';
import { formatRatio, formatShare, formatUsdMillions } from 'domain/format';
import { DAO_LABELS } from 'domain/labels';
import { CLASS_A_GROUPS, LINE_ITEM_GROUP_LABELS } from 'domain/lineItemGroups';
import { countBy, measurableDecisions, observedAt, spendingDecisions } from 'domain/selectors';
import { DAO_IDS } from 'domain/types';

export default function OverviewPage() {
  const theme = useTheme();
  const ink = chartInk(theme);

  const stats = useMemo(() => {
    const spending = spendingDecisions(decisions);
    const measurable = measurableDecisions(decisions);
    return {
      rows: decisions.length,
      decisionsOnly: decisions.filter((d) => d.rowKind === 'decision').length,
      lineItems: decisions.filter((d) => d.rowKind === 'line_item_change').length,
      classB: decisions.filter((d) => d.cls === 'B').length,
      spending: spending.length,
      spendingStated: spending.filter((d) => d.goal.stated).length,
      spendingMeasurable: spending.filter((d) => d.goal.measurable).length,
      measurable: measurable.length,
      observed12: observedAt(measurable, 12).length,
      notYet12: measurable.filter((d) => d.primary12mSign === 'not_yet_observable').length
    };
  }, []);

  const byDao = useMemo(
    () =>
      DAO_IDS.map((dao) => {
        const rows = decisions.filter((d) => d.dao === dao);
        return {
          dao: DAO_LABELS[dao],
          'Class A decisions': rows.filter((d) => d.cls === 'A' && d.rowKind === 'decision').length,
          'Line-item changes': rows.filter((d) => d.rowKind === 'line_item_change').length,
          'Class B decisions': rows.filter((d) => d.cls === 'B').length
        };
      }),
    []
  );

  const byYear = useMemo(
    () =>
      [2023, 2024, 2025].map((year) => {
        const rows = decisions.filter((d) => d.year === year);
        return {
          year: String(year),
          'Class A decisions': rows.filter((d) => d.cls === 'A' && d.rowKind === 'decision').length,
          'Line-item changes': rows.filter((d) => d.rowKind === 'line_item_change').length,
          'Class B decisions': rows.filter((d) => d.cls === 'B').length
        };
      }),
    []
  );

  const byGroup = useMemo(() => {
    const m = countBy(spendingDecisions(decisions), (d) => d.lineItem.group);
    return CLASS_A_GROUPS.map((g) => ({ name: LINE_ITEM_GROUP_LABELS[g], value: m.get(g) ?? 0 }))
      .filter((x) => x.value > 0)
      .sort((a, b) => b.value - a.value);
  }, []);

  const funnel = useMemo(() => {
    const spending = spendingDecisions(decisions);
    const measurable = spending.filter((d) => d.goal.measurable);
    return [
      { name: 'Class A spending decisions', value: spending.length },
      { name: 'State a goal', value: spending.filter((d) => d.goal.stated).length },
      { name: 'Goal maps to a public metric', value: measurable.length },
      { name: '12-month outcome observed', value: observedAt(measurable, 12).length }
    ];
  }, []);

  const scaleYears = YEARS.filter((y) => y >= 2023);

  return (
    <Box>
      <PageHeader
        eyebrow={`${dataset.version.studyShortName} · 4 DAOs · decisions executed 2023–2025 · outcomes to ${dataset.version.outcomesCutoff}`}
        title="Where did DAO resources go, what was promised, and what can we verify?"
        description={
          <>
            An interactive view of the CP0x case study of Lido, Aave, Sky and Uniswap. Every figure is derived from the published, frozen
            research tables. Outcomes are observed changes after decisions, not causal effects.{' '}
            <Link component={RouterLink} to="/methodology" underline="hover">
              Method, sources and limitations
            </Link>
            .
          </>
        }
      />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, md: 2 }}>
          <StatTile
            label="DAOs covered"
            value={daos.length}
            secondary="Lido, Aave, Sky, Uniswap"
            help="The four most transparent DAOs by reported spending; not a random sample."
          />
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <StatTile
            label="Rows in the decision tables"
            value={stats.rows}
            secondary={`${stats.decisionsOnly} decisions + ${stats.lineItems} line-item changes`}
            help="Decisions selected by pre-set materiality thresholds. Line-item rows are year-on-year changes of a reported spending line, not votes."
          />
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <StatTile
            label="Class A spending decisions"
            value={stats.spending}
            secondary={`plus ${stats.classB} class B value-distribution decisions`}
            help="Class A = investment in the protocol (contributors, development, grants, security, incentives, marketing, legal). Class B = buybacks, burns, payouts, fee switch."
          />
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <StatTile
            label="State a goal"
            value={`${stats.spendingStated} of ${stats.spending}`}
            secondary={formatShare(stats.spendingStated / stats.spending)}
            help="Class A decisions whose proposal states a goal (goal_map category other than not_named)."
          />
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <StatTile
            label="Goal checkable in public data"
            value={`${stats.spendingMeasurable} of ${stats.spending}`}
            secondary={formatShare(stats.spendingMeasurable / stats.spending)}
            help="Goal expressed through fees, revenue, take rate, category share, TVL or token price (public, systematically measured metrics)."
          />
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <StatTile
            label="12-month outcomes observed"
            value={`${stats.observed12} of ${stats.measurable}`}
            secondary={`${stats.notYet12} not yet observable`}
            help="Measurable decisions (class A and B) whose 12-month window ended before the data cutoff."
          />
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <ChartCard
            title="Rows by DAO and type"
            subtitle="Counts of frozen table rows. Sky contributes 45 rows, 26 of them Smart Burn Engine parameter changes."
          >
            <StackedCountBars
              data={byDao}
              xKey="dao"
              series={[
                { key: 'Class A decisions', label: 'Class A decisions', color: ink.accent },
                { key: 'Line-item changes', label: 'Line-item changes', color: ink.accentMuted },
                { key: 'Class B decisions', label: 'Class B decisions', color: ink.neutral }
              ]}
            />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ChartCard title="Rows by execution year" subtitle="Year of the decision id (year in which execution starts).">
            <StackedCountBars
              data={byYear}
              xKey="year"
              series={[
                { key: 'Class A decisions', label: 'Class A decisions', color: ink.accent },
                { key: 'Line-item changes', label: 'Line-item changes', color: ink.accentMuted },
                { key: 'Class B decisions', label: 'Class B decisions', color: ink.neutral }
              ]}
            />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ChartCard
            title="Class A spending decisions by line item"
            subtitle="Normalised line-item groups (the raw line item is kept on every decision)."
            height={320}
          >
            <SimpleBars data={byGroup} valueLabel="decisions" layout="vertical" labelWidth={190} />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <ChartCard
            title="From spending decision to checkable outcome"
            subtitle="Class A decisions only. A checkable goal does not mean the goal was achieved."
            height={320}
          >
            <SimpleBars data={funnel} valueLabel="decisions" layout="vertical" labelWidth={190} />
          </ChartCard>
        </Grid>
      </Grid>

      <Box sx={{ mb: 3 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', mb: 1 }}>
          <Typography variant="h3">Reported spending against revenue, 2023–2025</Typography>
          <Link component={RouterLink} to="/daos" underline="hover">
            Full comparison
          </Link>
        </Stack>
        <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
          <Table size="small" aria-label="Spending against revenue by DAO and year">
            <TableHead>
              <TableRow>
                <TableCell>DAO</TableCell>
                {scaleYears.map((y) => (
                  <TableCell key={y} align="right" colSpan={2}>
                    {y}
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell sx={{ color: 'text.secondary' }}>USD millions</TableCell>
                {scaleYears.map((y) => (
                  <Fragment key={y}>
                    <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 400 }}>
                      spend / revenue
                    </TableCell>
                    <TableCell align="right" sx={{ color: 'text.secondary', fontWeight: 400 }}>
                      ratio
                    </TableCell>
                  </Fragment>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {DAO_IDS.map((dao) => (
                <TableRow key={dao} hover>
                  <TableCell>
                    <Link component={RouterLink} to={`/daos/${dao}`} underline="hover">
                      {DAO_LABELS[dao]}
                    </Link>
                  </TableCell>
                  {scaleYears.map((y) => {
                    const fp = financialPeriods.find((f) => f.dao === dao && f.year === y);
                    const meaningless = fp && fp.revenueUsdM !== null && fp.revenueUsdM < 1;
                    return (
                      <Fragment key={y}>
                        <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                          {formatUsdMillions(fp?.spendUsdM)} / {formatUsdMillions(fp?.revenueUsdM)}
                        </TableCell>
                        <TableCell
                          align="right"
                          sx={{ fontVariantNumeric: 'tabular-nums', color: meaningless ? 'text.secondary' : 'text.primary' }}
                        >
                          {meaningless ? 'n/m' : formatRatio(fp?.spendToRevenue)}
                        </TableCell>
                      </Fragment>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
          Spending = reported level 1 + level 2 spending (DAO plus the foundations and committees it funds). Revenue = DefiLlama
          calendar-year protocol revenue. — = not determinable from reports. n/m = not meaningful (Uniswap DAO had almost no revenue before
          its fee switch on 2025-12-28). Reporting methodologies differ between DAOs; see each DAO profile.
        </Typography>
      </Box>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <InfoNote title="Authorised is not spent">
            Decision amounts are the figures stated in proposals: budgets, grant ceilings, foundation funding, incentive allocations. They
            are not summed here because they overlap (foundation budgets contain the grants they fund) and because they are not realised
            expenditure. Annual spending comes only from DAO financial reports.
          </InfoNote>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <InfoNote title="Observed is not caused">
            Outcomes are natural-log changes of a metric over 6, 12 or 24 months after execution, measured against the protocol&apos;s
            category where possible. A metric moving after a decision does not show the decision caused it; the study found no robust
            cross-DAO pattern.
          </InfoNote>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <InfoNote title="Missing is not zero">
            Amounts not stated in USD, metrics not mapped to a goal, and windows that end after the cutoff are shown as such. No value is
            imputed, annualised or shortened.
          </InfoNote>
        </Grid>
      </Grid>
    </Box>
  );
}
