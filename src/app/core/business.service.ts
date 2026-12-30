import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_BASE } from './config';
import { AuthService } from './auth.service';
import { Business, SignatureConfig, User } from './models';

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
}
