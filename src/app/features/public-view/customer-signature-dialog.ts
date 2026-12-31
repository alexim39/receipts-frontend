import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { SIGNATURE_STYLES } from '../../core/constants';
import { SignatureStyle } from '../../core/models';

export interface CustomerSignatureDialogData {
  name: string;
  email?: string;
  phone?: string;
  style?: SignatureStyle;
  existing?: boolean;
}

export interface CustomerSignatureDialogResult {
  displayName: string;
  email: string;
  phone: string;
  style: SignatureStyle;
  saveToReceipt: boolean;
}

@Component({
  selector: 'app-customer-signature-dialog',
  standalone: true,
  imports: [MatDialogModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>
      {{ data.existing ? 'Update your signature' : 'Add your signature' }} <span class="opt">(optional)</span>
    </h2>
    <mat-dialog-content>
      <p class="muted small" style="margin: 0 0 4px">
        Your signature is added to the copy you download or print. It does not change the business's invoice.
      </p>

      <label class="field-label" for="cs-name">Signature name *</label>
      <input
        id="cs-name"
        class="plain-input"
        type="text"
        maxlength="120"
        placeholder="Your full name"
        [ngModel]="name()"
        (ngModelChange)="name.set($event)"
      />
      @if (error()) {
        <p class="error-text" role="alert">{{ error() }}</p>
      }

      <div class="sig-fields">
        <div>
          <label class="field-label" for="cs-email">Email <span class="muted">(optional)</span></label>
          <input
            id="cs-email"
            class="plain-input"
            type="email"
            inputmode="email"
            placeholder="e.g. you@email.com"
            [ngModel]="email()"
            (ngModelChange)="email.set($event)"
          />
        </div>
        <div>
          <label class="field-label" for="cs-phone">Phone <span class="muted">(optional)</span></label>
          <input
            id="cs-phone"
            class="plain-input"
            type="tel"
            inputmode="tel"
            placeholder="e.g. 08031234567"
            [ngModel]="phone()"
            (ngModelChange)="phone.set($event)"
          />
        </div>
      </div>

      <span class="field-label">Signature style</span>
      <div class="chips-row">
        @for (s of styles; track s.id) {
          <button type="button" class="chip" [class.active]="style() === s.id" [attr.aria-pressed]="style() === s.id" (click)="style.set(s.id)">
            {{ s.label }}
          </button>
        }
      </div>

      <div class="sig-preview mt-12" aria-label="Signature preview">
        <div [class]="'sig-script sig-' + style()">{{ name().trim() || data.name || 'Your name' }}</div>
        <div class="sig-caption">
          <span class="sig-line sig-meta">Electronically signed · preview</span>
        </div>
      </div>

      <label class="check-row mt-12">
        <input type="checkbox" [ngModel]="saveToReceipt()" (ngModelChange)="saveToReceipt.set($event)" />
        <span>Save to this receipt <span class="muted">— shows on future visits to this link</span></span>
      </label>
      <p class="hint">Leave unticked to keep your signature on your downloaded/printed copy only (default).</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button type="button" class="btn btn-outline" (click)="cancel()">Cancel</button>
      <button type="button" class="btn btn-primary" (click)="apply()">
        {{ data.existing ? 'Update signature' : 'Apply signature' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .opt {
        font-weight: 500;
        font-size: 14px;
        color: var(--muted);
      }
      .sig-fields {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        margin-top: 4px;
      }
      .field-label {
        display: block;
        font-weight: 700;
        font-size: 13.5px;
        margin: 10px 0 4px;
      }
      @media (max-width: 520px) {
        .sig-fields {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class CustomerSignatureDialogComponent {
  readonly data = inject<CustomerSignatureDialogData>(MAT_DIALOG_DATA);
  private dialogRef = inject<MatDialogRef<CustomerSignatureDialogComponent, CustomerSignatureDialogResult>>(MatDialogRef);

  readonly styles = SIGNATURE_STYLES;
  readonly name = signal(this.data.name || '');
  readonly email = signal(this.data.email || '');
  readonly phone = signal(this.data.phone || '');
  readonly style = signal<SignatureStyle>(this.data.style || 'classic');
  readonly saveToReceipt = signal(false);
  readonly error = signal('');

  apply(): void {
    const displayName = this.name().trim();
    if (!displayName) {
      this.error.set('Enter the name to show on your signature.');
      return;
    }
    const email = this.email().trim();
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      this.error.set('Enter a valid email address or leave it blank.');
      return;
    }
    this.dialogRef.close({
      displayName,
      email,
      phone: this.phone().trim(),
      style: this.style(),
      saveToReceipt: this.saveToReceipt(),
    });
  }

  cancel(): void {
    this.dialogRef.close();
  }
}
