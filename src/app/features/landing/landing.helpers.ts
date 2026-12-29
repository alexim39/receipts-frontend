export { SAMPLE_BUSINESS } from '../../core/constants';

export function formatNairaFallback(value: number): string {
  try {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
  } catch {
    return `₦${value}`;
  }
}
