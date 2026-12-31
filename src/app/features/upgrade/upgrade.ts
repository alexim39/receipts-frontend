import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { SkeletonComponent } from '../../shared/skeleton/skeleton';
import { PlanService } from '../../core/plan.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError } from '../../core/http.utils';
import { trialDaysText } from '../../core/date.utils';
import { formatMoney } from '../../core/money.utils';
import { supportWhatsAppLink } from '../../core/share.utils';
import { Plan, PlanPeriod, PricingTier } from '../../core/models';

const FALLBACK_TIERS: PricingTier[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'For getting started',
    priceNgn: 0,
    priceMinor: 0,
    annualPriceNgn: 0,
    annualPriceMinor: 0,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: 10,
    features: ['Up to 10 invoices or receipts each month', 'All 3 base receipt designs', 'Share by WhatsApp, email or link', 'Public customer view with PDF download'],
    onlineFeeBps: 150,
    reminderSmsPerMonth: 0,
  },
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'For a growing shop',
    priceNgn: 1000,
    priceMinor: 100000,
    annualPriceNgn: 10000,
    annualPriceMinor: 1000000,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: 50,
    features: [
      'All free tier features',
      'Up to 50 invoices or receipts each month',
      'Share by SMS too',
      'Your custom logo, stamp or signature image',
      'Automatic payment reminders by email & SMS',
      'Online payments on invoice links (1.25% fee)',
    ],
    onlineFeeBps: 125,
    reminderSmsPerMonth: 30,
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For busy businesses that invoice every day',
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
      '8 receipt designs incl. Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice & Studio Serif',
      'Share by SMS too',
      'Your custom logo, stamp or signature image',
      'Payment reminders',
      'Priority WhatsApp support',
      'No “Powered by Receipts.online” footer on your receipts',
      'Higher reminder SMS allowance (100 a month)',
      'Lower online payment fee (1%)',
    ],
    onlineFeeBps: 100,
    reminderSmsPerMonth: 100,
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'For high-volume businesses',
    priceNgn: 7500,
    priceMinor: 750000,
    annualPriceNgn: 75000,
    annualPriceMinor: 7500000,
    currency: 'NGN',
    currencySymbol: '₦',
    period: 'month',
    limit: null,
    features: [
      'All Pro features',
      'All 10 receipt designs incl. exclusive Heritage Booklet & Noir Prestige',
      'CSV export of invoices & payments',
      'Higher reminder SMS allowance (300 a month)',
      'Lowest online payment fee (0.75%)',
      'Priority WhatsApp support',
    ],
    onlineFeeBps: 75,
    reminderSmsPerMonth: 300,
  },
];

@Component({
  selector: 'app-upgrade',
  standalone: true,
  imports: [RouterLink, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <a class="muted back" routerLink="/dashboard">← Dashboard</a>
      <h1 class="h2">Plans &amp; pricing</h1>
      <p class="muted">Every new account starts with a free 14-day Pro trial — full access from day one. Upgrade when you're ready — simple Naira pricing, no hidden charges.</p>

      @if (verifying()) {
        <p class="banner banner-info mt-12" role="status">⏳ Confirming your payment with Paystack… please keep this page open.</p>
        <div class="mt-12" aria-busy="true">
          <app-skeleton variant="plan-card" label="Confirming your payment" />
        </div>
      }
      @if (error()) {
        <p class="banner banner-danger mt-12" role="alert">{{ error() }}</p>
      }

      @if (isTrial()) {
        <div class="banner banner-info mt-12" role="status">
          🎉 You're on a <strong>Pro trial</strong> — {{ trialDaysText(trialDaysLeft()) }}. Paying
          now adds your new plan on top of your remaining trial days.
        </div>
      } @else if (paidActive()) {
        <div class="card mt-12 pro-active">
          <div class="big-emoji" aria-hidden="true">🎉</div>
          <h2 class="h3">You're on {{ planName() }}</h2>
          <p class="muted">
            @if (currentPlan() === 'starter') {
              Up to 50 invoices &amp; receipts a month, your custom logo &amp; stamp, SMS sharing and automated reminders
              are active.
            } @else {
              Unlimited invoices &amp; receipts and your plan features are active.
            }
            @if (renewsLabel()) {
              <br />Renews on <strong>{{ renewsLabel() }}</strong>.
            }
          </p>
          <div class="row wrap" style="justify-content: center">
            <a class="btn btn-primary" routerLink="/invoices/new">Create an invoice</a>
            @if (canCustomBrand()) {
              <a class="btn btn-outline" routerLink="/settings/mirror">Add your logo &amp; stamp</a>
            }
          </div>
        </div>
      }

      <div class="billing-toggle mt-16" role="group" aria-label="Billing period">
        <button type="button" class="toggle-btn" [class.active]="period() === 'monthly'" [attr.aria-pressed]="period() === 'monthly'" (click)="setPeriod('monthly')">
          Monthly
        </button>
        <button type="button" class="toggle-btn" [class.active]="period() === 'annual'" [attr.aria-pressed]="period() === 'annual'" (click)="setPeriod('annual')">
          Annual <span class="badge badge-pro">2 months free</span>
        </button>
      </div>

      <div class="pricing-grid mt-16">
        @for (tier of tiers(); track tier.id) {
          <article class="card price-card" [class.pro-card]="tier.id === 'pro'" [class.current-card]="isCurrent(tier.id)">
            @if (tier.id === 'pro') {
              <span class="badge badge-pro price-badge">MOST POPULAR</span>
            }
            <h2 class="price-name">{{ tier.name }}</h2>
            <div class="price-amount">
              {{ priceLabel(tier) }}<span>/{{ period() === 'annual' && tier.id !== 'free' ? 'year' : 'month' }}</span>
            </div>
            @if (period() === 'annual' && tier.id !== 'free') {
              <div class="muted small">≈ {{ monthlyEquivalent(tier) }}/month · billed yearly</div>
            } @else if (tier.id === 'free') {
              <div class="muted small">Free forever · no card needed</div>
            } @else {
              <div class="muted small">or {{ annualLabel(tier) }}/year · 2 months free</div>
            }
            <p class="muted small" style="margin: 0">{{ tier.tagline }}</p>
            <ul class="price-list">
              @for (f of tier.features; track f) {
                <li><span aria-hidden="true">✓</span> {{ f }}</li>
              }
            </ul>

            @if (tier.id === 'free') {
              <span class="btn btn-outline btn-block current-pill">{{ currentPlan() === 'free' ? 'Your current plan' : 'Free after expiry' }}</span>
            } @else if (isCurrent(tier.id)) {
              <span class="btn btn-outline btn-block current-pill">Your current plan</span>
            } @else if (paymentsReady()) {
              <button type="button" class="btn btn-block" [class.btn-primary]="tier.id === 'pro' || isTrial()" [class.btn-outline]="tier.id !== 'pro' && !isTrial()" [disabled]="upgrading() === tier.id" (click)="upgrade(tier.id)">
                {{ upgrading() === tier.id ? 'Starting secure payment…' : buttonLabel(tier) }}
              </button>
            } @else {
              <button type="button" class="btn btn-outline btn-block" disabled>Coming soon</button>
            }
          </article>
        }
      </div>

      @if (!paymentsReady()) {
        <div class="banner banner-warn stack-sm mt-16">
          <strong>Card payments aren’t set up yet.</strong>
          <span class="small">Message our support team on WhatsApp and we’ll activate your plan manually.</span>
          @if (supportLink()) {
            <a class="btn btn-whatsapp btn-sm" [href]="supportLink()" target="_blank" rel="noopener">💬 Chat on WhatsApp to upgrade</a>
          }
        </div>
        @if (isLocalhost) {
          <div class="card mt-12">
            <h2 class="h3" style="margin: 0 0 6px">🧪 Local testing shortcuts</h2>
            <p class="hint" style="margin-top: 0">Dev only — these buttons are hidden in production.</p>
            <div class="row wrap">
              @for (t of tiers(); track t.id) {
                <button type="button" class="btn btn-outline btn-sm" [disabled]="devBusy()" (click)="devActivate(t.id)">
                  Set {{ t.name }}
                </button>
              }
              <button type="button" class="btn btn-outline btn-sm" [disabled]="devBusy()" (click)="devExpireTrial()">Expire trial</button>
            </div>
          </div>
        }
      }

      <div class="card mt-16 stack">
        <h2 class="h3" style="margin: 0">Questions about plans</h2>
        <details open>
          <summary>How does the 14-day Pro trial work?</summary>
          <p class="muted">
            Every new account gets full Pro access for 14 days from the moment you sign up — no card needed. You get
            unlimited invoices, your own logo &amp; stamp, 8 receipt designs (including Metro Minimal, Emerald Bold,
            Executive Letterhead, Global Invoice and Studio Serif), SMS sharing, automatic reminders and no footer.
            When the trial ends you move to Free automatically unless you choose a paid plan — all your invoices, links
            and data stay available.
          </p>
        </details>
        <details>
          <summary>Which receipt designs come with each plan?</summary>
          <p class="muted">
            Free and Starter include 3 base designs: Classic receipt booklet, Modern corporate and Shop slip (thermal).
            Pro (and the 14-day Pro trial) adds 5 premium designs: Metro Minimal, Emerald Bold, Executive Letterhead,
            Global Invoice and Studio Serif — 8 designs in total. Business adds the exclusive Heritage Booklet and Noir
            Prestige, for all 10 designs. You can preview premium designs in Receipt style &amp; business profile before
            upgrading; after a downgrade, new invoices use Classic booklet and your saved design returns when you upgrade
            again.
          </p>
        </details>
        <details>
          <summary>What happens when my paid plan ends?</summary>
          <p class="muted">
            You can renew from this page any time. If you don’t renew, your account returns to the Free plan — all your
            invoices, receipts and links stay available and nothing is deleted.
          </p>
        </details>
        <details>
          <summary>Can I switch plans or pay yearly?</summary>
          <p class="muted">
            Yes. Choose a plan and billing period above — paying yearly gives you 2 months free. Upgrading adds the new
            period on top of any time you have left.
          </p>
        </details>
        <details>
          <summary>What happens if I don’t upgrade on Free?</summary>
          <p class="muted">
            You keep all your invoices and links. Once you’ve used your 10 free invoices for the month, you can’t create new
            ones until the 1st of next month or until you upgrade.
          </p>
        </details>
        <details>
          <summary>Can I add my own logo, stamp or signature?</summary>
          <p class="muted">
            Yes — Starter, Pro and Business let you upload your custom logo and a stamp or signature image in Receipt
            style &amp; business profile; both appear on your receipts. Free receipts show a monogram with your initials
            and an automatic “PAID — your business name” stamp instead.
          </p>
        </details>
      </div>
    </div>
  `,
  styles: [
    `
      .back {
        display: inline-block;
        margin-bottom: 6px;
        text-decoration: none;
        font-weight: 600;
      }
      .billing-toggle {
        display: inline-flex;
        padding: 4px;
        gap: 4px;
        background: #e3eae5;
        border-radius: 999px;
      }
      .toggle-btn {
        border: 0;
        background: transparent;
        padding: 8px 16px;
        border-radius: 999px;
        font: inherit;
        font-weight: 700;
        font-size: 13.5px;
        color: #3b4a43;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 38px;
      }
      .toggle-btn.active {
        background: #ffffff;
        color: #005c36;
        box-shadow: 0 1px 4px rgba(16, 24, 40, 0.14);
      }
      .pricing-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 14px;
        align-items: stretch;
      }
      .price-card {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .pro-card {
        border: 2px solid #008751;
        box-shadow: 0 10px 28px rgba(0, 135, 81, 0.12);
      }
      .current-card {
        background: #f3f8f5;
      }
      .price-badge {
        position: absolute;
        top: -12px;
        right: 16px;
      }
      .price-name {
        margin: 0;
        font-size: 18px;
        font-weight: 800;
      }
      .price-amount {
        font-size: 30px;
        font-weight: 800;
        line-height: 1.1;
      }
      .price-amount span {
        font-size: 14px;
        font-weight: 600;
        color: #64748b;
      }
      .price-list {
        list-style: none;
        padding: 0;
        margin: 6px 0 10px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 13.5px;
        flex: 1;
      }
      .price-list li {
        display: flex;
        gap: 8px;
        align-items: flex-start;
      }
      .price-list span {
        color: #008751;
        font-weight: 800;
      }
      .current-pill {
        pointer-events: none;
        opacity: 0.75;
      }
      .pro-active {
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 22px 18px;
      }
      .big-emoji {
        font-size: 40px;
        line-height: 1;
      }
      details summary {
        cursor: pointer;
        font-weight: 700;
        font-size: 14px;
        padding: 4px 0;
      }
      details p {
        margin: 4px 0 0;
        font-size: 13.5px;
      }
      @media (min-width: 680px) {
        .pricing-grid {
          grid-template-columns: 1fr 1fr;
        }
      }
      @media (min-width: 1040px) {
        .pricing-grid {
          grid-template-columns: repeat(4, 1fr);
        }
      }
    `,
  ],
})
export class UpgradePage implements OnInit {
  private auth = inject(AuthService);
  private plan = inject(PlanService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly pricing = this.plan.pricing;
  readonly user = this.auth.user;
  readonly canCustomBrand = this.auth.canCustomBrand;
  readonly isTrial = this.auth.isTrial;
  readonly trialDaysLeft = this.auth.trialDaysLeft;
  readonly trialDaysText = trialDaysText;
  readonly currentPlan = computed<Plan>(() => this.auth.entitlements()?.effectivePlan ?? 'free');
  readonly planName = this.auth.planName;
  readonly paidActive = computed(() => !!this.auth.entitlements()?.isPaid);

  readonly period = signal<PlanPeriod>('monthly');
  readonly upgrading = signal<string>('');
  readonly verifying = signal(false);
  readonly devBusy = signal(false);
  readonly error = signal('');

  readonly isLocalhost = typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname);

  readonly supportLink = computed(() =>
    supportWhatsAppLink(this.auth.supportWhatsapp(), 'Hello Receipts.online, I want to upgrade my plan.')
  );
  readonly paymentsReady = computed(() => !!this.pricing()?.paymentsConfigured);
  readonly tiers = computed<PricingTier[]>(() => this.pricing()?.tiers ?? FALLBACK_TIERS);

  readonly renewsLabel = computed(() => {
    const value = this.user()?.planRenewsAt;
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch {
      return d.toDateString();
    }
  });

  ngOnInit(): void {
    this.plan.loadPricing(true);
    const reference = this.route.snapshot.queryParamMap.get('reference');
    if (reference) this.verifyReference(reference);
  }

  setPeriod(next: PlanPeriod): void {
    this.period.set(next);
  }

  isCurrent(tierId: Plan): boolean {
    return this.currentPlan() === tierId && !this.isTrial();
  }

  priceLabel(tier: PricingTier): string {
    const minor = this.period() === 'annual' && tier.id !== 'free' ? tier.annualPriceMinor : tier.priceMinor;
    return formatMoney(minor, tier.currency);
  }

  monthlyEquivalent(tier: PricingTier): string {
    return formatMoney(Math.round(tier.annualPriceMinor / 12), tier.currency);
  }

  annualLabel(tier: PricingTier): string {
    return formatMoney(tier.annualPriceMinor, tier.currency);
  }

  buttonLabel(tier: PricingTier): string {
    if (this.isTrial() && tier.id === 'pro') return 'Upgrade to Pro now';
    if (tier.id === 'pro' && this.currentPlan() !== 'free') return 'Switch to Pro';
    return `Upgrade to ${tier.name}`;
  }

  upgrade(tierId: Plan): void {
    if (!this.paymentsReady()) {
      this.error.set("Card payments aren't set up yet. Message support on WhatsApp and we'll activate your plan manually.");
      return;
    }
    this.error.set('');
    this.upgrading.set(tierId);
    this.plan.upgrade(tierId, this.period()).subscribe({
      next: ({ authorizationUrl }) => {
        window.location.href = authorizationUrl;
      },
      error: (err) => {
        this.upgrading.set('');
        this.error.set(extractApiError(err).message);
      },
    });
  }

  private verifyReference(reference: string): void {
    this.verifying.set(true);
    this.error.set('');
    this.plan.verify(reference).subscribe({
      next: () => {
        this.verifying.set(false);
        this.toast.success('Payment confirmed — your plan is active! 🎉');
        this.router.navigate([], { queryParams: {}, replaceUrl: true });
      },
      error: (err) => {
        this.verifying.set(false);
        this.error.set(extractApiError(err).message);
      },
    });
  }

  devActivate(tierId: Plan): void {
    if (this.devBusy()) return;
    this.devBusy.set(true);
    this.error.set('');
    if (tierId === 'free') {
      this.plan.devSetPlan({ plan: 'free' }).subscribe({
        next: () => {
          this.devBusy.set(false);
          this.toast.success('Plan set to Free (dev mode)');
        },
        error: (err) => {
          this.devBusy.set(false);
          this.error.set(extractApiError(err).message);
        },
      });
      return;
    }
    this.plan.devUpgrade().subscribe({
      next: () => {
        this.plan.devSetPlan({ plan: tierId, period: this.period() }).subscribe({
          next: () => {
            this.devBusy.set(false);
            this.toast.success(`${tierId} activated (dev mode) ✓`);
          },
          error: (err) => {
            this.devBusy.set(false);
            this.error.set(extractApiError(err).message);
          },
        });
      },
      error: (err) => {
        this.devBusy.set(false);
        this.error.set(extractApiError(err).message);
      },
    });
  }

  devExpireTrial(): void {
    if (this.devBusy()) return;
    this.devBusy.set(true);
    this.plan.devSetPlan({ plan: 'free', trialUsed: true, trialEndsAt: new Date(Date.now() - 60000).toISOString() }).subscribe({
      next: () => {
        this.devBusy.set(false);
        this.toast.info('Trial expired (dev mode)');
      },
      error: (err) => {
        this.devBusy.set(false);
        this.error.set(extractApiError(err).message);
      },
    });
  }
}
