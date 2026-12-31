import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { BuyerService } from '../../core/buyer.service';
import { describeError, extractApiError } from '../../core/http.utils';
import { formatMoney } from '../../core/money.utils';
import { BuyerReceiptDetail } from '../../core/models';
import { PdfService } from '../../core/pdf.service';
import { PrintService } from '../../core/print.service';
import { normalizePhone } from '../../core/phone.utils';
import { copyToClipboard, toWaMeLink, whatsappShareLink } from '../../core/share.utils';
import { appLink } from '../../shared/share-modal/share-messages';
import { ToastService } from '../../core/toast.service';
import { InvoiceRendererComponent } from '../../shared/invoice-renderer/invoice-renderer';
import { ErrorStateComponent } from '../../shared/error-state/error-state';
import { SkeletonComponent } from '../../shared/skeleton/skeleton';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge';
import { SuccessStateComponent } from '../../shared/success-state/success-state';

@Component({
  selector: 'app-buyer-receipt-detail',
  standalone: true,
  imports: [RouterLink, InvoiceRendererComponent, SkeletonComponent, ErrorStateComponent, StatusBadgeComponent, SuccessStateComponent],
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

        @if (isPaid()) {
          <div class="banner banner-success small mt-12 no-print" role="status">✅ This receipt is fully paid. Thank you!</div>
        } @else if (inv.status === 'PARTIAL') {
          <div class="banner banner-warn small mt-12 no-print" role="status">
            Balance due: <strong>{{ money(inv.balanceDueMinor) }}</strong> <span class="small">({{ money(inv.amountPaidMinor) }} already paid)</span>
          </div>
        } @else {
          <div class="banner banner-info small mt-12 no-print" role="status">Amount due: <strong>{{ money(balanceDue()) }}</strong></div>
        }

        @if (verifyingPayment()) {
          <div class="banner banner-info small mt-12 no-print" role="status">⏳ Confirming your payment with Paystack… please wait.</div>
        }
        @if (paymentSuccess(); as ps) {
          <div class="banner banner-success small mt-12 no-print" role="status">
            ✅ Payment received{{ ps.amountMinor > 0 ? ' — ' + money(ps.amountMinor) : '' }}! Your receipt has been updated.
            @if (ps.note) {
              <span class="small"> {{ ps.note }}</span>
            }
          </div>
        }
        @if (paymentError()) {
          <div class="banner banner-danger small mt-12 no-print row wrap" role="alert">
            <span class="grow">{{ paymentError() }}</span>
            @if (pendingReference()) {
              <button type="button" class="btn btn-outline btn-sm" [disabled]="verifyingPayment()" (click)="retryVerify()">Check payment again</button>
            }
          </div>
        }

        @if (paymentClaimed() && !isPaid()) {
          <app-success-state
            class="no-print"
            title="Payment reported ✓"
            [message]="'We told ' + (d.business.businessName || 'the business') + ' that you have sent your payment.'"
            next="They will confirm it in their account and this receipt will show PAID. Check back here to see the update."
          />
        }

        <div class="paper-wrap mt-12 no-print">
          <app-invoice-renderer [doc]="inv" [business]="d.business" />
        </div>

        @if (canPayOnline()) {
          <section class="card pay-card no-print" aria-label="Pay online">
            <div class="row-between wrap pay-row">
              <div class="grow">
                <h2 class="h3" style="margin: 0">Pay {{ money(balanceDue()) }} online</h2>
                <p class="muted small" style="margin: 3px 0 0">
                  Card, bank transfer, USSD or QR — secure checkout by Paystack. Once payment succeeds, this receipt updates to PAID
                  automatically.
                </p>
              </div>
              <button type="button" class="btn btn-primary btn-lg" [disabled]="paying()" (click)="payOnline()">
                <span aria-hidden="true">💳</span> {{ paying() ? 'Opening secure checkout…' : 'Pay ' + money(balanceDue()) + ' online' }}
              </button>
            </div>
          </section>
        }

        @if (!isPaid() && hasBank()) {
          <section class="card bank-card no-print">
            <h2 class="h3">{{ canPayOnline() ? 'Or pay by bank transfer' : 'Pay by bank transfer' }}</h2>
            <div class="bank-grid">
              @if (bank().bankName) {
                <div><span class="muted small">Bank</span><strong>{{ bank().bankName }}</strong></div>
              }
              @if (bank().accountName) {
                <div><span class="muted small">Account name</span><strong>{{ bank().accountName }}</strong></div>
              }
              @if (bank().accountNumber) {
                <div><span class="muted small">Account number</span><strong class="acct">{{ bank().accountNumber }}</strong></div>
              }
            </div>
            @if (bank().accountNumber) {
              <button type="button" class="btn btn-primary btn-block mt-8" (click)="copyAccount()">
                <span aria-hidden="true">📋</span> {{ copied() ? 'Account number copied ✓' : 'Copy account number' }}
              </button>
            }
            <p class="hint">After paying, tap “I've sent payment” below so {{ d.business.businessName || 'the business' }} can confirm it.</p>
          </section>
        }

        <div class="detail-actions no-print">
          <button type="button" class="btn btn-primary" [disabled]="downloading()" (click)="downloadPdf()">
            <span aria-hidden="true">⬇️</span> {{ downloading() ? (downloadStage() || 'Preparing PDF…') : 'Download PDF' }}
          </button>
          <button type="button" class="btn btn-outline" (click)="printReceipt()"><span aria-hidden="true">🖨️</span> Print</button>
          @if (receipt.linkActive && receipt.publicSlug) {
            <button type="button" class="btn btn-outline" (click)="shareReceipt()"><span aria-hidden="true">📤</span> Share receipt</button>
            <a class="btn btn-outline" [href]="'/v/' + receipt.publicSlug" target="_blank" rel="noopener">Open shared link ↗</a>
          }
          @if (sellerWhatsApp()) {
            <a class="btn btn-whatsapp" [href]="sellerWhatsApp()" target="_blank" rel="noopener"><span aria-hidden="true">💬</span> Message seller</a>
          }
          @if (!isPaid()) {
            <button type="button" class="btn btn-outline" [disabled]="claiming() || paymentClaimed()" (click)="claimPayment()">
              <span aria-hidden="true">✅</span>
              {{ paymentClaimed() ? 'Payment reported — awaiting confirmation' : claiming() ? 'Sending…' : "I've sent payment" }}
            </button>
          }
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
      .paper-wrap {
        background: var(--bg);
        border-radius: 16px;
        padding: 14px;
      }
      .pay-card {
        margin-top: 14px;
        border-color: var(--accent-border);
        background: var(--accent-bg);
      }
      .pay-row {
        gap: 10px;
        align-items: center;
      }
      .pay-card .btn {
        flex: 0 0 auto;
        margin-top: 8px;
      }
      .bank-card {
        margin-top: 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .bank-card .h3 {
        margin: 0;
      }
      .bank-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 22px;
      }
      .bank-grid > div {
        display: flex;
        flex-direction: column;
        min-width: 120px;
      }
      .bank-grid strong {
        font-size: 14px;
      }
      .bank-grid .acct {
        font-size: 19px;
        letter-spacing: 1px;
        font-weight: 800;
      }
      .detail-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 14px;
      }
      .detail-actions .btn {
        flex: 1 1 auto;
        justify-content: center;
      }
      @media (max-width: 640px) {
        .paper-wrap {
          padding: 6px;
        }
        .pay-card .btn {
          width: 100%;
        }
        .detail-actions {
          flex-direction: column;
        }
        .detail-actions .btn {
          width: 100%;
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

  /* Online payments + "I've sent payment" (same flow as the public receipt link) */
  readonly paying = signal(false);
  readonly verifyingPayment = signal(false);
  readonly claiming = signal(false);
  readonly copied = signal(false);
  readonly paymentError = signal('');
  readonly paymentSuccess = signal<{ amountMinor: number; status: string; note: string } | null>(null);
  readonly pendingReference = signal('');
  private verifyTried = false;

  readonly docLabel = computed(() => (this.detail()?.invoice?.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice'));
  readonly docNumber = computed(() => {
    const inv = this.detail()?.invoice;
    if (!inv) return '';
    return inv.documentType === 'RECEIPT' ? inv.receiptNumber || inv.invoiceNumber || '' : inv.invoiceNumber || '';
  });
  readonly isPaid = computed(() => this.detail()?.invoice?.status === 'PAID');
  readonly canPayOnline = computed(() => {
    const inv = this.detail()?.invoice;
    return !!inv?.canPayOnline && inv.status !== 'PAID';
  });
  readonly balanceDue = computed(() => {
    const inv = this.detail()?.invoice;
    if (!inv) return 0;
    return inv.balanceDueMinor > 0 ? inv.balanceDueMinor : inv.grandTotalMinor;
  });
  readonly paymentClaimed = computed(() => !!this.detail()?.invoice?.paymentClaimed);
  readonly bank = computed(() => this.detail()?.business?.templateConfig?.bankDetails || { bankName: '', accountName: '', accountNumber: '' });
  readonly hasBank = computed(() => {
    const b = this.bank();
    return !!(b.accountNumber || b.bankName || b.accountName);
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
    // Returning from Paystack checkout: Paystack appends ?trxref=…&reference=… to our callback URL.
    const qp = this.route.snapshot.queryParamMap;
    const ref = qp.get('reference') || qp.get('trxref') || '';
    if (/^roip_[A-Za-z0-9_-]{6,100}$/.test(ref)) this.pendingReference.set(ref);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.buyer.get(this.id).subscribe({
      next: (res) => {
        this.detail.set(res);
        this.loading.set(false);
        this.maybeVerifyPendingPayment();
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

  /* ------------------- Online payments (Paystack) ------------------- */

  private maybeVerifyPendingPayment(): void {
    const ref = this.pendingReference();
    if (!ref || this.verifyTried) return;
    this.verifyTried = true;
    this.verifyOnlinePayment(ref);
  }

  /** Confirm a checkout reference with the server (which re-verifies it with Paystack and updates the receipt). */
  verifyOnlinePayment(reference: string): void {
    if (this.verifyingPayment()) return;
    this.paymentError.set('');
    this.verifyingPayment.set(true);
    this.buyer.verifyOnlinePayment(this.id, reference).subscribe({
      next: (res) => {
        this.verifyingPayment.set(false);
        this.loading.set(false);
        this.error.set(null);
        this.detail.set(res);
        const credited = res.payment.creditedMinor ?? res.payment.amountMinor;
        let note = '';
        if (res.payment.alreadyPaid && !res.payment.alreadyProcessed) {
          note = 'This invoice was already fully paid — if you were charged again, please contact the business for a refund.';
        } else if (res.payment.alreadyProcessed) {
          note = 'This payment was already confirmed — your receipt is up to date.';
        }
        this.paymentSuccess.set({
          amountMinor: res.payment.alreadyProcessed ? 0 : credited,
          status: res.payment.status,
          note,
        });
        this.pendingReference.set('');
        this.clearPaymentQueryParams();
        try {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch {
          /* ignore */
        }
      },
      error: (err) => {
        this.verifyingPayment.set(false);
        this.loading.set(false);
        const info = extractApiError(err);
        this.paymentError.set(info.message || 'We could not confirm this payment yet. Please try again.');
        if (info.status === 404) {
          this.error.set(err);
          this.detail.set(null);
        }
      },
    });
  }

  retryVerify(): void {
    const ref = this.pendingReference();
    if (ref) this.verifyOnlinePayment(ref);
  }

  /** Start a Paystack checkout for the outstanding balance; the browser is redirected to Paystack. */
  payOnline(): void {
    const inv = this.detail()?.invoice;
    if (!inv || this.paying()) return;
    this.paymentError.set('');
    this.paying.set(true);
    this.buyer.startOnlinePayment(this.id).subscribe({
      next: ({ authorizationUrl }) => {
        window.location.href = authorizationUrl;
      },
      error: (err) => {
        this.paying.set(false);
        const info = extractApiError(err);
        this.paymentError.set(info.message || 'We could not start the online payment. Please try again.');
        if (info.code === 'INVOICE_ALREADY_PAID' || info.code === 'ONLINE_PAYMENT_UNAVAILABLE') {
          this.load();
        }
      },
    });
  }

  private clearPaymentQueryParams(): void {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('reference');
      url.searchParams.delete('trxref');
      window.history.replaceState({}, '', url.pathname + url.search);
    } catch {
      /* ignore */
    }
  }

  async copyAccount(): Promise<void> {
    const acct = this.bank().accountNumber;
    if (!acct) return;
    const ok = await copyToClipboard(acct);
    if (ok) {
      this.copied.set(true);
      this.toast.success('Account number copied — paste it in your bank app ✓');
      setTimeout(() => this.copied.set(false), 4000);
    } else {
      this.toast.error('Could not copy automatically. Press and hold the account number to copy it.');
    }
  }

  claimPayment(): void {
    if (this.claiming() || this.paymentClaimed()) return;
    this.claiming.set(true);
    this.buyer.claimPayment(this.id).subscribe({
      next: () => {
        this.claiming.set(false);
        const current = this.detail();
        if (current) {
          this.detail.set({ ...current, invoice: { ...current.invoice, paymentClaimed: true } });
        }
        this.toast.success('Payment reported ✓ We told the seller to confirm it.');
      },
      error: (err) => {
        this.claiming.set(false);
        const info = extractApiError(err);
        if (info.code === 'INVOICE_ALREADY_PAID') {
          this.toast.info('This has already been marked as paid. Thank you!');
          this.load();
        } else {
          const copy = describeError(err);
          this.toast.error(copy.fix || copy.what);
        }
      },
    });
  }

  /** Forward this receipt (when the seller's public link is active): native share sheet, else WhatsApp. */
  async shareReceipt(): Promise<void> {
    const d = this.detail();
    const slug = d?.receipt?.linkActive ? d.receipt.publicSlug : null;
    if (!d || !slug) return;
    const inv = d.invoice;
    const bizName = d.business?.businessName || 'Receipts.online';
    const label = inv.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice';
    const total = this.money(inv.grandTotalMinor);
    const statusLine =
      inv.status === 'PAID' ? 'Paid ✓' : inv.status === 'PARTIAL' ? `Balance due ${this.money(inv.balanceDueMinor)}` : 'Unpaid';
    const text = `${label} ${this.docNumber()} from ${bizName} — ${total} · ${statusLine}`;
    const url = appLink(slug);
    const nav = navigator as any;
    if (typeof nav?.share === 'function') {
      try {
        await nav.share({ title: `${label} ${this.docNumber()} — ${bizName}`, text, url });
        return;
      } catch (err: any) {
        if (err && err.name === 'AbortError') return;
      }
    }
    window.open(whatsappShareLink(`${text}\n\n${url}`), '_blank', 'noopener');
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
