import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlanService } from '../../core/plan.service';
import { PlanPeriod, PricingTier } from '../../core/models';
import { FALLBACK_FREE_LIMIT, FALLBACK_TIERS, FALLBACK_TRIAL_DAYS, PRICING_COMPARISON, PRICING_FAQS } from '../../core/seo-content';
import { SITE_URL } from '../../core/seo.service';
import { ShareBarComponent } from '../../shared/share-bar/share-bar';
import { formatNairaFallback } from '../landing/landing.helpers';

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [RouterLink, ShareBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page pricing-page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a routerLink="/">Home</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Pricing</span>
      </nav>

      <header class="pricing-hero">
        <span class="badge badge-paid">Simple, honest pricing</span>
        <h1 class="h1">Pricing built for Nigerian businesses</h1>
        <p class="muted lead">
          Start free with up to {{ freeLimit() }} invoices or receipts each month. Every new account gets full Pro
          access free for {{ trialDays() }} days from sign-up — including Team &amp; locations (staff logins across up to
          3 branches) — no card needed. Pay only when you need more.
        </p>
        <div class="hero-actions">
          <a class="btn btn-primary btn-lg" routerLink="/auth" [queryParams]="{ mode: 'register' }">Start {{ trialDays() }}-day free trial</a>
          <a class="btn btn-outline btn-lg" routerLink="/guides">Read the guides</a>
        </div>
      </header>

      <div class="billing-toggle" role="group" aria-label="Billing period">
        <button type="button" class="toggle-btn" [class.active]="billing() === 'monthly'" [attr.aria-pressed]="billing() === 'monthly'" (click)="setBilling('monthly')">
          Monthly
        </button>
        <button type="button" class="toggle-btn" [class.active]="billing() === 'annual'" [attr.aria-pressed]="billing() === 'annual'" (click)="setBilling('annual')">
          Annual <span class="badge badge-pro">2 months free</span>
        </button>
      </div>

      <div class="pricing-grid">
        @for (tier of tiers(); track tier.id) {
          <article class="card price-card" [class.price-pro]="tier.id === 'pro'">
            @if (tier.id === 'pro') {
              <span class="badge badge-pro price-badge">MOST POPULAR</span>
            }
            <h2 class="price-name">{{ tier.name }}</h2>
            <div class="price-amount">{{ priceLabel(tier) }}<span>{{ periodLabel(tier) }}</span></div>
            <div class="muted small">{{ annualNote(tier) }}</div>
            <p class="muted">{{ tier.tagline }}</p>
            <ul class="price-list">
              @for (f of tier.features; track f) {
                <li><span aria-hidden="true">✓</span> {{ f }}</li>
              }
            </ul>
            @if (tier.id === 'pro') {
              <a class="btn btn-primary btn-block" routerLink="/auth" [queryParams]="{ mode: 'register' }">Start {{ trialDays() }}-day free trial</a>
              <p class="hint text-center">No card needed · full Pro access + Team &amp; locations for {{ trialDays() }} days</p>
            } @else if (tier.id === 'free') {
              <a class="btn btn-outline btn-block" routerLink="/auth" [queryParams]="{ mode: 'register' }">Start Free</a>
            } @else {
              <a class="btn btn-outline btn-block" routerLink="/auth" [queryParams]="{ mode: 'register' }">Start Free, upgrade anytime</a>
            }
          </article>
        }
      </div>

      <section class="card compare-card" aria-labelledby="compare-title">
        <h2 class="h2" id="compare-title">Compare all plans</h2>
        <div class="compare-wrap">
          <table class="compare-table">
            <thead>
              <tr>
                <th scope="col">Feature</th>
                <th scope="col">Free</th>
                <th scope="col">Starter</th>
                <th scope="col">Pro</th>
                <th scope="col">Business</th>
              </tr>
            </thead>
            <tbody>
              @for (row of comparison; track row.feature) {
                <tr>
                  <th scope="row">{{ row.feature }}</th>
                  @for (value of row.values; track $index) {
                    <td [class.yes]="value === '✓'">{{ value }}</td>
                  }
                </tr>
              }
              <tr>
                <th scope="row">{{ trialDays() }}-day Pro trial at sign-up</th>
                <td class="yes">✓</td>
                <td class="yes">✓</td>
                <td class="yes">✓</td>
                <td class="yes">✓</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="hint">
          All prices are in Nigerian Naira (₦). Paid plans are billed through Paystack — card, bank transfer, USSD or QR.
          Annual billing gives you 2 months free.
        </p>
      </section>

      <section class="faq-section" aria-labelledby="pricing-faq-title">
        <h2 class="h2 text-center" id="pricing-faq-title">Pricing questions</h2>
        <div class="faq-list">
          @for (item of faqs; track item.q) {
            <details class="card faq-item">
              <summary>{{ item.q }}</summary>
              <p class="muted">{{ item.a }}</p>
            </details>
          }
        </div>
      </section>

      <section class="card cta-card">
        <h2 class="h3">Ready to send your first invoice?</h2>
        <p class="muted">Create a free account in under a minute and get full Pro access for {{ trialDays() }} days.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" routerLink="/auth" [queryParams]="{ mode: 'register' }">Get started free</a>
          <a class="btn btn-outline" routerLink="/help">Help &amp; FAQ</a>
        </div>
      </section>

      <div class="share-cta card">
        <app-share-bar
          [url]="shareUrl"
          [text]="shareText"
          title="Receipts.online pricing"
          campaign="pricing"
          label="Share these plans"
        />
      </div>
    </div>
  `,
  styles: [
    `
      .pricing-page {
        padding-bottom: 40px;
      }
      .crumbs {
        display: flex;
        gap: 8px;
        align-items: center;
        font-size: 13px;
        color: var(--muted);
        margin-bottom: 12px;
      }
      .crumbs a {
        color: var(--brand-ink);
        text-decoration: none;
        font-weight: 600;
      }
      .pricing-hero {
        text-align: center;
        max-width: 760px;
        margin: 0 auto 18px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }
      .pricing-hero .lead {
        font-size: 16px;
        line-height: 1.55;
        margin: 0;
      }
      .hero-actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        justify-content: center;
        margin-top: 6px;
      }
      .billing-toggle {
        display: flex;
        justify-content: center;
        gap: 8px;
        margin: 14px 0 18px;
      }
      .toggle-btn {
        border: 1px solid var(--border);
        background: var(--card);
        color: var(--ink);
        border-radius: 999px;
        padding: 8px 16px;
        font-weight: 700;
        font-size: 14px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .toggle-btn.active {
        background: var(--primary-bg);
        border-color: var(--primary-bg);
        color: var(--on-primary);
      }
      .toggle-btn.active .badge-pro {
        background: rgba(4, 36, 26, 0.14);
        color: var(--on-primary);
        border-color: transparent;
      }
      .pricing-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 14px;
        align-items: stretch;
      }
      .price-card {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 20px 18px;
      }
      .price-pro {
        border: 2px solid var(--brand);
        box-shadow: 0 10px 26px rgba(16, 185, 129, 0.16);
      }
      .price-badge {
        position: absolute;
        top: -11px;
        right: 14px;
      }
      .price-name {
        margin: 0;
        font-size: 18px;
      }
      .price-amount {
        font-size: 28px;
        font-weight: 800;
        color: var(--ink);
        line-height: 1.1;
      }
      .price-amount span {
        font-size: 13px;
        font-weight: 600;
        color: var(--muted);
        margin-left: 2px;
      }
      .price-list {
        list-style: none;
        margin: 4px 0 8px;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 13.5px;
        flex: 1;
      }
      .price-list li {
        display: flex;
        gap: 6px;
        align-items: flex-start;
      }
      .price-list li span {
        color: var(--brand);
        font-weight: 800;
      }
      .compare-card {
        margin-top: 22px;
      }
      .compare-card h2 {
        margin: 0 0 10px;
      }
      .compare-wrap {
        overflow-x: auto;
      }
      .compare-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13.5px;
        min-width: 560px;
      }
      .compare-table th,
      .compare-table td {
        text-align: left;
        padding: 9px 8px;
        border-bottom: 1px solid var(--border);
      }
      .compare-table thead th {
        font-size: 12px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--muted);
      }
      .compare-table tbody th {
        font-weight: 600;
      }
      .compare-table td {
        color: var(--muted);
      }
      .compare-table td.yes {
        color: var(--brand-ink);
        font-weight: 800;
      }
      .faq-section {
        margin-top: 26px;
      }
      .faq-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 12px;
      }
      .faq-item {
        padding: 0;
      }
      .faq-item summary {
        cursor: pointer;
        padding: 14px 16px;
        font-weight: 700;
        font-size: 15px;
      }
      .faq-item p {
        margin: 0;
        padding: 0 16px 14px;
        font-size: 14px;
      }
      .cta-card {
        margin-top: 26px;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .cta-card h2,
      .cta-card p {
        margin: 0;
      }
      .share-cta {
        margin-top: 14px;
      }
      @media (max-width: 960px) {
        .pricing-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (max-width: 560px) {
        .pricing-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class PricingPage {
  private plan = inject(PlanService);

  readonly billing = signal<PlanPeriod>('monthly');
  readonly trialDays = computed(() => this.plan.pricing()?.trial?.days ?? FALLBACK_TRIAL_DAYS);
  readonly freeLimit = computed(() => this.plan.pricing()?.free.limit ?? FALLBACK_FREE_LIMIT);
  readonly tiers = computed<PricingTier[]>(() => this.plan.pricing()?.tiers ?? FALLBACK_TIERS);
  readonly comparison = PRICING_COMPARISON;
  readonly faqs = PRICING_FAQS;
  readonly shareUrl = `${SITE_URL}/pricing`;
  readonly shareText =
    'Simple Naira pricing for Nigerian businesses from Receipts.online — Free up to 10 invoices a month, Starter ₦1,000, Pro ₦2,500, Business ₦7,500, with a 14-day Pro trial at sign-up.';

  setBilling(period: PlanPeriod): void {
    this.billing.set(period);
  }

  priceLabel(tier: PricingTier): string {
    const annual = this.billing() === 'annual' && tier.id !== 'free';
    return formatNairaFallback(annual ? tier.annualPriceNgn : tier.priceNgn);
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
}
