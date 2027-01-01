import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../../core/auth.service';
import { trialDaysText } from '../../core/date.utils';
import { BusinessService } from '../../core/business.service';
import { DraftService } from '../../core/draft.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError } from '../../core/http.utils';
import { normalizePhone } from '../../core/phone.utils';
import { supportWhatsAppLink } from '../../core/share.utils';
import { PwaInstallService } from '../../core/pwa-install.service';
import { ThemeService } from '../../core/theme.service';
import { SIGNATURE_STYLES } from '../../core/constants';
import { resolveSignatureConfig } from '../../core/signature.utils';
import { BankOption, Business, PaymentAccountSummary, PaymentAccountView, SignatureConfig, SignatureStyle } from '../../core/models';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog';
import { UiIconComponent } from '../../shared/ui-icon/ui-icon';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [FormsModule, RouterLink, UiIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page-narrow">
      <a class="muted back" routerLink="/dashboard">← Dashboard</a>
      <h1 class="h2">Account settings</h1>
      <p class="muted">Manage your profile, security, plan and data.</p>

      <!-- ============ Profile ============ -->
      <section class="card stack mb-16">
        <h2 class="h3 sec-title" style="margin: 0"><span class="sec-ico" aria-hidden="true"><app-ui-icon name="user" /></span><span>Your profile</span></h2>
        <div class="form-grid">
          <div>
            <label class="field-label" for="acc-name">Full name</label>
            <input id="acc-name" class="plain-input" [class.invalid]="!!profileFields()['fullName']" type="text" autocomplete="name" [ngModel]="fullName()" (ngModelChange)="fullName.set($event)" />
            @if (profileFields()['fullName']) {
              <p class="error-text">{{ profileFields()['fullName'] }}</p>
            }
          </div>
          <div>
            <label class="field-label" for="acc-email">Email <span class="muted">(optional)</span></label>
            <input id="acc-email" class="plain-input" [class.invalid]="!!profileFields()['email']" type="email" inputmode="email" autocomplete="email" placeholder="e.g. sales@myshop.ng" [ngModel]="email()" (ngModelChange)="email.set($event)" />
            @if (profileFields()['email']) {
              <p class="error-text">{{ profileFields()['email'] }}</p>
            } @else {
              <p class="hint">Used for email receipts and account recovery.</p>
            }

            @if (user()?.email) {
              <div class="row wrap" style="margin-top: 6px; gap: 6px; align-items: center">
                @if (user()?.emailVerified) {
                  <span class="badge badge-paid">Verified ✓</span>
                  <span class="hint">Receipts sent to this email appear in <a routerLink="/receipts">My receipts</a>.</span>
                } @else {
                  <span class="badge badge-muted">Not verified</span>
                  <button type="button" class="btn btn-outline btn-sm" [disabled]="emailVerifySending()" (click)="sendEmailVerificationCode()">
                    {{ emailVerifySending() ? 'Sending…' : 'Verify email' }}
                  </button>
                }
              </div>
              @if (!user()?.emailVerified) {
                <p class="hint" style="margin: 4px 0 0">
                  Verify your email so receipts sellers send to it appear in <a routerLink="/receipts">My receipts</a>.
                </p>
              }
            }

            @if (emailVerifySent()) {
              <div class="verify-email-box">
                <p class="small" style="margin: 0 0 6px">
                  Enter the 6-digit code sent to <strong>{{ emailVerifyHint() || user()?.email }}</strong>.
                </p>
                @if (emailVerifyDevOtp()) {
                  <p class="hint" style="margin: 0 0 6px">Development mode: your code is <strong>{{ emailVerifyDevOtp() }}</strong></p>
                }
                <div class="row wrap">
                  <input
                    class="plain-input"
                    style="max-width: 160px"
                    type="text"
                    inputmode="numeric"
                    maxlength="6"
                    autocomplete="one-time-code"
                    aria-label="6-digit email verification code"
                    placeholder="6-digit code"
                    [ngModel]="emailVerifyCode()"
                    (ngModelChange)="emailVerifyCode.set($event)"
                  />
                  <button type="button" class="btn btn-primary btn-sm" [disabled]="emailVerifyBusy()" (click)="confirmEmailVerification()">
                    {{ emailVerifyBusy() ? 'Verifying…' : 'Verify email' }}
                  </button>
                  <button type="button" class="btn btn-ghost btn-sm" (click)="cancelEmailVerification()">Cancel</button>
                </div>
                @if (emailVerifyError()) {
                  <p class="error-text" style="margin: 4px 0 0" role="alert">{{ emailVerifyError() }}</p>
                }
              </div>
            }
          </div>
        </div>
        <div>
          <span class="field-label">Phone number (login)</span>
          <div class="row wrap">
            <strong>{{ user()?.phone }}</strong>
            <span class="badge badge-paid">Verified ✓</span>
          </div>
        </div>
        <label class="check-row">
          <input type="checkbox" [ngModel]="user()?.largeTextMode || false" [disabled]="largeTextSaving()" (ngModelChange)="toggleLargeText($event)" />
          <span>Large text <span class="muted">— makes everything a little easier to read</span></span>
        </label>
        <div>
          <button type="button" class="btn btn-primary" [disabled]="profileSaving()" (click)="saveProfile()">
            {{ profileSaving() ? 'Saving…' : 'Save profile' }}
          </button>
        </div>
      </section>

      <!-- ============ Digital signature ============ -->
      <section class="card stack mb-16">
        <div class="row-between wrap">
          <div class="grow">
            <h2 class="h3 sec-title" style="margin: 0"><span class="sec-ico" aria-hidden="true"><app-ui-icon name="pen" /></span><span>Digital signature</span></h2>
            <p class="muted small" style="margin: 2px 0 0">
              A professional signature is added to your invoices &amp; receipts automatically using your details —
              free on every plan. Edit anything below if you like.
            </p>
          </div>
          <span class="badge" [class.badge-paid]="sigEnabled()" [class.badge-muted]="!sigEnabled()">
            {{ sigEnabled() ? 'Digital signature ON' : hasStampImage() ? 'Uploaded image ON' : 'Signature off' }}
          </span>
        </div>

        <label class="check-row">
          <input type="checkbox" [ngModel]="sigEnabled()" (ngModelChange)="sigEnabled.set($event)" />
          <span>Use automatic digital signature on my invoices &amp; receipts</span>
        </label>
        <p class="hint" style="margin-top: -4px">
          <strong>On</strong> = typed digital signature (default). <strong>Off</strong> = your uploaded stamp / signature
          image is used instead (if you uploaded one).
        </p>

        @if (!hasBusiness()) {
          <p class="banner banner-info small">
            <span>
              Save your business profile first to use your digital signature.
              <a routerLink="/settings/mirror">Open business setup →</a>
            </span>
          </p>
        }

        <div class="sig-preview" [class.sig-disabled]="!sigEnabled() && !hasStampImage()" aria-label="Signature preview">
          @if (sigEnabled()) {
            <div [class]="'sig-script sig-' + sigStyle()">{{ sigPreviewName() }}</div>
            <div class="sig-caption">
              <span class="sig-line sig-role">{{ sigPreviewRole() }}</span>
              @if (sigPreviewEmail() || sigPreviewPhone()) {
                <span class="sig-line sig-contact">
                  {{ sigPreviewEmail() }}@if (sigPreviewEmail() && sigPreviewPhone()) { · }{{ sigPreviewPhone() }}
                </span>
              }
              <span class="sig-line sig-meta">Digitally signed on 30 Dec 2026, 10:45 WAT · Ref: DS-1A2B3C4D</span>
            </div>
          } @else if (hasStampImage()) {
            <img
              [src]="auth.business()?.stampOrSignatureUrl"
              alt="Uploaded stamp or signature"
              crossorigin="anonymous"
              style="max-height: 84px; max-width: 220px; display: block; margin: 0 auto 6px; object-fit: contain"
            />
            <div class="sig-caption">
              <span class="sig-line sig-meta">
                Your uploaded stamp / signature image is shown on receipts while the automatic digital signature is off.
              </span>
            </div>
          } @else {
            <span class="muted small">Automatic signature is turned off and no stamp image is uploaded — signature lines will stay blank.</span>
          }
        </div>

        <div class="form-grid">
          <div>
            <label class="field-label" for="sig-name">Signature name</label>
            <input
              id="sig-name"
              class="plain-input"
              [class.invalid]="!!sigFields()['displayName']"
              type="text"
              placeholder="e.g. Alex Imenwo"
              [ngModel]="sigName()"
              (ngModelChange)="sigName.set($event)"
            />
            <p class="hint">Defaults to your full name.</p>
            @if (sigFields()['displayName']) {
              <p class="error-text">{{ sigFields()['displayName'] }}</p>
            }
          </div>
          <div>
            <label class="field-label" for="sig-title">Title / role</label>
            <input
              id="sig-title"
              class="plain-input"
              type="text"
              placeholder="e.g. Authorised Signatory"
              [ngModel]="sigTitle()"
              (ngModelChange)="sigTitle.set($event)"
            />
            <p class="hint">Shown under your signature with your business name.</p>
          </div>
          <div>
            <label class="field-label" for="sig-email">Email on signature</label>
            <input
              id="sig-email"
              class="plain-input"
              [class.invalid]="!!sigFields()['email']"
              type="email"
              inputmode="email"
              placeholder="e.g. aleximenwo@gmail.com"
              [ngModel]="sigEmail()"
              (ngModelChange)="sigEmail.set($event)"
            />
            @if (sigFields()['email']) {
              <p class="error-text">{{ sigFields()['email'] }}</p>
            }
            <label class="check-row mt-4">
              <input type="checkbox" [ngModel]="sigShowEmail()" (ngModelChange)="sigShowEmail.set($event)" />
              <span>Show email on signature</span>
            </label>
          </div>
          <div>
            <label class="field-label" for="sig-phone">Phone on signature</label>
            <input
              id="sig-phone"
              class="plain-input"
              type="tel"
              inputmode="tel"
              placeholder="e.g. 08031234567"
              [ngModel]="sigPhone()"
              (ngModelChange)="sigPhone.set($event)"
            />
            <label class="check-row mt-4">
              <input type="checkbox" [ngModel]="sigShowPhone()" (ngModelChange)="sigShowPhone.set($event)" />
              <span>Show phone on signature</span>
            </label>
          </div>
        </div>

        <div>
          <span class="field-label">Signature style</span>
          <div class="chips-row">
            @for (s of sigStyles; track s.id) {
              <button
                type="button"
                class="chip"
                [class.active]="sigStyle() === s.id"
                [attr.aria-pressed]="sigStyle() === s.id"
                (click)="sigStyle.set(s.id)"
              >
                {{ s.label }}
              </button>
            }
          </div>
        </div>

        @if (hasStampImage()) {
          @if (sigEnabled()) {
            <p class="banner banner-info small" role="status">
              <app-ui-icon class="banner-ico" name="pen" />
              <span>
                Automatic digital signature is <strong>ON</strong> — your receipts show the typed digital signature.
                Uncheck the box above and save to use your uploaded stamp / signature image instead. Manage the image in
                <a routerLink="/settings/mirror">Receipt style → Logo &amp; stamp</a>.
              </span>
            </p>
          } @else {
            <p class="banner banner-success small" role="status">
              <app-ui-icon class="banner-ico" name="image" />
              <span>
                Your uploaded stamp / signature image is <strong>active</strong> — your receipts show this image instead of
                the typed digital signature. Tick the box above and save to switch back to the typed digital signature.
                Manage the image in <a routerLink="/settings/mirror">Receipt style → Logo &amp; stamp</a>.
              </span>
            </p>
          }
        } @else if (!canCustomBrand()) {
          <p class="hint">
            Want a handwritten stamp or signature image instead of the typed signature? That’s available on Starter and
            above — <a routerLink="/upgrade">upgrade</a> or upload one in <a routerLink="/settings/mirror">Receipt style</a>.
          </p>
        } @else {
          <p class="hint">
            The typed digital signature is your default. Upload a stamp or signature image in
            <a routerLink="/settings/mirror">Receipt style → Logo &amp; stamp</a> — it automatically switches the automatic
            digital signature off so your image is shown (and this checkbox lets you switch between the two anytime).
          </p>
        }

        @if (sigError()) {
          <p class="banner banner-danger" role="alert">{{ sigError() }}</p>
        }

        <div>
          <button type="button" class="btn btn-primary" [disabled]="sigSaving() || !hasBusiness()" (click)="saveSignature()">
            {{ sigSaving() ? 'Saving…' : 'Save signature settings' }}
          </button>
          <p class="hint">
            Saving applies your signature choice (typed digital signature or uploaded image) to your invoices &amp;
            receipts, including ones you already issued.
          </p>
        </div>
      </section>

      <!-- ============ Automatic payment reminders ============ -->
      <section class="card stack mb-16">
        <div class="row-between wrap">
          <div class="grow">
            <h2 class="h3 sec-title" style="margin: 0"><span class="sec-ico" aria-hidden="true"><app-ui-icon name="clock" /></span><span>Automatic payment reminders</span></h2>
            <p class="muted small" style="margin: 2px 0 0">
              We email or text your customer automatically 3 days before an invoice is due and once it becomes overdue —
              with a link to view and pay. It stops the moment the invoice is paid.
            </p>
          </div>
          @if (canAutoRemind()) {
            <span class="badge" [class.badge-paid]="autoReminders()">{{ autoReminders() ? 'ON' : 'OFF' }}</span>
          } @else {
            <span class="badge badge-muted">STARTER+</span>
          }
        </div>
        @if (!hasBusiness()) {
          <p class="banner banner-info small">
            <span>
              Save your business profile first to turn on automatic reminders.
              <a routerLink="/settings/mirror">Open business setup →</a>
            </span>
          </p>
        } @else if (canAutoRemind()) {
          <label class="check-row">
            <input type="checkbox" [ngModel]="autoReminders()" [disabled]="remindersBusy()" (ngModelChange)="toggleAutoReminders($event)" />
            <span>
              Send automatic reminders for unpaid invoices that have a due date
              <span class="muted">
                — emails are unlimited; SMS uses your monthly allowance of
                {{ auth.entitlements()?.limits?.reminderSmsPerMonth }} messages{{ auth.isTrial() ? ' during the trial' : '' }}.
              </span>
            </span>
          </label>
          <p class="hint">
            Customers with an email get an email; customers with a phone number get an SMS while your allowance lasts. You can
            still send one-tap WhatsApp reminders yourself anytime from the dashboard.
          </p>
        } @else {
          <p class="hint" style="margin: 0">
            Automatic email &amp; SMS reminders are available on Starter, Pro and Business. <a routerLink="/upgrade">See plans →</a>
          </p>
        }
      </section>

      <!-- ============ Get paid online ============ -->
      <section class="card stack mb-16">
        <div class="row-between wrap">
          <div class="grow">
            <h2 class="h3 sec-title" style="margin: 0"><span class="sec-ico" aria-hidden="true"><app-ui-icon name="card" /></span><span>Get paid online</span></h2>
            <p class="muted small" style="margin: 2px 0 0">
              Connect your bank account once. Customers can pay the balance on your invoice link with card, bank transfer, USSD or
              QR — Paystack pays you directly and the receipt marks itself PAID automatically.
            </p>
            <p class="hint" style="margin: 4px 0 0">
              This is separate from the <strong>“Bank account for payments”</strong> printed on your invoices (for manual transfers).
              Here we verify the account with Paystack to create your online payout account.
              <a routerLink="/settings/mirror">Edit bank details printed on invoices →</a>
            </p>
          </div>
          @if (activePayAccount()) {
            <span class="badge badge-paid">ON</span>
          } @else {
            <span class="badge badge-muted">NOT SET UP</span>
          }
        </div>

        @if (payAccountLoading()) {
          <p class="muted small" role="status" style="margin: 0">Checking your payout account…</p>
        } @else if (payAccount(); as pa) {
          @if (!pa.configured) {
            <p class="banner banner-info small" style="margin: 0">
              Online payments aren’t available on Receipts.online yet. Use your bank details on the invoice for transfers.
            </p>
          } @else if (activePayAccount(); as acct) {
            <div class="form-grid">
              <div>
                <span class="field-label">Bank</span>
                <strong>{{ acct.bankName }}</strong>
              </div>
              <div>
                <span class="field-label">Account name</span>
                <strong>{{ acct.accountName }}</strong>
              </div>
              <div>
                <span class="field-label">Account number</span>
                <strong>{{ acct.accountNumber }}</strong>
              </div>
              <div>
                <span class="field-label">Status</span>
                <span class="badge badge-paid">Active — paid directly to your bank</span>
              </div>
            </div>
            <label class="check-row">
              <input type="checkbox" [ngModel]="pa.acceptOnlinePayments" [disabled]="payToggling()" (ngModelChange)="toggleAcceptOnlinePayments($event)" />
              <span>
                Show a “Pay online” button on my unpaid invoice links
                <span class="muted">— platform fee {{ feePercent(pa.feeBps) }} per online payment on your plan; Paystack’s fee comes out of your share.</span>
              </span>
            </label>
            <div>
              <button type="button" class="btn btn-outline btn-sm" [disabled]="payBusy()" (click)="disconnectPaymentAccount()">
                {{ payBusy() ? 'Working…' : 'Disconnect payout account' }}
              </button>
            </div>
          } @else {
            <p class="hint" style="margin: 0">
              Platform fee on your plan: <strong>{{ feePercent(pa.feeBps) }}</strong> per online payment. The customer pays the
              invoice balance; Paystack splits it automatically — the rest goes straight to your bank account.
            </p>
            <div class="form-grid">
              <div>
                <label class="field-label" for="payout-bank">Bank</label>
                <select
                  id="payout-bank"
                  class="plain-input"
                  [class.invalid]="!!payFields()['bankCode']"
                  [ngModel]="payBankCode()"
                  (ngModelChange)="payBankCode.set($event)"
                  [disabled]="banksLoading() || payBusy()"
                >
                  <option value="">{{ banksLoading() ? 'Loading banks…' : 'Choose your bank' }}</option>
                  @for (b of banks(); track b.code) {
                    <option [value]="b.code">{{ b.name }}</option>
                  }
                </select>
                @if (payFields()['bankCode']) {
                  <p class="error-text">{{ payFields()['bankCode'] }}</p>
                }
              </div>
              <div>
                <label class="field-label" for="payout-acct">Account number</label>
                <input
                  id="payout-acct"
                  class="plain-input"
                  [class.invalid]="!!payFields()['accountNumber']"
                  type="text"
                  inputmode="numeric"
                  autocomplete="off"
                  maxlength="10"
                  placeholder="10-digit account number"
                  [ngModel]="payAccountNumber()"
                  (ngModelChange)="payAccountNumber.set($event)"
                  [disabled]="payBusy()"
                />
                @if (payFields()['accountNumber']) {
                  <p class="error-text">{{ payFields()['accountNumber'] }}</p>
                }
              </div>
            </div>
            @if (payError()) {
              <p class="banner banner-danger" role="alert">{{ payError() }}</p>
            }
            <div>
              <button type="button" class="btn btn-primary" [disabled]="payBusy() || banksLoading()" (click)="connectPaymentAccount()">
                {{ payBusy() ? 'Verifying account…' : 'Verify & connect account' }}
              </button>
              <p class="hint">
                We verify the account name with Paystack before saving. Your account number is only shared with Paystack to create
                your payout account — customers never see it.
              </p>
            </div>
          }
        }
      </section>

      <!-- ============ Plan & template ============ -->
      <section class="card mb-12">
        <div class="row-between wrap">
          <div>
            <h2 class="h3 sec-title" style="margin: 0"><span class="sec-ico" aria-hidden="true"><app-ui-icon name="award" /></span><span>Plan</span></h2>
            @if (auth.isTrial()) {
              <p class="muted" style="margin: 4px 0 0">
                <span class="badge badge-pro">PRO TRIAL</span> <strong>{{ trialDaysLabel() }}</strong> — full Pro access + Team &amp; locations.
                @if (trialEndsLabel()) {
                  <br />Trial ends {{ trialEndsLabel() }}
                  <br /><span class="hint">Starts automatically when you sign up and counts down daily — “Keep Pro” upgrades you to a paid plan.</span>
                }
              </p>
            } @else if (isPro() || auth.isPaid()) {
              <p class="muted" style="margin: 4px 0 0">
                <span class="badge badge-pro">{{ auth.planName() }}</span>
                @if (auth.effectivePlan() === 'starter') {
                  Up to 50 invoices a month, SMS sharing, automatic reminders &amp; custom logo/stamp.
                } @else if (auth.effectivePlan() === 'business') {
                  Unlimited invoices &amp; receipts, all 10 designs, CSV export, custom branding, reminders &amp; Team &amp; locations.
                } @else {
                  Unlimited invoices &amp; receipts, custom branding &amp; reminders.
                }
                @if (renewsLabel()) {
                  <br />Renews {{ renewsLabel() }}
                }
                @if (currentPlan() === 'pro' && !auth.isTrial()) {
                  <br /><span class="hint">
                    Need more? Business adds all 10 receipt designs, CSV export, Team &amp; locations, 300 reminder SMS
                    and a 0.75% online-payment fee — unused time on Pro becomes credit when you upgrade.
                  </span>
                } @else if (currentPlan() === 'starter') {
                  <br /><span class="hint">
                    Upgrade to Pro or Business anytime — unused time on Starter becomes credit toward the new plan.
                  </span>
                }
              </p>
            } @else {
              <p class="muted" style="margin: 4px 0 0">
                Free plan — up to 10 invoices or receipts each month.
                @if (trialEnded()) {
                  <br /><span class="badge badge-muted">PRO TRIAL ENDED</span>
                  Your 14-day Pro trial ended {{ trialEndsLabel() }}. Paid features are locked until you upgrade.
                }
              </p>
            }
          </div>
          <div class="row wrap">
            <a class="btn btn-outline btn-sm" routerLink="/settings/mirror"><app-ui-icon class="btn-icon" name="palette" /><span>Receipt style</span></a>
            @if (auth.isTrial()) {
              <a class="btn btn-primary btn-sm" routerLink="/upgrade">
                <app-ui-icon class="btn-icon" name="upgrade" /><span>Keep Pro</span>
              </a>
            } @else if (currentPlan() === 'pro') {
              <a class="btn btn-primary btn-sm plan-upgrade-btn" routerLink="/upgrade">
                <app-ui-icon class="btn-icon" name="upgrade" /><span>Upgrade to Business</span>
              </a>
            } @else if (currentPlan() === 'starter') {
              <a class="btn btn-primary btn-sm plan-upgrade-btn" routerLink="/upgrade">
                <app-ui-icon class="btn-icon" name="upgrade" /><span>Upgrade plan</span>
              </a>
            } @else if (currentPlan() === 'free') {
              <a class="btn btn-primary btn-sm plan-upgrade-btn" routerLink="/upgrade">
                <app-ui-icon class="btn-icon" name="upgrade" /><span>See plans</span>
              </a>
            } @else {
              <a class="btn btn-outline btn-sm" routerLink="/upgrade">
                <app-ui-icon class="btn-icon" name="award" /><span>View plans</span>
              </a>
            }
          </div>
        </div>
      </section>

      <!-- ============ Team & locations ============ -->
      <section class="card mb-12" aria-label="Team and locations">
        <div class="row-between wrap" style="gap: 12px">
          <div style="max-width: 640px">
            <h2 class="h3 sec-title" style="margin: 0"><span class="sec-ico" aria-hidden="true"><app-ui-icon name="user" /></span><span>Team &amp; locations</span></h2>
            @if (auth.canManageTeam()) {
              <p class="muted" style="margin: 4px 0 0">
                Add up to 5 receptionist logins across 3 office branches. Staff issue receipts under your plan and every
                receipt stays in your account with who issued it and from which location.
                @if (auth.isTrial()) {
                  <br /><span class="hint">Unlocked during your 14-day Pro trial — included on Business after the trial.</span>
                }
              </p>
            } @else {
              <p class="muted" style="margin: 4px 0 0">
                Add receptionist logins and multiple office locations — included on the Business plan and unlocked during
                the 14-day Pro trial.
              </p>
            }
          </div>
          <div class="row wrap">
            <a class="btn btn-primary btn-sm" routerLink="/settings/team">
              <app-ui-icon class="btn-icon" name="user" />
              <span>{{ auth.canManageTeam() ? 'Manage team & locations' : 'View team & locations' }}</span>
            </a>
          </div>
        </div>
      </section>

      <!-- ============ Installable app ============ -->
      <section class="card mb-16" id="app">
        <div class="row-between wrap" style="gap: 12px">
          <div style="display: flex; align-items: flex-start; gap: 12px; min-width: 0; flex: 1 1 260px">
            <img src="icons/icon-192.png" alt="Receipts.online app icon" width="52" height="52" style="border-radius: 13px; flex: 0 0 auto; box-shadow: 0 5px 14px rgba(0, 60, 35, 0.22)" />
            <div>
              <h2 class="h3 sec-title" style="margin: 0"><span>Receipts.online app</span></h2>
              @if (pwa.isInstalled()) {
                <p class="muted" style="margin: 4px 0 0">
                  <span class="badge badge-paid">Installed ✓</span>
                  You’re using the installed app — full-screen with its own icon and offline access.
                </p>
              } @else {
                <p class="muted" style="margin: 4px 0 0">
                  Install Receipts.online on this device for a native-like experience: own icon on your home screen or
                  desktop, full-screen without browser bars, faster launch and offline access.
                </p>
              }
            </div>
          </div>
          <div class="row wrap">
            @if (pwa.showInstallCta()) {
              <button type="button" class="btn btn-primary btn-sm" (click)="pwa.promptInstall('account')">
                <app-ui-icon class="btn-icon" name="download" />
                <span>Download app</span>
              </button>
            } @else if (pwa.isInstalled()) {
              <span class="badge badge-paid">Installed ✓</span>
            }
          </div>
        </div>
      </section>

      <!-- ============ Appearance (opt-in dark theme) ============ -->
      <section class="card mb-16" id="appearance">
        <div class="row-between wrap" style="gap: 12px">
          <div style="min-width: 0; flex: 1 1 260px">
            <h2 class="h3 sec-title" style="margin: 0"><span class="sec-ico" aria-hidden="true"><app-ui-icon name="palette" /></span><span>Appearance</span></h2>
            <p class="muted" style="margin: 4px 0 0">
              Light theme is the default. Turn on dark theme for a lower-glare look — it applies on this device.
            </p>
          </div>
          <label class="theme-switch">
            <input
              type="checkbox"
              role="switch"
              [checked]="theme.isDark()"
              [attr.aria-checked]="theme.isDark()"
              (change)="setDarkTheme($event)"
              aria-label="Dark theme"
            />
            <span class="theme-track" aria-hidden="true"><span class="theme-thumb"></span></span>
            <span class="theme-text">{{ theme.isDark() ? 'Dark' : 'Light' }}</span>
          </label>
        </div>
      </section>

      <!-- ============ Security ============ -->
      <section class="card stack mb-16">
        <h2 class="h3 sec-title" style="margin: 0"><span class="sec-ico" aria-hidden="true"><app-ui-icon name="lock" /></span><span>Change password</span></h2>
        @if (pwError()) {
          <p class="banner banner-danger" role="alert">{{ pwError() }}</p>
        }
        <div class="form-grid">
          <div>
            <label class="field-label" for="acc-cur-pw">Current password</label>
            <input id="acc-cur-pw" class="plain-input" [class.invalid]="!!pwFields()['currentPassword']" type="password" autocomplete="current-password" [ngModel]="currentPassword()" (ngModelChange)="currentPassword.set($event)" />
            @if (pwFields()['currentPassword']) {
              <p class="error-text">{{ pwFields()['currentPassword'] }}</p>
            }
          </div>
          <div></div>
          <div>
            <label class="field-label" for="acc-new-pw">New password</label>
            <input id="acc-new-pw" class="plain-input" [class.invalid]="!!pwFields()['newPassword']" type="password" autocomplete="new-password" placeholder="At least 8 characters" [ngModel]="newPassword()" (ngModelChange)="newPassword.set($event)" />
            @if (pwFields()['newPassword']) {
              <p class="error-text">{{ pwFields()['newPassword'] }}</p>
            }
          </div>
          <div>
            <label class="field-label" for="acc-confirm-pw">Confirm new password</label>
            <input id="acc-confirm-pw" class="plain-input" type="password" autocomplete="new-password" [ngModel]="confirmPassword()" (ngModelChange)="confirmPassword.set($event)" />
          </div>
        </div>
        <div>
          <button type="button" class="btn btn-outline" [disabled]="pwSaving()" (click)="changePassword()">
            {{ pwSaving() ? 'Updating…' : 'Update password' }}
          </button>
          <p class="hint">Changing your password signs out other devices but keeps you logged in here.</p>
        </div>

        <hr class="soft-hr" />

        <h2 class="h3 sec-title" style="margin: 0"><span class="sec-ico" aria-hidden="true"><app-ui-icon name="phone" /></span><span>Change phone number</span></h2>
        @if (phoneError()) {
          <p class="banner banner-danger" role="alert">{{ phoneError() }}</p>
        }
        @if (phoneStep() === 'idle') {
          <div class="form-grid">
            <div>
              <label class="field-label" for="acc-new-phone">New phone number</label>
              <input id="acc-new-phone" class="plain-input" type="tel" inputmode="tel" placeholder="e.g. 08031234567" [ngModel]="newPhone()" (ngModelChange)="newPhone.set($event)" />
              <p class="hint">We’ll send a 6-digit code to the new number to confirm it.</p>
            </div>
          </div>
          <div>
            <button type="button" class="btn btn-outline" [disabled]="phoneBusy()" (click)="requestPhoneChange()">
              {{ phoneBusy() ? 'Sending code…' : 'Send code to new number' }}
            </button>
          </div>
        } @else {
          <p class="banner banner-info"><span>We sent a 6-digit code to <strong>{{ phoneHint() || newPhone() }}</strong>.</span></p>
          @if (phoneDevOtp()) {
            <div class="banner banner-warn row wrap">
              <span class="grow"><strong>Development mode:</strong> your code is <strong>{{ phoneDevOtp() }}</strong></span>
              <button type="button" class="btn btn-outline btn-sm" (click)="phoneCode.set(phoneDevOtp())">Use code</button>
            </div>
          }
          <div class="form-grid">
            <div>
              <label class="field-label" for="acc-phone-code">6-digit code</label>
              <input id="acc-phone-code" class="plain-input" type="tel" inputmode="numeric" maxlength="6" autocomplete="one-time-code" [ngModel]="phoneCode()" (ngModelChange)="phoneCode.set($event)" />
            </div>
          </div>
          <div class="row wrap">
            <button type="button" class="btn btn-primary" [disabled]="phoneBusy()" (click)="verifyPhoneChange()">
              {{ phoneBusy() ? 'Verifying…' : 'Verify & update number' }}
            </button>
            <button type="button" class="btn btn-ghost" (click)="cancelPhoneChange()">Cancel</button>
          </div>
        }
      </section>

      <!-- ============ Data & privacy ============ -->
      <section class="card stack mb-16">
        <h2 class="h3 sec-title" style="margin: 0"><span class="sec-ico" aria-hidden="true"><app-ui-icon name="shield" /></span><span>Your data &amp; privacy</span></h2>
        <p class="muted" style="margin: 0">
          Download a copy of your account, business profile and all invoices at any time. Read our
          <a routerLink="/privacy">Privacy Policy</a> and <a routerLink="/terms">Terms of Service</a>.
        </p>
        <div>
          <button type="button" class="btn btn-outline" [disabled]="exporting()" (click)="downloadData()">
            <app-ui-icon class="btn-icon" name="download" />
            <span>{{ exporting() ? 'Preparing your file…' : 'Download my data' }}</span>
          </button>
        </div>

        <hr class="soft-hr" />

        <h2 class="h3 danger-text sec-title" style="margin: 0"><span class="sec-ico sec-ico-danger" aria-hidden="true"><app-ui-icon name="trash" /></span><span>Delete my account</span></h2>
        <p class="muted" style="margin: 0">
          This permanently removes your account, business profile, invoices, uploads and saved customers. It cannot be undone.
        </p>
        @if (deleteError()) {
          <p class="banner banner-danger" role="alert">{{ deleteError() }}</p>
        }
        <div class="row wrap">
          <input
            class="plain-input grow"
            type="password"
            autocomplete="current-password"
            placeholder="Enter your password to confirm"
            aria-label="Password to confirm account deletion"
            [ngModel]="deletePassword()"
            (ngModelChange)="deletePassword.set($event)"
          />
          <button type="button" class="btn btn-danger" [disabled]="deleting() || !deletePassword()" (click)="deleteAccount()">
            {{ deleting() ? 'Deleting…' : 'Delete my account' }}
          </button>
        </div>
      </section>

      @if (supportLink()) {
        <a class="btn btn-outline btn-block mb-12" [href]="supportLink()" target="_blank" rel="noopener"><app-ui-icon class="btn-icon" name="message" /><span>Need help? Chat with support on WhatsApp</span></a>
      }
      <button type="button" class="btn btn-outline btn-block" (click)="auth.logout()">Log out</button>
    </div>
  `,
  styles: [
    `
      .back {
        display: inline-block;
        text-decoration: none;
        font-weight: 600;
        margin-bottom: 2px;
      }
      .soft-hr {
        border: none;
        border-top: 1px solid var(--border);
        margin: 4px 0;
      }
      .sec-title {
        display: flex;
        align-items: center;
        gap: 9px;
      }
      .sec-ico {
        width: 30px;
        height: 30px;
        border-radius: 9px;
        background: var(--brand-soft);
        color: var(--brand-ink);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 17px;
        flex: 0 0 auto;
      }
      .sec-ico-danger {
        background: var(--danger-bg);
        color: var(--danger-ink);
      }
      .banner-ico {
        font-size: 16px;
        margin-top: 1px;
      }
      .verify-email-box {
        margin-top: 8px;
        padding: 10px;
        border: 1px dashed var(--accent-border);
        border-radius: 10px;
        background: var(--accent-bg);
      }
      .theme-switch {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        cursor: pointer;
        font-weight: 700;
        font-size: 13px;
        color: var(--muted);
        user-select: none;
        padding: 6px 2px;
        position: relative;
      }
      .theme-switch input {
        position: absolute;
        opacity: 0;
        width: 1px;
        height: 1px;
      }
      .theme-track {
        width: 42px;
        height: 24px;
        border-radius: 999px;
        background: var(--border-strong);
        position: relative;
        transition: background-color 0.15s ease;
        flex: 0 0 auto;
      }
      .theme-thumb {
        position: absolute;
        top: 3px;
        left: 3px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: var(--card);
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.25);
        transition: transform 0.15s ease, background-color 0.15s ease;
      }
      .theme-switch input:checked + .theme-track {
        background: var(--primary-bg);
      }
      .theme-switch input:checked + .theme-track .theme-thumb {
        transform: translateX(18px);
        background: var(--on-primary);
      }
      .theme-switch input:focus-visible + .theme-track {
        outline: 3px solid var(--focus-ring);
        outline-offset: 2px;
      }
      .theme-text {
        min-width: 34px;
      }
    `,
  ],
})
export class AccountPage implements OnInit {
  readonly auth = inject(AuthService);
  readonly pwa = inject(PwaInstallService);
  readonly theme = inject(ThemeService);
  private businessService = inject(BusinessService);
  private drafts = inject(DraftService);
  private toast = inject(ToastService);
  private dialog = inject(MatDialog);
  private router = inject(Router);

  readonly user = this.auth.user;
  readonly isPro = this.auth.isPro;
  readonly canCustomBrand = this.auth.canCustomBrand;
  /** Effective plan (trial resolves to Pro features) used to offer the right upgrade path. */
  readonly currentPlan = computed(() => this.auth.entitlements()?.effectivePlan || this.auth.user()?.plan || 'free');

  constructor() {
    this.auth.registerBeforeSignOut(() => this.persistSigDraftIfDirty());
  }

  setDarkTheme(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    this.theme.setDark(!!input?.checked);
  }

  private currentSigForm(): SignatureConfig {
    return {
      enabled: this.sigEnabled(),
      displayName: this.sigName(),
      title: this.sigTitle(),
      email: this.sigEmail(),
      phone: this.sigPhone(),
      showEmail: this.sigShowEmail(),
      showPhone: this.sigShowPhone(),
      style: this.sigStyle(),
      imagePlacement: this.sigImagePlacement(),
    };
  }

  private persistSigDraftIfDirty(): void {
    const saved = resolveSignatureConfig(this.auth.user(), this.auth.business());
    const current = this.currentSigForm();
    if (JSON.stringify(saved) !== JSON.stringify(current)) {
      this.drafts.writeAccountSigDraft(current);
    }
  }

  // Digital signature settings
  readonly sigStyles = SIGNATURE_STYLES;
  readonly sigEnabled = signal(true);
  readonly sigName = signal('');
  readonly sigTitle = signal('Authorised Signatory');
  readonly sigEmail = signal('');
  readonly sigPhone = signal('');
  readonly sigShowEmail = signal(true);
  readonly sigShowPhone = signal(true);
  readonly sigStyle = signal<SignatureStyle>('classic');
  readonly sigImagePlacement = signal<'above' | 'instead'>('above');
  readonly sigSaving = signal(false);
  readonly sigError = signal('');
  readonly sigFields = signal<Record<string, string>>({});
  readonly hasBusiness = computed(() => !!this.auth.business());
  readonly hasStampImage = computed(() => !!this.auth.business()?.stampOrSignatureUrl);
  readonly sigPreviewName = computed(() => this.sigName().trim() || this.auth.user()?.fullName || 'Your name');
  readonly sigPreviewRole = computed(() => {
    const title = this.sigTitle().trim() || 'Authorised Signatory';
    const businessName = this.auth.business()?.businessName;
    return businessName ? `${title} · ${businessName}` : title;
  });
  readonly sigPreviewEmail = computed(() =>
    this.sigShowEmail() ? this.sigEmail().trim() || this.auth.user()?.email || '' : ''
  );
  readonly sigPreviewPhone = computed(() =>
    this.sigShowPhone()
      ? this.sigPhone().trim() || this.auth.business()?.phones?.[0] || this.auth.user()?.phone || ''
      : ''
  );
  readonly supportLink = computed(() =>
    supportWhatsAppLink(this.auth.supportWhatsapp(), 'Hello Receipts.online support, I need help with my account.')
  );

  // Profile
  readonly fullName = signal('');
  readonly email = signal('');
  readonly profileSaving = signal(false);
  readonly profileFields = signal<Record<string, string>>({});
  readonly largeTextSaving = signal(false);
  readonly emailVerifySending = signal(false);
  readonly emailVerifySent = signal(false);
  readonly emailVerifyHint = signal('');
  readonly emailVerifyDevOtp = signal('');
  readonly emailVerifyCode = signal('');
  readonly emailVerifyBusy = signal(false);
  readonly emailVerifyError = signal('');

  // Password
  readonly currentPassword = signal('');
  readonly newPassword = signal('');
  readonly confirmPassword = signal('');
  readonly pwSaving = signal(false);
  readonly pwError = signal('');
  readonly pwFields = signal<Record<string, string>>({});

  // Phone change
  readonly phoneStep = signal<'idle' | 'code'>('idle');
  readonly newPhone = signal('');
  readonly phoneCode = signal('');
  readonly phoneDevOtp = signal('');
  readonly phoneHint = signal('');
  readonly phoneBusy = signal(false);
  readonly phoneError = signal('');

  // Data
  readonly exporting = signal(false);
  readonly deletePassword = signal('');
  readonly deleting = signal(false);
  readonly deleteError = signal('');

  readonly renewsLabel = computed(() => {
    const value = this.user()?.planRenewsAt;
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch {
      return d.toDateString();
    }
  });

  readonly trialDaysLabel = computed(() => trialDaysText(this.auth.trialDaysLeft()));
  readonly trialEnded = computed(() => !!this.auth.entitlements()?.trial?.expired);
  readonly trialEndsLabel = computed(() => {
    const value = this.auth.trialEndsAt();
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    try {
      const formatted = new Intl.DateTimeFormat('en-NG', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone: 'Africa/Lagos',
      }).format(d);
      return `${formatted} WAT`;
    } catch {
      return d.toDateString();
    }
  });

  // Online payments: payout account
  readonly payAccount = signal<PaymentAccountSummary | null>(null);
  readonly payAccountLoading = signal(true);
  readonly activePayAccount = computed<PaymentAccountView | null>(() => {
    const acct = this.payAccount()?.paymentAccount;
    return acct && acct.status === 'active' ? acct : null;
  });
  readonly banks = signal<BankOption[]>([]);
  readonly banksLoading = signal(false);
  readonly payBankCode = signal('');
  readonly payAccountNumber = signal('');
  readonly payBusy = signal(false);
  readonly payToggling = signal(false);
  readonly payError = signal('');
  readonly payFields = signal<Record<string, string>>({});

  feePercent(bps: number): string {
    const pct = (Number(bps) || 0) / 100;
    if (!Number.isFinite(pct) || pct <= 0) return '0%';
    const text = Number.isInteger(pct) ? String(pct) : pct.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    return `${text}%`;
  }

  loadPaymentAccount(): void {
    this.payAccountLoading.set(true);
    this.businessService.getPaymentAccount().subscribe({
      next: (summary) => {
        this.payAccount.set(summary);
        this.payAccountLoading.set(false);
        const active = !!summary.paymentAccount && summary.paymentAccount.status === 'active';
        if (summary.configured && !active) this.loadBanks();
      },
      error: () => {
        this.payAccountLoading.set(false);
      },
    });
  }

  private loadBanks(): void {
    if (this.banks().length || this.banksLoading()) return;
    this.banksLoading.set(true);
    this.businessService.getPaymentBanks().subscribe({
      next: ({ banks }) => {
        this.banks.set(banks || []);
        this.banksLoading.set(false);
      },
      error: () => {
        this.banksLoading.set(false);
      },
    });
  }

  connectPaymentAccount(): void {
    if (this.payBusy()) return;
    this.payError.set('');
    this.payFields.set({});
    const bankCode = this.payBankCode().trim();
    const accountNumber = this.payAccountNumber().trim();
    const fields: Record<string, string> = {};
    if (!bankCode) fields['bankCode'] = 'Choose your bank';
    if (!/^\d{10}$/.test(accountNumber)) fields['accountNumber'] = 'Enter a valid 10-digit account number';
    if (Object.keys(fields).length) {
      this.payFields.set(fields);
      return;
    }
    const bankName = this.banks().find((b) => b.code === bankCode)?.name || '';
    this.payBusy.set(true);
    this.businessService.connectPaymentAccount({ bankCode, accountNumber, bankName }).subscribe({
      next: (summary) => {
        this.payBusy.set(false);
        this.payAccount.set(summary);
        this.payBankCode.set('');
        this.payAccountNumber.set('');
        this.toast.success('Payout account connected — customers can now pay you online ✓');
        this.auth.loadBusiness().subscribe({ error: () => {} });
      },
      error: (err) => {
        this.payBusy.set(false);
        const info = extractApiError(err);
        this.payFields.set(info.fields || {});
        this.payError.set(info.message);
      },
    });
  }

  private businessSavePayload(b: Business, overrides: { automatedReminders?: boolean; onlinePaymentsEnabled?: boolean } = {}) {
    return {
      businessName: b.businessName,
      tagline: b.tagline,
      address: b.address,
      phones: b.phones,
      email: b.email,
      rcNumber: b.rcNumber,
      currencyCode: b.currencyCode,
      templateConfig: b.templateConfig,
      savedItems: b.savedItems,
      savedCustomers: b.savedCustomers,
      automatedReminders: b.automatedReminders ?? false,
      onlinePaymentsEnabled: b.onlinePaymentsEnabled ?? true,
      ...overrides,
    };
  }

  toggleAcceptOnlinePayments(next: boolean): void {
    const b = this.auth.business();
    if (!b || this.payToggling()) return;
    this.payToggling.set(true);
    this.businessService.save(this.businessSavePayload(b, { onlinePaymentsEnabled: next })).subscribe({
      next: () => {
        this.payToggling.set(false);
        this.toast.success(next ? 'Online payments are ON ✓' : 'Online payments are OFF — invoice links show your bank details only');
        this.loadPaymentAccount();
      },
      error: (err) => {
        this.payToggling.set(false);
        this.toast.error(extractApiError(err).message);
        this.loadPaymentAccount();
      },
    });
  }

  disconnectPaymentAccount(): void {
    if (this.payBusy()) return;
    const data: ConfirmDialogData = {
      title: 'Disconnect payout account?',
      message: 'Customers will no longer be able to pay your invoice links online. Your bank details stay on your invoices for bank transfers.',
      confirmText: 'Disconnect',
      destructive: true,
    };
    this.dialog
      .open(ConfirmDialogComponent, { data, width: '380px', maxWidth: '92vw' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.payBusy.set(true);
        this.businessService.disconnectPaymentAccount().subscribe({
          next: (summary) => {
            this.payBusy.set(false);
            this.payAccount.set(summary);
            this.toast.info('Payout account disconnected');
          },
          error: (err) => {
            this.payBusy.set(false);
            this.toast.error(extractApiError(err).message);
          },
        });
      });
  }

  // Automatic payment reminders (Starter+)
  readonly canAutoRemind = this.auth.canAutoRemind;
  readonly autoReminders = computed(() => !!this.auth.business()?.automatedReminders);
  readonly remindersBusy = signal(false);

  toggleAutoReminders(next: boolean): void {
    const b = this.auth.business();
    if (!b || this.remindersBusy()) return;
    this.remindersBusy.set(true);
    this.businessService
      .save({
        businessName: b.businessName,
        tagline: b.tagline,
        address: b.address,
        phones: b.phones,
        email: b.email,
        rcNumber: b.rcNumber,
        currencyCode: b.currencyCode,
        templateConfig: b.templateConfig,
        savedItems: b.savedItems,
        savedCustomers: b.savedCustomers,
        automatedReminders: next,
      })
      .subscribe({
        next: () => {
          this.remindersBusy.set(false);
          this.toast.success(next ? 'Automatic reminders are ON ✓' : 'Automatic reminders are OFF');
        },
        error: (err) => {
          this.remindersBusy.set(false);
          this.toast.error(extractApiError(err).message);
        },
      });
  }

  ngOnInit(): void {
    // Always show a fresh plan/trial countdown when opening Account settings.
    this.auth.refreshUser(true);
    const u = this.user();
    this.fullName.set(u?.fullName || '');
    this.email.set(u?.email || '');
    this.loadPaymentAccount();
    if (this.auth.business()) {
      this.initSignatureForm(this.auth.business());
    } else {
      this.auth.loadBusiness().subscribe({
        next: ({ business }) => this.initSignatureForm(business),
        error: () => this.initSignatureForm(null),
      });
    }
  }

  private initSignatureForm(business: Business | null = this.auth.business()): void {
    const cfg = resolveSignatureConfig(this.auth.user(), business);
    this.sigEnabled.set(cfg.enabled);
    this.sigName.set(cfg.displayName);
    this.sigTitle.set(cfg.title);
    this.sigEmail.set(cfg.email);
    this.sigPhone.set(cfg.phone);
    this.sigShowEmail.set(cfg.showEmail);
    this.sigShowPhone.set(cfg.showPhone);
    this.sigStyle.set(cfg.style);
    this.sigImagePlacement.set(cfg.imagePlacement);

    // Restore unsaved signature edits saved before a session-expiry sign-out.
    const draft = this.drafts.readAccountSigDraft() as Partial<SignatureConfig> | null;
    if (draft && typeof draft === 'object') {
      if (typeof draft.enabled === 'boolean') this.sigEnabled.set(draft.enabled);
      if (typeof draft.displayName === 'string') this.sigName.set(draft.displayName);
      if (typeof draft.title === 'string') this.sigTitle.set(draft.title);
      if (typeof draft.email === 'string') this.sigEmail.set(draft.email);
      if (typeof draft.phone === 'string') this.sigPhone.set(draft.phone);
      if (typeof draft.showEmail === 'boolean') this.sigShowEmail.set(draft.showEmail);
      if (typeof draft.showPhone === 'boolean') this.sigShowPhone.set(draft.showPhone);
      if (draft.style) this.sigStyle.set(draft.style);
      if (draft.imagePlacement) this.sigImagePlacement.set(draft.imagePlacement);
      this.drafts.clearAccountSigDraft();
      this.toast.info('We restored your unsaved signature details — tap “Save signature settings” to keep them.');
    }
  }

  saveSignature(): void {
    if (this.sigSaving()) return;
    this.sigError.set('');
    this.sigFields.set({});
    const business = this.auth.business();
    if (!business) {
      this.sigError.set('Set up your business profile first, then save your digital signature.');
      return;
    }
    const displayName = this.sigName().trim();
    if (displayName.length < 2) {
      this.sigFields.set({ displayName: 'Enter the name to show on your signature' });
      this.sigError.set('Enter the name to show on your signature.');
      return;
    }
    const email = this.sigEmail().trim();
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      this.sigFields.set({ email: 'Enter a valid email address or leave it blank' });
      this.sigError.set('Enter a valid email address or leave it blank.');
      return;
    }

    const signatureConfig: SignatureConfig = {
      enabled: this.sigEnabled(),
      displayName,
      title: this.sigTitle().trim(),
      email,
      phone: this.sigPhone().trim(),
      showEmail: this.sigShowEmail(),
      showPhone: this.sigShowPhone(),
      style: this.sigStyle(),
      imagePlacement: this.sigImagePlacement(),
    };

    this.sigSaving.set(true);
    this.businessService
      .save({
        businessName: business.businessName,
        tagline: business.tagline,
        address: business.address,
        phones: business.phones,
        email: business.email,
        rcNumber: business.rcNumber,
        currencyCode: business.currencyCode,
        logoUrl: business.logoUrl,
        stampOrSignatureUrl: business.stampOrSignatureUrl,
        templateConfig: business.templateConfig,
        savedItems: business.savedItems,
        savedCustomers: business.savedCustomers,
        signatureConfig,
      })
      .subscribe({
        next: ({ business: saved }) => {
          this.sigSaving.set(false);
          this.drafts.clearAccountSigDraft();
          this.initSignatureForm(saved);
          this.toast.success(
            'Digital signature saved ✓ Your invoices & receipts now use this signature.'
          );
        },
        error: (err) => {
          this.sigSaving.set(false);
          const info = extractApiError(err);
          this.sigError.set(info.message);
          this.sigFields.set(info.fields || {});
          this.toast.error(info.message);
        },
      });
  }

  saveProfile(): void {
    if (this.profileSaving()) return;
    this.profileFields.set({});
    this.profileSaving.set(true);
    const previousEmail = (this.user()?.email || '').trim().toLowerCase();
    const nextEmail = this.email().trim();
    this.auth.updateProfile({ fullName: this.fullName().trim(), email: nextEmail }).subscribe({
      next: () => {
        this.profileSaving.set(false);
        const emailChanged = nextEmail.toLowerCase() !== previousEmail;
        if (emailChanged) {
          this.emailVerifySent.set(false);
          this.emailVerifyCode.set('');
          this.emailVerifyError.set('');
          this.toast.success('Profile updated ✓');
          if (nextEmail) this.toast.info('Email changed — verify it to include receipts sent to this address in My receipts.');
        } else {
          this.toast.success('Profile updated ✓');
        }
      },
      error: (err) => {
        this.profileSaving.set(false);
        const info = extractApiError(err);
        this.profileFields.set(info.fields || {});
        this.toast.error(info.message);
      },
    });
  }

  /* ---------------- Email verification (for My receipts email matching) ---------------- */

  sendEmailVerificationCode(): void {
    if (this.emailVerifySending()) return;
    this.emailVerifyError.set('');
    this.emailVerifySending.set(true);
    this.auth.requestEmailVerification().subscribe({
      next: (res) => {
        this.emailVerifySending.set(false);
        if (res.alreadyVerified) {
          this.emailVerifySent.set(false);
          this.toast.info('This email is already verified ✓');
          return;
        }
        this.emailVerifySent.set(true);
        this.emailVerifyHint.set(res.emailHint || '');
        this.emailVerifyDevOtp.set(res.devOtp || '');
        this.toast.success('Verification code sent — enter it below.');
      },
      error: (err) => {
        this.emailVerifySending.set(false);
        const message = extractApiError(err).message;
        this.emailVerifyError.set(message);
        this.toast.error(message);
      },
    });
  }

  confirmEmailVerification(): void {
    if (this.emailVerifyBusy()) return;
    this.emailVerifyError.set('');
    const code = this.emailVerifyCode().trim();
    if (!/^\d{6}$/.test(code)) {
      this.emailVerifyError.set('Enter the 6-digit code from the email (numbers only).');
      return;
    }
    this.emailVerifyBusy.set(true);
    this.auth.verifyEmail(code).subscribe({
      next: () => {
        this.emailVerifyBusy.set(false);
        this.emailVerifySent.set(false);
        this.emailVerifyCode.set('');
        this.emailVerifyDevOtp.set('');
        this.emailVerifyHint.set('');
        this.toast.success('Email verified ✓ Receipts sent to this email now appear in My receipts.');
      },
      error: (err) => {
        this.emailVerifyBusy.set(false);
        this.emailVerifyError.set(extractApiError(err).message);
      },
    });
  }

  cancelEmailVerification(): void {
    this.emailVerifySent.set(false);
    this.emailVerifyCode.set('');
    this.emailVerifyError.set('');
    this.emailVerifyDevOtp.set('');
  }

  toggleLargeText(value: boolean): void {
    if (this.largeTextSaving()) return;
    this.largeTextSaving.set(true);
    this.auth.updateProfile({ largeTextMode: value }).subscribe({
      next: () => {
        this.largeTextSaving.set(false);
        this.toast.success(value ? 'Large text turned on' : 'Large text turned off');
      },
      error: (err) => {
        this.largeTextSaving.set(false);
        this.toast.error(extractApiError(err).message);
      },
    });
  }

  changePassword(): void {
    if (this.pwSaving()) return;
    this.pwError.set('');
    this.pwFields.set({});
    if (!this.currentPassword()) {
      this.pwError.set('Enter your current password.');
      return;
    }
    if (this.newPassword().length < 8) {
      this.pwError.set('New password must be at least 8 characters.');
      return;
    }
    if (this.newPassword() !== this.confirmPassword()) {
      this.pwError.set('The two new passwords do not match.');
      return;
    }
    this.pwSaving.set(true);
    this.auth.changePassword(this.currentPassword(), this.newPassword()).subscribe({
      next: () => {
        this.pwSaving.set(false);
        this.currentPassword.set('');
        this.newPassword.set('');
        this.confirmPassword.set('');
        this.toast.success('Password updated ✓ Other devices were signed out.');
      },
      error: (err) => {
        this.pwSaving.set(false);
        const info = extractApiError(err);
        this.pwError.set(info.message);
        this.pwFields.set(info.fields || {});
      },
    });
  }

  requestPhoneChange(): void {
    if (this.phoneBusy()) return;
    this.phoneError.set('');
    const raw = this.newPhone().trim();
    if (!normalizePhone(raw)) {
      this.phoneError.set('Enter a valid phone number like 08031234567.');
      return;
    }
    this.phoneBusy.set(true);
    this.auth.changePhoneRequest(raw).subscribe({
      next: (res) => {
        this.phoneBusy.set(false);
        this.phoneStep.set('code');
        this.phoneCode.set('');
        this.phoneDevOtp.set(res.devOtp || '');
        this.phoneHint.set(res.phoneHint || '');
      },
      error: (err) => {
        this.phoneBusy.set(false);
        this.phoneError.set(extractApiError(err).message);
      },
    });
  }

  verifyPhoneChange(): void {
    if (this.phoneBusy()) return;
    if (!/^\d{6}$/.test(this.phoneCode().trim())) {
      this.phoneError.set('Enter the 6-digit code.');
      return;
    }
    this.phoneError.set('');
    this.phoneBusy.set(true);
    this.auth.changePhoneVerify(this.phoneCode().trim()).subscribe({
      next: () => {
        this.phoneBusy.set(false);
        this.phoneStep.set('idle');
        this.newPhone.set('');
        this.phoneCode.set('');
        this.phoneDevOtp.set('');
        this.toast.success('Phone number updated ✓');
      },
      error: (err) => {
        this.phoneBusy.set(false);
        this.phoneError.set(extractApiError(err).message);
      },
    });
  }

  cancelPhoneChange(): void {
    this.phoneStep.set('idle');
    this.phoneCode.set('');
    this.phoneError.set('');
    this.phoneDevOtp.set('');
  }

  downloadData(): void {
    if (this.exporting()) return;
    this.exporting.set(true);
    this.auth.exportData().subscribe({
      next: (blob) => {
        this.exporting.set(false);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'receipts-online-export.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        this.toast.success('Your data file has been downloaded ✓');
      },
      error: (err) => {
        this.exporting.set(false);
        this.toast.error(extractApiError(err).message);
      },
    });
  }

  deleteAccount(): void {
    if (this.deleting()) return;
    this.deleteError.set('');
    const password = this.deletePassword();
    if (!password) return;
    const data: ConfirmDialogData = {
      title: 'Delete your account?',
      message:
        'This permanently deletes your account, business profile, invoices, uploads and saved customers. Your customer links will stop working. This cannot be undone.',
      confirmText: 'Delete everything',
      destructive: true,
    };
    this.dialog
      .open(ConfirmDialogComponent, { data, width: '400px', maxWidth: '92vw' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.deleting.set(true);
        this.auth.deleteAccount(password).subscribe({
          next: () => {
            this.deleting.set(false);
            this.auth.clearLocal();
            this.toast.success('Your account and data were deleted');
            this.router.navigate(['/']);
          },
          error: (err) => {
            this.deleting.set(false);
            this.deleteError.set(extractApiError(err).message);
          },
        });
      });
  }
}
