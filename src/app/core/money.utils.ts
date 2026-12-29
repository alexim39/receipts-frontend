import { currencySymbol } from './constants';
import { InvoiceItem } from './models';

/** Format integer minor units using the ISO currency code (e.g. 5000000 NGN -> ₦50,000.00). */
export function formatMoney(minor: number | null | undefined, currencyCode = 'NGN'): string {
  const value = (Number(minor) || 0) / 100;
  try {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: currencyCode || 'NGN',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currencySymbol(currencyCode)}${value.toFixed(2)}`;
  }
}

/**
 * Parse a user-typed amount into integer minor units.
 * Accepts "50,000.50", "50000", "₦1,250" etc. Returns null for invalid input.
 */
export function parseAmountToMinor(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  let s = String(input).trim();
  if (!s) return null;
  // Strip currency symbols/separators/spaces
  s = s.replace(/[₦$£€₵\s,]/g, '').replace(/^KSh/i, '').replace(/^NGN/i, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ''] = s.split('.');
  const minor = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  return Number.isSafeInteger(minor) ? minor : null;
}

/** Convert integer minor units into a plain editable input string ("9500" or "9500.5"). */
export function minorToInput(minor: number | null | undefined): string {
  const v = (Number(minor) || 0) / 100;
  if (Number.isInteger(v)) return String(v);
  return v.toFixed(2).replace(/0$/, '');
}

/** Mirror of backend integer money math for live previews only (server recomputes). */
export interface ComputedTotals {
  items: InvoiceItem[];
  subTotalMinor: number;
  discountMinor: number;
  vatRate: number;
  vatAmountMinor: number;
  grandTotalMinor: number;
}

export function computeTotalsClient(
  items: { description: string; quantity: number; unitPriceMinor: number }[],
  discountMinor = 0,
  vatRate = 0
): ComputedTotals {
  const cleanItems: InvoiceItem[] = [];
  let subTotalMinor = 0;
  for (const item of items) {
    const quantity = Number(item.quantity);
    const unitPriceMinor = Number(item.unitPriceMinor);
    if (!Number.isFinite(quantity) || quantity <= 0) continue;
    if (!Number.isInteger(unitPriceMinor) || unitPriceMinor < 0) continue;
    const roundedQty = Math.round(quantity * 100) / 100;
    const totalMinor = Math.round(roundedQty * unitPriceMinor);
    subTotalMinor += totalMinor;
    cleanItems.push({ description: item.description, quantity: roundedQty, unitPriceMinor, totalMinor });
  }
  const safeDiscount = Math.min(Math.max(0, Math.round(Number(discountMinor) || 0)), subTotalMinor);
  const rate = Math.min(Math.max(0, Number(vatRate) || 0), 100);
  const taxable = subTotalMinor - safeDiscount;
  const vatAmountMinor = Math.round((taxable * rate) / 100);
  return {
    items: cleanItems,
    subTotalMinor,
    discountMinor: safeDiscount,
    vatRate: rate,
    vatAmountMinor,
    grandTotalMinor: taxable + vatAmountMinor,
  };
}

export function formatNumber(minor: number | null | undefined): string {
  const value = (Number(minor) || 0) / 100;
  return new Intl.NumberFormat('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}
