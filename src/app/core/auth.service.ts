import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, finalize, shareReplay, tap, throwError } from 'rxjs';
import { API_BASE } from './config';
import { AuthResponse, Business, Tokens, User } from './models';

interface StoredTokens {
  accessToken: string;
  refreshToken: string;
}

const TOKEN_KEY = 'ro_tokens';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  private _user = signal<User | null>(null);
  private _business = signal<Business | null>(null);
  private _ready = signal(false);
  private _supportWhatsapp = signal('');

  private refreshInFlight$: Observable<Tokens> | null = null;
  private readonly readyPromise: Promise<void>;
  private resolveReady!: () => void;

  readonly user = this._user.asReadonly();
  readonly business = this._business.asReadonly();
  readonly ready = this._ready.asReadonly();
  readonly supportWhatsapp = this._supportWhatsapp.asReadonly();
  readonly isLoggedIn = computed(() => !!this._user());
  readonly isPro = computed(() => this._user()?.plan === 'pro');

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

  /** Resolves once the initial session restore (stored tokens -> /auth/me) has finished. */
  whenReady(): Promise<void> {
    return this.readyPromise;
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
        this._user.set(user);
        this.loadBusiness().subscribe({ error: () => {} });
        this._ready.set(true);
        this.resolveReady();
      },
      error: () => {
        this.clearLocal();
        this._ready.set(true);
        this.resolveReady();
      },
    });
  }

  /** Public helper used after login/OTP/password reset responses. */
  applySession(res: AuthResponse): void {
    this.saveTokens({ accessToken: res.accessToken, refreshToken: res.refreshToken });
    this._user.set(res.user);
    this.loadBusiness().subscribe({ error: () => {} });
  }

  /* ------------------------- Auth API ------------------------- */

  register(payload: { fullName: string; phone: string; password: string; email?: string }): Observable<{ requiresOtp: boolean; phone: string; devOtp?: string }> {
    return this.http.post<{ requiresOtp: boolean; phone: string; devOtp?: string }>(`${API_BASE}/auth/register`, payload);
  }

  verifyOtp(phone: string, code: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_BASE}/auth/verify-otp`, { phone, code }).pipe(tap((res) => this.applySession(res)));
  }

  resendOtp(phone: string, purpose: 'verify' | 'login' = 'verify'): Observable<{ sent: boolean; devOtp?: string }> {
    return this.http.post<{ sent: boolean; devOtp?: string }>(`${API_BASE}/auth/resend-otp`, { phone, purpose });
  }

  login(identifier: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_BASE}/auth/login`, { identifier, password }).pipe(tap((res) => this.applySession(res)));
  }

  requestOtp(phone: string): Observable<{ sent: boolean; phoneHint?: string; devOtp?: string }> {
    return this.http.post<{ sent: boolean; phoneHint?: string; devOtp?: string }>(`${API_BASE}/auth/otp/request`, { phone });
  }

  loginWithOtp(phone: string, code: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_BASE}/auth/otp/login`, { phone, code }).pipe(tap((res) => this.applySession(res)));
  }

  forgotPassword(identifier: string): Observable<{ sent: boolean; phoneHint?: string; devOtp?: string }> {
    return this.http.post<{ sent: boolean; phoneHint?: string; devOtp?: string }>(`${API_BASE}/auth/forgot-password`, { identifier });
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
        tap((tokens) => this.saveTokens(tokens)),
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
    this.clearLocal();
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
  }

  setSupportWhatsapp(value: string): void {
    this._supportWhatsapp.set(value || '');
  }
}
