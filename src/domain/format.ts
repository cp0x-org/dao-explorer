const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

/** Full USD amount, e.g. $20,500,000. */
export function formatUsd(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return usd0.format(value);
}

/** Compact USD, e.g. $20.5M, $850k. */
export function formatUsdCompact(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const sign = value < 0 ? '−' : '';
  const abs = Math.abs(value);
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(abs >= 1e8 ? 0 : 1)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(0)}k`;
  return `${sign}$${abs.toFixed(0)}`;
}

/** Values given in USD millions in data_scale.csv. */
export function formatUsdMillions(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `$${value.toFixed(digits)}M`;
}

export function formatRatio(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return value.toFixed(digits);
}

export function formatLog(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const s = value.toFixed(4);
  return value > 0 ? `+${s}` : s.replace('-', '−');
}

export function formatPct(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const s = `${(Math.abs(value) * 100).toFixed(digits)}%`;
  if (value > 0) return `+${s}`;
  if (value < 0) return `−${s}`;
  return s;
}

export function formatShare(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return iso;
}

export function formatMonthPrecision(iso: string | null, monthPrecision?: boolean): string {
  if (!iso) return '—';
  return monthPrecision ? `${iso.slice(0, 7)} (month)` : iso;
}

export function formatInt(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}
