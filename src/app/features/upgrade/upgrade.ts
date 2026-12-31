import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { SkeletonComponent } from '../../shared/skeleton/skeleton';
import { PlanComparisonComponent } from '../../shared/plan-comparison/plan-comparison';
import { PlanService } from '../../core/plan.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError } from '../../core/http.utils';
import { trialDaysText } from '../../core/date.utils';
import { formatMoney } from '../../core/money.utils';
import { supportWhatsAppLink } from '../../core/share.utils';
import { Plan, PlanOrderSummary, PlanPeriod, PlanQuote, PricingTier } from '../../core/models';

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
    onlineFeeBps: 125,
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
      'Online payments on invoice links (1% fee)',
    ],
    onlineFeeBps: 100,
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
      'Lower online payment fee (0.75%)',
    ],
    onlineFeeBps: 75,
    reminderSmsPerMonth: 100,
  },
  {
    id: 'business',
    name: 'Business',
    tagline: 'For teams & multi-location businesses',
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
      'Team & locations: staff logins & multiple branches (up to 5 staff, 3 locations)',
      'All 10 receipt designs incl. exclusive Heritage Booklet & Noir Prestige',
      'CSV export of invoices & payments',
      'Higher reminder SMS allowance (300 a month)',
      'Lowest online payment fee (0.55%)',
      'Priority WhatsApp support',
    ],
    onlineFeeBps: 55,
    reminderSmsPerMonth: 300,
  },
];

const TIER_NAMES: Record<Plan, string> = { free: 'Free', starter: 'Starter', pro: 'Pro', business: 'Business' };

@Component({
  selector: 'app-upgrade',
  standalone: true,
  imports: [RouterLink, SkeletonComponent, PlanComparisonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <a class="muted back" routerLink="/dashboard">← Dashboard</a>
      <h1 class="h2">Plans &amp; pricing</h1>
      <p class="muted">
        Every new account starts with a free 14-day Pro trial — full Pro access including Team &amp; locations (up to 5 staff
        logins across 3 branches) from day one. Upgrade, extend or switch plans anytime with fair unused-time credit and
        simple Naira pricing.
      </p>

      @if (verifying()) {
        <p class="banner banner-info mt-12" role="status">⏳ Confirming your payment with Paystack… please keep this page open.</p>
        <div class="mt-12" aria-busy="true">
          <app-skeleton variant="plan-card" label="Confirming your payment" />
        </div>
      }
      @if (error()) {
        <p class="banner banner-danger mt-12" role="alert">{{ error() }}</p>
      }

      @if (lastOrder(); as o) {
        <div class="card upgrade-success mt-12" role="status">
          <div class="success-icon" aria-hidden="true">✓</div>
          <div class="grow">
            <h2 class="h3" style="margin: 0">Plan updated — {{ tierName(o.toTier) }} is active</h2>
            <p class="muted" style="margin: 4px 0 0">{{ summaryText(o) }}</p>
          </div>
        </div>
      }

      @if (isTrial()) {
        <div class="banner banner-info mt-12" role="status">
          🎉 You're on a <strong>Pro trial</strong> — {{ trialDaysText(trialDaysLeft()) }}. Your trial includes all Pro
          features plus <strong>Team &amp; locations</strong> (up to 5 staff logins across 3 branches). Paying now keeps
          your remaining trial days free: your paid plan starts when the trial ends. Keep Team &amp; locations after the
          trial on Business.
        </div>
      } @else if (paidActive()) {
        <div class="card mt-12 pro-active">
          <div class="big-emoji" aria-hidden="true">🎉</div>
          <h2 class="h3">You're on {{ planName() }}</h2>
          <p class="muted">
            @if (currentPlan() === 'starter') {
              Up to 50 invoices &amp; receipts a month, your custom logo &amp; stamp, SMS sharing and automated reminders are active.
            } @else if (currentPlan() === 'business') {
              Unlimited invoices &amp; receipts, all 10 designs, CSV export, and Team &amp; locations (staff logins &amp;
              multiple branches) are active.
            } @else {
              Unlimited invoices &amp; receipts and your plan features are active.
            }
            @if (renewsLabel()) {
              <br />Renews on <strong>{{ renewsLabel() }}</strong>
              @if (planDaysLeft() > 0) {
                <span> · {{ planDaysLeft() }} {{ planDaysLeft() === 1 ? 'day' : 'days' }} left</span>
              }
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

      <section class="card fairness-card mt-12" aria-labelledby="fairness-title">
        <h2 class="h3" id="fairness-title" style="margin: 0">Upgrades are fair — unused time becomes credit</h2>
        <ul class="fairness-list">
          <li>
            <strong>Upgrade anytime.</strong> Move to a higher plan or switch monthly → annual immediately — the new plan unlocks as
            soon as payment is confirmed.
          </li>
          <li>
            <strong>Your unused time is credited.</strong> We value the days left on your current plan (at your plan's rate) and
            subtract that credit from the new plan price — you only pay the difference shown on each card.
          </li>
          <li>
            <strong>Credit bigger than the new plan?</strong> You pay ₦0 today and the full credit converts into extra days on the new
            plan (rounded down to whole days) — nothing is forfeited.
          </li>
          <li>
            <strong>Extending your current plan</strong> adds a full period on top of your existing renewal date — days you already
            have stay untouched.
          </li>
          <li>
            <strong>Downgrades and annual → monthly</strong> are available when your current plan ends, so you never lose prepaid
            time. Your invoices, links and data stay safe.
          </li>
          <li>
            <strong>Still on your free trial?</strong> Paying starts your paid plan after the trial ends — trial days stay free.
          </li>
        </ul>
      </section>

      <div class="billing-toggle mt-16" role="group" aria-label="Billing period">
        <button type="button" class="toggle-btn" [class.active]="period() === 'monthly'" [attr.aria-pressed]="period() === 'monthly'" (click)="setPeriod('monthly')">
          Monthly
        </button>
        <button type="button" class="toggle-btn" [class.active]="period() === 'annual'" [attr.aria-pressed]="period() === 'annual'" (click)="setPeriod('annual')">
          Annual <span class="badge badge-pro">2 months free</span>
        </button>
      </div>
      @if (quotesLoading()) {
        <p class="hint text-center" role="status">Calculating your upgrade prices…</p>
      }
      @if (quotesError()) {
        <p class="banner banner-warn small mt-8 row wrap" role="alert">
          <span class="grow">{{ quotesError() }}</span>
          <button type="button" class="btn btn-outline btn-sm" (click)="loadQuotes()">Try again</button>
        </p>
      }

      <div class="pricing-grid mt-16">
        @for (tier of tiers(); track tier.id) {
          @let q = quoteFor(tier.id);
          <article class="card price-card" [class.pro-card]="tier.id === 'pro'" [class.current-card]="isCurrent(tier.id)">
            @if (tier.id === 'pro') {
              <span class="badge badge-pro price-badge">MOST POPULAR</span>
            }
            @if (isCurrent(tier.id)) {
              <span class="badge badge-muted current-badge">CURRENT PLAN</span>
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

            @if (tier.id !== 'free' && q) {
              @if (q.changeType === 'blocked') {
                <div class="quote-box is-blocked">
                  <strong>Not available while your {{ tierName(q.fromTier) }} plan is active</strong>
                  <p>{{ q.blockedReason }}</p>
                </div>
              } @else if (q.changeType === 'upgrade' || q.changeType === 'period_upgrade') {
                <div class="quote-box is-credit">
                  <div class="quote-row">
                    <span>{{ tierName(q.fromTier) }} unused time ({{ q.remainingDays }} {{ q.remainingDays === 1 ? 'day' : 'days' }} left)</span>
                    <span class="credit">− {{ money(q.creditMinor, q.currency) }}</span>
                  </div>
                  <div class="quote-row">
                    <span>{{ q.tierName }} {{ q.period === 'annual' ? 'annual' : 'monthly' }} price</span>
                    <span>{{ money(q.listPriceMinor, q.currency) }}</span>
                  </div>
                  <div class="quote-row is-due">
                    <strong>You pay today</strong>
                    <strong>{{ money(q.amountDueMinor, q.currency) }}</strong>
                  </div>
                  <p class="quote-note">
                    @if (q.amountDueMinor === 0) {
                      Your credit covers this plan in full — no payment today. You get <strong>{{ q.creditDays }} days</strong> of
                      {{ q.tierName }} (until {{ dateLabel(q.renewsAt) }}).
                    } @else {
                      {{ q.tierName }} starts immediately and renews on <strong>{{ dateLabel(q.renewsAt) }}</strong>. Nothing you paid is lost.
                    }
                  </p>
                </div>
              } @else if (q.changeType === 'extend') {
                <div class="quote-box is-extend">
                  <div class="quote-row">
                    <span>Current renewal</span><span>{{ dateLabel(q.fromRenewsAt) }}</span>
                  </div>
                  <div class="quote-row">
                    <span>After adding {{ q.periodDays }} days</span><strong>{{ dateLabel(q.renewsAt) }}</strong>
                  </div>
                  <p class="quote-note">Adds a full period on top of your current renewal — existing days stay untouched.</p>
                </div>
              } @else if (q.preserveTrial) {
                <div class="quote-box is-trial">
                  <p class="quote-note">
                    Free trial stays until <strong>{{ dateLabel(q.trialEndsAt) }}</strong>. {{ q.tierName }} starts after that and runs
                    until <strong>{{ dateLabel(q.renewsAt) }}</strong>.
                  </p>
                </div>
              }
            }

            @if (tier.id === 'free') {
              <span class="btn btn-outline btn-block current-pill">{{ currentPlan() === 'free' && !isTrial() ? 'Your current plan' : 'Free after expiry' }}</span>
            } @else if (!paymentsReady()) {
              <button type="button" class="btn btn-outline btn-block" disabled>Coming soon</button>
            } @else {
              <button
                type="button"
                class="btn btn-block"
                [class.btn-primary]="tier.id === 'pro' || isTrial()"
                [class.btn-outline]="tier.id !== 'pro' && !isTrial()"
                [disabled]="buttonDisabled(tier)"
                (click)="upgrade(tier.id)"
              >
                {{ upgrading() === tier.id ? 'Starting secure checkout…' : buttonLabel(tier) }}
              </button>
              @if (q && !q.allowed) {
                <p class="hint quote-blocked-hint">Your current plan stays active until it ends — nothing is lost.</p>
              }
            }
          </article>
        }
      </div>

      <app-plan-comparison [tiers]="tiers()" [trialDays]="trialDays()" />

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
          <summary>How do upgrades, unused time &amp; plan changes work?</summary>
          <p class="muted">
            Upgrades are fair: if you move to a higher plan (or from monthly to annual) while you still have paid time left, we value
            your unused days at your current plan's rate and subtract that credit from the new plan price. You only pay the
            difference today and the new plan starts immediately for a full new period (plus extra days if your credit is larger than
            the new plan price — in that case you pay ₦0 today). Extending your current plan adds a full period to your existing
            renewal date. Downgrades and annual → monthly switches are available when your current plan ends, so you never forfeit
            prepaid time. If you're on the free trial, paying starts your paid plan after the trial ends — trial days stay free.
          </p>
        </details>
        <details>
          <summary>How does the 14-day Pro trial work?</summary>
          <p class="muted">
            Every new account gets full Pro access for 14 days from the moment you sign up — no card needed. You get unlimited
            invoices, your own logo &amp; stamp, 8 receipt designs (including Metro Minimal, Emerald Bold, Executive Letterhead,
            Global Invoice and Studio Serif), SMS sharing, automatic reminders, no footer and team &amp; locations (staff logins
            for up to 3 branches). When the trial ends you move to Free automatically unless you choose a paid plan — all your
            invoices, links and data stay available.
          </p>
        </details>
        <details>
          <summary>Can I add staff logins and multiple office locations?</summary>
          <p class="muted">
            Yes — on the Business plan, and during your 14-day Pro trial. Add up to 3 office locations and 5 receptionist
            logins. Each staff member signs in with their own email and temporary password (they choose a new password on
            first login), and can issue receipts/invoices and record payments at their assigned location. Every receipt
            stays in your account with who issued it and from which branch; only you can edit, delete, void or export.
          </p>
        </details>
        <details>
          <summary>Which receipt designs come with each plan?</summary>
          <p class="muted">
            Free and Starter include 3 base designs: Classic receipt booklet, Modern corporate and Shop slip (thermal). Pro (and the
            14-day Pro trial) adds 5 premium designs: Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice and Studio
            Serif — 8 designs in total. Business adds the exclusive Heritage Booklet and Noir Prestige, for all 10 designs. You can
            preview premium designs in Receipt style &amp; business profile before upgrading; after a downgrade, new invoices use
            Classic booklet and your saved design returns when you upgrade again.
          </p>
        </details>
        <details>
          <summary>What happens when my paid plan ends?</summary>
          <p class="muted">
            You can extend or renew from this page any time. If you don’t renew, your account returns to the Free plan — all your
            invoices, receipts and links stay available and nothing is deleted.
          </p>
        </details>
        <details>
          <summary>What happens if I don’t upgrade on Free?</summary>
          <p class="muted">
            You keep all your invoices and links. Once you’ve used your 10 free invoices for the month, you can’t create new ones until
            the 1st of next month or until you upgrade.
          </p>
        </details>
        <details>
          <summary>Can I add my own logo, stamp or signature?</summary>
          <p class="muted">
            Yes — Starter, Pro and Business let you upload your custom logo and a stamp or signature image in Receipt style &amp;
            business profile; both appear on your receipts. Free receipts show a monogram with your initials and an automatic “PAID —
            your business name” stamp instead.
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
        background: var(--seg-bg);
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
        color: var(--text-2);
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 38px;
      }
      .toggle-btn.active {
        background: var(--card);
        color: var(--brand-ink);
        box-shadow: 0 1px 4px rgba(16, 24, 40, 0.14);
      }
      .upgrade-success {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        border-color: var(--accent-border);
        background: var(--accent-bg);
      }
      .success-icon {
        flex: 0 0 auto;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: var(--primary-bg);
        color: var(--on-primary);
        display: grid;
        place-items: center;
        font-weight: 800;
        font-size: 17px;
      }
      .fairness-card {
        border-color: var(--border);
        background: var(--card-2);
      }
      .fairness-list {
        margin: 8px 0 0;
        padding-left: 18px;
        display: flex;
        flex-direction: column;
        gap: 5px;
        font-size: 13.5px;
        line-height: 1.45;
        color: var(--text-2);
      }
      .fairness-list strong {
        color: var(--ink-strong);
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
        border: 2px solid var(--brand);
        box-shadow: 0 10px 28px rgba(16, 185, 129, 0.16);
      }
      .current-card {
        background: var(--card-2);
      }
      .price-badge {
        position: absolute;
        top: -12px;
        right: 16px;
      }
      .current-badge {
        position: absolute;
        top: -12px;
        left: 14px;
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
        color: var(--text-4);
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
        color: var(--brand-ink);
        font-weight: 800;
      }
      .quote-box {
        display: flex;
        flex-direction: column;
        gap: 4px;
        border: 1px solid var(--border);
        background: var(--card-2);
        border-radius: 10px;
        padding: 9px 10px;
        margin-bottom: 4px;
        font-size: 12px;
        line-height: 1.35;
        color: var(--text-2);
      }
      .quote-box.is-blocked {
        border-color: var(--amber-border);
        background: var(--amber-bg);
        color: var(--amber-ink);
      }
      .quote-box.is-blocked strong {
        font-size: 12.5px;
      }
      .quote-box.is-blocked p {
        margin: 0;
      }
      .quote-box.is-trial {
        border-color: var(--info-border);
        background: var(--info-bg);
      }
      .quote-row {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 8px;
      }
      .quote-row > span:first-child {
        color: var(--text-3);
        min-width: 0;
      }
      .quote-row > span:last-child,
      .quote-row > strong:last-child {
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .quote-row .credit {
        color: var(--brand-ink);
        font-weight: 700;
      }
      .quote-row.is-due {
        border-top: 1px dashed var(--accent-border);
        padding-top: 5px;
        margin-top: 2px;
        font-size: 13px;
        color: var(--ink-strong);
      }
      .quote-row.is-due strong:last-child {
        color: var(--brand-ink);
      }
      .quote-note {
        margin: 2px 0 0;
        color: var(--text-3);
        font-size: 11.5px;
        line-height: 1.4;
      }
      .quote-blocked-hint {
        margin: 0;
        color: var(--amber-ink);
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
  readonly trialDays = computed(() => this.plan.pricing()?.trial?.days ?? 14);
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
  readonly quotes = signal<Partial<Record<Plan, PlanQuote>> | null>(null);
  readonly quotesLoading = signal(false);
  readonly quotesError = signal('');
  readonly lastOrder = signal<PlanOrderSummary | null>(null);
  private quoteRequestId = 0;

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

  readonly planDaysLeft = computed(() => {
    const value = this.user()?.planRenewsAt;
    if (!value) return 0;
    const ms = new Date(value).getTime() - Date.now();
    return Number.isFinite(ms) && ms > 0 ? Math.ceil(ms / 86400000) : 0;
  });

  ngOnInit(): void {
    this.plan.loadPricing(true);
    this.auth.refreshUser(true);
    const qp = this.route.snapshot.queryParamMap;
    const reference = qp.get('reference') || qp.get('trxref') || '';
    if (reference) this.verifyReference(reference);
    else this.loadQuotes();
  }

  setPeriod(next: PlanPeriod): void {
    if (this.period() === next) return;
    this.period.set(next);
    this.loadQuotes();
  }

  /** Fetch server-computed quotes (credit, amount due today, renewal) for the selected billing period. */
  loadQuotes(): void {
    const period = this.period();
    const requestId = ++this.quoteRequestId;
    this.quotesLoading.set(true);
    this.quotesError.set('');
    // Never show last period's credit/amounts against the new period's list price while loading.
    this.quotes.set(null);
    this.plan.quotes(period).subscribe({
      next: (res) => {
        if (requestId !== this.quoteRequestId) return;
        this.quotes.set(res.quotes || null);
        this.quotesLoading.set(false);
      },
      error: (err) => {
        if (requestId !== this.quoteRequestId) return;
        this.quotesLoading.set(false);
        this.quotes.set(null);
        this.quotesError.set(extractApiError(err).message || 'We could not calculate your upgrade prices. Please try again.');
      },
    });
  }

  quoteFor(tierId: Plan): PlanQuote | null {
    const quotes = this.quotes();
    return quotes ? quotes[tierId] || null : null;
  }

  tierName(tier: Plan): string {
    return TIER_NAMES[tier] || tier;
  }

  money(minor: number, currency: string): string {
    return formatMoney(minor, currency);
  }

  dateLabel(value: string | null | undefined): string {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch {
      return d.toDateString();
    }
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
    const q = this.quoteFor(tier.id);
    if (!q) {
      if (this.isTrial() && tier.id === 'pro') return 'Upgrade to Pro now';
      if (tier.id === 'pro' && this.currentPlan() !== 'free') return 'Switch to Pro';
      return `Upgrade to ${tier.name}`;
    }
    if (!q.allowed) return 'Not available yet';
    const price = formatMoney(q.amountDueMinor, q.currency);
    if (q.preserveTrial) return `Start ${tier.name} after trial — ${price}`;
    if (q.changeType === 'extend') return `Extend +${q.periodDays} days — ${price}`;
    if (q.changeType === 'new') return `Upgrade to ${tier.name} — ${price}`;
    const base = q.changeType === 'period_upgrade' ? `Switch to ${tier.name} annual` : `Upgrade to ${tier.name}`;
    return q.amountDueMinor === 0 ? `${base} — ₦0 today` : `${base} — pay ${price} today`;
  }

  buttonDisabled(tier: PricingTier): boolean {
    const q = this.quoteFor(tier.id);
    if (!q) return this.quotesLoading() || this.upgrading() !== '' || this.verifying();
    return !q.allowed || this.upgrading() !== '' || this.verifying() || this.quotesLoading();
  }

  /** Human summary of an applied order (shown after Paystack verification or a ₦0 credit upgrade). */
  summaryText(o: PlanOrderSummary): string {
    const paid = formatMoney(o.amountDueMinor, o.currency);
    const valid = o.newRenewsAt ? this.dateLabel(o.newRenewsAt) : '';
    if (o.changeType === 'extend') {
      return `Added ${o.periodDays} days to your ${this.tierName(o.toTier)} plan — renews ${valid}. Paid today: ${paid}.`;
    }
    const periodWord = o.toPeriod === 'annual' ? 'annual' : 'monthly';
    let text = `You're on ${this.tierName(o.toTier)} (${periodWord}).`;
    if ((o.changeType === 'upgrade' || o.changeType === 'period_upgrade') && o.creditMinor > 0) {
      text += ` We applied ${formatMoney(o.creditMinor, o.currency)} credit from your unused ${this.tierName(o.fromTier)} time.`;
    }
    text += ` Paid today: ${paid}.`;
    if (valid) text += ` Valid until ${valid}.`;
    return text;
  }

  upgrade(tierId: Plan): void {
    if (this.upgrading() || this.verifying()) return;
    if (!this.paymentsReady()) {
      this.error.set("Card payments aren't set up yet. Message support on WhatsApp and we'll activate your plan manually.");
      return;
    }
    const q = this.quoteFor(tierId);
    if (q && !q.allowed) {
      this.error.set(q.blockedReason || 'This plan change is not available right now.');
      return;
    }
    this.error.set('');
    this.upgrading.set(tierId);
    this.plan.upgrade(tierId, this.period()).subscribe({
      next: (res) => {
        if (res.applied) {
          this.upgrading.set('');
          if (res.order) this.lastOrder.set(res.order);
          this.toast.success(`Plan updated — you're now on ${this.tierName(tierId)}!`);
          this.loadQuotes();
          try {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } catch {
            /* ignore */
          }
          return;
        }
        if (res.authorizationUrl) {
          window.location.href = res.authorizationUrl;
          return;
        }
        this.upgrading.set('');
        this.error.set('We could not start the secure checkout. Please try again.');
      },
      error: (err) => {
        this.upgrading.set('');
        const info = extractApiError(err);
        this.error.set(info.message);
        if (info.code === 'PLAN_CHANGE_NOT_ALLOWED' || info.code === 'PAYMENT_PROCESSING') this.loadQuotes();
      },
    });
  }

  private verifyReference(reference: string): void {
    this.verifying.set(true);
    this.error.set('');
    this.plan.verify(reference).subscribe({
      next: (res) => {
        this.verifying.set(false);
        if (res.order) {
          this.lastOrder.set(res.order);
          if (res.order.toPeriod) this.period.set(res.order.toPeriod);
        }
        this.toast.success('Payment confirmed — your plan is active! 🎉');
        this.router.navigate([], { queryParams: {}, replaceUrl: true });
        this.loadQuotes();
      },
      error: (err) => {
        this.verifying.set(false);
        this.error.set(extractApiError(err).message);
        this.loadQuotes();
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
          this.loadQuotes();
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
            this.loadQuotes();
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
        this.loadQuotes();
      },
      error: (err) => {
        this.devBusy.set(false);
        this.error.set(extractApiError(err).message);
      },
    });
  }
}
