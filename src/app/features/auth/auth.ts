import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { AttributionService } from '../../core/attribution.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError, focusFirstInvalid } from '../../core/http.utils';
import { normalizePhone } from '../../core/phone.utils';
import { supportWhatsAppLink } from '../../core/share.utils';

type AuthMode = 'login' | 'register' | 'otp-request' | 'otp' | 'forgot' | 'reset';
type OtpPurpose = 'verify' | 'login' | 'reset';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './auth.html',
  styleUrl: './auth.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthPage {
  readonly auth = inject(AuthService);
  private attribution = inject(AttributionService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  readonly mode = signal<AuthMode>('login');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly fields = signal<Record<string, string>>({});
  readonly info = signal('');
  readonly devOtp = signal('');
  readonly showPassword = signal(false);

  // Form fields
  readonly identifier = signal('');
  readonly password = signal('');
  readonly regFullName = signal('');
  readonly regPhone = signal('');
  readonly regPassword = signal('');
  readonly regEmail = signal('');
  readonly otpPhone = signal('');
  readonly otpCode = signal('');
  readonly otpPurpose = signal<OtpPurpose>('verify');
  readonly otpIdentifier = signal('');
  readonly otpPhoneHint = signal('');
  readonly newPassword = signal('');
  readonly confirmPassword = signal('');
  private resetToken = '';

  // Resend cooldown
  readonly cooldown = signal(0);
  private cooldownTimer: ReturnType<typeof setInterval> | null = null;

  readonly returnUrl: string;
  readonly supportLink = computed(() => supportWhatsAppLink(this.auth.supportWhatsapp()));
  private lastModeParam: string | null = null;

  @ViewChild('authCard') authCard?: ElementRef<HTMLElement>;

  constructor() {
    const qp = this.route.snapshot.queryParamMap;
    const requested = qp.get('mode');
    this.lastModeParam = requested;
    this.mode.set(requested === 'register' ? 'register' : 'login');
    const ret = qp.get('returnUrl') || '';
    this.returnUrl = ret.startsWith('/') && !ret.startsWith('//') ? ret : '';
    this.destroyRef.onDestroy(() => this.stopCooldown());

    // Explain why the user was sent here (session expired / login required) and reassure them.
    const sessionMsg = this.auth.takeSessionMessage();
    if (sessionMsg === 'expired') {
      this.info.set('Your session expired — we saved your work on this device. Log in to continue where you left off.');
    } else if (this.returnUrl && this.mode() === 'login') {
      this.info.set('Please log in to continue — we’ll take you right back to where you were.');
    }

    // Validation state: jump straight to the exact field that needs fixing.
    effect(() => {
      const fields = this.fields();
      if (Object.keys(fields).length && this.authCard) {
        focusFirstInvalid(this.authCard.nativeElement, fields);
      }
    });

    // The router reuses this component when only the ?mode= query param changes
    // (e.g. tapping "Login" / "Get Started Free" in the top bar while already on /auth),
    // so react to query-param changes instead of reading the snapshot only once.
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const nextParam = params.get('mode');
      if (nextParam === this.lastModeParam) return;
      this.lastModeParam = nextParam;
      if ((nextParam === 'login' || nextParam === 'register') && this.mode() !== nextParam) {
        this.switchMode(nextParam, false);
      }
    });
  }

  /**
   * Switch the visible auth form. Login/register modes are mirrored into the URL
   * (?mode=login|register) so the top-bar links, browser back/forward and deep links
   * always stay in sync; other steps (OTP, forgot, reset) clear the mode param so the
   * top-bar links can bring the user back to login or register.
   */
  switchMode(next: AuthMode, syncUrl = true): void {
    this.error.set('');
    this.fields.set({});
    this.info.set('');
    this.devOtp.set('');
    this.otpCode.set('');
    this.mode.set(next);
    if (!syncUrl) return;

    if (next === 'login' || next === 'register') {
      this.lastModeParam = next;
      if (this.route.snapshot.queryParamMap.get('mode') !== next) {
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { mode: next },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      }
    } else {
      this.lastModeParam = null;
      if (this.route.snapshot.queryParamMap.has('mode')) {
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { mode: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      }
    }
  }

  fieldError(key: string): string {
    return this.fields()[key] || '';
  }

  private showError(err: unknown): void {
    const info = extractApiError(err);
    this.error.set(info.message);
    this.fields.set(info.fields || {});
  }

  private startCooldown(seconds: number): void {
    this.stopCooldown();
    this.cooldown.set(Math.max(1, seconds));
    this.cooldownTimer = setInterval(() => {
      const next = this.cooldown() - 1;
      this.cooldown.set(Math.max(0, next));
      if (next <= 0) this.stopCooldown();
    }, 1000);
  }

  private stopCooldown(): void {
    if (this.cooldownTimer) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }
  }

  private navigateAfterAuth(): void {
    if (this.auth.mustChangePassword()) {
      this.router.navigateByUrl('/change-password');
      return;
    }
    const user = this.auth.user();
    if (this.auth.isStaff()) {
      const target = this.returnUrl.startsWith('/invoices/new') ? this.returnUrl : '/staff';
      this.router.navigateByUrl(target);
      return;
    }
    const target =
      this.returnUrl && !this.returnUrl.startsWith('/auth')
        ? this.returnUrl
        : user && !user.onboardingCompleted
          ? '/settings/mirror'
          : '/dashboard';
    this.router.navigateByUrl(target);
  }

  /* --------------------------- Login --------------------------- */
  submitLogin(): void {
    const identifier = this.identifier().trim();
    const fields: Record<string, string> = {};
    if (!identifier) fields['identifier'] = 'Enter your phone number or email, e.g. 08031234567';
    if (!this.password()) fields['password'] = 'Enter your password';
    if (Object.keys(fields).length) {
      this.fields.set(fields);
      this.error.set('Please check the highlighted fields.');
      return;
    }
    this.error.set('');
    this.busy.set(true);
    this.auth.login(identifier, this.password()).subscribe({
      next: () => {
        this.busy.set(false);
        this.navigateAfterAuth();
      },
      error: (err) => {
        this.busy.set(false);
        const info = extractApiError(err);
        if (info.code === 'PHONE_NOT_VERIFIED') {
          this.busy.set(false);
          this.startOtp('verify', info.meta?.['phone'] || normalizePhone(identifier) || identifier, '', info.message, info.meta?.['devOtp'] || '');
          return;
        }
        this.showError(err);
      },
    });
  }

  /* -------------------------- Register -------------------------- */
  submitRegister(): void {
    const fullName = this.regFullName().trim();
    const phone = normalizePhone(this.regPhone());
    if (fullName.length < 2) {
      this.fields.set({ fullName: 'Enter your full name' });
      this.error.set('Please check the highlighted fields.');
      return;
    }
    if (!phone) {
      this.fields.set({ phone: 'Enter a valid phone number like 08031234567' });
      this.error.set('Please check the highlighted fields.');
      return;
    }
    if (this.regPassword().length < 8) {
      this.fields.set({ password: 'Password must be at least 8 characters' });
      this.error.set('Please check the highlighted fields.');
      return;
    }
    this.fields.set({});
    this.error.set('');
    this.busy.set(true);
    this.auth
      .register({
        fullName,
        phone,
        password: this.regPassword(),
        email: this.regEmail().trim() || undefined,
        attribution: this.attribution.payload() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.busy.set(false);
          this.startOtp('verify', res.phone, '', 'We sent a 6-digit code to your phone. Enter it below to continue.', res.devOtp || '');
        },
        error: (err) => {
          this.busy.set(false);
          this.showError(err);
        },
      });
  }

  /* ------------------------- OTP request ------------------------- */
  requestLoginOtp(): void {
    const phone = normalizePhone(this.otpPhone());
    if (!phone) {
      this.fields.set({ phone: 'Enter a valid phone number like 08031234567' });
      this.error.set('Enter your phone number.');
      return;
    }
    this.fields.set({});
    this.error.set('');
    this.busy.set(true);
    this.auth.requestOtp(phone).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.startOtp('login', phone, res.phoneHint || '', 'We sent a 6-digit login code to your phone.', res.devOtp || '');
      },
      error: (err) => {
        this.busy.set(false);
        this.showError(err);
      },
    });
  }

  /* ---------------------------- OTP ---------------------------- */
  private startOtp(purpose: OtpPurpose, target: string, phoneHint: string, info: string, devOtp: string): void {
    this.otpPurpose.set(purpose);
    this.otpPhone.set(target);
    this.otpIdentifier.set(purpose === 'reset' ? this.identifier().trim() || target : target);
    this.otpPhoneHint.set(phoneHint);
    this.devOtp.set(devOtp);
    this.otpCode.set('');
    this.info.set(info);
    this.error.set('');
    this.fields.set({});
    this.mode.set('otp');
    this.startCooldown(30);
  }

  useDevOtp(): void {
    if (this.devOtp()) this.otpCode.set(this.devOtp());
  }

  submitOtp(): void {
    const code = this.otpCode().replace(/\D/g, '');
    if (code.length !== 6) {
      this.fields.set({ code: 'Enter the 6-digit code' });
      this.error.set('Enter the 6-digit code.');
      return;
    }
    this.fields.set({});
    this.error.set('');
    this.busy.set(true);
    const purpose = this.otpPurpose();

    if (purpose === 'reset') {
      this.auth.verifyResetOtp(this.otpIdentifier(), code).subscribe({
        next: (res) => {
          this.busy.set(false);
          this.resetToken = res.resetToken;
          this.newPassword.set('');
          this.confirmPassword.set('');
          this.info.set('');
          this.error.set('');
          this.mode.set('reset');
        },
        error: (err) => {
          this.busy.set(false);
          this.showError(err);
        },
      });
      return;
    }

    const request$ = purpose === 'verify' ? this.auth.verifyOtp(this.otpPhone(), code) : this.auth.loginWithOtp(this.otpPhone(), code);
    request$.subscribe({
      next: () => {
        this.busy.set(false);
        this.navigateAfterAuth();
      },
      error: (err) => {
        this.busy.set(false);
        this.showError(err);
      },
    });
  }

  resendOtp(): void {
    if (this.cooldown() > 0 || this.busy()) return;
    this.error.set('');
    this.busy.set(true);
    const purpose = this.otpPurpose();
    const request$ =
      purpose === 'reset'
        ? this.auth.forgotPassword(this.otpIdentifier())
        : this.auth.resendOtp(this.otpPhone(), purpose === 'verify' ? 'verify' : 'login');
    request$.subscribe({
      next: (res: any) => {
        this.busy.set(false);
        this.devOtp.set(res.devOtp || '');
        this.info.set('A new code is on its way. It expires in 10 minutes.');
        this.startCooldown(30);
      },
      error: (err) => {
        this.busy.set(false);
        const info = extractApiError(err);
        this.error.set(info.message);
        const retry = Number(info.meta?.['retryAfterSeconds']);
        if (info.code === 'OTP_COOLDOWN' && retry > 0) this.startCooldown(retry);
      },
    });
  }

  /* -------------------------- Forgot -------------------------- */
  submitForgot(): void {
    const identifier = this.identifier().trim();
    if (identifier.length < 3) {
      this.fields.set({ identifier: 'Enter your phone number or email' });
      this.error.set('Enter your phone number or email.');
      return;
    }
    this.fields.set({});
    this.error.set('');
    this.info.set('');
    this.busy.set(true);
    this.auth.forgotPassword(identifier).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.otpIdentifier.set(identifier);
        this.startOtp(
          'reset',
          identifier,
          res.phoneHint || '',
          `We sent a 6-digit reset code to the phone number on your account${res.phoneHint ? ' (' + res.phoneHint + ')' : ''}.`,
          res.devOtp || ''
        );
      },
      error: (err) => {
        this.busy.set(false);
        this.showError(err);
      },
    });
  }

  /* --------------------------- Reset --------------------------- */
  submitReset(): void {
    if (!this.resetToken) {
      this.error.set('Request a new reset code to continue.');
      this.mode.set('forgot');
      return;
    }
    if (this.newPassword().length < 8) {
      this.fields.set({ password: 'Password must be at least 8 characters' });
      this.error.set('Password must be at least 8 characters.');
      return;
    }
    if (this.newPassword() !== this.confirmPassword()) {
      this.fields.set({ confirmPassword: 'Passwords do not match' });
      this.error.set('The two passwords do not match.');
      return;
    }
    this.fields.set({});
    this.error.set('');
    this.busy.set(true);
    this.auth.resetPassword(this.resetToken, this.newPassword()).subscribe({
      next: () => {
        this.busy.set(false);
        this.resetToken = '';
        this.password.set('');
        this.identifier.set('');
        this.mode.set('login');
        this.info.set('Password updated ✓ Log in with your new password.');
        this.toast.success('Password updated — please log in');
      },
      error: (err) => {
        this.busy.set(false);
        this.showError(err);
      },
    });
  }

  otpTitle(): string {
    const p = this.otpPurpose();
    return p === 'verify' ? 'Verify your phone number' : p === 'login' ? 'Enter your login code' : 'Enter your reset code';
  }
}
