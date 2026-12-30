import { formatDateReadable } from '../../core/date.utils';
import { formatMoney } from '../../core/money.utils';
import { Invoice } from '../../core/models';
import { SITE_URL } from '../../core/seo.service';

/**
 * Canonical public link for a receipt/invoice. Localhost keeps the current origin (so local
 * previews work); every deployed host uses the canonical https://receipts.online origin so
 * WhatsApp/social previews and the app's metadata always match.
 */
export function appLink(slug: string): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname || '';
    if (/^(localhost|127\.|0\.0\.0\.0|\[::1\])$/.test(host)) {
      return `${window.location.origin}/v/${slug}`;
    }
  }
  return `${SITE_URL}/v/${slug}`;
}

export function docNumberClient(invoice: Invoice): string {
  if (invoice.documentType === 'RECEIPT') return invoice.receiptNumber || invoice.invoiceNumber || '';
  return invoice.invoiceNumber || invoice.receiptNumber || '';
}

/** Make sure the message always carries the link exactly once (WhatsApp only unfurls a preview with a URL). */
export function messageWithLink(message: string, link: string): string {
  const text = String(message || '').trimEnd();
  if (!link) return text;
  const lower = text.toLowerCase();
  if (lower.includes(link.toLowerCase()) || lower.includes(link.replace(/^https?:\/\//, '').toLowerCase())) {
    return text;
  }
  return text ? `${text}\n\n${link}` : link;
}

/** WhatsApp-ready message (bold formatting, link on its own line so the preview unfurls). */
export function whatsappMessageClient(invoice: Invoice): string {
  const snap = invoice.businessSnapshot;
  const business = snap?.businessName || 'our business';
  const label = invoice.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice';
  const name = invoice.customer?.name || 'there';
  const total = formatMoney(invoice.grandTotalMinor, invoice.currencyCode || snap?.currencyCode || 'NGN');
  return `Hello ${name}, here is your *${label} ${docNumberClient(invoice)}* from *${business}* for *${total}*.\n\nView & download here:\n${appLink(invoice.publicSlug)}`;
}

export function reminderMessageClient(invoice: Invoice): string {
  const snap = invoice.businessSnapshot;
  const business = snap?.businessName || 'our business';
  const code = invoice.currencyCode || snap?.currencyCode || 'NGN';
  const balance = formatMoney(invoice.balanceDueMinor, code);
  const dueLabel = invoice.dueDate ? formatDateReadable(invoice.dueDate) : '';
  const duePart = dueLabel ? `is due on ${dueLabel}` : 'is still unpaid';
  return `Friendly reminder: *Invoice ${invoice.invoiceNumber}* from *${business}* for *${balance}* ${duePart}.\n\nView & pay here:\n${appLink(invoice.publicSlug)}`;
}

/** Status-aware description mirroring the server-rendered WhatsApp/OG preview text. */
export function docOgDescriptionClient(invoice: Invoice): string {
  const snap = invoice.businessSnapshot;
  const code = invoice.currencyCode || snap?.currencyCode || 'NGN';
  const total = formatMoney(invoice.grandTotalMinor, code);
  const balance = formatMoney(invoice.balanceDueMinor, code);
  const label = invoice.documentType === 'RECEIPT' ? 'receipt' : 'invoice';
  if (invoice.status === 'PAID') return `${total} · Paid ✓ · Tap to view, download or save your ${label}.`;
  if (invoice.status === 'PARTIAL') return `${total} · Balance due ${balance} · Tap to view and pay online.`;
  return `${total} · Unpaid · Tap to view and pay.`;
}
