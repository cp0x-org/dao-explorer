import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';

import PageHeader from 'components/dao/PageHeader';
import ChartCard from 'components/dao/ChartCard';
import InfoNote from 'components/dao/InfoNote';
import DaoChip from 'components/dao/DaoChip';
import DecisionLink from 'components/dao/DecisionLink';
import OutcomeValue from 'components/dao/OutcomeValue';
import StatTile from 'components/dao/StatTile';
import { GoalChip, OutcomeStatusChip } from 'components/dao/StatusChip';
import DivergingBars, { DivergingDatum } from 'components/dao/charts/DivergingBars';
import { dataset, decisions } from 'domain/data';
import { formatLog, formatPct } from 'domain/format';
import { DAO_LABELS, HORIZON_LABELS, METRIC_DEFINITIONS, METRIC_LABELS, outcomeStatusLabel } from 'domain/labels';
import { measurableDecisions, metricValue, primaryOutcome } from 'domain/selectors';
import { DAO_IDS, HORIZONS, Horizon, OUTCOME_METRICS, OutcomeMetric } from 'domain/types';

type Measure = 'base' | 'fixedcov';

export default function OutcomesPage() {
  const [params, setParams] = useSearchParams();
  const hParam = Number(params.get('h'));
  const horizon: Horizon = hParam === 6 || hParam === 24 ? hParam : 12;
  const measure: Measure = params.get('measure') === 'fixedcov' ? 'fixedcov' : 'base';
  const metricParam = params.get('metric') as OutcomeMetric | null;
  const descMetric: OutcomeMetric = metricParam && OUTCOME_METRICS.includes(metricParam) ? metricParam : 'token_vs_eth';

  const set = (k: string, v: string | null) => {
    const p = new URLSearchParams(params);
    if (v === null) p.delete(k);
    else p.set(k, v);
    setParams(p, { replace: true });
  };

  const measurable = useMemo(() => measurableDecisions(decisions), []);
  const counts = useMemo(() => {
    const observed = measurable.filter((d) => primaryOutcome(d, horizon)!.status === 'observed');
    return {
      observed: observed.length,
      increase: observed.filter((d) => metricValue(d, d.primaryMetric!, horizon)! > 0).length,
      decrease: observed.filter((d) => metricValue(d, d.primaryMetric!, horizon)! < 0).length,
      notYet: measurable.filter((d) => primaryOutcome(d, horizon)!.status === 'not_yet_observable').length
    };
  }, [measurable, horizon]);

  const chartData: DivergingDatum[] = useMemo(
    () =>
      measurable
        .map((d) => {
          const o = primaryOutcome(d, horizon)!;
          let value: number | null = o.status === 'observed' ? o.logChange : null;
          let status = outcomeStatusLabel(o);
          if (measure === 'fixedcov' && horizon === 12) {
            if (d.fixedCoverage) value = d.fixedCoverage.fixedcov12m;
            else if (o.status === 'observed') {
              value = null;
              status = 'no fixed-coverage reading';
            }
          }
          return {
            name: `${d.id} · ${DAO_LABELS[d.dao]}`,
            value,
            status,
            detail: d.primaryMetric ? METRIC_LABELS[d.primaryMetric] : undefined,
            sortKey: value ?? Number.NEGATIVE_INFINITY
          };
        })
        .sort((a, b) => b.sortKey - a.sortKey),
    [measurable, horizon, measure]
  );

  const descriptive = useMemo(
    () =>
      DAO_IDS.map((dao) => {
        const rows = decisions.filter((d) => d.dao === dao);
        const vals = rows.map((d) => metricValue(d, descMetric, horizon)).filter((v): v is number => v !== null);
        const sorted = [...vals].sort((a, b) => a - b);
        const median = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;
        return {
          dao,
          n: vals.length,
          total: rows.length,
          positive: vals.filter((v) => v > 0).length,
          negative: vals.filter((v) => v < 0).length,
          median,
          min: sorted.length ? sorted[0] : null,
          max: sorted.length ? sorted[sorted.length - 1] : null
        };
      }),
    [descMetric, horizon]
  );

  return (
    <Box>
      <PageHeader
        title="Decision outcome explorer"
        description="What happened to the metric mapped to each checkable goal after execution. Values are natural-log changes of the metric between t0 and t0 + horizon; they describe what was observed, not what the decision caused."
        actions={
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={horizon}
              onChange={(_e, v) => v && set('h', v === 12 ? null : String(v))}
              aria-label="Horizon"
            >
              {HORIZONS.map((h) => (
                <ToggleButton key={h} value={h}>
                  {h} m
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={measure}
              onChange={(_e, v) => v && set('measure', v === 'base' ? null : v)}
              aria-label="Category definition"
              disabled={horizon !== 12}
            >
              <ToggleButton value="base">Frozen category</ToggleButton>
              <ToggleButton value="fixedcov">Fixed coverage</ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        }
      />

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile
            label="Checkable decisions"
            value={measurable.length}
            secondary="14 class A + 3 class B"
            help="Decisions whose stated goal maps to a public metric (frozen goal map)."
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile
            label={`Observed at ${HORIZON_LABELS[horizon]}`}
            value={counts.observed}
            secondary={`${counts.notYet} not yet observable`}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile
            label="Observed increase"
            value={counts.increase}
            help="Primary metric higher at the end of the window than at t0. No dead zone: any positive log change counts."
          />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <StatTile
            label="Observed decrease"
            value={counts.decrease}
            help="Primary metric lower at the end of the window than at t0. −0.0008 (Lido Ecosystem grant) counts as a decrease."
          />
        </Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <ChartCard
            title={`Primary metric change, ${HORIZON_LABELS[horizon]}${measure === 'fixedcov' && horizon === 12 ? ' (fixed category coverage)' : ''}`}
            subtitle="Each bar is one decision's mapped metric: category fee share (usage goals), take rate (monetisation), TVL (capital) or token vs ETH (token price). Empty rows carry their status."
            height={Math.max(300, chartData.length * 30 + 40)}
          >
            <DivergingBars data={chartData} valueLabel="log change" labelWidth={170} />
          </ChartCard>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2}>
            <InfoNote title="Baseline and measurement">
              t0 is the start of execution (first date in the table). Fees and revenue are 90-day sums ending on the date; take rate is
              their ratio; category share divides the protocol&apos;s 90-day fees by its DefiLlama category; TVL is the value on the date;
              token vs ETH uses 7-day median prices. Cutoff {dataset.version.outcomesCutoff}.
            </InfoNote>
            <InfoNote title="Fixed coverage" tone="caution">
              DefiLlama added DEX and CDP adapters without history during several windows (Orca from 2024-11, Meteora DLMM from 2025-01).
              Holding the category to products with fees 90 days before t0 flips two signs (UNI-2024-A5, SKY-2024-A3) and halves Uniswap
              magnitudes. Available for the 10 usage-goal decisions with a completed 12-month window.
            </InfoNote>
            <InfoNote title="Reading the signs">
              Three negatives of five incentive decisions is below the pre-set two-thirds; seven of ten class A usage decisions is above it,
              but only under one of twenty readings of the rule. The study reports no robust pattern. See Compare for all readings.
            </InfoNote>
          </Stack>
        </Grid>
      </Grid>

      <Typography variant="h3" sx={{ mb: 1 }}>
        All checkable decisions, all horizons
      </Typography>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px', mb: 3 }}>
        <Table size="small" aria-label="Outcomes of measurable decisions">
          <TableHead>
            <TableRow>
              <TableCell>Decision</TableCell>
              <TableCell>DAO</TableCell>
              <TableCell>Goal → metric</TableCell>
              {HORIZONS.map((h) => (
                <TableCell key={h} align="right" sx={{ fontWeight: h === horizon ? 700 : undefined }}>
                  {HORIZON_LABELS[h]}
                </TableCell>
              ))}
              <TableCell align="right">Fixed cov. 12 m</TableCell>
              <TableCell>Status ({horizon} m)</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {measurable.map((d) => (
              <TableRow key={d.id} hover>
                <TableCell sx={{ maxWidth: 340 }}>
                  <DecisionLink id={d.id} title={d.title} maxTitleLength={70} />
                </TableCell>
                <TableCell>
                  <DaoChip dao={d.dao} />
                </TableCell>
                <TableCell>
                  <GoalChip category={d.goal.category} measurable />
                  <Typography variant="caption" sx={{ display: 'block' }}>
                    {d.primaryMetric ? METRIC_LABELS[d.primaryMetric] : ''}
                  </Typography>
                </TableCell>
                {HORIZONS.map((h) => (
                  <TableCell key={h} align="right">
                    <OutcomeValue outcome={primaryOutcome(d, h)!} />
                  </TableCell>
                ))}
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
                <TableCell>
                  <OutcomeStatusChip outcome={primaryOutcome(d, horizon)!} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={2}
        sx={{ alignItems: { md: 'flex-end' }, justifyContent: 'space-between', mb: 1 }}
      >
        <Box>
          <Typography variant="h3">Descriptive: every row, one metric</Typography>
          <Typography variant="caption">
            Token vs ETH is reported for every decision regardless of its goal (change D6). For other metrics only mapped decisions have
            values. These are distributions of observed changes, not outcomes of the decisions.
          </Typography>
        </Box>
        <TextField
          select
          size="small"
          label="Metric"
          value={descMetric}
          onChange={(e) => set('metric', e.target.value === 'token_vs_eth' ? null : e.target.value)}
          sx={{ minWidth: 240 }}
        >
          {OUTCOME_METRICS.map((m) => (
            <MenuItem key={m} value={m}>
              {METRIC_LABELS[m]}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
        <Table size="small" aria-label="Descriptive distribution by DAO">
          <TableHead>
            <TableRow>
              <TableCell>DAO</TableCell>
              <TableCell align="right">Rows with a value</TableCell>
              <TableCell align="right">Increase</TableCell>
              <TableCell align="right">Decrease</TableCell>
              <TableCell align="right">Median change</TableCell>
              <TableCell align="right">Min</TableCell>
              <TableCell align="right">Max</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {descriptive.map((r) => (
              <TableRow key={r.dao} hover>
                <TableCell>
                  <DaoChip dao={r.dao} />
                </TableCell>
                <TableCell align="right">
                  {r.n} of {r.total}
                </TableCell>
                <TableCell align="right">{r.positive}</TableCell>
                <TableCell align="right">{r.negative}</TableCell>
                <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {r.median === null ? '—' : `${formatPct(Math.exp(r.median) - 1)} (log ${formatLog(r.median)})`}
                </TableCell>
                <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {r.min === null ? '—' : formatPct(Math.exp(r.min) - 1)}
                </TableCell>
                <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                  {r.max === null ? '—' : formatPct(Math.exp(r.max) - 1)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
        {METRIC_DEFINITIONS[descMetric]} Sky decisions before 2024-09-24 have no SKY price series, so token vs ETH is unavailable for them.
        Rows with overlapping windows are counted separately.
      </Typography>
    </Box>
  );
}
