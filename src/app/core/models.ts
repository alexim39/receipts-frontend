export type Plan = 'free' | 'starter' | 'pro' | 'business';
export type PlanPeriod = 'monthly' | 'annual';
export type DocumentType = 'INVOICE' | 'RECEIPT';
export type InvoiceStatus = 'UNPAID' | 'PARTIAL' | 'PAID';
export type PaymentMethod = 'cash' | 'transfer' | 'pos' | 'online' | 'other';
export type LayoutStyle =
  | 'classic-booklet'
  | 'modern-corporate'
  | 'thermal-pos'
  | 'metro-minimal'
  | 'emerald-bold'
  | 'executive-letterhead'
  | 'global-invoice'
  | 'studio-serif'
  | 'heritage-booklet'
  | 'noir-prestige';
export type TemplateRequiredPlan = 'free' | 'pro' | 'business';
export type TemplatePrintFamily = 'a4' | 'thermal';
export type SignatureStyle = 'classic' | 'casual' | 'minimal';
export type SignatureImagePlacement = 'above' | 'instead';

/** Owner's editable digital-signature settings (stored on the business profile). */
export interface SignatureConfig {
  enabled: boolean;
  displayName: string;
  title: string;
  email: string;
  phone: string;
  showEmail: boolean;
  showPhone: boolean;
  style: SignatureStyle;
  imagePlacement: SignatureImagePlacement;
}

/** Frozen signature snapshot rendered on an invoice/receipt. */
export interface SignatureSnapshot {
  enabled?: boolean;
  displayName: string;
  title?: string;
  email?: string;
  phone?: string;
  style?: SignatureStyle;
  imagePlacement?: SignatureImagePlacement;
  signedAt?: string | null;
  ref?: string;
}

/** Optional customer signature (saved to receipt or applied to a download only). */
export interface CustomerSignature {
  displayName: string;
  email?: string;
  phone?: string;
  style?: SignatureStyle;
  signedAt?: string | null;
  ref?: string;
}

export interface EntitlementFeatures {
  customBranding: boolean;
  smsSharing: boolean;
  automatedReminders: boolean;
  hideFooter: boolean;
  csvExport: boolean;
  prioritySupport: boolean;
  /** Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice & Studio Serif (Pro, Business, trial). */
  premiumTemplates: boolean;
  /** Heritage Booklet & Noir Prestige (Business only). */
  businessTemplates: boolean;
  /** Staff logins & multiple locations (Business plan, plus the active 14-day Pro trial). */
  teamManagement: boolean;
  onlinePayments: boolean;
  onlineFeeBps: number;
}

export interface TrialInfo {
  enabled: boolean;
  days: number;
  plan: Plan;
  smsFairUse: number;
}

export interface EntitlementState {
  plan: Plan;
  effectivePlan: Plan;
  planName: string;
  isPaid: boolean;
  isTrial: boolean;
  /** True for Pro/Business or an active Pro trial (no-footer & priority-support tier). */
  isPro: boolean;
  planPeriod: PlanPeriod;
  limits: { monthlyInvoices: number | null; reminderSmsPerMonth: number };
  features: EntitlementFeatures;
  trial: TrialInfo & {
    active: boolean;
    used: boolean;
    startedAt: string | null;
    endsAt: string | null;
    /** Whole WAT calendar days remaining: 14 on sign-up day, 13 next day, 0 on the final day. */
    daysLeft: number;
    /** True on the final calendar day while the trial is still active. */
    endsToday: boolean;
    /** True once a sign-up trial has run out and the account is back on Free. */
    expired: boolean;
    available: boolean;
  };
}

export interface User {
  id: string;
  fullName: string;
  phone: string;
  phoneVerified: boolean;
  email: string;
  /** True after the user confirms the 6-digit code sent to this email (lets email-matched receipts appear in My receipts). */
  emailVerified?: boolean;
  role?: 'user' | 'admin';
  isAdmin?: boolean;
  /** 'owner' = normal business account; 'staff' = receptionist login created by a Business owner/trial. */
  accountType?: 'owner' | 'staff';
  /** True when a staff member must choose a new password before using the workspace. */
  mustChangePassword?: boolean;
  /** Staff accounts only: business they work for + assigned locations (inherits the owner's plan). */
  staff?: {
    businessId: string | null;
    businessName: string;
    role: string;
    locationIds: string[];
    status: 'active' | 'disabled';
  } | null;
  plan: Plan;
  planRenewsAt: string | null;
  onboardingCompleted: boolean;
  largeTextMode: boolean;
  entitlements?: EntitlementState;
  createdAt?: string;
}

/** A branch/office of the business (Business plan + 14-day trial, max 3). */
export interface BusinessLocation {
  id: string;
  name: string;
  address: string;
  phone: string;
}

/** Frozen branch details shown on a receipt issued from a location. */
export interface LocationSnapshot {
  name: string;
  address: string;
  phone: string;
}

/** Internal attribution of who issued a receipt (never shown to customers). */
export interface IssuedByInfo {
  userId: string | null;
  fullName: string;
  role: 'owner' | 'receptionist';
}

export interface TeamLimits {
  staff: number;
  locations: number;
}

export interface TeamStaffMember {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  locationIds: string[];
  locationNames: string[];
  status: 'active' | 'disabled';
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string | null;
}

export interface TeamOverview {
  enabled: boolean;
  isTrial: boolean;
  effectivePlan: Plan;
  planName: string;
  limits: TeamLimits;
  usage: { staff: number; locations: number };
  locations: BusinessLocation[];
  staff: TeamStaffMember[];
}

export interface BankDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
}

export interface TemplateConfig {
  layoutStyle: LayoutStyle;
  primaryColor: string;
  headerAlignment: 'left' | 'center';
  showBorderGrid: boolean;
  showWatermark: boolean;
  bankDetails: BankDetails;
  footerNote: string;
}

export interface SavedItem {
  description: string;
  defaultUnitPriceMinor: number;
}

export interface SavedCustomer {
  name: string;
  phone: string;
  email: string;
  address: string;
}

export interface Business {
  id?: string;
  businessName: string;
  tagline: string;
  address: string;
  phones: string[];
  email: string;
  rcNumber: string;
  currencyCode: string;
  currencySymbol?: string;
  logoUrl: string | null;
  stampOrSignatureUrl: string | null;
  savedItems: SavedItem[];
  savedCustomers: SavedCustomer[];
  templateConfig: TemplateConfig;
  signatureConfig?: SignatureConfig;
  automatedReminders?: boolean;
  /** Whether invoice links show a Pay online button when a payout account is active. */
  onlinePaymentsEnabled?: boolean;
  /** Branches/offices (owner sees all; staff only their assigned locations). */
  locations?: BusinessLocation[];
}

/** Owner-visible payout account for online invoice payments (settles via Paystack subaccount). */
export interface PaymentAccountView {
  status: 'active' | 'disabled';
  provider: string;
  subaccountCode: string;
  businessName: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  connectedAt?: string | null;
  updatedAt?: string | null;
}

export interface PaymentAccountSummary {
  paymentAccount: PaymentAccountView | null;
  configured: boolean;
  providerReady?: boolean;
  featureEnabled?: boolean;
  acceptOnlinePayments: boolean;
  feeBps: number;
}

export interface BankOption {
  name: string;
  code: string;
}

/** Result of confirming an online payment (Paystack verify) on the public invoice. */
export interface PublicPaymentResult {
  reference: string;
  amountMinor: number;
  creditedMinor?: number;
  status: InvoiceStatus;
  alreadyProcessed: boolean;
  alreadyPaid: boolean;
  extraMinor?: number;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPriceMinor: number;
  totalMinor?: number;
}

export interface Customer {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
}

export interface PaymentEntry {
  _id: string;
  amountMinor: number;
  type: 'payment' | 'reversal';
  method: PaymentMethod;
  reference?: string;
  clientRequestId?: string;
  reversalOf?: string;
  provider?: string;
  providerReference?: string;
  paidAt: string;
}

/** Frozen business snapshot stored on an issued invoice. */
export interface BusinessSnapshot {
  businessName: string;
  tagline: string;
  address: string;
  phones: string[];
  email: string;
  rcNumber: string;
  currencyCode: string;
  logoUrl: string | null;
  stampOrSignatureUrl: string | null;
  templateConfig: TemplateConfig;
  signature?: SignatureSnapshot | null;
  /** Branch/office details frozen at issue time (null for main-office receipts). */
  location?: LocationSnapshot | null;
  capturedAt?: string;
}

export interface Invoice {
  id: string;
  documentType: DocumentType;
  invoiceNumber: string;
  receiptNumber: string | null;
  publicSlug: string;
  shareRevoked: boolean;
  /** Branch/location + internal issuer attribution (owner/staff only — never in the public payload). */
  locationId?: string | null;
  locationName?: string;
  issuedBy?: IssuedByInfo | null;
  customer: Customer;
  issueDate: string;
  dueDate: string | null;
  items: InvoiceItem[];
  subTotalMinor: number;
  discountMinor: number;
  vatRate: number;
  vatAmountMinor: number;
  grandTotalMinor: number;
  amountPaidMinor: number;
  balanceDueMinor: number;
  status: InvoiceStatus;
  payments: PaymentEntry[];
  paymentClaimed: boolean;
  paymentClaimedAt?: string | null;
  lastReminderSentAt: string | null;
  businessSnapshot: BusinessSnapshot;
  customerSignature?: CustomerSignature | null;
  notes: string;
  isDeleted?: boolean;
  finalizedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  currencyCode: string;
  currencySymbol: string;
  isOverdue?: boolean;
}

/** Compact frozen branding/layout summary for dashboard grid thumbnails. */
export interface InvoicePreviewInfo {
  businessName: string;
  tagline: string;
  logoUrl: string | null;
  layoutStyle: string;
  primaryColor: string;
  headerAlignment: 'left' | 'center';
  showWatermark: boolean;
  showBorderGrid: boolean;
}

export interface InvoiceListItem {
  id: string;
  documentType: DocumentType;
  invoiceNumber: string;
  receiptNumber: string | null;
  customerName: string;
  grandTotalMinor: number;
  amountPaidMinor: number;
  balanceDueMinor: number;
  status: InvoiceStatus;
  /** Latest active payment method (e.g. 'online') — shows a "Paid online" badge. */
  lastPaymentMethod?: PaymentMethod | '';
  paidOnline?: boolean;
  issueDate: string;
  dueDate: string | null;
  dueState: 'overdue' | 'due-soon' | null;
  publicSlug: string | null;
  shareRevoked: boolean;
  paymentClaimed: boolean;
  lastReminderSentAt: string | null;
  /** Branch/location name + internal issuer attribution (owner dashboard / staff workspace). */
  locationId?: string | null;
  locationName?: string;
  issuedBy?: IssuedByInfo | null;
  finalizedAt: string;
  currencyCode: string;
  currencySymbol: string;
  /** Frozen branding/layout summary for the dashboard grid paper thumbnail (list API). */
  preview?: InvoicePreviewInfo;
}

/** Context attached to empty list responses so the UI can show the right empty state. */
export interface ListMeta {
  reason: string;
  next_action: string;
  search?: { query: string; suggestions: string[] };
}

/** Server-provided next-step hints returned after invoice/payment actions. */
export interface InvoiceNextSteps {
  invoice_id: string;
  invoice_number: string;
  status: InvoiceStatus;
  balance_due_minor: number;
  document_type: DocumentType;
  public_link: string | null;
  next_action: 'share_invoice' | 'share_receipt' | 'regenerate_link' | string;
  payment_replayed?: boolean;
}

export interface InvoiceListResponse {
  items: InvoiceListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore?: boolean;
  nextCursor?: string | null;
  meta?: ListMeta;
  currencyCode: string;
  currencySymbol: string;
}

export interface Quota {
  plan: Plan;
  planName?: string;
  isTrial?: boolean;
  isPaid?: boolean;
  trialEndsAt?: string | null;
  limit: number | null;
  used: number;
  remaining: number | null;
  month: string;
  resetsOn: string;
}

export interface Stats {
  month: string;
  totalBilledMinor: number;
  totalCollectedMinor: number;
  pendingBalanceMinor: number;
  totalIssued: number;
  counts: { all: number; paid: number; partial: number; unpaid: number };
  quota: Quota;
  currencyCode: string;
  currencySymbol: string;
}

export interface PublicBusiness {
  businessName: string;
  tagline: string;
  address: string;
  phones: string[];
  email: string;
  rcNumber: string;
  logoUrl: string | null;
  stampOrSignatureUrl: string | null;
  signature?: SignatureSnapshot | null;
  /** Branch/office contact details for this receipt (null for main-office receipts). */
  location?: LocationSnapshot | null;
  /** False on Pro/Business (or trial) accounts — hides the "Powered by Receipts.online" footer. */
  showFooter?: boolean;
  templateConfig: TemplateConfig;
}

export interface PublicInvoice {
  documentType: DocumentType;
  invoiceNumber: string;
  receiptNumber: string | null;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string | null;
  customer: { name: string; address: string };
  items: InvoiceItem[];
  subTotalMinor: number;
  discountMinor: number;
  vatRate: number;
  vatAmountMinor: number;
  grandTotalMinor: number;
  amountPaidMinor: number;
  balanceDueMinor: number;
  notes: string;
  paymentClaimed: boolean;
  /** True when the customer can pay the outstanding balance online (Paystack) on this link. */
  canPayOnline?: boolean;
  customerSignature?: CustomerSignature | null;
  currencyCode: string;
  currencySymbol: string;
}

export interface PublicInvoicePayload {
  invoice: PublicInvoice;
  business: PublicBusiness;
}

/* ---------------- Buyer wallet ("My receipts") ---------------- */

export interface BuyerIdentity {
  phone: string;
  phoneVerified: boolean;
  email: string;
  emailVerified: boolean;
}

export interface BuyerCurrencyTotal {
  currencyCode: string;
  currencySymbol: string;
  totalPaidMinor: number;
  count: number;
}

export interface BuyerSummary {
  totalReceipts: number;
  paidReceipts: number;
  sellersCount: number;
  totalsByCurrency: BuyerCurrencyTotal[];
  /** Receipts sent to this account's email while it is still unverified. */
  pendingEmailReceipts: number;
  identity: BuyerIdentity;
}

export interface BuyerReceiptItem {
  id: string;
  documentType: DocumentType;
  invoiceNumber: string;
  receiptNumber: string | null;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string | null;
  dueState?: 'overdue' | 'due-soon' | null;
  grandTotalMinor: number;
  amountPaidMinor: number;
  balanceDueMinor: number;
  currencyCode: string;
  currencySymbol: string;
  businessName: string;
  businessLogoUrl: string | null;
  /** Frozen seller branding/layout summary for My receipts grid thumbnails. */
  preview?: InvoicePreviewInfo;
  autoMatched: boolean;
  savedManually: boolean;
  source: 'phone' | 'email' | 'saved';
  publicSlug: string | null;
  linkActive: boolean;
  finalizedAt: string | null;
}

export interface BuyerReceiptsPage {
  items: BuyerReceiptItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore?: boolean;
  nextCursor?: string | null;
  meta?: ListMeta;
}

export interface BuyerReceiptDetail extends PublicInvoicePayload {
  receipt: {
    id: string;
    autoMatched: boolean;
    savedManually: boolean;
    source: 'phone' | 'email' | 'saved';
    publicSlug: string | null;
    linkActive: boolean;
    finalizedAt: string | null;
  };
}

export interface BuyerLookup {
  exists: boolean;
  ownInvoice: boolean;
  autoMatched: boolean;
  savedManually: boolean;
  inWallet: boolean;
  id: string | null;
}

export interface PricingTier {
  id: Plan;
  name: string;
  tagline: string;
  priceNgn: number;
  priceMinor: number;
  annualPriceNgn: number;
  annualPriceMinor: number;
  currency: string;
  currencySymbol: string;
  period: string;
  limit: number | null;
  features: string[];
  /** Layout ids included in this tier (from the backend template catalogue). */
  templates?: LayoutStyle[];
  onlineFeeBps: number;
  reminderSmsPerMonth: number;
}

export interface Pricing {
  free: {
    name: string;
    limit: number;
    priceMinor: number;
    priceNgn: number;
    currency: string;
    currencySymbol: string;
    period: string;
    features: string[];
  };
  pro: {
    name: string;
    limit: null;
    priceMinor: number;
    priceNgn: number;
    currency: string;
    currencySymbol: string;
    period: string;
    features: string[];
  };
  tiers?: PricingTier[];
  /** Full template catalogue with required plans (authoritative server copy). */
  templates?: TemplateCatalogueItem[];
  trial?: TrialInfo;
  paymentsConfigured: boolean;
  supportWhatsapp: string;
}

export interface TemplateCatalogueItem {
  id: LayoutStyle;
  name: string;
  short: string;
  description: string;
  requiredPlan: TemplateRequiredPlan;
  badge: string;
  printFamily: TemplatePrintFamily;
}

/* ---------------- Plan changes, fair unused-time credit & Paystack orders ---------------- */

export type PlanChangeType = 'new' | 'upgrade' | 'period_upgrade' | 'extend' | 'blocked';

/** Server-computed quote for buying/changing to a paid tier in a given billing period. */
export interface PlanQuote {
  tier: Plan;
  period: PlanPeriod;
  tierName: string;
  periodLabel: 'month' | 'year';
  periodDays: number;
  currency: string;
  currencySymbol: string;
  listPriceMinor: number;
  /** Unused-time value from the current paid plan (never negative). */
  creditMinor: number;
  /** What the user pays today (list − credit, or ₦0 when credit covers the plan). */
  amountDueMinor: number;
  /** Whole days granted from credit when credit ≥ list price (credit is converted to time). */
  creditDays: number;
  allowed: boolean;
  changeType: PlanChangeType;
  actionLabel: string;
  fromTier: Plan;
  fromPeriod: PlanPeriod;
  fromRenewsAt: string | null;
  fromPriceMinor: number;
  remainingDays: number;
  preserveTrial: boolean;
  trialEndsAt: string | null;
  startsAt: string | null;
  renewsAt: string | null;
  reason: string;
  blockedReason: string;
  currentPlan: {
    tier: Plan;
    period: PlanPeriod;
    renewsAt: string | null;
    isPaid: boolean;
    isTrial: boolean;
    trialEndsAt: string | null;
    effectivePlan: Plan;
  };
}

export interface PlanQuotesResponse {
  period: PlanPeriod;
  quotes: Partial<Record<Plan, PlanQuote>>;
}

export interface PlanOrderSummary {
  reference: string;
  changeType: Exclude<PlanChangeType, 'blocked'>;
  fromTier: Plan;
  fromPeriod: PlanPeriod;
  toTier: Plan;
  toPeriod: PlanPeriod;
  tierName: string;
  listPriceMinor: number;
  creditMinor: number;
  amountDueMinor: number;
  periodDays: number;
  currency: string;
  status: 'pending' | 'processing' | 'applied' | 'failed';
  newRenewsAt: string | null;
  appliedAt: string | null;
  createdAt: string | null;
}

export interface PlanUpgradeStartResponse {
  applied: boolean;
  authorizationUrl: string | null;
  reference: string;
  tier: Plan;
  period: PlanPeriod;
  amountDueMinor: number;
  creditMinor: number;
  quote?: PlanQuote;
  order?: PlanOrderSummary;
  user?: User;
  next_steps?: {
    action: 'plan_active' | 'complete_payment';
    authorization_url?: string;
    reference?: string;
    tier?: Plan;
    period?: PlanPeriod;
    renews_at?: string | null;
  };
}

export interface PlanVerifyResponse {
  user: User;
  order?: PlanOrderSummary | null;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse extends Tokens {
  user: User;
}
