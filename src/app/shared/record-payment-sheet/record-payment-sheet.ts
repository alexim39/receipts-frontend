import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { InvoiceService } from '../../core/invoice.service';
import { ToastService } from '../../core/toast.service';
import { Invoice, InvoiceNextSteps, PaymentMethod } from '../../core/models';
import { formatMoney, minorToInput, parseAmountToMinor } from '../../core/money.utils';
import { extractApiError } from '../../core/http.utils';
import { PAYMENT_METHOD_LABELS } from '../../core/constants';

export interface RecordPaymentData {
  invoiceId: string;
  invoiceNumber: string;
  customerName: string;
  balanceDueMinor: number;
  grandTotalMinor: number;
  amountPaidMinor: number;
  currencyCode: string;
  paymentClaimed: boolean;
}

export interface RecordPaymentResult {
  invoice: Invoice;
  full: boolean;
  /** Server next-step hint (e.g. share_receipt once fully paid). */
  nextSteps?: InvoiceNextSteps | null;
}

@Component({
  selector: 'app-record-payment-sheet',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sheet">
      <div class="sheet-head">
        <h2 class="h2">Record payment</h2>
        <button type="button" class="icon-btn" aria-label="Close" (click)="close()">✕</button>
      </div>
      <p class="muted sheet-sub">
        {{ data.customerName }} · {{ data.invoiceNumber }}<br />
        Balance due: <strong class="balance">{{ money(data.balanceDueMinor) }}</strong>
      </p>

      @if (data.paymentClaimed) {
        <p class="claim-note">💬 The customer tapped “I've sent payment”. Confirm the money in your account before recording it.</p>
      }

      <div class="method-row">
        <span class="method-label">How was it paid?</span>
        <div class="chips">
          @for (m of methods; track m) {
            <button type="button" class="chip" [class.active]="method() === m" (click)="method.set(m)">
              {{ methodLabels[m] }}
            </button>
          }
        </div>
      </div>

      @if (!partial()) {
        <button type="button" class="btn btn-primary btn-block btn-lg" [disabled]="busy()" (click)="recordFull()">
          {{ busy() ? 'Saving…' : 'Full amount received — ' + money(data.balanceDueMinor) }}
        </button>
        <button type="button" class="btn btn-ghost btn-block" (click)="partial.set(true)">Enter a partial amount instead</button>
      } @else {
        <label class="field-label" for="partial-amount">Partial amount ({{ symbol }})</label>
        <input
          id="partial-amount"
          class="plain-input"
          type="text"
          inputmode="decimal"
          placeholder="e.g. 5000"
          [ngModel]="amountInput()"
          (ngModelChange)="amountInput.set($event)"
        />
        <label class="field-label" for="partial-ref">Reference (optional)</label>
        <input
          id="partial-ref"
          class="plain-input"
          type="text"
          placeholder="e.g. transfer reference"
          [ngModel]="reference()"
          (ngModelChange)="reference.set($event)"
        />
        <div class="partial-actions">
          <button type="button" class="btn btn-outline" (click)="partial.set(false)">Back</button>
          <button type="button" class="btn btn-primary grow" [disabled]="busy() || parsedAmount() === null" (click)="recordPartial()">
            {{ busy() ? 'Saving…' : recordPartialLabel() }}
          </button>
        </div>
      }

      @if (reference() && !partial()) {
        <!-- reference is used only for partial payments in this quick sheet -->
      }

      @if (error()) {
        <p class="error-text" role="alert">{{ error() }}</p>
      }
      <p class="hint sheet-hint">Made a mistake? You can undo a payment later from the invoice.</p>
    </div>
  `,
  styles: [
    `
      .sheet {
        padding: 18px 16px calc(20px + env(safe-area-inset-bottom, 0px));
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-width: 560px;
        margin: 0 auto;
      }
      .sheet-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .sheet-head h2 {
        margin: 0;
      }
      .sheet-sub {
        margin: 0;
        line-height: 1.5;
      }
      .balance {
        color: var(--ink-strong);
      }
      .claim-note {
        margin: 0;
        background: var(--info-bg);
        border: 1px solid var(--info-border);
        border-radius: 10px;
        padding: 8px 10px;
        font-size: 13px;
        color: var(--info-ink);
      }
      .method-row {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .method-label {
        font-weight: 700;
        font-size: 13px;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .field-label {
        font-weight: 700;
        font-size: 13px;
        margin-top: 4px;
      }
      .partial-actions {
        display: flex;
        gap: 8px;
        margin-top: 6px;
      }
      .btn-lg {
        min-height: 54px;
        font-size: 16px;
      }
      .sheet-hint {
        margin: 4px 0 0;
        text-align: center;
      }
    `,
  ],
})
export class RecordPaymentSheetComponent {
  readonly data = inject<RecordPaymentData>(MAT_BOTTOM_SHEET_DATA);
  private sheetRef = inject<MatBottomSheetRef<RecordPaymentSheetComponent, RecordPaymentResult>>(MatBottomSheetRef);
  private invoiceService = inject(InvoiceService);
  private toast = inject(ToastService);

  readonly methods: PaymentMethod[] = ['transfer', 'cash', 'pos', 'other'];
  readonly methodLabels = PAYMENT_METHOD_LABELS;

  readonly method = signal<PaymentMethod>('transfer');
  readonly partial = signal(false);
  readonly amountInput = signal('');
  readonly reference = signal('');
  readonly busy = signal(false);
  readonly error = signal('');

  readonly symbol = formatMoney(0, this.data.currencyCode).replace(/[\d.,\s]/g, '') || '₦';

  readonly parsedAmount = computed(() => {
    const minor = parseAmountToMinor(this.amountInput());
    if (minor === null || minor <= 0) return null;
    if (minor > this.data.balanceDueMinor) return null;
    return minor;
  });

  money(minor: number): string {
    return formatMoney(minor, this.data.currencyCode);
  }

  recordPartialLabel(): string {
    const amount = this.parsedAmount();
    if (amount === null) {
      if (this.amountInput().trim() && (parseAmountToMinor(this.amountInput()) ?? 0) > this.data.balanceDueMinor) {
        return 'Amount is more than the balance';
      }
      return 'Enter an amount';
    }
    return `Record ${this.money(amount)} payment`;
  }

  private submit(payload: { full?: boolean; amountMinor?: number }): void {
    this.error.set('');
    this.busy.set(true);
    const body = {
      ...payload,
      method: this.method(),
      reference: this.reference().trim(),
      clientRequestId: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };
    this.invoiceService.recordPayment(this.data.invoiceId, body).subscribe({
      next: ({ invoice, next_steps }) => {
        this.busy.set(false);
        this.toast.success(invoice.status === 'PAID' ? 'Payment recorded — PAID ✓' : 'Payment recorded ✓');
        this.sheetRef.dismiss({
          invoice,
          full: next_steps ? next_steps.next_action === 'share_receipt' : !!payload.full && invoice.status === 'PAID',
          nextSteps: next_steps || null,
        });
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(extractApiError(err).message);
      },
    });
  }

  recordFull(): void {
    this.submit({ full: true });
  }

  recordPartial(): void {
    const amount = this.parsedAmount();
    if (amount === null) return;
    this.submit({ amountMinor: amount });
  }

  close(): void {
    this.sheetRef.dismiss();
  }
}
