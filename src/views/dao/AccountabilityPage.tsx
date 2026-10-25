import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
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
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { alpha, useTheme } from '@mui/material/styles';

import PageHeader from 'components/dao/PageHeader';
import InfoNote from 'components/dao/InfoNote';
import DaoChip from 'components/dao/DaoChip';
import DecisionLink from 'components/dao/DecisionLink';
import { ClassChip, KindChip } from 'components/dao/StatusChip';
import { decisions } from 'domain/data';
import { formatShare } from 'domain/format';
import { DAO_LABELS } from 'domain/labels';
import { DAO_IDS, DaoId, GovernanceDecision } from 'domain/types';

const ITEM_IDS = [
  { id: 'goal_stated', short: 'Goal stated', basis: 'fact' },
  { id: 'metric_named_by_dao', short: 'Metric named', basis: 'heuristic' },
  { id: 'metric_in_public_data', short: 'Public metric', basis: 'fact' },
  { id: 'numeric_target', short: 'Numeric target', basis: 'heuristic' },
  { id: 'execution_window', short: 'End date', basis: 'fact' },
  { id: 'baseline_exists', short: 'Baseline', basis: 'fact' },
  { id: 'outcome_12m_observed', short: '12 m observed', basis: 'fact' },
  { id: 'sources_linked', short: 'Sources', basis: 'fact' },
  { id: 'usd_amount_stated', short: 'USD amount', basis: 'fact' }
] as const;

type ItemId = (typeof ITEM_IDS)[number]['id'];

function itemMet(d: GovernanceDecision, id: ItemId): boolean {
  for (const dim of d.scorecard.dimensions) {
    const it = dim.items.find((i) => i.id === id);
    if (it) return it.met;
  }
  return false;
}

type Scope = 'spending' | 'all_decisions' | 'all_rows';

export default function AccountabilityPage() {
  const theme = useTheme();
  const [scope, setScope] = useState<Scope>('spending');
  const [daoFilter, setDaoFilter] = useState<DaoId | 'all'>('all');

  const scoped = useMemo(() => {
    if (scope === 'spending') return decisions.filter((d) => d.cls === 'A' && d.rowKind === 'decision');
    if (scope === 'all_decisions') return decisions.filter((d) => d.rowKind === 'decision');
    return decisions;
  }, [scope]);

  const summary = useMemo(
    () =>
      DAO_IDS.map((dao) => {
        const rows = scoped.filter((d) => d.dao === dao);
        const shares = Object.fromEntries(
          ITEM_IDS.map((it) => [it.id, rows.length ? rows.filter((d) => itemMet(d, it.id)).length / rows.length : null])
        );
        return { dao, n: rows.length, shares: shares as Record<ItemId, number | null> };
      }),
    [scoped]
  );
  const totalShares = useMemo(
    () =>
      Object.fromEntries(
        ITEM_IDS.map((it) => [it.id, scoped.length ? scoped.filter((d) => itemMet(d, it.id)).length / scoped.length : null])
      ) as Record<ItemId, number | null>,
    [scoped]
  );

  const listed = useMemo(() => scoped.filter((d) => daoFilter === 'all' || d.dao === daoFilter), [scoped, daoFilter]);

  const cellBg = (v: number | null) => (v === null ? 'transparent' : alpha(theme.palette.primary.main, 0.05 + 0.4 * v));

  return (
    <Box>
      <PageHeader
        title="Accountability analysis"
        description="How verifiable each decision is: did the proposal state an objective, name a metric, point at something public data measures, and did a baseline and an outcome window exist? This is a scorecard of verifiability, not of effectiveness, and no single score is computed."
        actions={
          <Stack direction="row" spacing={1}>
            <TextField
              select
              size="small"
              label="Scope"
              value={scope}
              onChange={(e) => setScope(e.target.value as Scope)}
              sx={{ minWidth: 220 }}
            >
              <MenuItem value="spending">Class A spending decisions (58)</MenuItem>
              <MenuItem value="all_decisions">All decisions (91)</MenuItem>
              <MenuItem value="all_rows">All rows incl. line items (112)</MenuItem>
            </TextField>
            <TextField
              select
              size="small"
              label="DAO (table)"
              value={daoFilter}
              onChange={(e) => setDaoFilter(e.target.value as DaoId | 'all')}
              sx={{ minWidth: 140 }}
            >
              <MenuItem value="all">All DAOs</MenuItem>
              {DAO_IDS.map((d) => (
                <MenuItem key={d} value={d}>
                  {DAO_LABELS[d]}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
        }
      />

      <Typography variant="h3" sx={{ mb: 1 }}>
        Share of decisions meeting each criterion
      </Typography>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px', mb: 1 }}>
        <Table size="small" aria-label="Scorecard summary by DAO">
          <TableHead>
            <TableRow>
              <TableCell>DAO</TableCell>
              <TableCell align="right">n</TableCell>
              {ITEM_IDS.map((it) => (
                <TableCell key={it.id} align="right">
                  <Tooltip
                    title={it.basis === 'fact' ? 'Fact from the frozen tables' : 'Automated text heuristic on the quoted proposal text'}
                  >
                    <span>
                      {it.short}
                      {it.basis === 'heuristic' ? '*' : ''}
                    </span>
                  </Tooltip>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {summary.map((r) => (
              <TableRow key={r.dao} hover>
                <TableCell>
                  <DaoChip dao={r.dao} />
                </TableCell>
                <TableCell align="right">{r.n}</TableCell>
                {ITEM_IDS.map((it) => (
                  <TableCell key={it.id} align="right" sx={{ bgcolor: cellBg(r.shares[it.id]), fontVariantNumeric: 'tabular-nums' }}>
                    {formatShare(r.shares[it.id])}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            <TableRow>
              <TableCell sx={{ fontWeight: 500 }}>All</TableCell>
              <TableCell align="right">{scoped.length}</TableCell>
              {ITEM_IDS.map((it) => (
                <TableCell key={it.id} align="right" sx={{ fontWeight: 500, fontVariantNumeric: 'tabular-nums' }}>
                  {formatShare(totalShares[it.id])}
                </TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="caption" sx={{ display: 'block', mb: 3 }}>
        * heuristic: an automated read of the quoted text (expected_metric, stated_goal). Facts come from the frozen tables and the
        published outcome join. Baseline and 12 m observed are only possible when a public metric is mapped. Line-item rows have no proposal
        text by construction.
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <InfoNote title="Dimensions and rules">
            <Box component="ul" sx={{ m: 0, pl: 2 }}>
              <li>Objective clarity: goal stated (frozen goal map ≠ not named); DAO named an expected metric (heuristic).</li>
              <li>
                Metric specificity: goal maps to a public metric (frozen); numeric target in the text (heuristic); execution end date
                recorded.
              </li>
              <li>Outcome observability: baseline at t0 exists; 12-month outcome observed; fixed-coverage alternative available.</li>
              <li>Evidence completeness: source links, USD figure, approval date, execution start date.</li>
            </Box>
          </InfoNote>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <InfoNote title="What it does not do" tone="caution">
            It does not judge whether the objective was achieved, does not weigh dimensions into one number, and does not assign any causal
            impact. &quot;Observed outcome&quot; means a value exists, not that it moved the right way. Heuristic rows can misread quoted
            text; the matched snippet is shown on every decision page so the read can be checked.
          </InfoNote>
        </Grid>
      </Grid>

      <Typography variant="h3" sx={{ mb: 1 }}>
        Scorecard by decision ({listed.length})
      </Typography>
      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
        <Table size="small" aria-label="Scorecard by decision">
          <TableHead>
            <TableRow>
              <TableCell>Decision</TableCell>
              <TableCell>Type</TableCell>
              {ITEM_IDS.map((it) => (
                <TableCell key={it.id} align="center">
                  {it.short}
                  {it.basis === 'heuristic' ? '*' : ''}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {listed.map((d) => (
              <TableRow key={d.id} hover>
                <TableCell sx={{ maxWidth: 360 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                    <DaoChip dao={d.dao} />
                    <DecisionLink id={d.id} title={d.title} maxTitleLength={70} />
                  </Stack>
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={0.5}>
                    <ClassChip cls={d.cls} />
                    <KindChip kind={d.rowKind} />
                  </Stack>
                </TableCell>
                {ITEM_IDS.map((it) => {
                  const met = itemMet(d, it.id);
                  return (
                    <TableCell key={it.id} align="center">
                      <Chip
                        size="small"
                        label={met ? 'yes' : 'no'}
                        sx={{
                          height: 20,
                          fontSize: '0.7rem',
                          bgcolor: met ? alpha(theme.palette.primary.main, 0.18) : alpha(theme.palette.grey[500], 0.15),
                          color: met ? theme.palette.primary.main : theme.palette.text.secondary
                        }}
                      />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
