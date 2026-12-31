import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from './config';
import {
  CustomerSignature,
  DocumentType,
  Invoice,
  InvoiceListResponse,
  InvoiceNextSteps,
  PaymentMethod,
  PublicInvoicePayload,
  PublicPaymentResult,
  Stats,
} from './models';

export interface InvoiceSaveBody {
  draftKey?: string;
  clientRequestId?: string;
  documentType: DocumentType;
  /** Branch/location (required for staff; optional for owners). */
  locationId?: string | null;
  customer: { name: string; phone?: string; email?: string; address?: string };
  issueDate?: string;
  dueDate?: string | null;
  items: { description: string; quantity: number; unitPriceMinor: number }[];
  discountMinor?: number;
  vatRate?: number;
  notes?: string;
  saveCustomer?: boolean;
  saveItems?: boolean;
}

export interface InvoiceListQuery {
  page?: number;
  limit?: number;
  cursor?: string;
  status?: string;
  q?: string;
  sort?: 'newest' | 'due';
  trash?: '0' | '1';
  /** Owner/team filters: branch id, staff user id or 'me'. */
  locationId?: string;
  issuedBy?: string;
}

@Injectable({ providedIn: 'root' })
export class InvoiceService {
  private http = inject(HttpClient);

  list(query: InvoiceListQuery = {}): Observable<InvoiceListResponse> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    }
    return this.http.get<InvoiceListResponse>(`${API_BASE}/invoices`, { params });
  }

  stats(month?: string): Observable<Stats> {
    let params = new HttpParams();
    if (month) params = params.set('month', month);
    return this.http.get<Stats>(`${API_BASE}/invoices/stats`, { params });
  }

  /** Business plan: download all invoices and payments as a CSV file. */
  exportCsv(): Observable<Blob> {
    return this.http.get(`${API_BASE}/invoices/export.csv`, { responseType: 'blob' });
  }

  /** Owner PDF: rendered server-side with headless Chromium (falls back to on-device PDF in the UI on error). */
  downloadInvoicePdf(id: string): Observable<Blob> {
    return this.http.post(`${API_BASE}/invoices/${encodeURIComponent(id)}/pdf`, {}, { responseType: 'blob' });
  }

  /**
   * Public receipt PDF: rendered server-side with headless Chromium.
   * `customerSignature` (when provided) is applied to this download only and never stored.
   */
  downloadPublicInvoicePdf(
    slug: string,
    customerSignature?: { displayName: string; email?: string; phone?: string; style?: string }
  ): Observable<Blob> {
    const body = customerSignature ? { customerSignature } : {};
    return this.http.post(`${API_BASE}/public/invoices/${encodeURIComponent(slug)}/pdf`, body, { responseType: 'blob' });
  }

  /** Typo-tolerant search suggestions ("Did you mean …?") for an empty search result. */
  suggestions(q: string): Observable<{ suggestions: string[]; meta?: { reason: string; next_action: string } }> {
    const params = new HttpParams().set('q', q);
    return this.http.get<{ suggestions: string[]; meta?: { reason: string; next_action: string } }>(
      `${API_BASE}/invoices/suggestions`,
      { params }
    );
  }

  saveDraft(draftKey: string, data: any): Observable<{ draftKey: string; updatedAt: string }> {
    return this.http.post<{ draftKey: string; updatedAt: string }>(`${API_BASE}/invoices/drafts`, { draftKey, data });
  }

  getDraft(draftKey: string): Observable<{ draftKey: string; data: any; updatedAt: string }> {
    return this.http.get<{ draftKey: string; data: any; updatedAt: string }>(`${API_BASE}/invoices/drafts/${encodeURIComponent(draftKey)}`);
  }

  deleteDraft(draftKey: string): Observable<{ deleted: boolean }> {
    return this.http.delete<{ deleted: boolean }>(`${API_BASE}/invoices/drafts/${encodeURIComponent(draftKey)}`);
  }

  create(body: InvoiceSaveBody): Observable<{ invoice: Invoice; next_steps?: InvoiceNextSteps }> {
    return this.http.post<{ invoice: Invoice; next_steps?: InvoiceNextSteps }>(`${API_BASE}/invoices`, body);
  }

  update(id: string, body: InvoiceSaveBody): Observable<{ invoice: Invoice }> {
    return this.http.put<{ invoice: Invoice }>(`${API_BASE}/invoices/${id}`, body);
  }

  get(id: string): Observable<{ invoice: Invoice }> {
    return this.http.get<{ invoice: Invoice }>(`${API_BASE}/invoices/${id}`);
  }

  remove(id: string): Observable<{ deleted: boolean; id: string }> {
    return this.http.delete<{ deleted: boolean; id: string }>(`${API_BASE}/invoices/${id}`);
  }

  restore(id: string): Observable<{ invoice: Invoice }> {
    return this.http.post<{ invoice: Invoice }>(`${API_BASE}/invoices/${id}/restore`, {});
  }

  recordPayment(
    id: string,
    body: { full?: boolean; amountMinor?: number; method: PaymentMethod; reference?: string; clientRequestId?: string }
  ): Observable<{ invoice: Invoice; next_steps?: InvoiceNextSteps }> {
    return this.http.post<{ invoice: Invoice; next_steps?: InvoiceNextSteps }>(`${API_BASE}/invoices/${id}/payments`, body);
  }

  reversePayment(id: string, paymentId: string): Observable<{ invoice: Invoice }> {
    return this.http.post<{ invoice: Invoice }>(`${API_BASE}/invoices/${id}/payments/${paymentId}/reverse`, {});
  }

  markReminded(id: string): Observable<{ invoice: Invoice }> {
    return this.http.post<{ invoice: Invoice }>(`${API_BASE}/invoices/${id}/mark-reminded`, {});
  }

  revokeLink(id: string): Observable<{ invoice: Invoice }> {
    return this.http.post<{ invoice: Invoice }>(`${API_BASE}/invoices/${id}/revoke-link`, {});
  }

  regenerateLink(id: string): Observable<{ invoice: Invoice }> {
    return this.http.post<{ invoice: Invoice }>(`${API_BASE}/invoices/${id}/regenerate-link`, {});
  }

  sendEmail(id: string, to?: string): Observable<{ delivery: 'smtp' | 'console' }> {
    return this.http.post<{ delivery: 'smtp' | 'console' }>(`${API_BASE}/invoices/${id}/email`, to ? { to } : {});
  }

  getPublic(slug: string): Observable<PublicInvoicePayload> {
    return this.http.get<PublicInvoicePayload>(`${API_BASE}/public/invoices/${encodeURIComponent(slug)}`);
  }

  /** Start an online (Paystack) payment for the outstanding balance on a public invoice link. */
  startOnlinePayment(slug: string): Observable<{ authorizationUrl: string; reference: string; amountMinor: number; feeBps: number; currency: string }> {
    return this.http.post<{ authorizationUrl: string; reference: string; amountMinor: number; feeBps: number; currency: string }>(
      `${API_BASE}/public/invoices/${encodeURIComponent(slug)}/pay`,
      {}
    );
  }

  /** Confirm an online payment after returning from Paystack checkout; returns the fresh receipt payload. */
  verifyOnlinePayment(slug: string, reference: string): Observable<PublicInvoicePayload & { payment: PublicPaymentResult }> {
    return this.http.get<PublicInvoicePayload & { payment: PublicPaymentResult }>(
      `${API_BASE}/public/invoices/${encodeURIComponent(slug)}/payments/verify/${encodeURIComponent(reference)}`
    );
  }

  claimPayment(slug: string): Observable<{ claimed: boolean }> {
    return this.http.post<{ claimed: boolean }>(`${API_BASE}/public/invoices/${encodeURIComponent(slug)}/claim-payment`, {});
  }

  /** Save an optional customer signature to the receipt ("Save to this receipt" toggle). */
  saveCustomerSignature(
    slug: string,
    body: { displayName: string; email?: string; phone?: string; style?: string }
  ): Observable<{ customerSignature: CustomerSignature }> {
    return this.http.post<{ customerSignature: CustomerSignature }>(
      `${API_BASE}/public/invoices/${encodeURIComponent(slug)}/signature`,
      body
    );
  }
}
