export type Plan = 'free' | 'pro';
export type DocumentType = 'INVOICE' | 'RECEIPT';
export type InvoiceStatus = 'UNPAID' | 'PARTIAL' | 'PAID';
export type PaymentMethod = 'cash' | 'transfer' | 'pos' | 'other';
export type LayoutStyle = 'classic-booklet' | 'modern-corporate' | 'thermal-pos';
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

export interface User {
  id: string;
  fullName: string;
  phone: string;
  phoneVerified: boolean;
  email: string;
  plan: Plan;
  planRenewsAt: string | null;
  onboardingCompleted: boolean;
  largeTextMode: boolean;
  createdAt?: string;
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
  capturedAt?: string;
}

export interface Invoice {
  id: string;
  documentType: DocumentType;
  invoiceNumber: string;
  receiptNumber: string | null;
  publicSlug: string;
  shareRevoked: boolean;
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
  issueDate: string;
  dueDate: string | null;
  dueState: 'overdue' | 'due-soon' | null;
  publicSlug: string | null;
  shareRevoked: boolean;
  paymentClaimed: boolean;
  lastReminderSentAt: string | null;
  finalizedAt: string;
  currencyCode: string;
  currencySymbol: string;
}

export interface InvoiceListResponse {
  items: InvoiceListItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  currencyCode: string;
  currencySymbol: string;
}

export interface Quota {
  plan: Plan;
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
  customerSignature?: CustomerSignature | null;
  currencyCode: string;
  currencySymbol: string;
}

export interface PublicInvoicePayload {
  invoice: PublicInvoice;
  business: PublicBusiness;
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
  paymentsConfigured: boolean;
  supportWhatsapp: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse extends Tokens {
  user: User;
}
