import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from './config';
import { BuyerLookup, BuyerReceiptDetail, BuyerReceiptsPage, BuyerSummary, PublicPaymentResult } from './models';

export interface BuyerReceiptQuery {
  page?: number;
  limit?: number;
  cursor?: string;
  q?: string;
  status?: '' | 'PAID' | 'PARTIAL' | 'UNPAID';
  sort?: 'newest' | 'oldest';
}

/** My receipts (buyer wallet): receipts & invoices sent to the signed-in user by any seller. */
@Injectable({ providedIn: 'root' })
export class BuyerService {
  private http = inject(HttpClient);

  summary(): Observable<BuyerSummary> {
    return this.http.get<BuyerSummary>(`${API_BASE}/buyer/summary`);
  }

  list(query: BuyerReceiptQuery = {}): Observable<BuyerReceiptsPage> {
    let params = new HttpParams();
    if (query.page) params = params.set('page', String(query.page));
    if (query.limit) params = params.set('limit', String(query.limit));
    if (query.cursor) params = params.set('cursor', query.cursor);
    if (query.q && query.q.trim()) params = params.set('q', query.q.trim());
    if (query.status) params = params.set('status', query.status);
    if (query.sort) params = params.set('sort', query.sort);
    return this.http.get<BuyerReceiptsPage>(`${API_BASE}/buyer/receipts`, { params });
  }

  get(id: string): Observable<BuyerReceiptDetail> {
    return this.http.get<BuyerReceiptDetail>(`${API_BASE}/buyer/receipts/${encodeURIComponent(id)}`);
  }

  downloadPdf(id: string): Observable<Blob> {
    return this.http.post(`${API_BASE}/buyer/receipts/${encodeURIComponent(id)}/pdf`, {}, { responseType: 'blob' });
  }

  /** Start a Paystack checkout for this wallet receipt (same flow as the public receipt link). */
  startOnlinePayment(
    id: string
  ): Observable<{ authorizationUrl: string; reference: string; amountMinor: number; feeBps: number; currency: string }> {
    return this.http.post<{ authorizationUrl: string; reference: string; amountMinor: number; feeBps: number; currency: string }>(
      `${API_BASE}/buyer/receipts/${encodeURIComponent(id)}/pay`,
      {}
    );
  }

  /** Confirm the Paystack reference after checkout and get the refreshed receipt. */
  verifyOnlinePayment(id: string, reference: string): Observable<BuyerReceiptDetail & { payment: PublicPaymentResult }> {
    return this.http.get<BuyerReceiptDetail & { payment: PublicPaymentResult }>(
      `${API_BASE}/buyer/receipts/${encodeURIComponent(id)}/payments/verify/${encodeURIComponent(reference)}`
    );
  }

  /** Tell the seller the buyer has sent payment. */
  claimPayment(id: string): Observable<{ claimed: boolean }> {
    return this.http.post<{ claimed: boolean }>(`${API_BASE}/buyer/receipts/${encodeURIComponent(id)}/claim-payment`, {});
  }

  lookup(slug: string): Observable<BuyerLookup> {
    return this.http.get<BuyerLookup>(`${API_BASE}/buyer/lookup`, { params: new HttpParams().set('slug', slug) });
  }

  save(slug: string): Observable<{ saved: boolean; own: boolean; autoIncluded: boolean; invoiceId: string }> {
    return this.http.post<{ saved: boolean; own: boolean; autoIncluded: boolean; invoiceId: string }>(`${API_BASE}/buyer/save`, { slug });
  }

  unsave(id: string): Observable<{ removed: boolean; autoMatched: boolean }> {
    return this.http.delete<{ removed: boolean; autoMatched: boolean }>(`${API_BASE}/buyer/saved/${encodeURIComponent(id)}`);
  }
}
