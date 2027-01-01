import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, finalize, shareReplay, tap, throwError } from 'rxjs';
import { API_BASE } from './config';
import { AuthResponse, Business, EntitlementState, Plan, Tokens, User } from './models';
import { SignupAttribution } from './attribution.service';
import { CacheService } from './cache.service';
import { DraftService } from './draft.service';

interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

export interface OtpSentResponse {
  sent?: boolean;
  requiresOtp?: boolean;
  phone?: string;
  phoneHint?: string;
  channel?: 'sms' | 'email';
  emailHint?: string;
  devOtp?: string;
}

export interface RegisterResponse extends OtpSentResponse {
  requiresOtp: boolean;
  phone: string;
}

const TOKEN_KEY = 'ro_tokens';
const LAST_USER_KEY = 'ro_last_user';
const SESSION_MSG_KEY = 'ro_session_msg';

function isAppRoute(url: string): boolean {
  const clean = (url || '').split('?')[0];
  return ['/dashboard', '/invoices', '/settings', '/upgrade', '/staff', '/change-password'].some(
    (p) => clean === p || clean.startsWith(p + '/')
  );
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private cache = inject(CacheService);
  private drafts = inject(DraftService);

  private _user = signal<User | null>(null);
  private _business = signal<Business | null>(null);
  private _ready = signal(false);
  private _supportWhatsapp = signal('');
  private _sessionExpired = signal(false);

  private refreshInFlight$: Observable<Tokens> | null = null;
  private refreshTimer: ReturnType<typeof setTimeout> | null = null;
  private beforeSignOutHooks = new Set<() => void>();
  private userRefreshInFlight = false;
  private lastUserRefreshAt = 0;
  private readonly readyPromise: Promise<void>;
  private resolveReady!: () => void;

  readonly user = this._user.asReadonly();
  readonly business = this._business.asReadonly();
  readonly ready = this._ready.asReadonly();
  readonly supportWhatsapp = this._supportWhatsapp.asReadonly();
  readonly sessionExpired = this._sessionExpired.asReadonly();
  readonly isLoggedIn = computed(() => !!this._user());
  /** Effective plan + entitlements resolved by the backend (trial-aware). */
  readonly entitlements = computed<EntitlementState | null>(() => this._user()?.entitlements ?? null);
  /** No-footer / priority-support tier: Pro/Business or an active Pro trial. */
  readonly isPro = computed(() => {
    const u = this._user();
    if (!u) return false;
    return u.entitlements ? u.entitlements.isPro : u.plan === 'pro';
  });
  /** Custom logo, stamp or signature image: Starter and above, or an active Pro trial. */
  readonly canCustomBrand = computed(() => {
    const u = this._user();
    if (!u) return false;
    return u.entitlements
      ? !!u.entitlements.features.customBranding
      : u.plan === 'starter' || u.plan === 'pro' || u.plan === 'business';
  });
  /** Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice & Studio Serif: Pro, Business or trial. */
  readonly canUsePremiumTemplates = computed(() => {
    const u = this._user();
    if (!u) return false;
    return u.entitlements
      ? !!u.entitlements.features.premiumTemplates
      : u.plan === 'pro' || u.plan === 'business';
  });
  /** Heritage Booklet: Business plans only (never included in a Pro trial). */
  readonly canUseBusinessTemplates = computed(() => {
    const u = this._user();
    if (!u) return false;
    return u.entitlements ? !!u.entitlements.features.businessTemplates : u.plan === 'business';
  });
  readonly effectivePlan = computed<Plan>(() => this._user()?.entitlements?.effectivePlan ?? 'free');
  readonly planName = computed(() => {
    const u = this._user();
    return u?.entitlements?.planName ?? (u?.plan === 'pro' ? 'Pro' : 'Free');
  });
  readonly isTrial = computed(() => !!this._user()?.entitlements?.isTrial);
  readonly trialDaysLeft = computed(() => this._user()?.entitlements?.trial.daysLeft ?? 0);
  readonly trialEndsAt = computed(() => this._user()?.entitlements?.trial.endsAt ?? null);
  readonly trialAvailable = computed(() => !!this._user()?.entitlements?.trial.available);
  readonly isPaid = computed(() => !!this._user()?.entitlements?.isPaid);
  /** Receptionist login created under a business (limited staff workspace, inherits owner's plan). */
  readonly isStaff = computed(() => this._user()?.accountType === 'staff');
  /** Forces the change-password screen after owner-issued temporary passwords. */
  readonly mustChangePassword = computed(() => !!this._user()?.mustChangePassword);
  /** Owner feature gate: Team & locations (Business plan or active 14-day Pro trial). */
  readonly canManageTeam = computed(() => {
    const u = this._user();
    if (!u) return false;
    return !!u.entitlements?.features?.teamManagement;
  });
  readonly canShareSms = computed(() => {
    const u = this._user();
    if (!u) return false;
    return u.entitlements ? u.entitlements.features.smsSharing : u.plan === 'pro';
  });
  readonly canAutoRemind = computed(() => {
    const u = this._user();
    if (!u) return false;
    return u.entitlements ? u.entitlements.features.automatedReminders : u.plan === 'pro';
  });
  /**
   * Whether the top bar should offer an upgrade entry point.
   * Anyone below the top tier (Free, Starter, Pro — paid or trial) can move up to a higher plan;
   * only paid Business users are already on the highest tier.
   */
  readonly showUpgradeCta = computed(() => {
    const u = this._user();
    if (!u) return false;
    const ent = u.entitlements;
    if (!ent) return (u.plan || 'free') !== 'business';
    if (ent.effectivePlan === 'business') return ent.isTrial;
    return true;
  });

  constructor() {
    this.readyPromise = new Promise<void>((resolve) => {
      this.resolveReady = resolve;
    });
    effect(() => {
      const large = !!this._user()?.largeTextMode;
      if (typeof document !== 'undefined') {
        document.documentElement.classList.toggle('large-text', large);
      }
    });
    // Keep sessions in sync across browser tabs: logging out (or expiring) in one tab
    // signs out the others; logging in in another tab restores this one.
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key !== TOKEN_KEY) return;
        if (!event.newValue) {
          this.stopRefreshTimer();
          this._user.set(null);
          this._business.set(null);
          if (isAppRoute(this.router.url)) {
            this.router.navigate(['/auth'], { queryParams: { mode: 'login', returnUrl: this.router.url } });
          }
        } else if (!this._user()) {
          this.bootstrap();
        }
      });
    }
    // Defer the session restore until after construction: the HTTP interceptor
    // injects AuthService, so calling HttpClient synchronously here would create
    // a circular DI dependency.
    setTimeout(() => {
      try {
        this.bootstrap();
      } catch {
        this.clearLocal();
        this._ready.set(true);
        this.resolveReady();
      }
    }, 0);
  }

  /** Register a callback that runs right before a session-expiry sign-out, so pages can flush unsaved work. */
  registerBeforeSignOut(hook: () => void): () => void {
    this.beforeSignOutHooks.add(hook);
    return () => this.beforeSignOutHooks.delete(hook);
  }

  private runBeforeSignOut(): void {
    for (const hook of Array.from(this.beforeSignOutHooks)) {
      try {
        hook();
      } catch {
        /* keep signing out even if a hook fails */
      }
    }
  }

  /** Resolves once the initial session restore (stored tokens -> /auth/me) has finished. */
  whenReady(): Promise<void> {
    return this.readyPromise;
  }

  /**
   * Re-fetch the signed-in user (fresh plan/trial countdown + entitlements) — throttled so
   * long-open tabs and route changes stay accurate without hammering the API. Prevents the
   * trial badge from staying stuck on yesterday's "X days left" until a hard reload.
   */
  refreshUser(force = false): void {
    if (!this.accessToken || this.userRefreshInFlight) return;
    const now = Date.now();
    if (!force && now - this.lastUserRefreshAt < 60000) return;
    this.lastUserRefreshAt = now;
    this.userRefreshInFlight = true;
    this.http.get<{ user: User }>(`${API_BASE}/auth/me`).subscribe({
      next: ({ user }) => {
        this.userRefreshInFlight = false;
        this._user.set(user);
        this.rememberUser(user.id);
      },
      error: () => {
        this.userRefreshInFlight = false;
      },
    });
  }

  private get stored(): StoredTokens | null {
    try {
      const raw = localStorage.getItem(TOKEN_KEY);
      return raw ? (JSON.parse(raw) as StoredTokens) : null;
    } catch {
      return null;
    }
  }

  get accessToken(): string | null {
    return this.stored?.accessToken || null;
  }

  get refreshToken(): string | null {
    return this.stored?.refreshToken || null;
  }

  private saveTokens(tokens: Tokens): void {
    try {
      localStorage.setItem(TOKEN_KEY, JSON.stringify({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }));
    } catch {
      /* storage unavailable */
    }
  }

  private bootstrap(): void {
    const tokens = this.stored;
    if (!tokens?.refreshToken) {
      this._ready.set(true);
      this.resolveReady();
      return;
    }
    this.http.get<{ user: User }>(`${API_BASE}/auth/me`).subscribe({
      next: ({ user }) => {
        if (this.isDifferentUser(user.id)) this.clearPrivateData();
        this._user.set(user);
        this.rememberUser(user.id);
        // Staff with a temporary password can't call /business yet (they must set a password first).
        if (!user.mustChangePassword) this.loadBusiness().subscribe({ error: () => {} });
        this.scheduleProactiveRefresh();
        this._ready.set(true);
        this.resolveReady();
      },
      error: () => {
        // When offline at startup the interceptor may serve the cached /auth/me, so a
        // failure here means the session is genuinely invalid.
        this.clearLocal();
        this._ready.set(true);
        this.resolveReady();
      },
    });
  }

  /** Public helper used after login/OTP/password reset responses. */
  applySession(res: AuthResponse): void {
    if (this.isDifferentUser(res.user.id)) this.clearPrivateData();
    this.saveTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
    this._user.set(res.user);
    this.rememberUser(res.user.id);
    this._sessionExpired.set(false);
    try {
      sessionStorage.removeItem(SESSION_MSG_KEY);
    } catch {
      /* ignore */
    }
    if (!res.user.mustChangePassword) this.loadBusiness().subscribe({ error: () => {} });
    this.scheduleProactiveRefresh();
  }

  private isDifferentUser(newUserId: string): boolean {
    try {
      const last = localStorage.getItem(LAST_USER_KEY);
      return !!last && last !== newUserId;
    } catch {
      return false;
    }
  }

  private rememberUser(userId: string): void {
    try {
      localStorage.setItem(LAST_USER_KEY, userId);
    } catch {
      /* ignore */
    }
  }

  /** Wipe cached API data and private drafts (explicit logout / account switch on this device). */
  private clearPrivateData(): void {
    this.cache.clearAll();
    this.drafts.clearAllPrivate();
  }

  /* ------------------------- Session expiry & proactive refresh ------------------------- */

  private scheduleProactiveRefresh(): void {
    this.stopRefreshTimer();
    const token = this.accessToken;
    if (!token) return;
    try {
      const part = token.split('.')[1] || '';
      const payload = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
      if (!payload || !payload.exp) return;
      const msUntilExpiry = payload.exp * 1000 - Date.now();
      const delay = Math.max(5000, msUntilExpiry - 60000);
      this.refreshTimer = setTimeout(() => {
        if (!this.refreshToken) return;
        this.refreshTokens().subscribe({ error: () => {} });
      }, delay);
    } catch {
      /* non-JWT token — ignore */
    }
  }

  private stopRefreshTimer(): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  /**
   * Graceful session expiry (refresh failed / token revoked): flush unsaved page work
   * first, keep drafts & cached data so the same user resumes after login, then sign out.
   */
  expireSession(): void {
    this.runBeforeSignOut();
    this.stopRefreshTimer();
    try {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.setItem(SESSION_MSG_KEY, 'expired');
    } catch {
      /* ignore */
    }
    this._user.set(null);
    this._business.set(null);
    this._sessionExpired.set(true);
  }

  /** Message shown on /auth after an automatic sign-out (read once). */
  takeSessionMessage(): 'expired' | null {
    try {
      if (sessionStorage.getItem(SESSION_MSG_KEY) === 'expired') {
        sessionStorage.removeItem(SESSION_MSG_KEY);
        return 'expired';
      }
    } catch {
      /* ignore */
    }
    return null;
  }

  /* ------------------------- Auth API ------------------------- */

  register(payload: {
    fullName: string;
    phone: string;
    password: string;
    email?: string;
    attribution?: SignupAttribution;
  }): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${API_BASE}/auth/register`, payload);
  }

  verifyOtp(phone: string, code: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_BASE}/auth/verify-otp`, { phone, code }).pipe(tap((res) => this.applySession(res)));
  }

  resendOtp(phone: string, purpose: 'verify' | 'login' = 'verify', channel?: 'sms' | 'email'): Observable<OtpSentResponse> {
    return this.http.post<OtpSentResponse>(`${API_BASE}/auth/resend-otp`, {
      phone,
      purpose,
      ...(channel ? { channel } : {}),
    });
  }

  login(identifier: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_BASE}/auth/login`, { identifier, password }).pipe(tap((res) => this.applySession(res)));
  }

  requestOtp(phone: string, channel?: 'sms' | 'email'): Observable<OtpSentResponse> {
    return this.http.post<OtpSentResponse>(`${API_BASE}/auth/otp/request`, { phone, ...(channel ? { channel } : {}) });
  }

  loginWithOtp(phone: string, code: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_BASE}/auth/otp/login`, { phone, code }).pipe(tap((res) => this.applySession(res)));
  }

  forgotPassword(identifier: string, channel?: 'sms' | 'email'): Observable<OtpSentResponse> {
    return this.http.post<OtpSentResponse>(`${API_BASE}/auth/forgot-password`, {
      identifier,
      ...(channel ? { channel } : {}),
    });
  }

  verifyResetOtp(identifier: string, code: string): Observable<{ resetToken: string }> {
    return this.http.post<{ resetToken: string }>(`${API_BASE}/auth/verify-reset-otp`, { identifier, code });
  }

  resetPassword(resetToken: string, password: string): Observable<{ reset: boolean }> {
    return this.http.post<{ reset: boolean }>(`${API_BASE}/auth/reset-password`, { resetToken, password });
  }

  changePassword(currentPassword: string, newPassword: string): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${API_BASE}/users/me/password`, { currentPassword, newPassword })
      .pipe(tap((res) => this.applySession(res)));
  }

  updateProfile(payload: { fullName?: string; email?: string; largeTextMode?: boolean }): Observable<{ user: User }> {
    return this.http.patch<{ user: User }>(`${API_BASE}/users/me`, payload).pipe(tap(({ user }) => this._user.set(user)));
  }

  /** Send a 6-digit verification code to the account email (receipts sent to a verified email appear in My receipts). */
  requestEmailVerification(): Observable<{ sent: boolean; alreadyVerified?: boolean; emailHint?: string; devOtp?: string }> {
    return this.http.post<{ sent: boolean; alreadyVerified?: boolean; emailHint?: string; devOtp?: string }>(
      `${API_BASE}/users/me/email/verify/request`,
      {}
    );
  }

  verifyEmail(code: string): Observable<{ user: User }> {
    return this.http.post<{ user: User }>(`${API_BASE}/users/me/email/verify`, { code }).pipe(tap(({ user }) => this._user.set(user)));
  }

  changePhoneRequest(newPhone: string): Observable<{ sent: boolean; phoneHint?: string; devOtp?: string }> {
    return this.http.post<{ sent: boolean; phoneHint?: string; devOtp?: string }>(`${API_BASE}/users/me/change-phone/request`, {
      newPhone,
    });
  }

  changePhoneVerify(code: string): Observable<{ user: User }> {
    return this.http.post<{ user: User }>(`${API_BASE}/users/me/change-phone/verify`, { code }).pipe(
      tap(({ user }) => this._user.set(user))
    );
  }

  exportData(): Observable<Blob> {
    return this.http.get(`${API_BASE}/users/me/export`, { responseType: 'blob' });
  }

  deleteAccount(password: string): Observable<{ deleted: boolean }> {
    return this.http.request<{ deleted: boolean }>('DELETE', `${API_BASE}/users/me`, { body: { password } });
  }

  /** Single-flight refresh shared by the interceptor and app bootstrap. */
  refreshTokens(): Observable<Tokens> {
    const refreshToken = this.refreshToken;
    if (!refreshToken) return throwError(() => new Error('No session'));
    if (!this.refreshInFlight$) {
      this.refreshInFlight$ = this.http.post<Tokens>(`${API_BASE}/auth/refresh`, { refreshToken }).pipe(
        tap((tokens) => {
          this.saveTokens(tokens);
          this.scheduleProactiveRefresh();
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay(1)
      );
    }
    return this.refreshInFlight$;
  }

  logout(): void {
    const refreshToken = this.refreshToken;
    if (refreshToken) {
      this.http.post(`${API_BASE}/auth/logout`, { refreshToken }).subscribe({ error: () => {} });
    }
    this.stopRefreshTimer();
    // Explicit logout on a shared device: remove cached API data and drafts too.
    this.clearPrivateData();
    this.clearLocal();
    this._sessionExpired.set(false);
    this.router.navigate(['/']);
  }

  clearLocal(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
    this._user.set(null);
    this._business.set(null);
  }

  clearSession(): void {
    this.clearLocal();
  }

  /* ------------------------- Shared state ------------------------- */

  loadBusiness(): Observable<{ business: Business | null }> {
    return this.http.get<{ business: Business | null }>(`${API_BASE}/business`).pipe(
      tap(({ business }) => this._business.set(business))
    );
  }

  setBusiness(business: Business | null): void {
    this._business.set(business);
  }

  updateUser(user: User): void {
    this._user.set(user);
    this.rememberUser(user.id);
  }

  setSupportWhatsapp(value: string): void {
    this._supportWhatsapp.set(value || '');
  }
}
