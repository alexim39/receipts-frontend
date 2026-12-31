import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { PlanService } from '../../core/plan.service';
import { SAMPLE_BUSINESS, formatNairaFallback } from './landing.helpers';
import { InvoiceRendererComponent, RenderableBusiness, RenderableDoc } from '../../shared/invoice-renderer/invoice-renderer';
import { supportWhatsAppLink } from '../../core/share.utils';
import { formatMoney } from '../../core/money.utils';
import { PlanPeriod, PricingTier } from '../../core/models';
import { FALLBACK_TIERS, FALLBACK_FREE_LIMIT, FALLBACK_TRIAL_DAYS, homeSeo, landingFaqs } from '../../core/seo-content';
import { SeoService, SITE_URL } from '../../core/seo.service';
import { ShareBarComponent } from '../../shared/share-bar/share-bar';
import { PlanComparisonComponent } from '../../shared/plan-comparison/plan-comparison';
import { InstallAppButtonComponent } from '../../shared/install-app/install-button';
import { PwaInstallService } from '../../core/pwa-install.service';
import { GUIDE_META } from '../guides/guides.meta';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, InvoiceRendererComponent, ShareBarComponent, PlanComparisonComponent, InstallAppButtonComponent],
  templateUrl: './landing.html',
  styleUrl: './landing.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingPage {
  private auth = inject(AuthService);
  private plan = inject(PlanService);
  private seo = inject(SeoService);
  readonly pwa = inject(PwaInstallService);

  constructor() {
    // Once live pricing loads in the browser, refresh the home page JSON-LD/meta with the
    // real tiers (during prerender the identical fallback tiers are used).
    effect(() => {
      const p = this.pricing();
      if (!p) return;
      this.seo.apply(homeSeo(p.tiers, p.trial?.days ?? FALLBACK_TRIAL_DAYS, p.free?.limit ?? FALLBACK_FREE_LIMIT));
    });
  }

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
    { icon: '📖', title: '10 professional designs', text: 'Classic booklet, modern corporate and thermal shop slip on every plan — plus premium Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice, Studio Serif, Heritage Booklet and Noir Prestige designs, with your logo, colours, watermark and signature.' },
    { icon: '💬', title: 'WhatsApp-first sharing', text: 'A ready-to-send message with a link that shows a rich preview: business name, invoice number and amount.' },
    { icon: '👥', title: 'Team & multiple locations', text: 'On Business (and during the 14-day Pro trial), add up to 5 receptionist logins across 3 branches. Staff sign in with their own email and password, issue receipts at their location, and every receipt shows who issued it and where.' },
    { icon: '🧮', title: 'No more maths mistakes', text: 'Line totals, discounts, 7.5% VAT and “Amount in Words” are calculated automatically.' },
    { icon: '💳', title: 'Get paid faster', text: 'Customers pay the balance right on the invoice link — card, bank transfer, USSD or QR — and the receipt marks itself PAID automatically. Or they copy your account number in one tap.' },
    { icon: '⏰', title: 'Automatic reminders', text: 'Paid plans email or text customers before an invoice is due and when it is overdue — and stop the moment it is paid.' },
    { icon: '📶', title: 'Works on any phone', text: 'Lightweight, installable and keeps your drafts safe even when the network drops.' },
  ];

  get faqs(): { q: string; a: string }[] {
    return landingFaqs(this.trialDays(), this.freeLimit());
  }

  readonly featuredGuides = GUIDE_META.slice(0, 3);
  readonly shareUrl = `${SITE_URL}/`;
  readonly shareText =
    'Receipts.online — turn your paper receipt booklet into a smart digital link. Share branded invoices & receipts on WhatsApp, get paid online and track payments. Every new account gets a 14-day Pro trial.';

  readonly gallery = [
    {
      src: '/images/sample-receipt.webp',
      width: 900,
      height: 640,
      alt: 'Branded digital receipt from Async Solutions Limited showing logo, paid status, line items and digital signature',
      title: 'A receipt your customer can open on any phone',
      caption: 'Your logo, stamp or signature, line items, VAT and amount in words — on a link they can view, download and keep.',
    },
    {
      src: '/images/invoice-editor.webp',
      width: 900,
      height: 640,
      alt: 'Receipts.online invoice editor with saved items, quantity, price, discount, VAT and amount in words calculated automatically',
      title: 'Create an invoice in seconds',
      caption: 'Pick saved items or type once — totals, 7.5% VAT, discounts and amount in words are calculated automatically.',
    },
    {
      src: '/images/dashboard.webp',
      width: 900,
      height: 640,
      alt: 'Receipts.online dashboard showing invoices, payment status, quota and Pro trial status',
      title: 'Track who has paid at a glance',
      caption: 'See unpaid, partly paid and paid invoices, record payments, send reminders and convert invoices to receipts automatically.',
    },
  ];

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
