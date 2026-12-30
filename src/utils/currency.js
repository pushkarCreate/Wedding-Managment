import { CURRENCY_OPTIONS } from '../constants/defaults';

export function getCurrencyMeta(currencyCode = 'INR') {
  return (
    CURRENCY_OPTIONS.find((item) => item.code === currencyCode) ||
    CURRENCY_OPTIONS[0]
  );
}

/**
 * Formats an amount in Indian Rupee numbering (e.g., ₹1,00,000) or selected currency.
 */
export function formatCurrency(value, currencyCode = 'INR', options = {}) {
  const num = Number(value);
  const safeNum = Number.isFinite(num) ? num : 0;
  const meta = getCurrencyMeta(currencyCode);
  const { showDecimals = false, compact = false } = options;

  if (compact && Math.abs(safeNum) >= 1000) {
    const abs = Math.abs(safeNum);
    const sign = safeNum < 0 ? '-' : '';
    if (currencyCode === 'INR') {
      if (abs >= 10000000) {
        return `${sign}${meta.symbol}${(abs / 10000000).toFixed(2).replace(/\.00$/, '')}Cr`;
      }
      if (abs >= 100000) {
        return `${sign}${meta.symbol}${(abs / 100000).toFixed(2).replace(/\.00$/, '')}L`;
      }
      if (abs >= 1000) {
        return `${sign}${meta.symbol}${(abs / 1000).toFixed(1).replace(/\.0$/, '')}k`;
      }
    } else {
      if (abs >= 1000000) {
        return `${sign}${meta.symbol}${(abs / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
      }
      return `${sign}${meta.symbol}${(abs / 1000).toFixed(1).replace(/\.0$/, '')}k`;
    }
  }

  const formatted = new Intl.NumberFormat(meta.locale, {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(Math.abs(safeNum));

  return `${safeNum < 0 ? '-' : ''}${meta.symbol}${formatted}`;
}

/**
 * Safely parses numeric input from form strings (strips commas, currency symbols, spaces).
 */
export function parseAmount(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value !== 'string') return 0;
  const cleaned = value.replace(/[^0-9.-]/g, '');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}
