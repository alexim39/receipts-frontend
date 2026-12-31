import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { LocationSnapshot, SignatureSnapshot, TemplateConfig } from '../../core/models';
import { defaultTemplateConfig, FOOTER_DEFAULT, isThermalLayout } from '../../core/constants';
import { formatMoney } from '../../core/money.utils';
import { computeTotalsClient } from '../../core/money.utils';
import { formatDateReadable, formatSignedAt } from '../../core/date.utils';
import { amountToWords } from '../../core/words';

export interface RenderableCustomer {
  name: string;
  address?: string;
  phone?: string;
  email?: string;
}

export interface RenderableItem {
  description: string;
  quantity: number;
  unitPriceMinor: number;
  totalMinor?: number;
}

export interface RenderableDoc {
  documentType: 'INVOICE' | 'RECEIPT';
  invoiceNumber?: string;
  receiptNumber?: string | null;
  status: 'UNPAID' | 'PARTIAL' | 'PAID';
  issueDate?: string;
  dueDate?: string | null;
  customer: RenderableCustomer;
  items: RenderableItem[];
  discountMinor?: number;
  vatRate?: number;
  amountPaidMinor?: number;
  balanceDueMinor?: number;
  notes?: string;
  currencyCode: string;
}

export interface RenderableBusiness {
  businessName: string;
  tagline?: string;
  address?: string;
  phones?: string[];
  email?: string;
  rcNumber?: string;
  logoUrl?: string | null;
  stampOrSignatureUrl?: string | null;
  templateConfig?: Partial<TemplateConfig>;
  /** Frozen (or preview) owner digital signature. When missing, a legacy fallback is derived. */
  signature?: SignatureSnapshot | null;
  /** Frozen branch/office details when the receipt was issued from a Business location. */
  location?: LocationSnapshot | null;
}

/**
 * Shared visual replica of a receipt/invoice. Used in the editor preview, mirror-setup
 * preview, dashboard preview dialog, public customer view, print and PDF capture.
 * Driven entirely by explicit colours (no Material theme tokens) so html2canvas-pro
 * and print stylesheets reproduce it faithfully.
 */
@Component({
  selector: 'app-invoice-renderer',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './invoice-renderer.html',
  styleUrl: './invoice-renderer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceRendererComponent {
  readonly doc = input.required<RenderableDoc>();
  readonly business = input.required<RenderableBusiness>();
  readonly printable = input(true);
  /** Optional customer signature (saved to the receipt or applied to a download/print only). */
  readonly customerSignature = input<SignatureSnapshot | null>(null);

  /**
   * Owner signature shown in the Manager's Sign area.
   * - snapshot.signature present & enabled → use it
   * - snapshot.signature present & disabled → null (legacy empty/stamp behaviour)
   * - snapshot.signature missing (older invoices) → derive a sensible fallback from business details
   */
  readonly signature = computed<SignatureSnapshot | null>(() => {
    const b = this.business();
    if (b.signature) return b.signature.enabled === false ? null : b.signature;
    return {
      enabled: true,
      displayName: b.businessName || 'Authorised Signatory',
      title: '',
      email: b.email || '',
      phone: (b.phones && b.phones[0]) || '',
      style: 'classic',
      imagePlacement: 'above',
      signedAt: null,
      ref: '',
    };
  });

  readonly customerSig = computed<SignatureSnapshot | null>(() => {
    const cs = this.customerSignature();
    if (!cs || !cs.displayName || cs.enabled === false) return null;
    return cs;
  });

  /** URLs of images that failed to load — fall back to monogram / typed signature instead of a broken icon. */
  private readonly failedImages = signal<ReadonlySet<string>>(new Set());

  readonly showLogo = computed(() => {
    const url = this.business().logoUrl;
    return !!url && !this.failedImages().has(url);
  });

  readonly showStamp = computed(() => {
    const url = this.business().stampOrSignatureUrl;
    return !!url && !this.failedImages().has(url);
  });

  /** Branch details override the business address/phone on the header (falling back when blank). */
  readonly locationName = computed(() => String(this.business().location?.name || '').trim());
  readonly displayAddress = computed(
    () => String(this.business().location?.address || '').trim() || this.business().address || ''
  );
  readonly displayPhones = computed<string[]>(() => {
    const branchPhone = String(this.business().location?.phone || '').trim();
    if (branchPhone) return [branchPhone];
    const phones = this.business().phones;
    return Array.isArray(phones) ? phones : [];
  });

  markImageFailed(url: string | null | undefined): void {
    if (!url) return;
    const next = new Set(this.failedImages());
    next.add(url);
    this.failedImages.set(next);
  }

  readonly template = computed<TemplateConfig>(() => {
    const t = this.business().templateConfig || {};
    const fallback = defaultTemplateConfig();
    return {
      layoutStyle: t.layoutStyle || fallback.layoutStyle,
      primaryColor: t.primaryColor || fallback.primaryColor,
      headerAlignment: t.headerAlignment || fallback.headerAlignment,
      showBorderGrid: t.showBorderGrid ?? fallback.showBorderGrid,
      showWatermark: t.showWatermark ?? fallback.showWatermark,
      bankDetails: {
        bankName: t.bankDetails?.bankName || '',
        accountName: t.bankDetails?.accountName || '',
        accountNumber: t.bankDetails?.accountNumber || '',
      },
      footerNote: t.footerNote ?? FOOTER_DEFAULT,
    };
  });

  readonly layoutStyle = computed(() => this.template().layoutStyle);

  /** Thermal slip designs print as an 80mm roll (no watermark, compact signatures). */
  readonly isThermal = computed(() => isThermalLayout(this.layoutStyle()));

  /** Traditional two-box signatures (Customer's Sign / Manager's Sign) for booklet designs. */
  readonly usesBookletSignatures = computed(
    () => this.layoutStyle() === 'classic-booklet' || this.layoutStyle() === 'heritage-booklet'
  );

  readonly totals = computed(() => {
    const d = this.doc();
    return computeTotalsClient(
      (d.items || []).map((item) => ({
        description: String(item.description || ''),
        quantity: Number(item.quantity) || 0,
        unitPriceMinor: Number(item.unitPriceMinor) || 0,
      })),
      Number(d.discountMinor) || 0,
      Number(d.vatRate) || 0
    );
  });

  readonly displayItems = computed(() => {
    const d = this.doc();
    const computedItems = this.totals().items;
    return computedItems.map((item, index) => {
      const original = d.items?.[index];
      const total = original && typeof original.totalMinor === 'number' && original.totalMinor === item.totalMinor ? original.totalMinor : item.totalMinor;
      const description = item.description || (original?.description as string) || '';
      return { ...item, description, totalMinor: total };
    });
  });

  readonly amountInWords = computed(() => amountToWords(this.totals().grandTotalMinor, this.doc().currencyCode || 'NGN'));

  readonly monogram = computed(() => {
    const name = (this.business().businessName || '').trim();
    if (!name) return 'R';
    const parts = name.split(/\s+/).filter((p) => /[A-Za-z0-9]/.test(p));
    if (!parts.length) return 'R';
    const letters = parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
    return letters || 'R';
  });

  readonly docLabel = computed(() => (this.doc().documentType === 'RECEIPT' ? 'OFFICIAL RECEIPT' : 'INVOICE'));

  readonly displayNumber = computed(() => {
    const d = this.doc();
    if (d.documentType === 'RECEIPT') return d.receiptNumber || d.invoiceNumber || '';
    return d.invoiceNumber || d.receiptNumber || '';
  });

  readonly referenceNumber = computed(() => {
    const d = this.doc();
    if (d.receiptNumber && d.invoiceNumber && d.receiptNumber !== d.invoiceNumber) return d.invoiceNumber;
    return '';
  });

  readonly isPaid = computed(() => this.doc().status === 'PAID');

  /** Headline amount/label for structured layouts (Global Invoice): amount due, balance or total paid. */
  readonly amountHeadlineLabel = computed(() => {
    const status = this.doc().status;
    return status === 'PAID' ? 'Total paid' : status === 'PARTIAL' ? 'Balance due' : 'Amount due';
  });

  readonly amountHeadlineMinor = computed(() => {
    const d = this.doc();
    const c = this.totals();
    if (d.status === 'PAID') return c.grandTotalMinor;
    if (d.status === 'PARTIAL') {
      return d.balanceDueMinor ?? Math.max(0, c.grandTotalMinor - (d.amountPaidMinor || 0));
    }
    return c.grandTotalMinor;
  });

  readonly showBank = computed(() => {
    const bank = this.template().bankDetails;
    return this.doc().status !== 'PAID' && !!(bank.accountNumber || bank.bankName) && !!(bank.accountNumber || bank.accountName);
  });

  readonly paperClasses = computed(() => {
    const t = this.template();
    return [
      'invoice-paper',
      `layout-${t.layoutStyle}`,
      t.showBorderGrid ? 'grid-on' : 'grid-off',
      t.showWatermark ? 'watermark-on' : 'watermark-off',
      t.headerAlignment === 'left' ? 'align-left' : 'align-center',
      this.isPaid() ? 'is-paid' : '',
      this.printable() ? 'printable' : '',
    ]
      .filter(Boolean)
      .join(' ');
  });

  readonly softColor = computed(() => `${this.template().primaryColor || '#008751'}14`);

  readonly money = formatMoney;
  readonly readableDate = formatDateReadable;

  signedAtLabel(value: string | null | undefined): string {
    return formatSignedAt(value);
  }
}
