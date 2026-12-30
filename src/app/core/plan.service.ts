import { Injectable, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { PLATFORM_ID } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_BASE } from './config';
import { AuthService } from './auth.service';
import { Plan, PlanPeriod, Pricing, User } from './models';

@Injectable({ providedIn: 'root' })
export class PlanService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private _pricing = signal<Pricing | null>(null);
  readonly pricing = this._pricing.asReadonly();

  loadPricing(force = false): void {
    if (this._pricing() && !force) return;
    // During prerendering there is no backend origin — pages render their static fallback
    // pricing (identical to the backend defaults) and refresh once hydrated in the browser.
    if (!this.isBrowser) return;
    this.http.get<Pricing>(`${API_BASE}/public/pricing`).subscribe({
      next: (pricing) => {
        this._pricing.set(pricing);
        if (pricing.supportWhatsapp) this.auth.setSupportWhatsapp(pricing.supportWhatsapp);
      },
      error: () => {},
    });
  }

  /** Start a Paystack checkout for a paid tier. Defaults to Pro monthly (backwards compatible). */
  upgrade(tier: Plan = 'pro', period: PlanPeriod = 'monthly'): Observable<{ authorizationUrl: string; reference: string; tier: Plan; period: PlanPeriod }> {
    return this.http.post<{ authorizationUrl: string; reference: string; tier: Plan; period: PlanPeriod }>(`${API_BASE}/payments/upgrade`, {
      tier,
      period,
    });
  }

  verify(reference: string): Observable<{ user: User }> {
    return this.http.get<{ user: User }>(`${API_BASE}/payments/verify/${encodeURIComponent(reference)}`).pipe(
      tap(({ user }) => this.auth.updateUser(user))
    );
  }

  /** Start the one-time 14-day Pro trial (new accounts get it automatically at sign-up; kept for legacy accounts). */
  startTrial(): Observable<{ started: boolean; user: User }> {
    return this.http.post<{ started: boolean; user: User }>(`${API_BASE}/payments/trial`, {}).pipe(
      tap(({ user }) => this.auth.updateUser(user))
    );
  }

  devUpgrade(): Observable<{ user: User }> {
    return this.http.post<{ user: User }>(`${API_BASE}/payments/dev-upgrade`, {}).pipe(
      tap(({ user }) => this.auth.updateUser(user))
    );
  }

  /** Local-only helper: simulate any plan/trial state (404 in production). */
  devSetPlan(payload: { plan: Plan; period?: PlanPeriod; days?: number; trialUsed?: boolean; trialEndsAt?: string | null }): Observable<{ user: User }> {
    return this.http.post<{ user: User }>(`${API_BASE}/payments/dev-set-plan`, payload).pipe(
      tap(({ user }) => this.auth.updateUser(user))
    );
  }
}
