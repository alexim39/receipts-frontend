import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { AuthService } from '../../core/auth.service';
import { InvoiceService } from '../../core/invoice.service';
import { ToastService } from '../../core/toast.service';
import { Invoice } from '../../core/models';
import { formatMoney } from '../../core/money.utils';
import { formatLocalPhone, normalizePhone } from '../../core/phone.utils';
import { copyToClipboard, smsHref, toWaMeLink } from '../../core/share.utils';
import { extractApiError } from '../../core/http.utils';
import { appLink, docNumberClient, reminderMessageClient, whatsappMessageClient } from './share-messages';

export interface ShareModalData {
  invoice: Invoice;
  mode?: 'share' | 'reminder';
}

export interface ShareModalResult {
  invoice: Invoice;
}

@Component({
  selector: 'app-share-modal',
  standalone: true,
  imports: [MatDialogModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>{{ isReminder ? 'Send payment reminder' : 'Share ' + docLabel() }}</h2>
    <mat-dialog-content>
      <p class="muted share-sub">
        {{ inv().customer.name }} · {{ docNumber() }} ·
        <strong>{{ money(inv().grandTotalMinor) }}</strong>
      </p>

      @if (isReminder) {
        <p class="reminder-note">This opens WhatsApp with a friendly reminder ready to send. You can edit the message first.</p>
      }

      @if (!phone()) {
        <div class="phone-quick-add">
          <label class="hint" for="share-phone">Add the customer's WhatsApp number to send in one tap</label>
          <div class="row">
            <input
              id="share-phone"
              class="plain-input grow"
              type="tel"
              inputmode="tel"
              placeholder="e.g. 08031234567"
              [ngModel]="phoneInput()"
              (ngModelChange)="phoneInput.set($event)"
            />
            <button type="button" class="btn btn-outline btn-sm" [disabled]="savingPhone()" (click)="savePhone()">
              {{ savingPhone() ? 'Saving…' : 'Save' }}
            </button>
          </div>
        </div>
      }

      <label class="field-label" for="share-message">Message (you can edit it)</label>
      <textarea
        id="share-message"
        class="plain-input share-text"
        rows="4"
        [ngModel]="message()"
        (ngModelChange)="message.set($event)"
      ></textarea>

      <div class="link-preview">
        <span aria-hidden="true">🔗</span>
        <span class="link-text">{{ link() }}</span>
      </div>

      @if (error()) {
        <p class="error-text" role="alert">{{ error() }}</p>
      }

      <div class="share-actions">
        <button type="button" class="btn btn-whatsapp btn-block" (click)="openWhatsApp()">
          <span aria-hidden="true">💬</span> {{ isReminder ? 'Send reminder on WhatsApp' : 'Send via WhatsApp' }}
        </button>

        <div class="share-grid">
          <button type="button" class="btn btn-outline" (click)="openSms()">
            <span aria-hidden="true">✉️</span> SMS
            @if (!canShareSms()) {
              <span class="badge badge-pro">PRO</span>
            }
          </button>
          <button type="button" class="btn btn-outline" [disabled]="busy()" (click)="sendEmail()">
            <span aria-hidden="true">📧</span> {{ busy() ? 'Sending…' : 'Email' }}
          </button>
          <button type="button" class="btn btn-outline" (click)="copyLink()"><span aria-hidden="true">🔗</span> Copy link</button>
          <button type="button" class="btn btn-outline" (click)="copyMessage()"><span aria-hidden="true">📋</span> Copy message</button>
        </div>

        @if (!canShareSms()) {
          <p class="hint" style="margin: 0; text-align: center">
            Free plan shares by WhatsApp, email or link. <strong>SMS sharing is on Starter &amp; Pro.</strong>
          </p>
        }
        @if (nativeShareAvailable) {
          <button type="button" class="btn btn-ghost btn-block" (click)="nativeShare()">More sharing options…</button>
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button type="button" class="btn btn-outline" (click)="close()">Done</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .share-sub {
        margin: 0 0 10px;
      }
      .reminder-note {
        margin: 0 0 10px;
        font-size: 13px;
        background: #e8eeea;
        border-radius: 10px;
        padding: 8px 10px;
        color: #33414b;
      }
      .field-label {
        display: block;
        font-weight: 700;
        font-size: 13px;
        margin: 8px 0 4px;
      }
      .share-text {
        resize: vertical;
        min-height: 92px;
        line-height: 1.45;
      }
      .link-preview {
        display: flex;
        align-items: center;
        gap: 6px;
        background: var(--card-2);
        border: 1px dashed #c3cec6;
        border-radius: 10px;
        padding: 8px 10px;
        margin-top: 8px;
        font-size: 12.5px;
      }
      .link-text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: #334155;
      }
      .share-actions {
        margin-top: 14px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .share-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
      }
      .share-grid .btn {
        padding: 0 8px;
      }
      .phone-quick-add {
        background: #fffbeb;
        border: 1px solid #fde68a;
        border-radius: 10px;
        padding: 10px;
        margin-bottom: 10px;
      }
      .phone-quick-add label {
        display: block;
        margin-bottom: 6px;
      }
      mat-dialog-content {
        padding-top: 4px !important;
      }
    `,
  ],
})
export class ShareModalComponent {
  readonly data = inject<ShareModalData>(MAT_DIALOG_DATA);
  private dialogRef = inject<MatDialogRef<ShareModalComponent, ShareModalResult>>(MatDialogRef);
  private invoiceService = inject(InvoiceService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  readonly canShareSms = this.auth.canShareSms;
  readonly mode = this.data.mode || 'share';
  readonly isReminder = this.mode === 'reminder';
  readonly invoice = signal<Invoice>(this.data.invoice);
  readonly inv = this.invoice.asReadonly();
  readonly message = signal(
    this.mode === 'reminder' ? reminderMessageClient(this.data.invoice) : whatsappMessageClient(this.data.invoice)
  );
  readonly phoneInput = signal(this.data.invoice.customer?.phone || '');
  readonly savingPhone = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');

  readonly nativeShareAvailable = typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function';
  readonly link = computed(() => appLink(this.invoice().publicSlug));
  readonly docNumber = computed(() => docNumberClient(this.invoice()));
  readonly docLabel = computed(() => (this.invoice().documentType === 'RECEIPT' ? 'Receipt' : 'Invoice'));
  readonly phone = computed(() => normalizePhone(this.invoice().customer?.phone || ''));
  readonly displayPhone = computed(() => formatLocalPhone(this.invoice().customer?.phone || ''));

  money(minor: number): string {
    return formatMoney(minor, this.invoice().currencyCode || 'NGN');
  }

  private markReminderSent(): void {
    if (!this.isReminder) return;
    this.invoiceService.markReminded(this.invoice().id).subscribe({
      next: ({ invoice }) => this.invoice.set(invoice),
      error: () => {},
    });
  }

  openWhatsApp(): void {
    const phone = this.phone();
    if (!phone) {
      this.error.set("Add the customer's phone number first, or copy the link and send it yourself.");
      return;
    }
    this.error.set('');
    window.open(toWaMeLink(phone, this.message()), '_blank', 'noopener');
    this.markReminderSent();
    this.toast.info('Opening WhatsApp…');
  }

  openSms(): void {
    if (!this.auth.canShareSms()) {
      this.error.set('SMS sharing is on the Starter and Pro plans. Upgrade to send by SMS — or use WhatsApp, email or Copy link.');
      return;
    }
    const phone = this.phone();
    if (!phone) {
      this.error.set("Add the customer's phone number first, or copy the link and send it yourself.");
      return;
    }
    this.error.set('');
    window.location.href = smsHref(phone, this.message());
    this.markReminderSent();
  }

  async nativeShare(): Promise<void> {
    try {
      await (navigator as any).share({
        title: `${this.docLabel()} ${this.docNumber()}`,
        text: this.message(),
        url: this.link(),
      });
      this.markReminderSent();
    } catch {
      /* user cancelled or unsupported */
    }
  }

  async copyLink(): Promise<void> {
    const ok = await copyToClipboard(this.link());
    if (ok) {
      this.toast.success('Link copied — paste it in WhatsApp');
      this.markReminderSent();
    } else {
      this.error.set('Could not copy automatically. Press and hold the link above to copy it.');
    }
  }

  async copyMessage(): Promise<void> {
    const ok = await copyToClipboard(`${this.message()}\n${this.link()}`);
    if (ok) {
      this.toast.success('Message copied');
      this.markReminderSent();
    } else {
      this.error.set('Could not copy automatically. Press and hold the message above to copy it.');
    }
  }

  sendEmail(): void {
    const to = (this.invoice().customer?.email || '').trim();
    if (!to) {
      this.error.set("This customer has no email address. Use WhatsApp or Copy link instead.");
      return;
    }
    this.error.set('');
    this.busy.set(true);
    this.invoiceService.sendEmail(this.invoice().id, to).subscribe({
      next: ({ delivery }) => {
        this.busy.set(false);
        this.toast.success(
          delivery === 'console' ? 'Email logged to server console (dev) — connect SMTP to deliver it.' : 'Email sent ✓'
        );
        this.markReminderSent();
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(extractApiError(err).message);
      },
    });
  }

  savePhone(): void {
    const phone = normalizePhone(this.phoneInput());
    if (!phone) {
      this.error.set('Enter a valid phone number like 08031234567.');
      return;
    }
    const inv = this.invoice();
    this.error.set('');
    this.savingPhone.set(true);
    this.invoiceService
      .update(inv.id, {
        documentType: inv.documentType,
        customer: { ...inv.customer, phone },
        issueDate: inv.issueDate,
        dueDate: inv.dueDate,
        items: inv.items.map((i) => ({ description: i.description, quantity: i.quantity, unitPriceMinor: i.unitPriceMinor })),
        discountMinor: inv.discountMinor,
        vatRate: inv.vatRate,
        notes: inv.notes,
      })
      .subscribe({
        next: ({ invoice }) => {
          this.savingPhone.set(false);
          this.invoice.set(invoice);
          this.phoneInput.set(invoice.customer.phone || phone);
          this.toast.success('Customer phone number saved');
        },
        error: (err) => {
          this.savingPhone.set(false);
          this.error.set(extractApiError(err).message);
        },
      });
  }

  close(): void {
    this.dialogRef.close({ invoice: this.invoice() });
  }
}
