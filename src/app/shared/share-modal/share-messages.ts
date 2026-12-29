import { formatMoney } from '../../core/money.utils';
import { Invoice } from '../../core/models';

export function appLink(slug: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://receipts.online';
  return `${origin}/v/${slug}`;
}

export function docNumberClient(invoice: Invoice): string {
  if (invoice.documentType === 'RECEIPT') return invoice.receiptNumber || invoice.invoiceNumber || '';
  return invoice.invoiceNumber || invoice.receiptNumber || '';
}

export function whatsappMessageClient(invoice: Invoice): string {
  const snap = invoice.businessSnapshot;
  const business = snap?.businessName || 'our business';
  const label = invoice.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice';
  const name = invoice.customer?.name || 'there';
  const total = formatMoney(invoice.grandTotalMinor, invoice.currencyCode || snap?.currencyCode || 'NGN');
  return `Hello ${name}, here is your ${label} #${docNumberClient(invoice)} from ${business} for ${total}. View & download here: ${appLink(invoice.publicSlug)}`;
}

export function reminderMessageClient(invoice: Invoice): string {
  const snap = invoice.businessSnapshot;
  const business = snap?.businessName || 'our business';
  const code = invoice.currencyCode || snap?.currencyCode || 'NGN';
  const balance = formatMoney(invoice.balanceDueMinor, code);
  const duePart = invoice.dueDate ? ` is due on ${invoice.dueDate}` : ' is still unpaid';
  return `Friendly reminder: Invoice ${invoice.invoiceNumber} from ${business} for ${balance}${duePart}. View & pay here: ${appLink(invoice.publicSlug)}`;
}
