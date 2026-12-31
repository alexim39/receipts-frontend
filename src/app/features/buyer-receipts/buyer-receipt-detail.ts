import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { BuyerService } from '../../core/buyer.service';
import { extractApiError } from '../../core/http.utils';
import { formatMoney } from '../../core/money.utils';
import { BuyerReceiptDetail } from '../../core/models';
import { PdfService } from '../../core/pdf.service';
import { PrintService } from '../../core/print.service';
import { normalizePhone } from '../../core/phone.utils';
import { toWaMeLink } from '../../core/share.utils';
import { ToastService } from '../../core/toast.service';
import { InvoiceRendererComponent } from '../../shared/invoice-renderer/invoice-renderer';
import { ErrorStateComponent } from '../../shared/error-state/error-state';
import { SkeletonComponent } from '../../shared/skeleton/skeleton';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge';

@Component({
  selector: 'app-buyer-receipt-detail',
  standalone: true,
  imports: [RouterLink, InvoiceRendererComponent, SkeletonComponent, ErrorStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page detail-page">
      <a class="muted back no-print" routerLink="/receipts">← My receipts</a>

      @if (loading()) {
        <div aria-busy="true">
          <app-skeleton variant="title" label="Opening your receipt" />
          <div class="mt-12">
            <app-skeleton variant="receipt-paper" label="Loading receipt" />
          </div>
        </div>
      } @else if (error()) {
        <div class="mt-12">
          <app-error-state [error]="error()" retryLabel="Try again" (retry)="load()">
            <a class="btn btn-outline btn-sm" routerLink="/receipts">Back to My receipts</a>
          </app-error-state>
        </div>
      } @else if (detail(); as d) {
        @let inv = d.invoice;
        @let receipt = d.receipt;
        <div class="head row-between wrap no-print">
          <div class="grow">
            <div class="row wrap" style="gap: 8px; align-items: center">
              <h1 class="h2" style="margin: 0">{{ docLabel() }} {{ docNumber() }}</h1>
              <app-status-badge [status]="inv.status" />
            </div>
            <p class="muted" style="margin: 4px 0 0">
              From <strong>{{ d.business.businessName || 'the business' }}</strong>
              @if (receipt.source === 'phone') {
                · matched to your verified phone number
              } @else if (receipt.source === 'email') {
                · matched to your verified email
              } @else {
                · saved by you from the receipt link
              }
            </p>
          </div>
          <div class="row wrap actions">
            <button type="button" class="btn btn-primary" [disabled]="downloading()" (click)="downloadPdf()">
              <span aria-hidden="true">⬇️</span> {{ downloading() ? (downloadStage() || 'Preparing PDF…') : 'Download PDF' }}
            </button>
            <button type="button" class="btn btn-outline" (click)="printReceipt()"><span aria-hidden="true">🖨️</span> Print</button>
            @if (receipt.linkActive && receipt.publicSlug) {
              <a class="btn btn-outline" [href]="'/v/' + receipt.publicSlug" target="_blank" rel="noopener">Open shared link ↗</a>
            }
            @if (sellerWhatsApp()) {
              <a class="btn btn-whatsapp" [href]="sellerWhatsApp()" target="_blank" rel="noopener"><span aria-hidden="true">💬</span> Message seller</a>
            }
          </div>
        </div>

        @if (downloadError()) {
          <p class="banner banner-danger small mt-12 no-print" role="alert">{{ downloadError() }}</p>
        }

        @if (!receipt.linkActive && receipt.autoMatched) {
          <p class="banner banner-info small mt-12 no-print" role="status">
            The business stopped the public link — your copy stays available here in My receipts.
          </p>
        }

        @if (receipt.savedManually && !receipt.autoMatched) {
          <div class="banner banner-info small mt-12 no-print row wrap" role="status">
            <span class="grow">You saved this receipt from its link. It stays in My receipts until you remove it.</span>
            <button type="button" class="btn btn-outline btn-sm" [disabled]="removing()" (click)="removeFromReceipts()">
              {{ removing() ? 'Removing…' : 'Remove from My receipts' }}
            </button>
          </div>
        }

        @if (inv.status === 'PARTIAL') {
          <p class="banner banner-warn small mt-12 no-print" role="status">
            Balance due: <strong>{{ money(inv.balanceDueMinor) }}</strong> ({{ money(inv.amountPaidMinor) }} already paid).
          </p>
        }

        <div class="paper-wrap mt-12 no-print">
          <app-invoice-renderer [doc]="inv" [business]="d.business" />
        </div>

        <p class="hint text-center no-print" style="margin-top: 12px">
          This receipt was issued by {{ d.business.businessName || 'the business' }} on Receipts.online — shown here because it
          was addressed to you. Need something changed? Contact the seller; only they can edit or refund it.
        </p>
      }
    </div>
  `,
  styles: [
    `
      .detail-page {
        padding-bottom: 40px;
        max-width: 860px;
      }
      .back {
        display: inline-block;
        text-decoration: none;
        font-weight: 600;
        margin-bottom: 6px;
      }
      .head {
        gap: 10px;
        align-items: flex-start;
        margin-bottom: 6px;
      }
      .actions {
        gap: 8px;
      }
      .paper-wrap {
        background: var(--bg);
        border-radius: 16px;
        padding: 14px;
      }
      @media (max-width: 640px) {
        .paper-wrap {
          padding: 6px;
        }
      }
    `,
  ],
})
export class BuyerReceiptDetailPage implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private buyer = inject(BuyerService);
  private toast = inject(ToastService);
  private pdf = inject(PdfService);
  private print = inject(PrintService);

  readonly id = this.route.snapshot.paramMap.get('id') || '';

  readonly loading = signal(true);
  readonly error = signal<unknown>(null);
  readonly detail = signal<BuyerReceiptDetail | null>(null);
  readonly downloading = signal(false);
  readonly downloadStage = signal('');
  readonly downloadError = signal('');
  readonly removing = signal(false);

  readonly docLabel = computed(() => (this.detail()?.invoice?.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice'));
  readonly docNumber = computed(() => {
    const inv = this.detail()?.invoice;
    if (!inv) return '';
    return inv.documentType === 'RECEIPT' ? inv.receiptNumber || inv.invoiceNumber || '' : inv.invoiceNumber || '';
  });
  readonly sellerWhatsApp = computed(() => {
    const d = this.detail();
    const phones = d?.business?.phones || [];
    for (const raw of phones) {
      const phone = normalizePhone(raw);
      if (phone) {
        return toWaMeLink(
          phone,
          `Hello ${d?.business?.businessName || ''}, I'm contacting you about ${this.docLabel()} ${this.docNumber()}.`
        );
      }
    }
    return '';
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.buyer.get(this.id).subscribe({
      next: (res) => {
        this.detail.set(res);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err);
        this.loading.set(false);
      },
    });
  }

  money(minor: number): string {
    const inv = this.detail()?.invoice;
    return formatMoney(minor || 0, inv?.currencyCode || 'NGN');
  }

  async downloadPdf(): Promise<void> {
    const d = this.detail();
    if (!d || this.downloading()) return;
    this.downloadError.set('');
    this.downloading.set(true);
    this.downloadStage.set('Preparing PDF…');
    const fileName = this.pdf.fileName(this.docNumber(), d.invoice.customer?.name || 'Customer');
    try {
      const blob = await firstValueFrom(this.buyer.downloadPdf(this.id));
      this.pdf.saveBlob(blob, fileName);
      this.toast.success('PDF downloaded ✓ Check your Downloads folder.');
    } catch {
      // Server PDF unavailable → fall back to on-device generation via the shared print host.
      try {
        await this.print.downloadPdf(d.invoice, d.business, (stage) => this.downloadStage.set(stage || 'Preparing PDF…'));
        this.toast.success('PDF downloaded ✓ Check your Downloads folder.');
      } catch {
        this.downloadError.set("We couldn't prepare the PDF just now. Try “Print” and choose “Save as PDF”, or try again.");
      }
    } finally {
      this.downloading.set(false);
      this.downloadStage.set('');
    }
  }

  printReceipt(): void {
    const d = this.detail();
    if (!d) return;
    void this.print.print(d.invoice, d.business);
  }

  removeFromReceipts(): void {
    const d = this.detail();
    if (!d || this.removing()) return;
    this.removing.set(true);
    this.buyer.unsave(this.id).subscribe({
      next: (res) => {
        this.removing.set(false);
        if (res.autoMatched) {
          this.toast.info('Removed your manual save — this receipt still appears because it was sent to your verified phone or email.');
          this.load();
        } else {
          this.toast.success('Receipt removed from My receipts.');
          this.router.navigate(['/receipts']);
        }
      },
      error: (err) => {
        this.removing.set(false);
        this.toast.error(extractApiError(err).message);
      },
    });
  }
}
