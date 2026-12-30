import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { PlanService } from '../../core/plan.service';
import { SAMPLE_BUSINESS, formatNairaFallback } from './landing.helpers';
import { InvoiceRendererComponent, RenderableBusiness, RenderableDoc } from '../../shared/invoice-renderer/invoice-renderer';
import { supportWhatsAppLink } from '../../core/share.utils';
import { formatMoney } from '../../core/money.utils';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, InvoiceRendererComponent],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingPage {
  private auth = inject(AuthService);
  private plan = inject(PlanService);

  readonly year = new Date().getFullYear();
  readonly pricing = this.plan.pricing;
  readonly supportLink = computed(() => supportWhatsAppLink(this.auth.supportWhatsapp()));
  readonly proPriceLabel = computed(() => {
    const p = this.pricing();
    return p ? formatMoney(p.pro.priceMinor, p.pro.currency) : '₦2,500.00';
  });
  readonly freeLimit = computed(() => this.pricing()?.free.limit ?? 10);
  readonly proFeatures = computed(
    () =>
      this.pricing()?.pro.features ?? [
        'All free tier features',
        'Unlimited invoices & receipts',
        'Share by SMS too',
        'Your custom logo, stamp or signature image',
        'Payment reminders',
        'Priority WhatsApp support',
      ]
  );
  readonly freeFeatures = computed(
    () =>
      this.pricing()?.free.features ?? [
        'Up to 10 invoices or receipts each month',
        'All 3 receipt designs',
        'Share by WhatsApp, email or link',
        'Public customer view with PDF download',
      ]
  );

  readonly demoBusiness: RenderableBusiness = {
    businessName: SAMPLE_BUSINESS.businessName,
    tagline: SAMPLE_BUSINESS.tagline,
    address: SAMPLE_BUSINESS.address,
    phones: ['08031234567', '08099887766'],
    email: SAMPLE_BUSINESS.email,
    rcNumber: SAMPLE_BUSINESS.rcNumber,
    templateConfig: SAMPLE_BUSINESS.templateConfig,
  };

  readonly demoDoc: RenderableDoc = {
    documentType: 'INVOICE',
    invoiceNumber: 'INV-0001',
    status: 'PARTIAL',
    issueDate: '2026-12-29',
    dueDate: null,
    customer: { name: 'Adeola Furniture Stores', address: '22 Mosque Street, Aba' },
    items: [
      { description: 'Cement (50kg bag)', quantity: 10, unitPriceMinor: 950000 },
      { description: 'PVC Pipe 1 inch', quantity: 5, unitPriceMinor: 320000 },
    ],
    discountMinor: 100000,
    vatRate: 0,
    amountPaidMinor: 4000000,
    balanceDueMinor: 7000000,
    currencyCode: 'NGN',
    notes: '',
  };

  readonly steps = [
    { n: '1', icon: '🏪', title: 'Set up your business once', text: 'Add your business name, logo, stamp, bank details and pick the receipt design that looks like your paper booklet.' },
    { n: '2', icon: '🧾', title: 'Create an invoice in seconds', text: 'Pick a saved item or service (or type it once) — totals, VAT and amount in words are calculated for you automatically.' },
    { n: '3', icon: '💬', title: 'Share on WhatsApp in one tap', text: 'Your customer opens a branded receipt link on any phone — no login, no app. They can download the PDF and copy your account number.' },
  ];

  readonly features = [
    { icon: '📖', title: 'Looks like your booklet', text: 'Classic Nigerian booklet, modern corporate or thermal shop slip — with your logo, colours, watermark and signature.' },
    { icon: '💬', title: 'WhatsApp-first sharing', text: 'A ready-to-send message with a link that shows a rich preview: business name, invoice number and amount.' },
    { icon: '🧮', title: 'No more maths mistakes', text: 'Line totals, discounts, 7.5% VAT and “Amount in Words” are calculated automatically.' },
    { icon: '💳', title: 'Get paid faster', text: 'Customers copy your account number in one tap and tell you when they’ve sent payment.' },
    { icon: '✅', title: 'Track who is owing you', text: 'See paid, partly paid and unpaid invoices at a glance — record full or partial payments and send friendly reminders.' },
    { icon: '📶', title: 'Works on any phone', text: 'Lightweight, installable and keeps your drafts safe even when the network drops.' },
  ];

  readonly faqs = [
    { q: 'Do my customers need an account or an app?', a: 'No. They just tap the link you send and view the receipt in their phone browser. They can download the PDF, print it or copy your account number.' },
    { q: 'What happens after 10 free invoices?', a: `On the free plan you can create up to ${this.freeLimit()} invoices each month. When you reach the limit, your existing invoices stay available and you can upgrade to Pro for unlimited invoices.` },
    { q: 'Can I keep my current receipt design?', a: 'Yes — that is the whole point. Add your logo, stamp or signature, choose your colour and one of 3 layouts that mirrors your paper booklet.' },
    { q: 'How do card payments work for Pro?', a: 'Pro is billed monthly in Naira through Paystack (or via our support team on WhatsApp if card payment is not available yet).' },
  ];

  nairaFallback(value: number): string {
    return formatNairaFallback(value);
  }
}
