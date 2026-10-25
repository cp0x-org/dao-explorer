import { z } from 'zod';

/** Raw decision table row, exactly as frozen by CP0x (all columns are text). */
export const decisionRowSchema = z.object({
  id: z.string().regex(/^(LIDO|AAVE|SKY|UNI)-20\d\d-(A|B|LI)\d+$/),
  title: z.string().min(1),
  approved: z.string(),
  executed_start: z.string(),
  executed_end: z.string(),
  amount_usd: z.string(),
  token_amount: z.string(),
  class: z.enum(['A', 'B']),
  line_item: z.string().min(1),
  denominator_year: z.string().regex(/^20\d\d$/),
  denominator_usd: z.string().regex(/^\d+$/),
  materiality: z.string(),
  selection_rule: z.string().min(1),
  stated_goal: z.string().min(1),
  expected_metric: z.string().min(1),
  sources: z.string().min(1)
});
export type DecisionRow = z.infer<typeof decisionRowSchema>;

export const goalMapRowSchema = z.object({
  protocol: z.enum(['lido', 'aave', 'sky', 'uniswap']),
  id: z.string(),
  goal_category: z.enum(['usage_market', 'monetization', 'capital', 'token_price', 'no_metric_in_data', 'not_named']),
  metrics: z.string(),
  justification: z.string()
});
export type GoalMapRow = z.infer<typeof goalMapRowSchema>;

const outcomeCell = z.string().refine((v) => v === '' || v === 'not yet observable' || !Number.isNaN(Number(v)), {
  message: 'outcome cell must be empty, "not yet observable" or numeric'
});

export const outcomeRowSchema = z.object({
  t0: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  protocol: z.enum(['lido', 'aave', 'sky', 'uniswap']),
  id: z.string(),
  title: z.string(),
  cls: z.enum(['A', 'B']),
  line_item: z.string(),
  executed_start: z.string(),
  goal_category: z.string(),
  primary_metric: z.enum(['', 'category_fee_share', 'take_rate', 'tvl', 'token_vs_eth']),
  token_vs_eth_6m: outcomeCell,
  token_vs_eth_12m: outcomeCell,
  token_vs_eth_24m: outcomeCell,
  category_fee_share_6m: outcomeCell,
  category_fee_share_12m: outcomeCell,
  category_fee_share_24m: outcomeCell,
  fees_6m: outcomeCell,
  fees_12m: outcomeCell,
  fees_24m: outcomeCell,
  primary_12m_sign: z.enum(['', '+', '-', 'not yet observable']),
  take_rate_6m: outcomeCell,
  take_rate_12m: outcomeCell,
  take_rate_24m: outcomeCell,
  revenue_6m: outcomeCell,
  revenue_12m: outcomeCell,
  revenue_24m: outcomeCell,
  tvl_6m: outcomeCell,
  tvl_12m: outcomeCell,
  tvl_24m: outcomeCell
});
export type OutcomeRow = z.infer<typeof outcomeRowSchema>;

const optionalNumber = z.string().refine((v) => v === '' || !Number.isNaN(Number(v)), { message: 'numeric or empty' });

export const scaleRowSchema = z.object({
  protocol: z.enum(['lido', 'aave', 'sky', 'uniswap']),
  year: z.string().regex(/^20\d\d$/),
  spend: optionalNumber,
  fees: optionalNumber,
  revenue: optionalNumber,
  liquid_treasury_end: optionalNumber,
  spend_to_rev: optionalNumber,
  spend_to_fees: optionalNumber,
  runway_years: optionalNumber
});

export const usageRowSchema = z.object({
  protocol: z.enum(['lido', 'aave', 'sky', 'uniswap']),
  id: z.string(),
  t0: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  type_line_item: z.string(),
  type_class: z.string(),
  base_12m: z.string().refine((v) => !Number.isNaN(Number(v))),
  fixedcov_12m: z.string().refine((v) => !Number.isNaN(Number(v)))
});

export const patternRowSchema = z.object({
  type: z.string(),
  counting: z.enum(['decision', 'dao']),
  measure: z.enum(['base_12m', 'fixedcov_12m']),
  daos: z.string().regex(/^\d+$/),
  n: z.string().regex(/^\d+$/),
  negative: z.string().regex(/^\d+$/),
  positive: z.string().regex(/^\d+$/),
  meets_rule: z.enum(['True', 'False'])
});

export function parseAll<T>(schema: z.ZodType<T>, records: Record<string, string>[], file: string): T[] {
  return records.map((rec, idx) => {
    const res = schema.safeParse(rec);
    if (!res.success) {
      const issues = res.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      throw new Error(`${file} row ${idx + 2}: ${issues}`);
    }
    return res.data;
  });
}
