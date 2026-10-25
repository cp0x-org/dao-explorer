import raw from 'data/generated/dataset.json';
import { Dao, DaoId, Dataset, FinancialPeriod, GovernanceDecision } from './types';

/** The only entry point to the generated dataset. UI code never reads research CSV fields. */
export const dataset = raw as unknown as Dataset;

export const decisions: GovernanceDecision[] = dataset.decisions;
export const daos: Dao[] = dataset.daos;
export const financialPeriods: FinancialPeriod[] = dataset.financialPeriods;

const byId = new Map(decisions.map((d) => [d.id, d]));
const byDao = new Map<DaoId, GovernanceDecision[]>();
decisions.forEach((d) => {
  const list = byDao.get(d.dao) ?? [];
  list.push(d);
  byDao.set(d.dao, list);
});
const daoById = new Map(daos.map((d) => [d.id, d]));

export function getDecision(id: string): GovernanceDecision | undefined {
  return byId.get(id.toUpperCase());
}

export function getDecisionsForDao(dao: DaoId): GovernanceDecision[] {
  return byDao.get(dao) ?? [];
}

export function getDao(id: string): Dao | undefined {
  return daoById.get(id.toLowerCase() as DaoId);
}

export function getFinancialPeriods(dao: DaoId): FinancialPeriod[] {
  return financialPeriods.filter((f) => f.dao === dao).sort((a, b) => a.year - b.year);
}

export const YEARS = Array.from(new Set(financialPeriods.map((f) => f.year))).sort();
export const DECISION_YEARS = Array.from(new Set(decisions.map((d) => d.year))).sort();
