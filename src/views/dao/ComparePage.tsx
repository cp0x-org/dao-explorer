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
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';

import PageHeader from 'components/dao/PageHeader';
import ChartCard from 'components/dao/ChartCard';
import InfoNote from 'components/dao/InfoNote';
import DaoChip from 'components/dao/DaoChip';
import DecisionLink from 'components/dao/DecisionLink';
import OutcomeValue from 'components/dao/OutcomeValue';
import StackedCountBars from 'components/dao/charts/StackedCountBars';
import YearLines from 'components/dao/charts/YearLines';
import { daoColors } from 'components/dao/chartTheme';
import { dataset, decisions, financialPeriods, YEARS } from 'domain/data';
import { formatLog, formatPct, formatRatio, formatShare, formatUsdCompact } from 'domain/format';
import { DAO_LABELS, GOAL_CATEGORY_SHORT } from 'domain/labels';
import { CLASS_A_GROUPS, LINE_ITEM_GROUP_LABELS } from 'domain/lineItemGroups';
import { primaryOutcome, spendingDecisions } from 'domain/selectors';
import { DAO_IDS, DaoId, LineItemGroup } from 'domain/types';

const TYPE_LABELS: Record<string, string> = {
  incentives: 'Incentives to users/integrations',
  'marketing/growth': 'Marketing / growth',
  'foundation budget': 'Foundation budget',
  other: 'Other / unallocated',
  'class A': 'All class A (same goal)'
};

export default function ComparePage() {
  const theme = useTheme();
  const colors = daoColors(theme);
  const [groupFilter, setGroupFilter] = useState<LineItemGroup | 'all'>('all');

  const spending = useMemo(() => spendingDecisions(decisions), []);

  const mixData = useMemo(
    () =>
      CLASS_A_GROUPS.map((g) => {
        const row: Record<string, string | number> = { group: LINE_ITEM_GROUP_LABELS[g] };
        DAO_IDS.forEach((dao) => {
          row[dao] = spending.filter((d) => d.dao === dao && d.lineItem.group === g).length;
        });
        return row;
      }).filter((row) => DAO_IDS.some((dao) => Number(row[dao]) > 0)),
    [spending]
  );

  const measurableByGroup = useMemo(
    () =>
      CLASS_A_GROUPS.map((g) => {
        const rows = spending.filter((d) => d.lineItem.group === g);
        return {
          group: g,
          n: rows.length,
          stated: rows.filter((d) => d.goal.stated).length,
          measurable: rows.filter((d) => d.goal.measurable).length,
          withUsd: rows.filter((d) => d.amount.usd !== null).length,
          perDao: DAO_IDS.map((dao) => rows.filter((d) => d.dao === dao).length)
        };
      }).filter((r) => r.n > 0),
    [spending]
  );

  const incentives = useMemo(
    () =>
      decisions
        .filter((d) => d.lineItem.group === 'incentives' && d.rowKind === 'decision' && d.goal.measurable)
        .sort((a, b) => (a.t0 ?? '').localeCompare(b.t0 ?? '')),
    []
  );

  const ratioData = useMemo(
    () =>
      YEARS.map((year) => {
        const row: { year: number } & Partial<Record<DaoId, number | null>> = { year };
        DAO_IDS.forEach((dao) => {
          const fp = financialPeriods.find((f) => f.dao === dao && f.year === year);
          row[dao] = fp && fp.revenueUsdM !== null && fp.revenueUsdM >= 1 ? fp.spendToRevenue : null;
        });
        return row;
      }),
    []
  );

  const listed = useMemo(
    () =>
      (groupFilter === 'all' ? spending : spending.filter((d) => d.lineItem.group === groupFilter)).sort((a, b) =>
        (a.t0 ?? '').localeCompare(b.t0 ?? '')
      ),
    [spending, groupFilter]
  );

  return (
    <Box>
      <PageHeader
        title="Comparative analysis"
        description="Decisions of similar types across DAOs, which categories carry checkable objectives, what happened to category share after incentive programmes, and how the pattern rule behaves under every reading."
      />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <ChartCard
            title="Class A spending decisions by line item and DAO"
            subtitle="Counts of material decisions (not amounts). Each DAO keeps its colour across the app."
            height={380}
          >
            <StackedCountBars
              data={mixData}
              xKey="group"
              layout="vertical"
              series={DAO_IDS.map((dao) => ({ key: dao, label: DAO_LABELS[dao], color: colors[dao] }))}
            />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '12px', height: '100%' }}>
            <Typography variant="h4" sx={{ mb: 0.5 }}>
              Which categories have checkable objectives?
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', mb: 1 }}>
              Class A spending decisions. Measurable = goal maps to a public metric.
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Line item</TableCell>
                    <TableCell align="right">n</TableCell>
                    <TableCell align="right">Goal stated</TableCell>
                    <TableCell align="right">Measurable</TableCell>
                    <TableCell align="right">USD stated</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {measurableByGroup.map((r) => (
                    <TableRow key={r.group} hover>
                      <TableCell>{LINE_ITEM_GROUP_LABELS[r.group]}</TableCell>
                      <TableCell align="right">{r.n}</TableCell>
                      <TableCell align="right">{formatShare(r.stated / r.n)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 500 }}>
                        {r.measurable} ({formatShare(r.measurable / r.n)})
                      </TableCell>
                      <TableCell align="right">{formatShare(r.withUsd / r.n)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </Grid>
      </Grid>

      <Typography variant="h3" sx={{ mb: 0.5 }}>
        Incentive programmes with a usage goal
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
        The most common checkable decision type: incentives to users or integrations aimed at usage and market share. Category fee share 12
        months after execution under the frozen category and under fixed coverage.
      </Typography>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px', mb: 1 }}>
        <Table size="small" aria-label="Incentive programmes across DAOs">
          <TableHead>
            <TableRow>
              <TableCell>Decision</TableCell>
              <TableCell>DAO</TableCell>
              <TableCell>t0</TableCell>
              <TableCell align="right">Amount as stated</TableCell>
              <TableCell align="right">Share, 12 m (frozen)</TableCell>
              <TableCell align="right">Share, 12 m (fixed coverage)</TableCell>
              <TableCell align="right">Token vs ETH, 12 m</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {incentives.map((d) => (
              <TableRow key={d.id} hover>
                <TableCell sx={{ maxWidth: 320 }}>
                  <DecisionLink id={d.id} title={d.title} maxTitleLength={70} />
                </TableCell>
                <TableCell>
                  <DaoChip dao={d.dao} />
                </TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{d.t0}</TableCell>
                <TableCell align="right">
                  {d.amount.usd !== null ? formatUsdCompact(d.amount.usd) : <Typography variant="caption">not stated</Typography>}
                </TableCell>
                <TableCell align="right">
                  <OutcomeValue outcome={primaryOutcome(d, 12)!} />
                </TableCell>
                <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {d.fixedCoverage ? (
                    <>
                      {formatPct(Math.exp(d.fixedCoverage.fixedcov12m) - 1)}
                      <Typography variant="caption" sx={{ display: 'block' }}>
                        log {formatLog(d.fixedCoverage.fixedcov12m)}
                      </Typography>
                    </>
                  ) : (
                    <Typography variant="caption">—</Typography>
                  )}
                </TableCell>
                <TableCell align="right">
                  <OutcomeValue outcome={d.outcomes.token_vs_eth[12]} showLog={false} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="caption" sx={{ display: 'block', mb: 3 }}>
        Amounts are stated allocations and differ in scope (a 90-day round, a 12-month programme, a multi-chain bundle); they are not
        comparable budgets. Token vs ETH is descriptive and is not the outcome metric for these goals.
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
            <Typography variant="h4" sx={{ mb: 0.5 }}>
              The pattern rule under 20 readings
            </Typography>
            <Typography variant="caption" sx={{ display: 'block', mb: 1 }}>
              Rule: at least 3 DAOs, at least 3 observed cases, and at least two thirds with the same 12-month sign. &quot;Type&quot; and
              the counting unit were not fixed before the join, so every reading is shown (change D7).
            </Typography>
            <TableContainer>
              <Table size="small" aria-label="Pattern rule sensitivity">
                <TableHead>
                  <TableRow>
                    <TableCell>Type</TableCell>
                    <TableCell>Counting</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell align="right">DAOs</TableCell>
                    <TableCell align="right">n</TableCell>
                    <TableCell align="right">−</TableCell>
                    <TableCell align="right">+</TableCell>
                    <TableCell>Meets rule</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {dataset.patternReadings.map((p, i) => (
                    <TableRow key={i} hover sx={{ bgcolor: p.meetsRule ? 'action.hover' : undefined }}>
                      <TableCell>{TYPE_LABELS[p.type] ?? p.type}</TableCell>
                      <TableCell>{p.counting === 'decision' ? 'per decision' : 'per DAO (majority sign)'}</TableCell>
                      <TableCell>{p.measure === 'base_12m' ? 'frozen' : 'fixed coverage'}</TableCell>
                      <TableCell align="right">{p.daos}</TableCell>
                      <TableCell align="right">{p.n}</TableCell>
                      <TableCell align="right">{p.negative}</TableCell>
                      <TableCell align="right">{p.positive}</TableCell>
                      <TableCell sx={{ fontWeight: p.meetsRule ? 600 : 400 }}>
                        {p.meetsRule ? `yes (${p.negative > p.positive ? 'negative' : 'positive'})` : 'no'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Stack spacing={2}>
            <ChartCard
              title="Spending to revenue over time"
              subtitle="Reported spending divided by DefiLlama revenue. Uniswap omitted (no DAO revenue before December 2025)."
              height={240}
            >
              <YearLines data={ratioData} daos={['lido', 'aave', 'sky']} format={(v) => formatRatio(v, 2)} valueLabel="spend / revenue" />
            </ChartCard>
            <InfoNote title="Why there is no pattern" tone="caution">
              The rule is met in 2 of 20 readings with opposite signs: 7 of 10 class A usage decisions negative (per decision, frozen
              category), and 3 of 4 DAOs positive for incentives under fixed coverage. A result whose sign depends on the counting method is
              not a pattern. Uniswap supplies 4 of the 7 negatives; one goal-map reclassification would move the incentives subset to 4 of
              6.
            </InfoNote>
          </Stack>
        </Grid>
      </Grid>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { md: 'flex-end' }, mb: 1 }}
      >
        <Box>
          <Typography variant="h3">Decisions of one type across DAOs</Typography>
          <Typography variant="caption">
            Class A spending decisions. Compare like with like: same line item, then read each decision&apos;s own goal and evidence.{' '}
            <Link component={RouterLink} to="/decisions" underline="hover">
              More filters in the explorer
            </Link>
            .
          </Typography>
        </Box>
        <TextField
          select
          size="small"
          label="Line item"
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value as LineItemGroup | 'all')}
          sx={{ minWidth: 260 }}
        >
          <MenuItem value="all">All class A</MenuItem>
          {CLASS_A_GROUPS.map((g) => (
            <MenuItem key={g} value={g}>
              {LINE_ITEM_GROUP_LABELS[g]}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
        <Table size="small" aria-label="Decisions by type across DAOs">
          <TableHead>
            <TableRow>
              <TableCell>Decision</TableCell>
              <TableCell>DAO</TableCell>
              <TableCell>t0</TableCell>
              <TableCell align="right">Amount as stated</TableCell>
              <TableCell align="right">Materiality</TableCell>
              <TableCell>Goal</TableCell>
              <TableCell align="right">Primary metric, 12 m</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {listed.map((d) => {
              const po = primaryOutcome(d, 12);
              return (
                <TableRow key={d.id} hover>
                  <TableCell sx={{ maxWidth: 340 }}>
                    <DecisionLink id={d.id} title={d.title} maxTitleLength={80} />
                  </TableCell>
                  <TableCell>
                    <DaoChip dao={d.dao} />
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{d.t0 ?? '—'}</TableCell>
                  <TableCell align="right">
                    {d.amount.usd !== null ? formatUsdCompact(d.amount.usd) : <Typography variant="caption">not stated</Typography>}
                  </TableCell>
                  <TableCell align="right">
                    {d.materiality.ratio === null ? <Typography variant="caption">n/a</Typography> : formatRatio(d.materiality.ratio)}
                  </TableCell>
                  <TableCell>{GOAL_CATEGORY_SHORT[d.goal.category]}</TableCell>
                  <TableCell align="right">
                    {po ? (
                      <OutcomeValue outcome={po} showLog={false} />
                    ) : (
                      <Typography variant="caption" sx={{ fontStyle: 'italic' }}>
                        Not directly measurable
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
