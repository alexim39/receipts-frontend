import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError } from '../../core/http.utils';

/**
 * Change-password screen. Used by staff on first login / after an owner-issued temporary
 * password (forced) and by any signed-in user who wants to change their password.
 */
@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page pw-page">
      <div class="card pw-card">
        <img class="pw-logo" src="logo.png" alt="Receipts.online" />
        @if (auth.mustChangePassword()) {
          <span class="badge badge-pro">FIRST LOGIN</span>
          <h1 class="h2">Set your own password</h1>
          <p class="muted">
            You’re signing in with a temporary password. Choose a password only you know to continue.
          </p>
          @if (auth.isStaff()) {
            <p class="banner banner-info small" role="status">
              <span>
                {{ auth.user()?.fullName }} · {{ auth.user()?.email || '' }}
                @if (auth.user()?.staff?.businessName) {
                  <br />{{ auth.user()?.staff?.businessName }}
                }
              </span>
            </p>
          }
        } @else {
          <h1 class="h2">Change password</h1>
          <p class="muted">Choose a new password for your account.</p>
        }

        @if (error()) {
          <p class="banner banner-danger" role="alert">{{ error() }}</p>
        }

        <form class="stack" (ngSubmit)="submit()" novalidate #pwForm>
          <div>
            <label class="field-label" for="pw-current">{{ auth.mustChangePassword() ? 'Temporary password' : 'Current password' }}</label>
            <div class="pw-wrap">
              <input
                id="pw-current"
                name="current"
                data-field="currentPassword"
                class="plain-input"
                [class.invalid]="!!fields()['currentPassword']"
                [attr.aria-invalid]="!!fields()['currentPassword']"
                [type]="showCurrent() ? 'text' : 'password'"
                autocomplete="current-password"
                [ngModel]="current()"
                (ngModelChange)="current.set($event)"
              />
              <button
                type="button"
                class="pw-toggle"
                (click)="showCurrent.set(!showCurrent())"
                [attr.aria-label]="showCurrent() ? 'Hide current password' : 'Show current password'"
                [attr.aria-controls]="'pw-current'"
              >
                {{ showCurrent() ? 'Hide' : 'Show' }}
              </button>
            </div>
            @if (fields()['currentPassword']) {
              <p class="error-text">{{ fields()['currentPassword'] }}</p>
            }
          </div>
          <div>
            <label class="field-label" for="pw-new">New password</label>
            <div class="pw-wrap">
              <input
                id="pw-new"
                name="newPassword"
                data-field="newPassword"
                class="plain-input"
                [class.invalid]="!!fields()['newPassword']"
                [attr.aria-invalid]="!!fields()['newPassword']"
                [type]="showNext() ? 'text' : 'password'"
                autocomplete="new-password"
                placeholder="At least 8 characters"
                [ngModel]="next()"
                (ngModelChange)="next.set($event)"
              />
              <button
                type="button"
                class="pw-toggle"
                (click)="showNext.set(!showNext())"
                [attr.aria-label]="showNext() ? 'Hide new password' : 'Show new password'"
                [attr.aria-controls]="'pw-new'"
              >
                {{ showNext() ? 'Hide' : 'Show' }}
              </button>
            </div>
            @if (fields()['newPassword']) {
              <p class="error-text">{{ fields()['newPassword'] }}</p>
            } @else {
              <p class="hint">At least 8 characters.</p>
            }
          </div>
          <div>
            <label class="field-label" for="pw-confirm">Confirm new password</label>
            <div class="pw-wrap">
              <input
                id="pw-confirm"
                name="confirmPassword"
                data-field="confirmPassword"
                class="plain-input"
                [class.invalid]="!!fields()['confirmPassword']"
                [attr.aria-invalid]="!!fields()['confirmPassword']"
                [type]="showConfirm() ? 'text' : 'password'"
                autocomplete="new-password"
                [ngModel]="confirm()"
                (ngModelChange)="confirm.set($event)"
              />
              <button
                type="button"
                class="pw-toggle"
                (click)="showConfirm.set(!showConfirm())"
                [attr.aria-label]="showConfirm() ? 'Hide confirm password' : 'Show confirm password'"
                [attr.aria-controls]="'pw-confirm'"
              >
                {{ showConfirm() ? 'Hide' : 'Show' }}
              </button>
            </div>
            @if (fields()['confirmPassword']) {
              <p class="error-text">{{ fields()['confirmPassword'] }}</p>
            }
          </div>
          <button type="submit" class="btn btn-primary btn-lg btn-block" [disabled]="busy()">
            {{ busy() ? 'Saving…' : 'Save new password' }}
          </button>
        </form>

        <div class="pw-links">
          @if (auth.mustChangePassword()) {
            <button type="button" class="link-btn" (click)="logout()">Log out</button>
          } @else {
            <a class="link-btn" [routerLink]="auth.isStaff() ? '/staff' : '/settings/account'">← Back</a>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .pw-page {
        display: flex;
        justify-content: center;
        padding-top: 24px;
      }
      .pw-card {
        width: 100%;
        max-width: 440px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .pw-logo {
        height: 32px;
        width: auto;
        align-self: flex-start;
      }
      .pw-card .h2 {
        margin: 0;
      }
      .pw-card .muted {
        margin: 0;
      }
      .pw-wrap {
        position: relative;
        display: flex;
        align-items: center;
      }
      .pw-wrap .plain-input {
        padding-right: 68px;
      }
      .pw-toggle {
        position: absolute;
        right: 6px;
        top: 50%;
        transform: translateY(-50%);
        min-height: 36px;
        padding: 0 10px;
        border: none;
        background: var(--card-2);
        border-radius: 8px;
        font-weight: 700;
        font-size: 12.5px;
        color: var(--text-2);
        cursor: pointer;
        line-height: 1;
      }
      .pw-toggle:hover {
        background: var(--border);
        color: var(--ink);
      }
      .pw-toggle:focus-visible {
        outline: 2px solid var(--focus-ring);
        outline-offset: 1px;
      }
      .pw-links {
        text-align: center;
        margin-top: 4px;
      }
      .link-btn {
        background: none;
        border: 0;
        padding: 6px;
        font: inherit;
        font-weight: 600;
        color: var(--brand-ink);
        cursor: pointer;
        text-decoration: none;
      }
    `,
  ],
})
export class ChangePasswordPage {
  readonly auth = inject(AuthService);
  private router = inject(Router);
  private toast = inject(ToastService);

  readonly current = signal('');
  readonly next = signal('');
  readonly confirm = signal('');
  readonly showCurrent = signal(false);
  readonly showNext = signal(false);
  readonly showConfirm = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly fields = signal<Record<string, string>>({});

  submit(): void {
    if (this.busy()) return;
    const fields: Record<string, string> = {};
    if (!this.current()) fields['currentPassword'] = this.auth.mustChangePassword() ? 'Enter your temporary password' : 'Enter your current password';
    if (this.next().length < 8) fields['newPassword'] = 'New password must be at least 8 characters';
    if (this.confirm() !== this.next()) fields['confirmPassword'] = 'The two passwords do not match';
    this.fields.set(fields);
    if (Object.keys(fields).length) {
      this.error.set('Please check the highlighted fields.');
      setTimeout(() => {
        const el = document.querySelector<HTMLElement>('.pw-card .invalid');
        el?.focus();
      }, 30);
      return;
    }
    this.error.set('');
    this.busy.set(true);
    this.auth.changePassword(this.current(), this.next()).subscribe({
      next: () => {
        this.busy.set(false);
        this.current.set('');
        this.next.set('');
        this.confirm.set('');
        this.toast.success('Password updated ✓');
        this.router.navigateByUrl(this.auth.isStaff() ? '/staff' : '/settings/account');
      },
      error: (err) => {
        this.busy.set(false);
        const info = extractApiError(err);
        this.error.set(info.message);
        this.fields.set(info.fields || {});
      },
    });
  }

  logout(): void {
    this.auth.logout();
  }
}
