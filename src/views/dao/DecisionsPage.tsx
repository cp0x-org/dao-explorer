import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import Pagination from '@mui/material/Pagination';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { IconDownload, IconFilterOff } from '@tabler/icons-react';

import PageHeader from 'components/dao/PageHeader';
import DaoChip from 'components/dao/DaoChip';
import DecisionLink from 'components/dao/DecisionLink';
import OutcomeValue from 'components/dao/OutcomeValue';
import { ClassChip, GoalChip, KindChip } from 'components/dao/StatusChip';
import { decisionsToCsv, downloadText } from 'components/dao/exportCsv';
import { decisions, DECISION_YEARS } from 'domain/data';
import { formatDate, formatRatio, formatUsdCompact } from 'domain/format';
import { AMOUNT_KIND_LABELS, DAO_LABELS, GOAL_CATEGORY_LABELS, HORIZON_LABELS, METRIC_LABELS } from 'domain/labels';
import { CLASS_A_GROUPS, CLASS_B_GROUPS, LINE_ITEM_GROUP_LABELS } from 'domain/lineItemGroups';
import {
  applyFilters,
  DecisionFilters,
  DEFAULT_FILTERS,
  filtersToParams,
  paramsToFilters,
  primaryOutcome,
  SortKey,
  sortDecisions
} from 'domain/selectors';
import { DAO_IDS, DaoId, GoalCategory, HORIZONS, Horizon, LineItemGroup } from 'domain/types';

const ALL_GOALS: GoalCategory[] = ['usage_market', 'monetization', 'capital', 'token_price', 'no_metric_in_data', 'not_named'];
const ALL_GROUPS: LineItemGroup[] = [...CLASS_A_GROUPS, ...CLASS_B_GROUPS];
const PAGE_SIZE = 25;

export default function DecisionsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const filters = useMemo(() => paramsToFilters(params), [params]);
  const sortKey = (params.get('sort') as SortKey) || 'date';
  const sortDir = params.get('dir') === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number(params.get('page') || 1));
  const [query, setQuery] = useState(filters.query);

  const update = useCallback(
    (patch: Partial<DecisionFilters>, extra: Record<string, string | null> = {}) => {
      const next = filtersToParams({ ...filters, ...patch });
      const sortParams: Record<string, string | null> = { sort: params.get('sort'), dir: params.get('dir'), ...extra };
      Object.entries(sortParams).forEach(([k, v]) => {
        if (v) next.set(k, v);
      });
      setParams(next, { replace: true });
    },
    [filters, params, setParams]
  );

  const filtered = useMemo(
    () => sortDecisions(applyFilters(decisions, filters), sortKey, sortDir, filters.horizon),
    [filters, sortKey, sortDir]
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const isFiltered = filtersToParams(filters).toString() !== '';

  const toggleSort = (key: SortKey) => {
    const dir = sortKey === key && sortDir === 'desc' ? 'asc' : 'desc';
    update({}, { sort: key, dir, page: null });
  };

  const header = (key: SortKey, label: string, help?: string) => (
    <Tooltip title={help ?? `Sort by ${label.toLowerCase()}`} arrow>
      <TableSortLabel active={sortKey === key} direction={sortKey === key ? sortDir : 'desc'} onClick={() => toggleSort(key)}>
        {label}
      </TableSortLabel>
    </Tooltip>
  );

  return (
    <Box>
      <PageHeader
        title="Governance decision explorer"
        description="All 112 rows of the frozen decision tables: 91 material decisions and 21 reported line-item changes. Filters are stored in the URL, so any view can be shared."
        actions={
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<IconDownload size={16} />}
              onClick={() => downloadText(`dao-decisions-${filters.horizon}m.csv`, decisionsToCsv(filtered, filters.horizon))}
            >
              Export CSV ({filtered.length})
            </Button>
            {isFiltered && (
              <Button
                size="small"
                variant="text"
                startIcon={<IconFilterOff size={16} />}
                onClick={() => setParams(new URLSearchParams(), { replace: true })}
              >
                Clear
              </Button>
            )}
          </Stack>
        }
      />

      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, md: 3 }}>
          <Autocomplete
            multiple
            size="small"
            options={DAO_IDS}
            getOptionLabel={(o) => DAO_LABELS[o as DaoId]}
            value={filters.daos}
            onChange={(_e, v) => update({ daos: v as DaoId[] }, { page: null })}
            renderTags={(value, getTagProps) =>
              value.map((o, i) => <Chip label={DAO_LABELS[o as DaoId]} {...getTagProps({ index: i })} key={o} size="small" />)
            }
            renderInput={(p) => <TextField {...p} label="DAO" />}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <Autocomplete
            multiple
            size="small"
            options={DECISION_YEARS}
            getOptionLabel={(o) => String(o)}
            value={filters.years}
            onChange={(_e, v) => update({ years: v }, { page: null })}
            renderInput={(p) => <TextField {...p} label="Year" />}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Class"
            value={filters.cls}
            onChange={(e) => update({ cls: e.target.value as DecisionFilters['cls'] }, { page: null })}
          >
            <MenuItem value="any">Any class</MenuItem>
            <MenuItem value="A">A — investment</MenuItem>
            <MenuItem value="B">B — value distribution</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Row kind"
            value={filters.rowKind}
            onChange={(e) => update({ rowKind: e.target.value as DecisionFilters['rowKind'] }, { page: null })}
          >
            <MenuItem value="any">Decisions and line items</MenuItem>
            <MenuItem value="decision">Decisions only</MenuItem>
            <MenuItem value="line_item_change">Line-item changes only</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Autocomplete
            multiple
            size="small"
            options={ALL_GROUPS}
            groupBy={(o) => (CLASS_A_GROUPS.includes(o) ? 'Class A line items' : 'Class B types')}
            getOptionLabel={(o) => LINE_ITEM_GROUP_LABELS[o]}
            value={filters.groups}
            onChange={(_e, v) => update({ groups: v }, { page: null })}
            renderInput={(p) => <TextField {...p} label="Line item / type" />}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 3 }}>
          <Autocomplete
            multiple
            size="small"
            options={ALL_GOALS}
            getOptionLabel={(o) => GOAL_CATEGORY_LABELS[o]}
            value={filters.goals}
            onChange={(_e, v) => update({ goals: v }, { page: null })}
            renderInput={(p) => <TextField {...p} label="Goal classification" />}
          />
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Measurable goal"
            value={filters.measurable}
            onChange={(e) => update({ measurable: e.target.value as DecisionFilters['measurable'] }, { page: null })}
          >
            <MenuItem value="any">Any</MenuItem>
            <MenuItem value="yes">Maps to a public metric</MenuItem>
            <MenuItem value="no">No public metric</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Amount"
            value={filters.amount}
            onChange={(e) => update({ amount: e.target.value as DecisionFilters['amount'] }, { page: null })}
          >
            <MenuItem value="any">Any</MenuItem>
            <MenuItem value="stated">USD figure available</MenuItem>
            <MenuItem value="gte1m">≥ $1M</MenuItem>
            <MenuItem value="gte10m">≥ $10M</MenuItem>
            <MenuItem value="none">No USD figure</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 6, md: 2 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Outcome availability"
            value={filters.outcome}
            onChange={(e) => update({ outcome: e.target.value as DecisionFilters['outcome'] }, { page: null })}
          >
            <MenuItem value="any">Any</MenuItem>
            <MenuItem value="observed">Observed at horizon</MenuItem>
            <MenuItem value="not_yet">Not yet observable</MenuItem>
            <MenuItem value="measurable">Measurable (any status)</MenuItem>
            <MenuItem value="not_measurable">Not directly measurable</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 6, md: 1 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Horizon"
            value={filters.horizon}
            onChange={(e) => update({ horizon: Number(e.target.value) as Horizon })}
          >
            {HORIZONS.map((h) => (
              <MenuItem key={h} value={h}>
                {h} m
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, md: 2 }}>
          <TextField
            fullWidth
            size="small"
            label="Search id, title, goal"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onBlur={() => update({ query }, { page: null })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') update({ query }, { page: null });
            }}
          />
        </Grid>
      </Grid>

      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
        {filtered.length} of {decisions.length} rows
      </Typography>

      <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
        <Table size="small" aria-label="Governance decisions">
          <TableHead>
            <TableRow>
              <TableCell>{header('id', 'Decision')}</TableCell>
              <TableCell>{header('dao', 'DAO')}</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>{header('date', 'Executed (t0)', 'Start of execution; window start for outcomes')}</TableCell>
              <TableCell align="right">
                {header('amount', 'Amount as stated', 'Stated in the source: authorised, not spent. Line items show year-on-year deltas.')}
              </TableCell>
              <TableCell align="right">
                {header('materiality', 'Materiality', 'Amount divided by the materiality denominator (previous-year spending)')}
              </TableCell>
              <TableCell>{header('goal', 'Goal')}</TableCell>
              <TableCell align="right">
                {header(
                  'outcome',
                  `Primary metric, ${HORIZON_LABELS[filters.horizon]}`,
                  'Observed change of the metric mapped to the stated goal'
                )}
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {visible.length === 0 && (
              <TableRow>
                <TableCell colSpan={8}>
                  <Typography variant="body2" sx={{ py: 3, textAlign: 'center', color: 'text.secondary' }}>
                    No rows match these filters.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            {visible.map((d) => {
              const po = primaryOutcome(d, filters.horizon);
              return (
                <TableRow key={d.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/decisions/${d.id}`)}>
                  <TableCell sx={{ maxWidth: 380 }} onClick={(e) => e.stopPropagation()}>
                    <DecisionLink id={d.id} title={d.title} maxTitleLength={96} />
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <DaoChip dao={d.dao} />
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
                      <ClassChip cls={d.cls} />
                      <KindChip kind={d.rowKind} />
                    </Stack>
                    <Typography variant="caption" sx={{ display: 'block', mt: 0.25 }}>
                      {LINE_ITEM_GROUP_LABELS[d.lineItem.group]}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                    {formatDate(d.executedStart.date)}
                  </TableCell>
                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    <Tooltip title={AMOUNT_KIND_LABELS[d.amount.kind]}>
                      <span>
                        {d.amount.usd !== null ? (
                          formatUsdCompact(d.amount.usd)
                        ) : (
                          <Typography variant="caption">{d.amount.kind.replace(/_/g, ' ')}</Typography>
                        )}
                      </span>
                    </Tooltip>
                  </TableCell>
                  <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                    {d.materiality.ratio === null ? <Typography variant="caption">n/a</Typography> : formatRatio(d.materiality.ratio)}
                  </TableCell>
                  <TableCell>
                    <GoalChip category={d.goal.category} measurable={d.goal.measurable} />
                  </TableCell>
                  <TableCell align="right">
                    {po ? (
                      <Box>
                        <OutcomeValue outcome={po} showLog={false} />
                        <Typography variant="caption" sx={{ display: 'block' }}>
                          {d.primaryMetric ? METRIC_LABELS[d.primaryMetric] : ''}
                        </Typography>
                      </Box>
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

      {pageCount > 1 && (
        <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 2 }}>
          <Pagination
            count={pageCount}
            page={Math.min(page, pageCount)}
            onChange={(_e, p) => update({}, { page: String(p) })}
            size="small"
          />
        </Stack>
      )}
      <Typography variant="caption" sx={{ display: 'block', mt: 2 }}>
        Defaults: {DEFAULT_FILTERS.horizon}-month horizon, newest execution date first. Amounts are never summed across rows.
      </Typography>
    </Box>
  );
}
