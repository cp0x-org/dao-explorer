import { Amount, DateField, RowKind, SelectionInfo, SourceRef } from '../../src/domain/types';

const DATE_RE = /\d{4}-\d{2}(-\d{2})?/;

/**
 * First date expression in the text: YYYY-MM-DD, or YYYY-MM (then the first day of the month).
 * This mirrors `parse_date` in join_outcomes.py (CHANGES_R6 D5) so that t0 is reproduced exactly.
 */
export function parseDateField(raw: string): DateField {
  const m = DATE_RE.exec(raw ?? '');
  if (!m) return { date: null, raw };
  if (m[1]) return { date: m[0], raw };
  return { date: `${m[0]}-01`, raw, monthPrecision: true };
}

export function rowKindFromId(id: string): RowKind {
  return /-LI\d+$/.test(id) ? 'line_item_change' : 'decision';
}

export function yearFromId(id: string): number {
  const m = /-(20\d\d)-/.exec(id);
  if (!m) throw new Error(`No year in id ${id}`);
  return Number(m[1]);
}

const NUMERIC_RE = /^-?\d+(\.\d+)?$/;

export function parseAmount(amountUsd: string, tokenAmount: string, rowKind: RowKind): Amount {
  const raw = amountUsd.trim();
  const token = tokenAmount.trim() === '' ? null : tokenAmount.trim();
  if (NUMERIC_RE.test(raw)) {
    return {
      kind: rowKind === 'line_item_change' ? 'line_item_delta_usd' : 'stated_usd',
      usd: Number(raw),
      raw,
      tokenAmount: token
    };
  }
  if (/not stated/i.test(raw)) return { kind: 'not_stated', usd: null, raw, tokenAmount: token };
  if (/^n\/a/i.test(raw)) return { kind: 'not_applicable', usd: null, raw, tokenAmount: token };
  return { kind: 'described', usd: null, raw, tokenAmount: token };
}

export function parseMateriality(raw: string): { ratio: number | null; raw: string } {
  const t = raw.trim();
  return { ratio: NUMERIC_RE.test(t) ? Number(t) : null, raw: t };
}

export function parseSelection(rule: string): SelectionInfo {
  return {
    rule,
    flags: {
      provisional: /provisional/i.test(rule),
      circularDenominator: /circular/i.test(rule),
      ufInternal: /uf-internal/i.test(rule),
      flagged: /flag/i.test(rule)
    }
  };
}

const URL_RE = /https?:\/\/[^\s]+/g;

function cleanUrl(url: string): string {
  return url.replace(/[),;.]+$/, '');
}

function labelFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    const path = u.pathname.split('/').filter(Boolean).slice(0, 2).join('/');
    return path ? `${host}/${path}` : host;
  } catch {
    return url;
  }
}

/** Splits the `sources` column (" ; " separated) into link references and textual references. */
export function parseSources(raw: string): SourceRef[] {
  const chunks = raw
    .split(/\s;\s/)
    .map((c) => c.trim())
    .filter(Boolean);
  const refs: SourceRef[] = [];
  for (const chunk of chunks) {
    const urls = (chunk.match(URL_RE) ?? []).map(cleanUrl);
    if (urls.length === 0) {
      refs.push({ url: null, label: chunk });
      continue;
    }
    const text = chunk.replace(URL_RE, '').replace(/\s+/g, ' ').replace(/^[\s(:,]+|[\s):,]+$/g, '').trim();
    urls.forEach((url, idx) => {
      refs.push({ url, label: idx === 0 && text ? text : labelFromUrl(url) });
    });
  }
  return refs;
}

export function splitMetrics(raw: string): string[] {
  return raw
    .split(';')
    .map((m) => m.trim())
    .filter((m) => m && m !== 'nan');
}

export function parseOptionalNumber(raw: string): number | null {
  const t = raw.trim();
  if (t === '') return null;
  const n = Number(t);
  if (Number.isNaN(n)) throw new Error(`Not a number: ${raw}`);
  return n;
}
