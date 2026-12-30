import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { PlanService } from '../../core/plan.service';
import { SAMPLE_BUSINESS, formatNairaFallback } from './landing.helpers';
import { InvoiceRendererComponent, RenderableBusiness, RenderableDoc } from '../../shared/invoice-renderer/invoice-renderer';
import { supportWhatsAppLink } from '../../core/share.utils';
import { formatMoney } from '../../core/money.utils';
import { PlanPeriod, PricingTier } from '../../core/models';

const FALLBACK_TIERS: PricingTier[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Perfect for trying it out with your first customers.',
    priceNgn: 0,
    priceMinor: 0,
    annualPriceNgn: 0,
    annualPriceMinor: 0,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: 10,
    features: ['Up to 10 invoices or receipts each month', 'All 3 receipt designs', 'Share by WhatsApp, email or link', 'Public customer view with PDF download'],
    onlineFeeBps: 150,
    reminderSmsPerMonth: 0,
  },
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For a growing shop that invoices every week.',
    priceNgn: 1000,
    priceMinor: 100000,
    annualPriceNgn: 10000,
    annualPriceMinor: 1000000,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: 50,
    features: ['All free tier features', 'Up to 50 invoices or receipts each month', 'Share by SMS too', 'Automatic payment reminders by email & SMS', 'Online payments on invoice links (1.25% fee)'],
    onlineFeeBps: 125,
    reminderSmsPerMonth: 30,
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For busy businesses that invoice every day.',
    priceNgn: 2500,
    priceMinor: 250000,
    annualPriceNgn: 25000,
    annualPriceMinor: 2500000,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: null,
    features: [
      'All free tier features',
      'Unlimited invoices & receipts',
      'Share by SMS too',
      'Your custom logo, stamp or signature image',
      'Payment reminders',
      'Priority WhatsApp support',
      'No “Powered by Receipts.online” footer on your receipts',
      'Lower online payment fee (1%)',
    ],
    onlineFeeBps: 100,
    reminderSmsPerMonth: 100,
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'For high-volume businesses with regular customers.',
    priceNgn: 7500,
    priceMinor: 750000,
    annualPriceNgn: 75000,
    annualPriceMinor: 7500000,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: null,
    features: ['All Pro features', 'CSV export of invoices & payments', 'Higher reminder SMS allowance (300 a month)', 'Lowest online payment fee (0.75%)', 'Priority WhatsApp support'],
    onlineFeeBps: 75,
    reminderSmsPerMonth: 300,
  },
];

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
  readonly trialDays = computed(() => this.pricing()?.trial?.days ?? 14);
  readonly billing = signal<PlanPeriod>('monthly');
  readonly tiers = computed<PricingTier[]>(() => this.pricing()?.tiers ?? FALLBACK_TIERS);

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
    { icon: '💳', title: 'Get paid faster', text: 'Customers pay the balance right on the invoice link — card, bank transfer, USSD or QR — and the receipt marks itself PAID automatically. Or they copy your account number in one tap.' },
    { icon: '⏰', title: 'Automatic reminders', text: 'Paid plans email or text customers before an invoice is due and when it is overdue — and stop the moment it is paid.' },
    { icon: '📶', title: 'Works on any phone', text: 'Lightweight, installable and keeps your drafts safe even when the network drops.' },
  ];

  get faqs(): { q: string; a: string }[] {
    return [
      { q: 'How does the free trial work?', a: `Every new account gets full Pro access free for ${this.trialDays()} days — it starts when you create your first invoice (or tap “Start free trial”). No card is needed. When it ends you move to the Free plan and everything stays available.` },
      { q: 'Do my customers need an account or an app?', a: 'No. They just tap the link you send and view the receipt in their phone browser. They can download the PDF, print it or copy your account number.' },
      { q: 'What happens after 10 free invoices?', a: `On the Free plan you can create up to ${this.freeLimit()} invoices each month. When you reach the limit, your existing invoices stay available — upgrade to Starter or Pro for more, or wait until the 1st of next month.` },
      { q: 'Can I keep my current receipt design?', a: 'Yes — that is the whole point. Pro lets you add your logo, stamp or signature, choose your colour and one of 3 layouts that mirrors your paper booklet.' },
      { q: 'Can my customers pay me online?', a: 'Yes. Connect your bank account once in Account → Get paid online. Every unpaid Naira invoice then shows a “Pay online” button (card, bank transfer, USSD or QR via Paystack). The money settles straight to your bank account and the receipt updates to PAID automatically. A small platform fee applies per online payment: 1.5% on Free, 1.25% on Starter, 1% on Pro, 0.75% on Business.' },
      { q: 'How do plan payments work?', a: 'Plans are billed in Naira through Paystack (monthly or yearly — yearly gives you 2 months free). If card payment is unavailable, our support team on WhatsApp can activate your plan.' },
    ];
  }

  setBilling(period: PlanPeriod): void {
    this.billing.set(period);
  }

  priceLabel(tier: PricingTier): string {
    const annual = this.billing() === 'annual' && tier.id !== 'free';
    return annual ? formatNairaFallback(tier.annualPriceNgn) : formatNairaFallback(tier.priceNgn);
  }

  periodLabel(tier: PricingTier): string {
    return this.billing() === 'annual' && tier.id !== 'free' ? '/year' : '/month';
  }

  annualNote(tier: PricingTier): string {
    if (tier.id === 'free') return 'Free forever · no card needed';
    if (this.billing() === 'annual') {
      return `≈ ${formatNairaFallback(Math.round(tier.annualPriceNgn / 12))}/month · billed yearly`;
    }
    return `or ${formatNairaFallback(tier.annualPriceNgn)}/year · 2 months free`;
  }

  nairaFallback(value: number): string {
    return formatNairaFallback(value);
  }
}
