import { Link as RouterLink, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';

import PageHeader from 'components/dao/PageHeader';
import DaoChip from 'components/dao/DaoChip';
import DefinitionList from 'components/dao/DefinitionList';
import InfoNote from 'components/dao/InfoNote';
import OutcomeValue from 'components/dao/OutcomeValue';
import ScorecardView from 'components/dao/ScorecardView';
import SourceList from 'components/dao/SourceList';
import { ClassChip, GoalChip, KindChip, OutcomeStatusChip } from 'components/dao/StatusChip';
import NotFoundPage from './NotFoundPage';
import { dataset, decisions, getDecision } from 'domain/data';
import { formatLog, formatMonthPrecision, formatPct, formatRatio, formatUsd } from 'domain/format';
import { AMOUNT_KIND_LABELS, CLASS_LABELS, GOAL_CATEGORY_LABELS, HORIZON_LABELS, METRIC_DEFINITIONS, METRIC_LABELS } from 'domain/labels';
import { LINE_ITEM_GROUP_LABELS } from 'domain/lineItemGroups';
import { HORIZONS, OUTCOME_METRICS } from 'domain/types';

export default function DecisionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const d = id ? getDecision(id) : undefined;
  if (!d) return <NotFoundPage message={`No decision with id "${id}". Ids look like LIDO-2025-A4 or SKY-2024-B3.`} />;

  const idx = decisions.findIndex((x) => x.id === d.id);
  const prev = idx > 0 ? decisions[idx - 1] : null;
  const next = idx < decisions.length - 1 ? decisions[idx + 1] : null;
  const limitations: string[] = [];
  if (d.rowKind === 'line_item_change')
    limitations.push(
      'This row is a year-on-year change of a reported spending line, not a single vote; it has no decision text and no goal by construction.'
    );
  if (d.selection.flags.provisional)
    limitations.push(
      'Included provisionally: the amount is denominated in tokens only, so the materiality test relies on a reported aggregate cost.'
    );
  if (d.selection.flags.circularDenominator)
    limitations.push(
      'The materiality denominator is the approved budget of the same year, which includes this decision (circular; no full-year actual existed).'
    );
  if (d.selection.flags.ufInternal)
    limitations.push(
      'Uniswap Foundation internal grant: it sits inside the foundation budget rows (UNI-2023-A1, UNI-2025-A1), so amounts overlap and must not be summed.'
    );
  if (d.amount.kind === 'not_stated')
    limitations.push('No USD figure in the source; token amounts were not converted at market prices by the research.');
  if (d.amount.kind === 'not_applicable') limitations.push('A policy decision, not a spend: no amount applies.');
  if (d.executedStart.monthPrecision)
    limitations.push('Execution date is known to the month only; the window starts on the first day of that month (change D5).');
  if (!d.t0) limitations.push('No execution date could be parsed, so no outcome window is defined.');
  if (d.goal.measurable && d.goal.category === 'usage_market')
    limitations.push(
      'Category fee share depends on when DefiLlama started tracking competitors; see the fixed-coverage reading where available.'
    );
  if (d.relatedIds.length)
    limitations.push(
      `Shares a programme or a measurement window with ${d.relatedIds.join(', ')}; per-decision counts treat them as independent.`
    );
  if (d.cls === 'B')
    limitations.push(
      'Token price effects of value-distribution decisions were studied in CP0x studies 1–2 and are not re-evaluated here; token vs ETH is descriptive.'
    );

  return (
    <Box>
      <PageHeader
        eyebrow={
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
            <Link component={RouterLink} to="/decisions" underline="hover">
              ← Explorer
            </Link>
            <DaoChip dao={d.dao} />
            <ClassChip cls={d.cls} />
            <KindChip kind={d.rowKind} />
            <Typography variant="caption" sx={{ fontVariantNumeric: 'tabular-nums' }}>
              {d.id}
            </Typography>
          </Stack>
        }
        title={d.title}
        actions={
          <Stack direction="row" spacing={1}>
            <Button
              size="small"
              variant="outlined"
              component={RouterLink}
              to={prev ? `/decisions/${prev.id}` : '#'}
              disabled={!prev}
              startIcon={<IconChevronLeft size={16} />}
            >
              {prev ? prev.id : 'First'}
            </Button>
            <Button
              size="small"
              variant="outlined"
              component={RouterLink}
              to={next ? `/decisions/${next.id}` : '#'}
              disabled={!next}
              endIcon={<IconChevronRight size={16} />}
            >
              {next ? next.id : 'Last'}
            </Button>
          </Stack>
        }
      />

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '12px', mb: 2 }}>
            <Typography variant="h4" sx={{ mb: 1.5 }}>
              Decision facts (from the frozen table)
            </Typography>
            <DefinitionList
              items={[
                { term: 'Classification', value: `${CLASS_LABELS[d.cls]} · ${LINE_ITEM_GROUP_LABELS[d.lineItem.group]}` },
                { term: 'Line item (verbatim)', value: d.lineItem.raw },
                { term: 'Approved', value: d.approved.raw || '—' },
                {
                  term: 'Execution start (t0)',
                  value: d.executedStart.raw
                    ? `${formatMonthPrecision(d.executedStart.date, d.executedStart.monthPrecision)} — ${d.executedStart.raw}`
                    : '—'
                },
                { term: 'Execution end', value: d.executedEnd.raw || 'not stated' },
                {
                  term: 'Amount',
                  value: (
                    <>
                      <Typography component="span" variant="h4">
                        {d.amount.usd !== null ? formatUsd(d.amount.usd) : d.amount.raw}
                      </Typography>
                      <Typography variant="caption" sx={{ display: 'block' }}>
                        {AMOUNT_KIND_LABELS[d.amount.kind]}
                        {d.amount.tokenAmount ? ` · tokens: ${d.amount.tokenAmount}` : ''}
                      </Typography>
                    </>
                  )
                },
                {
                  term: 'Reported spending for this decision',
                  value: (
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
                      Not available per decision. Realised spending exists only as annual totals in the DAO profile.
                    </Typography>
                  )
                },
                {
                  term: 'Materiality',
                  value: `${d.materiality.ratio === null ? d.materiality.raw : `${formatRatio(d.materiality.ratio, 3)} of ${formatUsd(d.denominator.usd)} (${d.denominator.year} denominator)`}`
                },
                { term: 'Selection rule', value: d.selection.rule }
              ]}
            />
          </Box>

          <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '12px', mb: 2 }}>
            <Typography variant="h4" sx={{ mb: 1.5 }}>
              What the DAO stated
            </Typography>
            <Typography variant="h6" sx={{ color: 'text.secondary', fontWeight: 400 }}>
              Stated goal (quoted by the research from the proposal)
            </Typography>
            <Typography variant="body1" sx={{ mb: 1.5, whiteSpace: 'pre-wrap' }}>
              {d.statedGoal}
            </Typography>
            <Typography variant="h6" sx={{ color: 'text.secondary', fontWeight: 400 }}>
              Expected metric named by the DAO
            </Typography>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
              {d.expectedMetric}
            </Typography>
            <Divider sx={{ my: 2 }} />
            <Typography variant="h4" sx={{ mb: 1 }}>
              CP0x classification (frozen goal map)
            </Typography>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1, flexWrap: 'wrap', rowGap: 0.5 }}>
              <GoalChip category={d.goal.category} measurable={d.goal.measurable} />
              <Typography variant="body2">{GOAL_CATEGORY_LABELS[d.goal.category]}</Typography>
              {d.goal.metrics.map((m) => (
                <Chip key={m} size="small" variant="outlined" label={m} sx={{ borderColor: 'divider' }} />
              ))}
            </Stack>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Mapper&apos;s justification: {d.goal.justification}
            </Typography>
            {d.primaryMetric && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Primary outcome metric under the pre-registered map: <strong>{METRIC_LABELS[d.primaryMetric]}</strong>.
              </Typography>
            )}
          </Box>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '12px', mb: 2 }}>
            <Typography variant="h4" sx={{ mb: 1 }}>
              Original sources
            </Typography>
            <SourceList sources={d.sources} />
          </Box>
          {d.reviewerNotes.length > 0 && (
            <Box sx={{ mb: 2 }}>
              <InfoNote title="Reviewer and change-log notes" tone="caution">
                <Stack spacing={1}>
                  {d.reviewerNotes.map((n, i) => (
                    <Typography key={i} variant="body2" component="div">
                      <Typography component="span" variant="caption" sx={{ fontWeight: 500 }}>
                        {n.citation}:{' '}
                      </Typography>
                      {n.text}
                    </Typography>
                  ))}
                </Stack>
              </InfoNote>
            </Box>
          )}
          <InfoNote title="Data limitations for this row">
            {limitations.length === 0 ? (
              'No row-specific flags. General limitations of the study apply (see Methodology).'
            ) : (
              <Box component="ul" sx={{ m: 0, pl: 2 }}>
                {limitations.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </Box>
            )}
          </InfoNote>
        </Grid>
      </Grid>

      <Box sx={{ mt: 2, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '12px' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { md: 'baseline' }, mb: 1 }}>
          <Typography variant="h4">Observed outcomes after execution</Typography>
          <Typography variant="caption">
            Window start t0 = {d.t0 ?? 'not defined'} · cutoff {dataset.version.outcomesCutoff} · natural-log change, percent = e^x − 1
          </Typography>
        </Stack>
        {d.primaryMetric ? (
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
            The goal maps to <strong>{METRIC_LABELS[d.primaryMetric]}</strong>. {METRIC_DEFINITIONS[d.primaryMetric]} Other mapped metrics
            are reported descriptively. An observed change is not attributed to the decision.
          </Typography>
        ) : (
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
            {d.goal.category === 'not_named'
              ? 'No goal is stated, so no outcome metric is evaluated. '
              : 'The stated goal has no metric in public data, so no outcome is evaluated. '}
            Token vs ETH is reported descriptively for every decision and does not serve as an outcome here.
          </Typography>
        )}
        <TableContainer>
          <Table size="small" aria-label="Outcomes by metric and horizon">
            <TableHead>
              <TableRow>
                <TableCell>Metric</TableCell>
                {HORIZONS.map((h) => (
                  <TableCell key={h} align="right">
                    {HORIZON_LABELS[h]}
                  </TableCell>
                ))}
                <TableCell>Status at 12 months</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {OUTCOME_METRICS.filter((m) => d.reportedMetrics.includes(m)).map((m) => (
                <TableRow key={m} sx={{ bgcolor: m === d.primaryMetric ? 'action.hover' : undefined }}>
                  <TableCell>
                    <Tooltip title={METRIC_DEFINITIONS[m]}>
                      <span>
                        {METRIC_LABELS[m]}
                        {m === d.primaryMetric ? ' (primary)' : ''}
                      </span>
                    </Tooltip>
                  </TableCell>
                  {HORIZONS.map((h) => (
                    <TableCell key={h} align="right">
                      <OutcomeValue outcome={d.outcomes[m][h]} emphasis={m === d.primaryMetric && h === 12} />
                    </TableCell>
                  ))}
                  <TableCell>
                    <OutcomeStatusChip outcome={d.outcomes[m][12]} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        {d.fixedCoverage && (
          <Box sx={{ mt: 2 }}>
            <InfoNote title="Alternative reading: fixed category coverage (12 months)">
              Frozen category definition: {formatPct(Math.exp(d.fixedCoverage.base12m) - 1)} (log {formatLog(d.fixedCoverage.base12m)}).
              Category limited to products that already had fees 90 days before t0: {formatPct(Math.exp(d.fixedCoverage.fixedcov12m) - 1)}{' '}
              (log {formatLog(d.fixedCoverage.fixedcov12m)}). The fixed-coverage reading removes adapters DefiLlama added without history
              but also genuine new competitors; it is a robustness check, not a replacement (change D7).
            </InfoNote>
          </Box>
        )}
        <Typography variant="caption" sx={{ display: 'block', mt: 1.5 }}>
          Only aggregate start-to-end changes are published; no trajectory is drawn. Windows ending after the cutoff are reported as not yet
          observable and are never shortened or annualised.
        </Typography>
      </Box>

      <Box sx={{ mt: 2 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { md: 'baseline' }, mb: 1 }}>
          <Typography variant="h4">Accountability scorecard</Typography>
          <Link component={RouterLink} to="/accountability" underline="hover" variant="caption">
            How the scorecard is built
          </Link>
        </Stack>
        <ScorecardView scorecard={d.scorecard} />
        <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
          Facts come from the frozen tables; text heuristics are automated reads of the quoted proposal text and are shown with the matched
          snippet so they can be checked. No single score is computed, and nothing here measures whether the decision worked.
        </Typography>
      </Box>
    </Box>
  );
}
