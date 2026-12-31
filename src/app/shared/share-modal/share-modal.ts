import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { AuthService } from '../../core/auth.service';
import { InvoiceService } from '../../core/invoice.service';
import { ToastService } from '../../core/toast.service';
import { Invoice } from '../../core/models';
import { formatMoney } from '../../core/money.utils';
import { formatLocalPhone, normalizePhone } from '../../core/phone.utils';
import { copyToClipboard, smsHref, toWaMeLink, whatsappShareLink } from '../../core/share.utils';
import { extractApiError } from '../../core/http.utils';
import {
  appLink,
  docNumberClient,
  docOgDescriptionClient,
  messageWithLink,
  reminderMessageClient,
  whatsappMessageClient,
} from './share-messages';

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

      <div class="wa-preview" aria-label="How the link preview looks on WhatsApp">
        <span class="wa-preview-label">WhatsApp preview</span>
        <div class="wa-preview-card">
          <img class="wa-preview-img" [src]="previewImage()" [alt]="previewTitle()" loading="lazy" />
          <div class="wa-preview-body">
            <strong class="wa-preview-title">{{ previewTitle() }}</strong>
            <span class="wa-preview-desc">{{ previewDesc() }}</span>
            <span class="wa-preview-domain">receipts.online</span>
          </div>
        </div>
      </div>

      @if (error()) {
        <p class="error-text" role="alert">{{ error() }}</p>
      }

      <div class="share-actions">
        <button type="button" class="btn btn-whatsapp btn-block" (click)="openWhatsApp()">
          <span aria-hidden="true">💬</span> {{ isReminder ? 'Send reminder on WhatsApp' : 'Send via WhatsApp' }}
        </button>
        @if (!phone()) {
          <p class="hint" style="margin: 0; text-align: center">
            No customer number saved — WhatsApp will let you pick any chat.
          </p>
        }
        <button type="button" class="btn btn-ghost btn-block" (click)="openWhatsAppAny()">
          <span aria-hidden="true">💬</span> Choose another WhatsApp chat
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

        <button type="button" class="btn btn-outline btn-block" [disabled]="sharingImage()" (click)="shareImage()">
          <span aria-hidden="true">🖼️</span>
          {{ sharingImage() ? 'Preparing image…' : 'Share receipt as image' }}
        </button>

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
        background: var(--card-2);
        border-radius: 10px;
        padding: 8px 10px;
        color: var(--text-2);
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
        border: 1px dashed var(--border-strong);
        border-radius: 10px;
        padding: 8px 10px;
        margin-top: 8px;
        font-size: 12.5px;
      }
      .link-text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        color: var(--text-2);
      }
      .wa-preview {
        margin-top: 10px;
      }
      .wa-preview-label {
        display: block;
        font-size: 11.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--muted);
        margin-bottom: 4px;
      }
      .wa-preview-card {
        display: flex;
        gap: 10px;
        align-items: center;
        background: var(--accent-bg);
        border: 1px solid var(--accent-border);
        border-radius: 10px;
        padding: 8px;
        overflow: hidden;
      }
      .wa-preview-img {
        width: 64px;
        height: 34px;
        object-fit: cover;
        border-radius: 6px;
        background: var(--paper);
        border: 1px solid var(--border);
        flex: 0 0 auto;
      }
      .wa-preview-body {
        display: flex;
        flex-direction: column;
        gap: 1px;
        min-width: 0;
      }
      .wa-preview-title {
        font-size: 12.5px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        color: var(--ink);
      }
      .wa-preview-desc {
        font-size: 11.5px;
        color: var(--muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .wa-preview-domain {
        font-size: 10.5px;
        color: var(--muted);
        opacity: 0.85;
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
        background: var(--amber-bg);
        border: 1px solid var(--amber-border);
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
  readonly sharingImage = signal(false);

  readonly nativeShareAvailable = typeof navigator !== 'undefined' && typeof (navigator as any).share === 'function';
  readonly link = computed(() => appLink(this.invoice().publicSlug));
  readonly docNumber = computed(() => docNumberClient(this.invoice()));
  readonly docLabel = computed(() => (this.invoice().documentType === 'RECEIPT' ? 'Receipt' : 'Invoice'));
  readonly businessName = computed(() => this.invoice().businessSnapshot?.businessName || 'our business');
  readonly phone = computed(() => normalizePhone(this.invoice().customer?.phone || ''));
  readonly displayPhone = computed(() => formatLocalPhone(this.invoice().customer?.phone || ''));
  readonly previewImage = computed(() => `/og/invoice/${this.invoice().publicSlug}.png`);
  readonly previewTitle = computed(() => `${this.docLabel()} ${this.docNumber()} — ${this.businessName()}`);
  readonly previewDesc = computed(() => docOgDescriptionClient(this.invoice()));

  money(minor: number): string {
    return formatMoney(minor, this.invoice().currencyCode || 'NGN');
  }

  /** Message + link, ensuring the link appears exactly once (needed for the WhatsApp preview to unfurl). */
  private composedMessage(): string {
    return messageWithLink(this.message(), this.link());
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
    this.error.set('');
    const text = this.composedMessage();
    // With a saved number → open that customer's chat directly. Without one → let WhatsApp pick any chat.
    const url = phone ? toWaMeLink(phone, text) : whatsappShareLink(text);
    window.open(url, '_blank', 'noopener');
    this.markReminderSent();
    this.toast.info(phone ? 'Opening WhatsApp…' : 'Opening WhatsApp — choose a chat');
  }

  openWhatsAppAny(): void {
    this.error.set('');
    window.open(whatsappShareLink(this.composedMessage()), '_blank', 'noopener');
    this.markReminderSent();
    this.toast.info('Opening WhatsApp — choose a chat');
  }

  openSms(): void {
    if (!this.auth.canShareSms()) {
      this.error.set('SMS sharing is on the Starter plan and above. Upgrade to send by SMS — or use WhatsApp, email or Copy link.');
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
      // Text already carries the link exactly once (composedMessage), so omit `url` to avoid duplicates.
      await (navigator as any).share({
        title: this.previewTitle(),
        text: this.composedMessage(),
      });
      this.markReminderSent();
    } catch {
      /* user cancelled or unsupported */
    }
  }

  /** Share the branded 1200×630 receipt card as an image (Web Share files) — falls back to downloading it. */
  async shareImage(): Promise<void> {
    if (this.sharingImage()) return;
    const inv = this.invoice();
    const fileName = `${(this.docNumber() || 'receipt').replace(/[^A-Za-z0-9_-]/g, '')}.png`;
    this.sharingImage.set(true);
    this.error.set('');
    try {
      const res = await fetch(this.previewImage());
      if (!res.ok) throw new Error('image ' + res.status);
      const blob = await res.blob();
      const nav = navigator as any;
      const file = typeof File !== 'undefined' ? new File([blob], fileName, { type: blob.type || 'image/png' }) : null;
      if (file && typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title: this.previewTitle(), text: this.composedMessage() });
        this.markReminderSent();
      } else {
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = fileName;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
        this.toast.success('Receipt image saved — attach it in WhatsApp (caption already copied from the message).');
        try {
          await copyToClipboard(this.composedMessage());
        } catch {
          /* best effort */
        }
        this.markReminderSent();
      }
    } catch {
      this.error.set('Could not prepare the receipt image. Try “Send via WhatsApp” or “Copy link” instead.');
    } finally {
      this.sharingImage.set(false);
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
    const ok = await copyToClipboard(this.composedMessage());
    if (ok) {
      this.toast.success('Message copied — link included once');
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
