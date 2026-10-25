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

import PageHeader from 'components/dao/PageHeader';
import DefinitionList from 'components/dao/DefinitionList';
import InfoNote from 'components/dao/InfoNote';
import { dataset } from 'domain/data';
import { METRIC_DEFINITIONS, METRIC_LABELS, OUTCOME_STATUS_HELP } from 'domain/labels';
import { OUTCOME_METRICS } from 'domain/types';

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Box sx={{ mb: 3 }}>
    <Typography variant="h3" sx={{ mb: 1 }}>
      {title}
    </Typography>
    {children}
  </Box>
);

export default function MethodologyPage() {
  const v = dataset.version;
  const repo = `${v.repository}/tree/main/${v.studyPath}`;
  const raw = `${v.repository.replace('github.com', 'raw.githubusercontent.com')}/main/${v.studyPath}`;
  const files = [
    { label: 'Decision tables (lido, aave, sky, uniswap)', url: `${repo}/data/decisions` },
    { label: 'Goal map', url: `${raw}/data/decisions/goal_map.csv` },
    { label: 'Outcomes joined to every decision', url: `${raw}/data/data_outcomes.csv` },
    { label: 'Spending scale 2022–2025', url: `${raw}/data/data_scale.csv` },
    { label: 'Usage decisions, frozen vs fixed coverage', url: `${raw}/data/data_usage_decisions.csv` },
    { label: 'Pattern rule under 20 readings', url: `${raw}/data/data_pattern_sensitivity.csv` },
    { label: 'Frozen method (METHOD_R6.md)', url: `${repo}/method/METHOD_R6.md` },
    { label: 'Final report (REPORT_R6.md)', url: `${repo}/method/REPORT_R6.md` },
    { label: 'Independent review (REVIEW_R6.md)', url: `${repo}/method/REVIEW_R6.md` },
    { label: 'Change log D1–D8 (CHANGES_R6.md)', url: `${repo}/method/CHANGES_R6.md` },
    { label: 'Case-card inputs (denominators, mapping tables, rejected decisions)', url: `${repo}/data/decisions` },
    { label: 'Join and sensitivity scripts', url: `${repo}/code` }
  ];
  const related = [
    {
      label: 'Can treasury outflows measure DAO spending? (study 5)',
      url: 'https://cp0x.com/blog/can-treasury-outflows-measure-dao-spending-a-pre-registered-validation'
    },
    {
      label: 'Do token buybacks move prices? (study 1)',
      url: 'https://cp0x.com/blog/do-token-buybacks-move-prices-an-event-study-of-43-defi-decisions'
    },
    {
      label: 'What drives DeFi token returns against ETH? (study 3)',
      url: 'https://cp0x.com/blog/what-drives-defi-token-returns-against-eth-annual-trajectories-of-110-protocols'
    },
    {
      label: 'What does the market pay for in DeFi tokens? (study 4)',
      url: 'https://cp0x.com/blog/what-does-the-market-pay-for-in-defi-tokens-category-growth-market-share-monetisation-and-valuation'
    },
    { label: 'What can a DAO do for its token value? (synthesis)', url: 'https://cp0x.com/blog/what-can-a-dao-do-for-its-token-value' }
  ];
  const limitations = [
    'Four cases, the most transparent DAOs, not a random sample. Rows are unevenly distributed: Sky has 45 of 112, 26 of them Smart Burn Engine parameter changes.',
    'Spending reports are prepared by different parties under different methodologies; for some years only budgets or partial periods exist. Lido 2023 spending cannot be determined.',
    'Materiality denominators for Lido 2024 and Uniswap 2023 decisions are approved budgets, not actuals (Uniswap’s proxy is 3.6 times the actual).',
    'Amounts stated only in tokens were not converted to USD, so some decisions may have missed the threshold; token-only decisions were included provisionally when a reported aggregate cost passed it.',
    'Goal-to-metric mapping is a judgement in several cases; share of category TVL could not be computed.',
    'Category fee share is sensitive to when DefiLlama started tracking competitors; the fixed-coverage reading flips two signs.',
    'Several rows share one programme or one vote (Merit rounds, URGP waves, same-day Uniswap decisions); per-decision counts treat them as independent.',
    'The pattern rule’s “type” and counting unit were not fixed before the join, so the rule was checked under all 20 readings after the results were known.',
    'Outcomes of these protocols were known to the authors in advance; the main protection is the freeze of the tables and goal map before the join.',
    'Token vs ETH for Sky before 2024-09-24 is unavailable (no SKY price series); decisions executed after 2025-10-05 minus the horizon are not yet observable.'
  ];

  return (
    <Box>
      <PageHeader
        title="Methodology, sources and limitations"
        description="Everything in this application derives from one published, frozen study. This page records what was measured, how, when, and what it cannot tell you."
      />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '12px', height: '100%' }}>
            <Typography variant="h4" sx={{ mb: 1.5 }}>
              Dataset version
            </Typography>
            <DefinitionList
              items={[
                { term: 'Study', value: `${v.study} (${v.studyShortName}, version ${v.version}, published ${v.publishedAt})` },
                {
                  term: 'Repository',
                  value: (
                    <Link href={repo} target="_blank" rel="noopener noreferrer" underline="hover">
                      {v.repository.replace('https://', '')}/{v.studyPath}
                    </Link>
                  )
                },
                { term: 'Commit used', value: v.commit },
                { term: 'Method frozen', value: `${v.methodFrozenAt} · sha256 ${v.methodSha256.slice(0, 16)}…` },
                { term: 'Decision tables and goal map frozen', value: v.tablesFrozenAt },
                { term: 'Outcome data cutoff', value: v.outcomesCutoff },
                { term: 'Application dataset generated', value: v.generatedAt },
                { term: 'Licence', value: `Data and text ${v.dataLicense}; code ${v.codeLicense}` }
              ]}
            />
            <Typography variant="caption" sx={{ display: 'block', mt: 1.5 }}>
              {v.attribution}. DefiLlama-derived values as published by DefiLlama; token prices derived from CoinGecko data.
            </Typography>
          </Box>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: '12px', height: '100%' }}>
            <Typography variant="h4" sx={{ mb: 1 }}>
              Validation of this build
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
              The data pipeline verifies file hashes against the study manifest, validates every column, enforces complete joins and
              reconciles the generated dataset against the published figures before the application can build.
            </Typography>
            <DefinitionList
              columns={{ xs: 1, md: 1 }}
              items={[
                {
                  term: 'Reconciliation checks',
                  value: `${dataset.validation.reconciliation.filter((r) => r.ok).length} of ${dataset.validation.reconciliation.length} passed`
                },
                { term: 'Hard errors', value: String(dataset.validation.errors.length) },
                {
                  term: 'Warnings',
                  value: `${dataset.validation.warnings.length} (rows without USD figures; three frozen files hashed by CP0x with CRLF line endings)`
                }
              ]}
            />
          </Box>
        </Grid>
      </Grid>

      <Section title="How decisions were selected (METHOD_R6)">
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Decisions executed between 2023-01-01 and 2025-12-31, from forums, Snapshot, on-chain votes and reports. The materiality
          denominator is level 1 + level 2 spending of the previous calendar year (or the approved budget of the current year, flagged,
          where no full year exists). A row enters if it is: a class A spending or budget decision of at least 10% of the denominator; a
          change of a class A line item of more than 25% year on year and at least 5% of the denominator; an incentive decision of at least
          10%; or any class B decision (no threshold, because it changes policy rather than a budget). Class C treasury management is
          described in the case cards and not evaluated. The tables were compiled without access to the outcome series and frozen with a
          hash before outcomes were joined.
        </Typography>
      </Section>

      <Section title="Classes, goals and metrics">
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <InfoNote title="Classes">
              Class A: investment in the protocol (contributors and core team, development, grants, security, incentives to users and
              integrations, governance, marketing and growth, legal and operations, other). Class B: return of capital and value
              distribution (buybacks, burns, holder payouts, fee switch). Class C: treasury management, not evaluated.
            </InfoNote>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <InfoNote title="Goal to metric map (frozen, change D4)">
              Usage and market growth → change in the protocol&apos;s share of category fees. Monetisation → change in take rate. Capital
              attraction → change in TVL. Token price → token return against ETH. Goals with no metric in public data, and decisions with no
              stated goal, are described without an outcome.
            </InfoNote>
          </Grid>
        </Grid>
        <TableContainer sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px', mt: 2 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Metric</TableCell>
                <TableCell>Definition</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {OUTCOME_METRICS.map((m) => (
                <TableRow key={m}>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{METRIC_LABELS[m]}</TableCell>
                  <TableCell>{METRIC_DEFINITIONS[m]}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Section>

      <Section title="Windows, units and statuses">
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>
          Window start t0 is the first date expression in the execution-start field (year-month → first day of the month). Horizons are 6,
          12 (main) and 24 months after t0. A window counts only if it ended by the cutoff {v.outcomesCutoff}; unfinished windows are not
          shortened or annualised. The unit is the natural-log change ln(end / start); percent shown here is e^x − 1. The sign rule has no
          dead zone.
        </Typography>
        <DefinitionList
          items={(Object.keys(OUTCOME_STATUS_HELP) as (keyof typeof OUTCOME_STATUS_HELP)[]).map((k) => ({
            term: k.replace(/_/g, ' '),
            value: OUTCOME_STATUS_HELP[k]
          }))}
        />
      </Section>

      <Section title="Pattern rule">
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          A candidate pattern requires decisions of one type with the same stated goal in at least three DAOs, with at least two thirds of
          the observed cases (and at least three) sharing the 12-month sign. The rule was checked under 20 readings (type as line item or as
          the whole class A; counting per decision or per DAO; frozen or fixed-coverage category). It was met in 2 readings with opposite
          signs, so the study reports no robust pattern. Candidates are observations for hypotheses, not findings.
        </Typography>
      </Section>

      <Section title="Known limitations">
        <Box component="ul" sx={{ m: 0, pl: 2.5, color: 'text.secondary' }}>
          {limitations.map((l, i) => (
            <Typography key={i} component="li" variant="body2" sx={{ mb: 0.5 }}>
              {l}
            </Typography>
          ))}
        </Box>
      </Section>

      <Section title="What this application adds, and what it does not">
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          The pipeline normalises free-text fields (dates, amounts, line-item groups, source links) and derives counts; it never changes a
          classification, imputes a value or converts tokens to USD. The accountability scorecard combines facts from the frozen tables with
          clearly labelled text heuristics. Reviewer notes are quoted from the independent review with citations. Nothing here estimates
          causal impact; observed changes after a decision are reported as observed changes.
        </Typography>
      </Section>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Research files">
            <Stack spacing={0.5}>
              {files.map((f) => (
                <Link key={f.url + f.label} href={f.url} target="_blank" rel="noopener noreferrer" underline="hover" variant="body2">
                  {f.label}
                </Link>
              ))}
              <Link
                href={v.articleUrl}
                target="_blank"
                rel="noopener noreferrer"
                underline="hover"
                variant="body2"
                sx={{ fontWeight: 500 }}
              >
                Published article (cp0x.com)
              </Link>
            </Stack>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Related CP0x studies (context only)">
            <Stack spacing={0.5}>
              {related.map((f) => (
                <Link key={f.url} href={f.url} target="_blank" rel="noopener noreferrer" underline="hover" variant="body2">
                  {f.label}
                </Link>
              ))}
            </Stack>
            <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
              Study 5 showed treasury outflows do not recover reported spending, which is why only reported spending is used here. Studies
              1–2 cover token price effects of value-distribution decisions, which are not re-evaluated.
            </Typography>
          </Section>
        </Grid>
      </Grid>
    </Box>
  );
}
