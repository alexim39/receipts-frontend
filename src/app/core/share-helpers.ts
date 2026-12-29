export function waDigitsSafe(phone: string | null | undefined): string {
  return String(phone || '').replace(/\D/g, '');
}
