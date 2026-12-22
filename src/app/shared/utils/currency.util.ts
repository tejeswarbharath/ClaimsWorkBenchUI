export function formatCurrencyAmount(amount: number, currencyCode?: string | null): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (currencyCode && /^[A-Z]{3}$/.test(currencyCode)) {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currencyCode,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(safeAmount);
    } catch {
      return `${currencyCode} ${formatDecimal(safeAmount)}`;
    }
  }
  return formatDecimal(safeAmount);
}

export function formatDecimal(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function computeRatioPercent(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return 0;
  }
  const pct = (numerator / denominator) * 100;
  return Math.max(0, Math.min(100, Math.round(pct * 10) / 10));
}
