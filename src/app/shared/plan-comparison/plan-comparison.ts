import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Plan, PricingTier } from '../../core/models';
import { FALLBACK_TIERS } from '../../core/seo-content';

export interface PlanComparisonRow {
  label: string;
  cells: [string, string, string, string];
  /** Visually emphasise the row (e.g. the Business Team & locations feature). */
  featured?: boolean;
}

const TIER_ORDER: Plan[] = ['free', 'starter', 'pro', 'business'];

/**
 * Tier comparison matrix used on the landing page, /upgrade and /pricing.
 *
 * Headers, prices, monthly invoice limits, reminder SMS allowances and online-payment
 * fees come from the live /public/pricing payload (with static fallbacks). Feature
 * availability rows mirror backend/services/entitlements.js.
 */
@Component({
  selector: 'app-plan-comparison',
  standalone: true,
  templateUrl: './plan-comparison.html',
  styleUrl: './plan-comparison.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlanComparisonComponent {
  readonly tiers = input<PricingTier[]>(FALLBACK_TIERS);
  readonly trialDays = input<number>(14);

  readonly columns = computed<PricingTier[]>(() => {
    const live = this.tiers() || [];
    return TIER_ORDER.map(
      (id) => live.find((tier) => tier.id === id) || FALLBACK_TIERS.find((tier) => tier.id === id) || FALLBACK_TIERS[0]
    );
  });

  readonly rows = computed<PlanComparisonRow[]>(() => {
    const cols = this.columns();
    const map = (fn: (tier: PricingTier) => string): [string, string, string, string] => [
      fn(cols[0]),
      fn(cols[1]),
      fn(cols[2]),
      fn(cols[3]),
    ];
    const limitText = (tier: PricingTier) => (tier.limit === null || tier.limit === undefined ? 'Unlimited' : `${tier.limit}`);
    const reminderText = (tier: PricingTier) =>
      tier.reminderSmsPerMonth > 0 ? `Email + ${tier.reminderSmsPerMonth} SMS/mo` : '—';
    const feeText = (tier: PricingTier) => {
      const pct = (Number(tier.onlineFeeBps) || 0) / 100;
      return `${parseFloat(pct.toFixed(2))}%`;
    };

    return [
      { label: 'Invoices / month', cells: map(limitText) },
      { label: 'Receipt designs', cells: ['3 base', '3 base', '8 (3 base + 5 Pro)', '10 (all + Heritage & Noir)'] },
      { label: 'SMS sharing', cells: ['—', '✓', '✓', '✓'] },
      { label: 'Auto payment reminders', cells: map(reminderText) },
      { label: 'Custom logo / stamp-signature', cells: ['—', '✓', '✓', '✓'] },
      { label: 'Remove “Powered by Receipts.online”', cells: ['—', '—', '✓', '✓'] },
      { label: 'CSV export (invoices + payments)', cells: ['—', '—', '—', '✓'] },
      {
        label: 'Team & locations (staff logins)',
        cells: ['—', '—', '—', '✓ 5 staff · 3 locations'],
        featured: true,
      },
      { label: 'Online payment fee', cells: map(feeText) },
      { label: 'Support', cells: ['Standard', 'Standard', 'Priority WhatsApp', 'Priority WhatsApp'] },
    ];
  });

  readonly notes = computed<string[]>(() => [
    `Every new account gets a ${this.trialDays()}-day Pro trial: unlimited invoices, 8 designs (3 base + 5 Pro), custom logo & stamp, SMS sharing, automatic reminders (20-SMS fair-use cap), no footer and Team & locations (5 staff · 3 locations). CSV export and the Heritage Booklet / Noir Prestige designs are Business-only.`,
    'Team & locations is included on Business and during the active trial — staff logins pause if Business lapses and resume when it is active again.',
    'Annual billing gives 2 months free (10× monthly). Free receipts show a monogram with your initials and an automatic “PAID — business name” stamp.',
  ]);

  /** Compact price shown in the column header, e.g. ₦1,000/mo · ₦10k/yr (₦0 for Free). */
  priceText(tier: PricingTier): string {
    const monthly = Math.round(Number(tier.priceNgn) || 0);
    if (monthly <= 0) return '₦0';
    const annual = Math.round(Number(tier.annualPriceNgn) || monthly * 10);
    const monthlyLabel = `₦${monthly.toLocaleString('en-NG')}/mo`;
    const annualLabel =
      annual % 1000 === 0 ? `₦${(annual / 1000).toLocaleString('en-NG')}k/yr` : `₦${annual.toLocaleString('en-NG')}/yr`;
    return `${monthlyLabel} · ${annualLabel}`;
  }
}
