import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_BASE } from './config';
import { AuthService } from './auth.service';
import { Pricing, User } from './models';

@Injectable({ providedIn: 'root' })
export class PlanService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  private _pricing = signal<Pricing | null>(null);
  readonly pricing = this._pricing.asReadonly();

  loadPricing(force = false): void {
    if (this._pricing() && !force) return;
    this.http.get<Pricing>(`${API_BASE}/public/pricing`).subscribe({
      next: (pricing) => {
        this._pricing.set(pricing);
        if (pricing.supportWhatsapp) this.auth.setSupportWhatsapp(pricing.supportWhatsapp);
      },
      error: () => {},
    });
  }

  upgrade(): Observable<{ authorizationUrl: string; reference: string }> {
    return this.http.post<{ authorizationUrl: string; reference: string }>(`${API_BASE}/payments/upgrade`, {});
  }

  verify(reference: string): Observable<{ user: User }> {
    return this.http.get<{ user: User }>(`${API_BASE}/payments/verify/${encodeURIComponent(reference)}`).pipe(
      tap(({ user }) => this.auth.updateUser(user))
    );
  }

  devUpgrade(): Observable<{ user: User }> {
    return this.http.post<{ user: User }>(`${API_BASE}/payments/dev-upgrade`, {}).pipe(
      tap(({ user }) => this.auth.updateUser(user))
    );
  }
}
