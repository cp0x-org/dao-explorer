// Domain model of the DAO Accountability Explorer.
// Every field is produced by scripts/pipeline from the vendored CP0x Research 6 files.
// See docs/DATA_MODEL.md for definitions and provenance.

export type DaoId = 'lido' | 'aave' | 'sky' | 'uniswap';

export const DAO_IDS: DaoId[] = ['lido', 'aave', 'sky', 'uniswap'];

export type DecisionClass = 'A' | 'B';

export type RowKind = 'decision' | 'line_item_change';

export type GoalCategory = 'usage_market' | 'monetization' | 'capital' | 'token_price' | 'no_metric_in_data' | 'not_named';

export const MEASURABLE_GOAL_CATEGORIES: GoalCategory[] = ['usage_market', 'monetization', 'capital', 'token_price'];

export type OutcomeMetric = 'category_fee_share' | 'take_rate' | 'tvl' | 'token_vs_eth' | 'fees' | 'revenue';

export const OUTCOME_METRICS: OutcomeMetric[] = ['category_fee_share', 'fees', 'take_rate', 'revenue', 'tvl', 'token_vs_eth'];

export type Horizon = 6 | 12 | 24;

export const HORIZONS: Horizon[] = [6, 12, 24];

export type LineItemGroup =
  | 'contributors'
  | 'development'
  | 'service_providers'
  | 'grants'
  | 'security'
  | 'incentives'
  | 'governance'
  | 'marketing_growth'
  | 'legal_ops'
  | 'foundation_funding'
  | 'other'
  | 'buyback'
  | 'staker_distribution'
  | 'burn'
  | 'fee_switch'
  | 'fee_split'
  | 'in_kind_benefit';

export type AmountKind = 'stated_usd' | 'line_item_delta_usd' | 'not_stated' | 'not_applicable' | 'described';

export interface DateField {
  /** ISO date (YYYY-MM-DD) when a date expression could be parsed, otherwise null. */
  date: string | null;
  /** Verbatim text from the research table. */
  raw: string;
  /** True when the parsed date came from a year-month expression (first day of month assumed, change D5). */
  monthPrecision?: boolean;
}

export interface Amount {
  kind: AmountKind;
  /** USD as stated in the source (decision) or signed year-on-year delta (line item). Null unless kind is a USD kind. */
  usd: number | null;
  raw: string;
  tokenAmount: string | null;
}

export interface SelectionInfo {
  rule: string;
  flags: {
    provisional: boolean;
    circularDenominator: boolean;
    ufInternal: boolean;
    flagged: boolean;
  };
}

export interface SourceRef {
  url: string | null;
  label: string;
}

export type ObservedOutcome =
  | { status: 'observed'; logChange: number; pctChange: number }
  | { status: 'not_yet_observable' }
  | { status: 'no_data' }
  | { status: 'not_measured' };

export type OutcomeTable = Record<OutcomeMetric, Record<Horizon, ObservedOutcome>>;

export interface FixedCoverageReading {
  typeLineItem: string;
  base12m: number;
  fixedcov12m: number;
}

export interface ReviewerNote {
  /** Short citation, e.g. "REVIEW_R6 §2". */
  citation: string;
  text: string;
}

export type ScorecardBasis = 'fact' | 'heuristic';

export interface ScorecardItem {
  id: string;
  label: string;
  met: boolean;
  basis: ScorecardBasis;
  rule: string;
  /** Matched text or value that supports the verdict. */
  evidence: string | null;
}

export interface ScorecardDimension {
  id: 'objectiveClarity' | 'metricSpecificity' | 'outcomeObservability' | 'evidenceCompleteness';
  label: string;
  items: ScorecardItem[];
}

export interface AccountabilityScorecard {
  dimensions: ScorecardDimension[];
}

export interface GovernanceDecision {
  id: string;
  dao: DaoId;
  title: string;
  rowKind: RowKind;
  cls: DecisionClass;
  year: number;
  lineItem: { raw: string; group: LineItemGroup };
  approved: DateField;
  executedStart: DateField;
  executedEnd: DateField;
  amount: Amount;
  materiality: { ratio: number | null; raw: string };
  denominator: { year: number; usd: number };
  selection: SelectionInfo;
  statedGoal: string;
  expectedMetric: string;
  goal: {
    category: GoalCategory;
    metrics: string[];
    justification: string;
    measurable: boolean;
    stated: boolean;
  };
  sources: SourceRef[];
  t0: string | null;
  primaryMetric: OutcomeMetric | null;
  primary12mSign: '+' | '-' | 'not_yet_observable' | null;
  outcomes: OutcomeTable;
  /** Metrics that the research reported for this decision (primary + mapped + token_vs_eth). */
  reportedMetrics: OutcomeMetric[];
  fixedCoverage: FixedCoverageReading | null;
  relatedIds: string[];
  reviewerNotes: ReviewerNote[];
  scorecard: AccountabilityScorecard;
}

export interface FinancialPeriod {
  dao: DaoId;
  year: number;
  spendUsdM: number | null;
  feesUsdM: number | null;
  revenueUsdM: number | null;
  liquidTreasuryEndUsdM: number | null;
  spendToRevenue: number | null;
  spendToFees: number | null;
  runwayYears: number | null;
  notes: ReviewerNote[];
}

export interface PatternReading {
  type: string;
  counting: 'decision' | 'dao';
  measure: 'base_12m' | 'fixedcov_12m';
  daos: number;
  n: number;
  negative: number;
  positive: number;
  meetsRule: boolean;
}

export interface DaoCounts {
  rows: number;
  decisions: number;
  lineItems: number;
  classA: number;
  classB: number;
  spendingDecisions: number;
  spendingWithStatedGoal: number;
  spendingMeasurable: number;
  measurable: number;
  observed12m: number;
}

export interface Dao {
  id: DaoId;
  name: string;
  token: string;
  category: string;
  governanceModel: string;
  allocationSummary: string;
  links: { label: string; url: string }[];
  counts: DaoCounts;
}

export interface DatasetVersion {
  study: string;
  studyShortName: string;
  version: string;
  publishedAt: string;
  repository: string;
  studyPath: string;
  commit: string;
  methodFrozenAt: string;
  methodSha256: string;
  tablesFrozenAt: string;
  outcomesCutoff: string;
  generatedAt: string;
  dataLicense: string;
  codeLicense: string;
  attribution: string;
  articleUrl: string;
}

export interface ValidationSummary {
  errors: string[];
  warnings: string[];
  reconciliation: { check: string; expected: number | string; actual: number | string; ok: boolean }[];
}

export interface Dataset {
  version: DatasetVersion;
  daos: Dao[];
  decisions: GovernanceDecision[];
  financialPeriods: FinancialPeriod[];
  patternReadings: PatternReading[];
  validation: ValidationSummary;
}
