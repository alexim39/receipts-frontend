import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { InvoiceRendererComponent, RenderableBusiness, RenderableDoc } from '../../shared/invoice-renderer/invoice-renderer';

export interface CustomerPreviewData {
  doc: RenderableDoc;
  business: RenderableBusiness;
}

@Component({
  selector: 'app-customer-preview-dialog',
  standalone: true,
  imports: [MatDialogModule, InvoiceRendererComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cp-wrap">
      <div class="cp-head">
        <div class="grow">
          <h2 class="cp-title">What your customer sees</h2>
          <p class="muted small">This is a preview of the page that opens from the WhatsApp link. No login needed.</p>
        </div>
        <button type="button" class="icon-btn" aria-label="Close preview" (click)="close()">✕</button>
      </div>
      <div class="cp-frame">
        <div class="cp-urlbar">🔒 receipts.online/v/your-link</div>
        <div class="cp-body">
          <app-invoice-renderer [doc]="data.doc" [business]="data.business" [printable]="false" />
        </div>
      </div>
      <button type="button" class="btn btn-primary btn-block" (click)="close()">Back to editing</button>
    </div>
  `,
  styles: [
    `
      .cp-wrap {
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-height: 92vh;
        overflow-y: auto;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
      }
      .cp-head {
        display: flex;
        align-items: flex-start;
        gap: 10px;
      }
      .cp-title {
        margin: 0;
        font-size: 17px;
        font-weight: 800;
      }
      .cp-frame {
        background: #0f172a;
        border-radius: 18px;
        padding: 10px;
      }
      .cp-urlbar {
        background: #1e293b;
        color: #cbd5e1;
        font-size: 11.5px;
        border-radius: 8px;
        padding: 5px 10px;
        margin-bottom: 8px;
      }
      .cp-body {
        background: var(--preview-bg);
        border-radius: 12px;
        padding: 8px;
        max-height: 66vh;
        overflow-y: auto;
      }
    `,
  ],
})
export class CustomerPreviewDialogComponent {
  readonly data = inject<CustomerPreviewData>(MAT_DIALOG_DATA);
  private dialogRef = inject(MatDialogRef<CustomerPreviewDialogComponent>);
  close(): void {
    this.dialogRef.close();
  }
}
