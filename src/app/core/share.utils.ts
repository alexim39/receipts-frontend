export function waDigits(phone: string | null | undefined): string {
  return String(phone || '').replace(/\D/g, '');
}

function waDigitsSafe(phone: string | null | undefined): string {
  return String(phone || '').replace(/\D/g, '');
}

export function toWaMeLink(phone: string | null | undefined, text?: string): string {
  const digits = waDigits(phone);
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && (navigator as any).maxTouchPoints > 1);
}

/** iOS expects "&body=" after the number; Android uses "?body=". */
export function smsHref(phone: string | null | undefined, text?: string): string {
  const digits = waDigitsSafe(phone);
  const number = `+${digits}`;
  const sep = isIos() ? '&' : '?';
  return text ? `sms:${number}${sep}body=${encodeURIComponent(text)}` : `sms:${number}`;
}

/** Detect the WhatsApp in-app browser (Android WebView) where downloads/print behave differently. */
export function isWhatsAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /WhatsApp/i.test(navigator.userAgent);
}

export function supportWhatsAppLink(supportPhone: string | null | undefined, text?: string): string {
  const digits = waDigits(supportPhone);
  if (!digits) return '';
  return toWaMeLink(digits, text || 'Hello Receipts.online support, I need help with my account.');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
