import { DecisionClass, LineItemGroup } from './types';

/**
 * Normalisation of the free-text `line_item` column into a fixed set of groups.
 * Rules are applied in order on the lower-cased text; the raw text is always kept next to the group.
 * The class A groups follow METHOD_R6 «Три класса распределения ресурсов»; class B groups follow the
 * value-distribution types named there (buybacks, burns, holder payouts, fee switch) plus the two in-kind cases.
 */
const CLASS_A_RULES: [RegExp, LineItemGroup][] = [
  [/^(uf funding|foundation funding)/, 'foundation_funding'],
  [/^incentives/, 'incentives'],
  [/^contributors/, 'contributors'],
  [/^development/, 'development'],
  [/^service providers/, 'service_providers'],
  [/^grants/, 'grants'],
  [/^security/, 'security'],
  [/^governance/, 'governance'],
  [/^marketing/, 'marketing_growth'],
  [/^legal/, 'legal_ops'],
  [/^other/, 'other']
];

const CLASS_B_RULES: [RegExp, LineItemGroup][] = [
  [/fee switch/, 'fee_switch'],
  [/fee split/, 'fee_split'],
  [/gho borrow discount|removal of in-kind/, 'in_kind_benefit'],
  [/^burn|^value distribution - burn/, 'burn'],
  [/^distribution to stakers|^distribution of agent tokens/, 'staker_distribution'],
  [/^buyback|^value distribution - buyback/, 'buyback']
];

export function classifyLineItem(raw: string, cls: DecisionClass): LineItemGroup {
  const text = raw.trim().toLowerCase();
  const rules = cls === 'A' ? CLASS_A_RULES : CLASS_B_RULES;
  for (const [re, group] of rules) {
    if (re.test(text)) return group;
  }
  throw new Error(`Unclassified line item (${cls}): ${raw}`);
}

export const LINE_ITEM_GROUP_LABELS: Record<LineItemGroup, string> = {
  contributors: 'Contributors / core team',
  development: 'Development',
  service_providers: 'Service providers (unallocated)',
  grants: 'Grants / ecosystem funding',
  security: 'Security',
  incentives: 'Incentives to users / integrations',
  governance: 'Governance',
  marketing_growth: 'Marketing / growth',
  legal_ops: 'Legal / operations',
  foundation_funding: 'Foundation funding (level 2 budget)',
  other: 'Other / unallocated',
  buyback: 'Buyback (incl. SBE parameters)',
  staker_distribution: 'Distribution to stakers',
  burn: 'Burn',
  fee_switch: 'Fee switch',
  fee_split: 'Fee split (operators vs treasury)',
  in_kind_benefit: 'In-kind staker benefit'
};

export const CLASS_A_GROUPS: LineItemGroup[] = [
  'contributors',
  'development',
  'service_providers',
  'grants',
  'security',
  'incentives',
  'governance',
  'marketing_growth',
  'legal_ops',
  'foundation_funding',
  'other'
];

export const CLASS_B_GROUPS: LineItemGroup[] = ['buyback', 'staker_distribution', 'burn', 'fee_switch', 'fee_split', 'in_kind_benefit'];

/** Mapping between this app's groups and the `type_line_item` labels used by the research sensitivity script. */
export const RESEARCH_TYPE_LABELS: Partial<Record<LineItemGroup, string>> = {
  incentives: 'incentives',
  marketing_growth: 'marketing/growth',
  foundation_funding: 'foundation budget',
  other: 'other'
};
