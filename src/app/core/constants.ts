import { LayoutStyle, Plan, SavedCustomer, TemplateCatalogueItem, TemplateConfig } from './models';

export interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
}

export const CURRENCIES: CurrencyInfo[] = [
  { code: 'NGN', symbol: '₦', name: 'Nigerian Naira' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GHS', symbol: '₵', name: 'Ghana Cedi' },
  { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling' },
];

export function currencySymbol(code: string | null | undefined): string {
  return CURRENCIES.find((c) => c.code === code)?.symbol || '₦';
}

export const FOOTER_DEFAULT =
  'Goods bought in good condition are not returnable. Thank you for your patronage!';

export const BRAND_COLORS = ['#008751', '#0F172A', '#1D4ED8', '#B91C1C', '#7C3AED', '#B45309', '#0E7490', '#BE185D'];

export type LayoutOption = TemplateCatalogueItem;

/**
 * Template catalogue mirrored from backend/utils/templates.js (the server enforces the same
 * requiredPlan rules). The 3 base layouts are free; 5 Pro designs unlock on Pro/Business/trial
 * (8 designs on Pro); 2 Business-exclusive designs unlock on Business (10 designs total).
 */
export const LAYOUTS: LayoutOption[] = [
  {
    id: 'classic-booklet',
    name: 'Classic receipt booklet',
    short: 'Booklet',
    description: 'Refined traditional booklet with clean ruled tables, signature boxes and a bold total — a familiar receipt format that works in any shop.',
    requiredPlan: 'free',
    badge: '',
    printFamily: 'a4',
  },
  {
    id: 'modern-corporate',
    name: 'Modern corporate',
    short: 'Modern',
    description: 'Clean corporate layout with a colour accent bar, structured document details and a sleek summary box.',
    requiredPlan: 'free',
    badge: '',
    printFamily: 'a4',
  },
  {
    id: 'thermal-pos',
    name: 'Shop slip (thermal)',
    short: 'Shop slip',
    description: 'Narrow, high-clarity shop slip sized for phone screens and 80mm thermal printers.',
    requiredPlan: 'free',
    badge: '',
    printFamily: 'thermal',
  },
  {
    id: 'metro-minimal',
    name: 'Metro Minimal',
    short: 'Metro',
    description: 'Airy, gallery-style layout with fine rules, a framed customer block and a large clean total — for modern shops, salons and consultants.',
    requiredPlan: 'pro',
    badge: 'PRO',
    printFamily: 'a4',
  },
  {
    id: 'emerald-bold',
    name: 'Emerald Bold',
    short: 'Bold',
    description: 'Full-colour brand header and a bold total block — built for electronics, appliance and retail counters.',
    requiredPlan: 'pro',
    badge: 'PRO',
    printFamily: 'a4',
  },
  {
    id: 'executive-letterhead',
    name: 'Executive Letterhead',
    short: 'Executive',
    description: 'Formal serif letterhead with double rules and a boxed summary for corporate suppliers, contractors and professional firms.',
    requiredPlan: 'pro',
    badge: 'PRO',
    printFamily: 'a4',
  },
  {
    id: 'global-invoice',
    name: 'Global Invoice',
    short: 'Global',
    description: 'Structured international invoice with a dedicated document panel, clear tax summary and payment details — ready for cross-border and B2B billing.',
    requiredPlan: 'pro',
    badge: 'PRO',
    printFamily: 'a4',
  },
  {
    id: 'studio-serif',
    name: 'Studio Serif',
    short: 'Studio',
    description: 'Editorial serif design with elegant typography and generous spacing — for boutiques, creative studios, hospitality and premium services.',
    requiredPlan: 'pro',
    badge: 'PRO',
    printFamily: 'a4',
  },
  {
    id: 'heritage-booklet',
    name: 'Heritage Booklet',
    short: 'Heritage',
    description: 'Ornamental double-rule booklet with an embossed monogram and premium summary — for established retailers, dealers and high-value businesses.',
    requiredPlan: 'business',
    badge: 'BUSINESS',
    printFamily: 'a4',
  },
  {
    id: 'noir-prestige',
    name: 'Noir Prestige',
    short: 'Noir',
    description: 'Luxury dark-panel design with refined serif accents and a statement total — for high-end retail, hospitality and private practices.',
    requiredPlan: 'business',
    badge: 'BUSINESS',
    printFamily: 'a4',
  },
];

export const LAYOUT_BY_ID: Record<LayoutStyle, LayoutOption> = LAYOUTS.reduce(
  (acc, layout) => {
    acc[layout.id] = layout;
    return acc;
  },
  {} as Record<LayoutStyle, LayoutOption>
);

export function isKnownLayout(value: unknown): value is LayoutStyle {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(LAYOUT_BY_ID, value);
}

/** A4 designs use full-page PDF; thermal designs print as an 80mm slip. */
export function isThermalLayout(layout: string | null | undefined): boolean {
  return isKnownLayout(layout) && LAYOUT_BY_ID[layout].printFamily === 'thermal';
}

export function requiredPlanLabel(plan: Plan): string {
  if (plan === 'business') return 'Business';
  if (plan === 'pro') return 'Pro';
  if (plan === 'starter') return 'Starter';
  return 'Free';
}

const PLAN_RANK: Record<Plan, number> = { free: 0, starter: 1, pro: 2, business: 3 };

/** Whether a resolved plan (effectivePlan — trial counts as Pro) includes this design. */
export function layoutAllowedOnPlan(layout: string | null | undefined, plan: Plan | null | undefined): boolean {
  if (!isKnownLayout(layout)) return false;
  const need = LAYOUT_BY_ID[layout].requiredPlan;
  return (PLAN_RANK[plan || 'free'] ?? 0) >= PLAN_RANK[need];
}

/** Layout to render for a new invoice: saved choice if allowed, otherwise Classic booklet. */
export function effectiveLayoutForPlan(
  layout: string | null | undefined,
  plan: Plan | null | undefined
): LayoutStyle {
  if (!isKnownLayout(layout)) return 'classic-booklet';
  return layoutAllowedOnPlan(layout, plan) ? layout : 'classic-booklet';
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: 'Cash',
  transfer: 'Bank transfer',
  pos: 'POS',
  online: 'Online (Paystack)',
  other: 'Other',
};

export const STATUS_LABELS: Record<string, string> = {
  PAID: 'Paid ✓',
  PARTIAL: 'Partly paid',
  UNPAID: 'Not paid yet',
};

export const DOC_TYPE_LABELS: Record<string, string> = {
  INVOICE: 'Bill (Invoice) — request for payment',
  RECEIPT: 'Receipt — proof of payment',
};

export const SIGNATURE_STYLES: { id: 'classic' | 'casual' | 'minimal'; label: string; hint: string }[] = [
  { id: 'classic', label: 'Classic script', hint: 'Flowing handwritten look' },
  { id: 'casual', label: 'Casual script', hint: 'Bolder signature style' },
  { id: 'minimal', label: 'Minimal (typed)', hint: 'Clean italic serif' },
];

export function defaultTemplateConfig(partial: Partial<TemplateConfig> = {}): TemplateConfig {
  return {
    layoutStyle: isKnownLayout(partial.layoutStyle) ? partial.layoutStyle : 'classic-booklet',
    primaryColor: partial.primaryColor || '#008751',
    headerAlignment: partial.headerAlignment || 'center',
    showBorderGrid: partial.showBorderGrid ?? true,
    showWatermark: partial.showWatermark ?? true,
    bankDetails: {
      bankName: partial.bankDetails?.bankName || '',
      accountName: partial.bankDetails?.accountName || '',
      accountNumber: partial.bankDetails?.accountNumber || '',
    },
    footerNote: partial.footerNote ?? FOOTER_DEFAULT,
  };
}


/** Demo business used by the "Load sample business" button in the Mirror Setup wizard. */
export const SAMPLE_BUSINESS = {
  businessName: 'Chinedu & Sons Building Materials',
  tagline: 'Dealers in all kinds of Plumbing & Electrical Fittings',
  address: '14 Market Road, Ariaria, Aba, Abia State',
  phones: ['08031234567', '08099887766'],
  email: 'sales@chinedusons.ng',
  rcNumber: 'RC-1234567',
  currencyCode: 'NGN',
  templateConfig: defaultTemplateConfig({
    layoutStyle: 'classic-booklet',
    primaryColor: '#008751',
    headerAlignment: 'center',
    bankDetails: {
      bankName: 'Zenith Bank',
      accountName: 'Chinedu & Sons Building Materials',
      accountNumber: '1012345678',
    },
  }),
  savedItems: [
    { description: 'Cement (50kg bag)', defaultUnitPriceMinor: 950000 },
    { description: 'PVC Pipe 1 inch', defaultUnitPriceMinor: 320000 },
    { description: 'Electric Cable 2.5mm (roll)', defaultUnitPriceMinor: 1850000 },
    { description: 'Pop ceiling nail', defaultUnitPriceMinor: 150000 },
  ],
  savedCustomers: [
    { name: 'Adeola Furniture Stores', phone: '08023456789', email: '', address: '22 Mosque Street, Aba' },
    { name: 'Mr. Emeka Nwosu', phone: '07065432109', email: '', address: 'Umuola, Aba' },
  ] as SavedCustomer[],
};
