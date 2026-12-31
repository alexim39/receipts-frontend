import { ChangeDetectionStrategy, Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { InvoiceService } from '../../core/invoice.service';
import { PrintService } from '../../core/print.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError } from '../../core/http.utils';
import { Invoice, PaymentEntry } from '../../core/models';
import { formatMoney } from '../../core/money.utils';
import { PAYMENT_METHOD_LABELS } from '../../core/constants';
import { InvoiceRendererComponent } from '../../shared/invoice-renderer/invoice-renderer';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog';

export interface InvoicePreviewData {
  invoice: Invoice;
  /** Staff workspace: read/share/print only — hides link stop/regenerate and payment undo. */
  restricted?: boolean;
}

export interface InvoicePreviewResult {
  changed: boolean;
  invoice: Invoice;
}

@Component({
  selector: 'app-invoice-preview-dialog',
  standalone: true,
  imports: [MatDialogModule, DatePipe, InvoiceRendererComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="preview-dialog">
      <div class="dlg-head no-print">
        <div class="grow">
          <h2 class="dlg-title">{{ inv().customer.name || 'Customer' }} · {{ displayNumber() }}</h2>
          <div class="muted small">Issued {{ inv().issueDate }} — {{ inv().status === 'PAID' ? 'Paid ✓' : inv().status === 'PARTIAL' ? 'Partly paid' : 'Not paid yet' }}</div>
          @if (inv().locationName || inv().issuedBy) {
            <div class="muted small attribution">
              @if (inv().locationName) {
                <span>{{ inv().locationName }}</span>
              }
              @if (inv().locationName && inv().issuedBy) {
                <span> · </span>
              }
              @if (inv().issuedBy) {
                <span>
                  Issued by {{ inv().issuedBy?.fullName }}@if (inv().issuedBy?.role === 'receptionist') { (Receptionist) }
                </span>
              }
            </div>
          }
        </div>
        <button type="button" class="icon-btn" aria-label="Close" (click)="close()">✕</button>
      </div>

      <div class="dlg-actions no-print">
        <button type="button" class="btn btn-primary btn-sm" [disabled]="busy()" (click)="downloadPdf()">
          <span aria-hidden="true">⬇️</span> {{ downloading() ? 'Preparing PDF…' : 'Download PDF' }}
        </button>
        <button type="button" class="btn btn-outline btn-sm" [disabled]="busy()" (click)="print()"><span aria-hidden="true">🖨️</span> Print</button>
        @if (!inv().shareRevoked) {
          <button type="button" class="btn btn-outline btn-sm" (click)="openPublic()"><span aria-hidden="true">🔗</span> Open customer link</button>
        }
        @if (!data.restricted) {
          @if (inv().shareRevoked) {
            <span class="badge badge-unpaid">Link stopped</span>
            <button type="button" class="btn btn-outline btn-sm" [disabled]="busy()" (click)="regenerateLink()">🔄 Regenerate link</button>
          } @else {
            <button type="button" class="btn btn-outline btn-sm" [disabled]="busy()" (click)="stopSharing()">🚫 Stop sharing</button>
          }
        }
      </div>

      @if (error()) {
        <p class="banner banner-danger no-print" role="alert">{{ error() }}</p>
      }

      <div class="dlg-paper" #pdfAreaWrap>
        <app-invoice-renderer
          [doc]="inv()"
          [business]="inv().businessSnapshot"
          [customerSignature]="inv().customerSignature || null"
          [printable]="false"
        />
      </div>

      @if (inv().payments.length > 0) {
        <div class="payments no-print">
          <h3 class="h3">Payments recorded</h3>
          <div class="pay-list">
            @for (p of inv().payments; track p._id) {
              <div class="pay-row" [class.reversal]="p.type === 'reversal'">
                <div class="grow">
                  @if (p.type === 'reversal') {
                    <strong>Undone payment · {{ money(p.amountMinor) }}</strong>
                  } @else {
                    <strong>{{ money(p.amountMinor) }}</strong> · {{ methodLabel(p.method) }}
                  }
                  <div class="muted small">
                    {{ p.paidAt | date: 'd MMM y, h:mm a' }}
                    @if (p.reference) { · Ref: {{ p.reference }} }
                  </div>
                </div>
                @if (!data.restricted && p.type === 'payment' && !reversedIds().has(p._id)) {
                  <button type="button" class="btn btn-outline btn-sm" [disabled]="busy()" (click)="undoPayment(p)">Undo</button>
                }
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .preview-dialog {
        padding: 16px 14px 20px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        /* The dialog can be taller than the screen (long receipts, payment list):
           keep the header/actions reachable and scroll the whole panel vertically. */
        max-height: 92vh;
        overflow-y: auto;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
      }
      .dlg-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
      }
      .dlg-title {
        margin: 0;
        font-size: 17px;
        font-weight: 800;
      }
      .dlg-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .dlg-paper {
        background: var(--preview-bg);
        border-radius: 16px;
        padding: 10px;
        overflow-x: auto;
      }
      .payments {
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 12px;
        background: var(--card);
      }
      .pay-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .pay-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        border-radius: 10px;
        background: var(--card-2);
        border: 1px solid var(--border);
        font-size: 13.5px;
      }
      .pay-row.reversal {
        background: var(--danger-bg);
        border-color: var(--danger-border);
        color: var(--danger-ink);
      }
      .muted.small {
        font-size: 12px;
      }
    `,
  ],
})
export class InvoicePreviewDialogComponent {
  readonly data = inject<InvoicePreviewData>(MAT_DIALOG_DATA);
  private dialogRef = inject<MatDialogRef<InvoicePreviewDialogComponent, InvoicePreviewResult>>(MatDialogRef);
  private invoices = inject(InvoiceService);
  private printService = inject(PrintService);
  private toast = inject(ToastService);
  private confirm = inject(MatDialog);

  @ViewChild('pdfAreaWrap') pdfAreaWrap?: ElementRef<HTMLElement>;

  readonly invoice = signal<Invoice>(this.data.invoice);
  readonly inv = this.invoice.asReadonly();
  readonly busy = signal(false);
  readonly downloading = signal(false);
  readonly error = signal('');
  private changed = false;

  readonly reversedIds = computed(() => {
    const ids = new Set<string>();
    for (const p of this.invoice().payments || []) {
      if (p.type === 'reversal' && p.reversalOf) ids.add(p.reversalOf);
    }
    return ids;
  });

  readonly methodLabels = PAYMENT_METHOD_LABELS;

  displayNumber(): string {
    const i = this.invoice();
    return i.documentType === 'RECEIPT' ? i.receiptNumber || i.invoiceNumber : i.invoiceNumber;
  }

  money(minor: number): string {
    return formatMoney(minor, this.invoice().currencyCode || 'NGN');
  }

  methodLabel(method: string): string {
    return PAYMENT_METHOD_LABELS[method] || method;
  }

  private applyUpdate(next: Invoice, toastMessage: string): void {
    this.invoice.set(next);
    this.changed = true;
    this.busy.set(false);
    this.toast.success(toastMessage);
  }

  private fail(err: unknown): void {
    this.busy.set(false);
    this.downloading.set(false);
    this.error.set(extractApiError(err).message);
  }

  async downloadPdf(): Promise<void> {
    this.error.set('');
    this.downloading.set(true);
    try {
      await this.printService.downloadPdf(this.invoice(), this.invoice().businessSnapshot);
    } catch (err) {
      this.error.set('We could not create the PDF on this device. Try “Print” and choose “Save as PDF”.');
    } finally {
      this.downloading.set(false);
    }
  }

  async print(): Promise<void> {
    this.error.set('');
    await this.printService.print(this.invoice(), this.invoice().businessSnapshot);
  }

  openPublic(): void {
    window.open(`/v/${this.invoice().publicSlug}`, '_blank', 'noopener');
  }

  stopSharing(): void {
    const data: ConfirmDialogData = {
      title: 'Stop sharing this link?',
      message: 'Your customer will see “This link is no longer available”. You can regenerate a new link at any time.',
      confirmText: 'Stop sharing',
      destructive: true,
    };
    this.confirm
      .open(ConfirmDialogComponent, { data, width: '380px', maxWidth: '92vw' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.busy.set(true);
        this.invoices.revokeLink(this.invoice().id).subscribe({
          next: ({ invoice }) => this.applyUpdate(invoice, 'Link stopped — it no longer opens'),
          error: (err) => this.fail(err),
        });
      });
  }

  regenerateLink(): void {
    this.busy.set(true);
    this.invoices.regenerateLink(this.invoice().id).subscribe({
      next: ({ invoice }) => this.applyUpdate(invoice, 'New link created ✓'),
      error: (err) => this.fail(err),
    });
  }

  undoPayment(payment: PaymentEntry): void {
    const data: ConfirmDialogData = {
      title: 'Undo this payment?',
      message: `This will remove ${this.money(payment.amountMinor)} from the amount paid and update the balance. The document returns to an invoice if money is still owed.`,
      confirmText: 'Undo payment',
      destructive: true,
    };
    this.confirm
      .open(ConfirmDialogComponent, { data, width: '380px', maxWidth: '92vw' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.busy.set(true);
        this.invoices.reversePayment(this.invoice().id, payment._id).subscribe({
          next: ({ invoice }) => this.applyUpdate(invoice, 'Payment undone — balance updated'),
          error: (err) => this.fail(err),
        });
      });
  }

  close(): void {
    this.dialogRef.close({ changed: this.changed, invoice: this.invoice() });
  }
}
