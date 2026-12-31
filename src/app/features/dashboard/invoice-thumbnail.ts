import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { formatDateReadable } from '../../core/date.utils';
import { formatMoney } from '../../core/money.utils';
import { DocumentType, InvoicePreviewInfo, InvoiceStatus } from '../../core/models';

/** Minimal document data needed to draw a paper thumbnail (owner dashboard + buyer wallet). */
export interface InvoiceThumbnailDoc {
  documentType: DocumentType;
  invoiceNumber: string;
  receiptNumber: string | null;
  customerName?: string;
  grandTotalMinor: number;
  amountPaidMinor: number;
  balanceDueMinor: number;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string | null;
  dueState?: 'overdue' | 'due-soon' | null;
  currencyCode: string;
  preview?: InvoicePreviewInfo;
}

const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const SERIF_LAYOUTS = new Set(['classic-booklet', 'executive-letterhead', 'heritage-booklet', 'studio-serif', 'noir-prestige']);
const THERMAL_LAYOUT = 'thermal-pos';
const GLOBAL_LAYOUT = 'global-invoice';
const BANNER_LAYOUTS = new Set(['emerald-bold', 'noir-prestige']);

function normalizeHex(value: string | null | undefined, fallback = '#008751'): string {
  const raw = String(value || '').trim();
  if (!HEX_RE.test(raw)) return fallback;
  if (raw.length === 4) return `#${raw[1]}${raw[1]}${raw[2]}${raw[2]}${raw[3]}${raw[3]}`;
  return raw;
}

function readableInkOn(hex: string): '#ffffff' | '#0f172a' {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  // Relative luminance (sRGB approximation) — light brand colours get dark ink for contrast.
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#0f172a' : '#ffffff';
}

/**
 * Lightweight miniature paper preview of an invoice/receipt for the dashboard grid view.
 *
 * Uses the frozen `preview` metadata from the list API (layout, brand colour, logo/business name)
 * so the thumbnail matches the document's own design without loading the full invoice or
 * embedding the heavy A4/thermal renderer in every card. Pure white paper in both themes.
 */
@Component({
  selector: 'app-invoice-thumbnail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="thumb-stage" [attr.data-layout]="layout()" aria-hidden="true">
      <div class="paper" [class.is-thermal]="isThermal()" [class.is-global]="isGlobal()" [style.--brand]="brand()" [style.--brand-ink]="onBrand()">
        <div class="paper-inner">
          <header class="p-head">
            <div class="p-brand">
              @if (showLogo()) {
                <img class="p-logo" [src]="logoUrl()!" alt="" loading="lazy" (error)="logoFailed.set(true)" />
              } @else {
                <span class="p-monogram">{{ monogram() }}</span>
              }
              <div class="p-biz">
                <strong>{{ businessName() }}</strong>
                @if (tagline() && !isThermal()) {
                  <span class="p-tagline">{{ tagline() }}</span>
                }
              </div>
            </div>
            <div class="p-doc">
              <span class="p-doc-label">{{ docLabel() }}</span>
              <span class="p-doc-num">{{ docNumber() }}</span>
            </div>
          </header>

          <div class="p-rule"></div>

          <section class="p-to">
            <span class="p-eyebrow">Billed to</span>
            <strong class="p-customer">{{ customer() }}</strong>
          </section>

          <div class="p-meta">
            <div><span>Date</span><strong>{{ date() }}</strong></div>
            @if (!isThermal() && item().dueDate && item().status !== 'PAID') {
              <div><span>Due</span><strong>{{ dueDate() }}</strong></div>
            }
          </div>

          <div class="p-summary">
            <div><span>Amount paid</span><strong>{{ paid() }}</strong></div>
            @if (item().balanceDueMinor > 0) {
              <div><span>Balance</span><strong>{{ balance() }}</strong></div>
            }
          </div>

          <div class="p-total">
            <div class="p-total-copy">
              <span class="p-eyebrow">{{ totalLabel() }}</span>
              <strong class="p-amount">{{ money() }}</strong>
            </div>
            <span class="p-stamp" [class.paid]="item().status === 'PAID'" [class.partial]="item().status === 'PARTIAL'" [class.overdue]="item().dueState === 'overdue'">{{ statusLabel() }}</span>
          </div>

          @if (watermarkEnabled()) {
            <span class="p-watermark">{{ watermark() }}</span>
          }

          <footer class="p-foot">
            <span class="p-verified">Verified digital receipt</span>
          </footer>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .thumb-stage {
        position: relative;
        container-type: inline-size;
        width: 100%;
        aspect-ratio: 1 / 1.17;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 9px 9px 10px;
        border-radius: 14px;
        overflow: hidden;
        background:
          radial-gradient(120% 85% at 50% 0%, var(--accent-bg) 0%, transparent 62%),
          linear-gradient(180deg, var(--card-2) 0%, var(--seg-bg) 100%);
        border: 1px solid var(--border);
        box-sizing: border-box;
      }
      .thumb-stage::after {
        content: '';
        position: absolute;
        inset: 0;
        background-image: radial-gradient(rgba(100, 116, 139, 0.16) 0.7px, transparent 0.7px);
        background-size: 8px 8px;
        opacity: 0.5;
        pointer-events: none;
      }
      /* White document paper — deliberately fixed colours in both light and dark themes. */
      .paper {
        --p-ink: #0f172a;
        --p-muted: #64748b;
        --p-line: #e2e8f0;
        position: relative;
        z-index: 1;
        width: 86%;
        aspect-ratio: 1 / 1.2;
        background: #ffffff;
        color: var(--p-ink);
        border-radius: 4px;
        overflow: hidden;
        box-shadow:
          0 0 0 1px rgba(15, 23, 42, 0.06),
          0 1px 2px rgba(15, 23, 42, 0.16),
          0 14px 30px rgba(15, 23, 42, 0.2);
        font-family: var(--font);
        font-size: clamp(7px, 3.15cqw, 11.5px);
        line-height: 1.3;
        box-sizing: border-box;
      }
      .paper-inner {
        position: relative;
        height: 100%;
        padding: 1.15em 1.2em 0.9em;
        display: flex;
        flex-direction: column;
        gap: 0.55em;
        box-sizing: border-box;
      }
      .p-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 0.7em;
      }
      .p-brand {
        display: flex;
        align-items: center;
        gap: 0.55em;
        min-width: 0;
      }
      .p-logo {
        width: 2.1em;
        height: 2.1em;
        object-fit: contain;
        border-radius: 0.35em;
        flex: 0 0 auto;
      }
      .p-monogram {
        width: 2.1em;
        height: 2.1em;
        border-radius: 50%;
        display: inline-grid;
        place-items: center;
        background: var(--brand);
        color: var(--brand-ink);
        font-weight: 800;
        font-size: 0.88em;
        letter-spacing: 0.02em;
        flex: 0 0 auto;
      }
      .p-biz {
        display: flex;
        flex-direction: column;
        min-width: 0;
        gap: 0.1em;
      }
      .p-biz strong {
        font-size: 1.05em;
        line-height: 1.18;
        font-weight: 800;
        letter-spacing: -0.01em;
        overflow: hidden;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
      }
      .p-tagline {
        font-size: 0.72em;
        color: var(--p-muted);
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .p-doc {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 0.12em;
        flex: 0 0 auto;
        text-align: right;
      }
      .p-doc-label {
        font-size: 0.7em;
        font-weight: 800;
        letter-spacing: 0.1em;
        color: var(--brand);
        text-transform: uppercase;
      }
      .p-doc-num {
        font-size: 0.7em;
        font-weight: 700;
        color: var(--p-muted);
        white-space: nowrap;
      }
      .p-rule {
        height: 0.16em;
        background: var(--brand);
        border-radius: 999px;
        opacity: 0.85;
        flex: 0 0 auto;
      }
      .p-to {
        display: flex;
        flex-direction: column;
        gap: 0.12em;
        min-width: 0;
      }
      .p-eyebrow {
        font-size: 0.62em;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.09em;
        color: var(--p-muted);
      }
      .p-customer {
        font-size: 1.02em;
        font-weight: 800;
        line-height: 1.2;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .p-meta {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0.5em;
        padding-top: 0.1em;
      }
      .p-meta div {
        display: flex;
        flex-direction: column;
        gap: 0.08em;
        min-width: 0;
      }
      .p-meta span {
        font-size: 0.62em;
        color: var(--p-muted);
        text-transform: uppercase;
        letter-spacing: 0.07em;
        font-weight: 700;
      }
      .p-meta strong {
        font-size: 0.82em;
        font-weight: 700;
        white-space: nowrap;
      }
      .p-summary {
        margin-top: auto;
        padding-top: 0.45em;
        border-top: 1px dashed var(--p-line);
        display: flex;
        flex-direction: column;
        gap: 0.28em;
      }
      .p-summary div {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.6em;
        font-size: 0.78em;
      }
      .p-summary span {
        color: var(--p-muted);
      }
      .p-summary strong {
        font-weight: 700;
        white-space: nowrap;
      }
      .p-total {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.6em;
        padding: 0.55em 0.65em;
        border-radius: 0.45em;
        background: #f8fafc;
        border: 1px solid var(--p-line);
        border-left: 0.28em solid var(--brand);
      }
      .p-total-copy {
        display: flex;
        flex-direction: column;
        gap: 0.05em;
        min-width: 0;
      }
      .p-amount {
        font-size: 1.32em;
        font-weight: 800;
        letter-spacing: -0.02em;
        line-height: 1.15;
        white-space: nowrap;
      }
      .p-stamp {
        flex: 0 0 auto;
        font-size: 0.62em;
        font-weight: 800;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        padding: 0.28em 0.55em;
        border-radius: 0.35em;
        border: 1.5px solid #b91c1c;
        color: #b91c1c;
        background: rgba(185, 28, 28, 0.06);
        transform: rotate(-4deg);
        white-space: nowrap;
      }
      .p-stamp.partial {
        border-color: #b45309;
        color: #b45309;
        background: rgba(180, 83, 9, 0.08);
      }
      .p-stamp.paid {
        border-color: #047857;
        color: #047857;
        background: rgba(4, 120, 87, 0.08);
      }
      .p-stamp.overdue {
        border-color: #991b1b;
        color: #991b1b;
        background: rgba(153, 27, 27, 0.08);
      }
      .p-watermark {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        font-size: 2.5em;
        font-weight: 900;
        letter-spacing: 0.12em;
        color: var(--brand);
        opacity: 0.055;
        transform: rotate(-28deg);
        pointer-events: none;
        user-select: none;
        white-space: nowrap;
      }
      .p-foot {
        display: flex;
        justify-content: center;
        padding-top: 0.1em;
      }
      .p-verified {
        font-size: 0.58em;
        color: var(--p-muted);
        letter-spacing: 0.04em;
        white-space: nowrap;
      }

      /* ---------- Layout variants (frozen template family cues) ---------- */
      /* Classic / executive / heritage / studio: centred serif letterhead */
      .thumb-stage[data-layout='classic-booklet'] .paper,
      .thumb-stage[data-layout='executive-letterhead'] .paper,
      .thumb-stage[data-layout='heritage-booklet'] .paper,
      .thumb-stage[data-layout='studio-serif'] .paper,
      .thumb-stage[data-layout='noir-prestige'] .paper {
        font-family: Georgia, 'Times New Roman', serif;
      }
      .thumb-stage[data-layout='classic-booklet'] .p-head,
      .thumb-stage[data-layout='executive-letterhead'] .p-head,
      .thumb-stage[data-layout='heritage-booklet'] .p-head,
      .thumb-stage[data-layout='studio-serif'] .p-head {
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 0.45em;
      }
      .thumb-stage[data-layout='classic-booklet'] .p-brand,
      .thumb-stage[data-layout='executive-letterhead'] .p-brand,
      .thumb-stage[data-layout='heritage-booklet'] .p-brand,
      .thumb-stage[data-layout='studio-serif'] .p-brand {
        flex-direction: column;
        text-align: center;
        gap: 0.35em;
      }
      .thumb-stage[data-layout='classic-booklet'] .p-doc,
      .thumb-stage[data-layout='executive-letterhead'] .p-doc,
      .thumb-stage[data-layout='heritage-booklet'] .p-doc,
      .thumb-stage[data-layout='studio-serif'] .p-doc {
        align-items: center;
        text-align: center;
      }
      .thumb-stage[data-layout='classic-booklet'] .p-rule,
      .thumb-stage[data-layout='executive-letterhead'] .p-rule,
      .thumb-stage[data-layout='heritage-booklet'] .p-rule {
        height: 0.32em;
        border-top: 0.12em solid var(--brand);
        border-bottom: 0.12em solid var(--brand);
        background: transparent;
        border-radius: 0;
      }
      .thumb-stage[data-layout='heritage-booklet'] .paper {
        border-top: 0.35em solid var(--brand);
        border-bottom: 0.35em solid var(--brand);
      }
      .thumb-stage[data-layout='heritage-booklet'] .paper-inner {
        padding-top: 0.95em;
      }

      /* Modern corporate / metro minimal: left aligned, top brand stripe */
      .thumb-stage[data-layout='modern-corporate'] .paper,
      .thumb-stage[data-layout='metro-minimal'] .paper {
        border-top: 0.42em solid var(--brand);
      }
      .thumb-stage[data-layout='modern-corporate'] .paper-inner,
      .thumb-stage[data-layout='metro-minimal'] .paper-inner {
        padding-top: 0.95em;
      }
      .thumb-stage[data-layout='metro-minimal'] .p-rule {
        height: 1px;
        background: var(--p-line);
        opacity: 1;
      }

      /* Emerald Bold: full colour banner header */
      .thumb-stage[data-layout='emerald-bold'] .p-head {
        margin: -1.15em -1.2em 0;
        padding: 1.15em 1.2em 0.85em;
        background: var(--brand);
        color: var(--brand-ink);
      }
      .thumb-stage[data-layout='emerald-bold'] .p-monogram {
        background: rgba(255, 255, 255, 0.22);
        color: var(--brand-ink);
      }
      .thumb-stage[data-layout='emerald-bold'] .p-tagline,
      .thumb-stage[data-layout='emerald-bold'] .p-doc-label,
      .thumb-stage[data-layout='emerald-bold'] .p-doc-num {
        color: inherit;
        opacity: 0.86;
      }
      .thumb-stage[data-layout='emerald-bold'] .p-rule {
        display: none;
      }

      /* Noir Prestige: dark header panel with brand accent rule */
      .thumb-stage[data-layout='noir-prestige'] .p-head {
        margin: -1.15em -1.2em 0;
        padding: 1.15em 1.2em 0.85em;
        background: #0f172a;
        color: #f8fafc;
      }
      .thumb-stage[data-layout='noir-prestige'] .p-monogram {
        background: var(--brand);
        color: var(--brand-ink);
      }
      .thumb-stage[data-layout='noir-prestige'] .p-tagline,
      .thumb-stage[data-layout='noir-prestige'] .p-doc-label,
      .thumb-stage[data-layout='noir-prestige'] .p-doc-num {
        color: #cbd5e1;
        opacity: 1;
      }
      .thumb-stage[data-layout='noir-prestige'] .p-rule {
        display: none;
      }

      /* Global Invoice: structured header + highlighted total panel */
      .thumb-stage[data-layout='global-invoice'] .p-head {
        padding-bottom: 0.55em;
        border-bottom: 0.16em solid var(--brand);
      }
      .thumb-stage[data-layout='global-invoice'] .p-rule {
        display: none;
      }
      .thumb-stage[data-layout='global-invoice'] .p-total {
        background: #0f172a;
        border-color: #0f172a;
        color: #f8fafc;
      }
      .thumb-stage[data-layout='global-invoice'] .p-total .p-eyebrow {
        color: #94a3b8;
      }
      .thumb-stage[data-layout='global-invoice'] .p-stamp {
        border-color: #cbd5e1;
        color: #f8fafc;
        background: rgba(255, 255, 255, 0.08);
      }
      .thumb-stage[data-layout='global-invoice'] .p-stamp.paid {
        border-color: #6ee7b7;
        color: #6ee7b7;
      }

      /* Shop slip (thermal): narrow monospace receipt */
      .paper.is-thermal {
        width: 62%;
        aspect-ratio: 1 / 1.48;
        border-radius: 3px;
        font-family: ui-monospace, 'Courier New', monospace;
        font-size: clamp(6px, 2.6cqw, 9px);
      }
      .paper.is-thermal .paper-inner {
        padding: 0.9em 0.85em 0.65em;
        gap: 0.42em;
      }
      .paper.is-thermal .p-head {
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 0.35em;
      }
      .paper.is-thermal .p-brand {
        flex-direction: column;
        text-align: center;
        gap: 0.3em;
      }
      .paper.is-thermal .p-doc {
        align-items: center;
        text-align: center;
      }
      .paper.is-thermal .p-rule {
        height: 0;
        border-top: 1px dashed var(--p-muted);
        background: transparent;
        opacity: 0.6;
        border-radius: 0;
      }
      .paper.is-thermal .p-meta {
        grid-template-columns: 1fr;
        gap: 0.2em;
        text-align: center;
      }
      .paper.is-thermal .p-to {
        text-align: center;
      }
      .paper.is-thermal .p-summary {
        border-top-style: dashed;
      }
      .paper.is-thermal .p-total {
        flex-direction: column;
        align-items: center;
        text-align: center;
        background: transparent;
        border: 0;
        border-top: 1px dashed var(--p-muted);
        border-radius: 0;
        padding: 0.45em 0 0;
      }
      .paper.is-thermal .p-stamp {
        transform: none;
      }
      .paper.is-thermal .p-watermark {
        display: none;
      }
    `,
  ],
})
export class InvoiceThumbnailComponent {
  readonly item = input.required<InvoiceThumbnailDoc>();
  /** Optional override for the "Billed to" name (e.g. the signed-in buyer on My receipts). */
  readonly billedTo = input<string>('');
  readonly logoFailed = signal(false);

  readonly customer = computed(() => this.billedTo() || this.item().customerName || 'Customer');
  readonly preview = computed(() => this.item().preview || null);
  readonly layout = computed(() => this.preview()?.layoutStyle || 'classic-booklet');
  readonly isThermal = computed(() => this.layout() === THERMAL_LAYOUT);
  readonly isGlobal = computed(() => this.layout() === GLOBAL_LAYOUT);
  readonly brand = computed(() => normalizeHex(this.preview()?.primaryColor));
  readonly onBrand = computed(() => readableInkOn(this.brand()));
  readonly businessName = computed(() => this.preview()?.businessName || 'Your business');
  readonly tagline = computed(() => this.preview()?.tagline || '');

  readonly logoUrl = computed(() => {
    const raw = String(this.preview()?.logoUrl || '').trim();
    if (!raw) return null;
    if (raw.startsWith('/') || raw.startsWith('https://') || raw.startsWith('http://')) return raw;
    return null;
  });
  readonly showLogo = computed(() => !!this.logoUrl() && !this.logoFailed());

  readonly monogram = computed(() => {
    const words = this.businessName().split(/\s+/).filter(Boolean);
    if (!words.length) return 'B';
    return words
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
  });

  readonly docLabel = computed(() => (this.item().documentType === 'RECEIPT' ? 'Receipt' : 'Invoice'));
  readonly docNumber = computed(() =>
    this.item().documentType === 'RECEIPT' ? this.item().receiptNumber || this.item().invoiceNumber : this.item().invoiceNumber
  );
  readonly date = computed(() => formatDateReadable(this.item().issueDate));
  readonly dueDate = computed(() => formatDateReadable(this.item().dueDate));
  readonly money = computed(() => formatMoney(this.item().grandTotalMinor, this.item().currencyCode));
  readonly paid = computed(() => formatMoney(this.item().amountPaidMinor, this.item().currencyCode));
  readonly balance = computed(() => formatMoney(this.item().balanceDueMinor, this.item().currencyCode));
  readonly totalLabel = computed(() => (this.item().documentType === 'RECEIPT' ? 'Total paid' : 'Total'));

  readonly statusLabel = computed(() => {
    if (this.item().status === 'PAID') return 'Paid';
    if (this.item().status === 'PARTIAL') return 'Partly paid';
    if (this.item().dueState === 'overdue') return 'Overdue';
    return 'Unpaid';
  });

  readonly watermark = computed(() => {
    if (this.item().status === 'PAID') return 'PAID';
    return this.docLabel();
  });
  readonly watermarkEnabled = computed(
    () => !!this.preview()?.showWatermark && !this.isThermal() && (SERIF_LAYOUTS.has(this.layout()) || BANNER_LAYOUTS.has(this.layout()) || this.item().status === 'PAID')
  );
}
