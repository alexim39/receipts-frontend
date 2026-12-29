/**
 * Phone normalization — mirrored from backend/utils/phone.js so the UI can show
 * the normalized number immediately. Returns E.164 or null.
 */
export function normalizePhone(input: string | null | undefined): string | null {
  if (typeof input !== 'string') return null;
  const cleaned = input.trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return null;
  const hasPlus = cleaned.startsWith('+');
  const digits = cleaned.replace(/\D/g, '');
  if (!digits) return null;

  if (hasPlus) {
    if (digits.length < 8 || digits.length > 15) return null;
    if (digits.startsWith('0')) return null;
    return `+${digits}`;
  }
  if (digits.startsWith('0234') && digits.length === 14) {
    const rest = digits.slice(4);
    return /^[789]\d{9}$/.test(rest) ? `+234${rest}` : null;
  }
  if (digits.startsWith('234')) {
    let rest = digits.slice(3);
    if (rest.length === 11 && rest.startsWith('0')) rest = rest.slice(1);
    if (rest.length === 10 && /^[789]\d{9}$/.test(rest)) return `+234${rest}`;
    if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
    return null;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    const rest = digits.slice(1);
    return /^[789]\d{9}$/.test(rest) ? `+234${rest}` : null;
  }
  if (/^[789]\d{9}$/.test(digits)) return `+234${digits}`;
  if (digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  return null;
}

export function formatLocalPhone(e164: string | null | undefined): string {
  if (typeof e164 !== 'string') return '';
  if (e164.startsWith('+234') && e164.length === 14) return `0${e164.slice(4)}`;
  return e164;
}

export function maskPhone(e164: string | null | undefined): string {
  if (typeof e164 !== 'string' || e164.length < 6) return e164 || '';
  return `${e164.slice(0, 6)}•••${e164.slice(-3)}`;
}
