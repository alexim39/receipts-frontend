import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_BOTTOM_SHEET_DATA, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { InvoiceListItem } from '../../core/models';
import { formatMoney } from '../../core/money.utils';

export interface InvoiceActionData {
  item: InvoiceListItem;
}

export type InvoiceAction =
  | 'record'
  | 'reminder'
  | 'duplicate'
  | 'preview'
  | 'share'
  | 'public'
  | 'revoke'
  | 'regenerate'
  | 'delete';

@Component({
  selector: 'app-invoice-actions-sheet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sheet">
      <div class="sheet-head">
        <div>
          <strong>{{ data.item.customerName || 'Customer' }}</strong>
          <div class="muted small">
            {{ data.item.invoiceNumber }} · {{ money(data.item.grandTotalMinor) }}
          </div>
        </div>
        <button type="button" class="icon-btn" aria-label="Close" (click)="close()">✕</button>
      </div>

      <div class="actions">
        @if (data.item.status !== 'PAID') {
          <button type="button" class="action action-primary" (click)="pick('record')">
            <span aria-hidden="true">💳</span>
            <span class="grow"><strong>Record payment</strong><br /><span class="sub">Balance due: {{ money(data.item.balanceDueMinor) }}</span></span>
          </button>
        }
        <button type="button" class="action" (click)="pick('share')">
          <span aria-hidden="true">💬</span>
          <span class="grow"><strong>Share on WhatsApp</strong><br /><span class="sub">Send the link with a ready message</span></span>
        </button>
        <button type="button" class="action" (click)="pick('preview')">
          <span aria-hidden="true">👁️</span>
          <span class="grow"><strong>View, download PDF or print</strong><br /><span class="sub">See the full receipt and payment history</span></span>
        </button>
        @if (data.item.status !== 'PAID') {
          <button type="button" class="action" (click)="pick('reminder')">
            <span aria-hidden="true">⏰</span>
            <span class="grow"><strong>Send payment reminder</strong><br /><span class="sub">Friendly WhatsApp reminder</span></span>
          </button>
        }
        <button type="button" class="action" (click)="pick('duplicate')">
          <span aria-hidden="true">📄</span>
          <span class="grow"><strong>Duplicate</strong><br /><span class="sub">New invoice with same customer and items</span></span>
        </button>
        @if (data.item.status !== 'PAID') {
          <button type="button" class="action" (click)="pick('public')">
            <span aria-hidden="true">🔗</span>
            <span class="grow"><strong>Open customer link</strong><br /><span class="sub">See exactly what your customer sees</span></span>
          </button>
        }
        @if (data.item.shareRevoked) {
          <button type="button" class="action" (click)="pick('regenerate')">
            <span aria-hidden="true">🔄</span>
            <span class="grow"><strong>Regenerate share link</strong><br /><span class="sub">The old link is stopped — create a fresh one</span></span>
          </button>
        } @else {
          <button type="button" class="action" (click)="pick('revoke')">
            <span aria-hidden="true">🚫</span>
            <span class="grow"><strong>Stop sharing link</strong><br /><span class="sub">The old link will stop working</span></span>
          </button>
        }
        <button type="button" class="action action-danger" (click)="pick('delete')">
          <span aria-hidden="true">🗑️</span>
          <span class="grow"><strong>Delete</strong><br /><span class="sub">You can undo this straight away</span></span>
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .sheet {
        padding: 16px 14px calc(18px + env(safe-area-inset-bottom, 0px));
        max-width: 560px;
        margin: 0 auto;
      }
      .sheet-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 10px;
        margin-bottom: 10px;
      }
      .actions {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .action {
        display: flex;
        align-items: center;
        gap: 12px;
        text-align: left;
        width: 100%;
        min-height: 58px;
        padding: 8px 12px;
        border-radius: 12px;
        border: 1px solid var(--border);
        background: var(--card);
        font-family: inherit;
        font-size: 14px;
        color: var(--ink);
        cursor: pointer;
      }
      .action:hover {
        background: var(--card-2);
      }
      .action > span:first-child {
        font-size: 20px;
        width: 26px;
        text-align: center;
        flex: 0 0 auto;
      }
      .action-primary {
        border-color: var(--accent-border);
        background: var(--accent-bg);
      }
      .action-danger {
        border-color: var(--danger-border);
        color: var(--danger-ink);
      }
      .action-danger .sub {
        color: var(--danger);
      }
      .sub {
        font-size: 12px;
        color: var(--text-4);
        font-weight: 500;
      }
    `,
  ],
})
export class InvoiceActionsSheetComponent {
  readonly data = inject<InvoiceActionData>(MAT_BOTTOM_SHEET_DATA);
  private sheetRef = inject<MatBottomSheetRef<InvoiceActionsSheetComponent, InvoiceAction>>(MatBottomSheetRef);

  money(minor: number): string {
    return formatMoney(minor, this.data.item.currencyCode || 'NGN');
  }

  pick(action: InvoiceAction): void {
    this.sheetRef.dismiss(action);
  }

  close(): void {
    this.sheetRef.dismiss();
  }
}
