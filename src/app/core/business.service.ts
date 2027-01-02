import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_BASE } from './config';
import { AuthService } from './auth.service';
import { BankOption, Business, PaymentAccountSummary, ResolvedBankAccount, SignatureConfig, User } from './models';

export interface BusinessPayload {
  businessName: string;
  tagline?: string;
  address: string;
  phones?: string[];
  email?: string;
  rcNumber?: string;
  currencyCode?: string;
  logoUrl?: string | null;
  stampOrSignatureUrl?: string | null;
  templateConfig?: Partial<Business['templateConfig']>;
  savedItems?: Business['savedItems'];
  savedCustomers?: Business['savedCustomers'];
  onboardingCompleted?: boolean;
  signatureConfig?: Partial<SignatureConfig>;
  automatedReminders?: boolean;
  onlinePaymentsEnabled?: boolean;
}

@Injectable({ providedIn: 'root' })
export class BusinessService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);

  get(): Observable<{ business: Business | null }> {
    return this.http.get<{ business: Business | null }>(`${API_BASE}/business`).pipe(
      tap(({ business }) => this.auth.setBusiness(business))
    );
  }

  save(payload: BusinessPayload): Observable<{ business: Business }> {
    return this.http.put<{ business: Business }>(`${API_BASE}/business`, payload).pipe(
      tap(({ business }) => {
        this.auth.setBusiness(business);
        if (payload.onboardingCompleted !== undefined) {
          const user = this.auth.user();
          if (user) this.auth.updateUser({ ...user, onboardingCompleted: payload.onboardingCompleted } as User);
        }
      })
    );
  }

  uploadMedia(kind: 'logo' | 'stamp', dataUrl: string): Observable<{ kind: string; url: string; size: number }> {
    return this.http.post<{ kind: string; url: string; size: number }>(`${API_BASE}/business/media`, { kind, dataUrl });
  }

  /** Same upload with real byte-level progress events (slow-network friendly). */
  uploadMediaProgress(
    kind: 'logo' | 'stamp',
    dataUrl: string
  ): Observable<HttpEvent<{ kind: string; url: string; size: number; provider?: string }>> {
    return this.http.post<{ kind: string; url: string; size: number; provider?: string }>(
      `${API_BASE}/business/media`,
      { kind, dataUrl },
      { reportProgress: true, observe: 'events' }
    );
  }

  deleteMedia(kind: 'logo' | 'stamp'): Observable<{ business: Business }> {
    return this.http.delete<{ business: Business }>(`${API_BASE}/business/media/${kind}`).pipe(
      tap(({ business }) => this.auth.setBusiness(business))
    );
  }

  /* ---------------- Online payments: payout account ---------------- */

  getPaymentAccount(): Observable<PaymentAccountSummary> {
    return this.http.get<PaymentAccountSummary>(`${API_BASE}/business/payment-account`);
  }

  getPaymentBanks(): Observable<{ banks: BankOption[]; configured: boolean }> {
    return this.http.get<{ banks: BankOption[]; configured: boolean }>(`${API_BASE}/business/payment-account/banks`);
  }

  /** Resolve the account name with Paystack (name lookup only — does not connect a payout account). */
  resolveBankAccount(payload: { bankCode: string; accountNumber: string }): Observable<ResolvedBankAccount> {
    return this.http.post<ResolvedBankAccount>(`${API_BASE}/business/bank/resolve`, payload);
  }

  connectPaymentAccount(payload: { bankCode: string; accountNumber: string; bankName?: string }): Observable<PaymentAccountSummary> {
    return this.http.put<PaymentAccountSummary>(`${API_BASE}/business/payment-account`, payload);
  }

  disconnectPaymentAccount(): Observable<PaymentAccountSummary> {
    return this.http.delete<PaymentAccountSummary>(`${API_BASE}/business/payment-account`);
  }
}
