import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { API_BASE } from '../../core/config';
import { PublicInvoicePayload } from '../../core/models';
import { InvoiceRendererComponent } from '../../shared/invoice-renderer/invoice-renderer';

declare global {
  interface Window {
    __INVOICE_PRINT_READY__?: boolean;
    __INVOICE_PRINT_ERROR__?: string;
    __RO_PRINT_SHELL_READY__?: boolean;
  }
}

/**
 * Internal print route used by the backend's server-side PDF renderer (headless Chromium).
 * It reuses the same InvoiceRendererComponent as the app/public view, so server PDFs look
 * identical to the on-screen receipt and the existing @media print stylesheet.
 *
 * Two modes:
 *  - `?worker=1` (used by the PDF renderer): stays loaded; the backend injects each invoice
 *    payload with a `ro:print-render` window event (fast — Angular is only booted once).
 *  - `?token=…` (manual/debug): fetches the payload using a short-lived HMAC token.
 * Not linked from the UI.
 */
@Component({
  selector: 'app-print-invoice',
  standalone: true,
  imports: [InvoiceRendererComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (payload(); as p) {
      <div id="print-area">
        <app-invoice-renderer [doc]="p.invoice" [business]="p.business" [customerSignature]="p.invoice.customerSignature || null" />
      </div>
    }
    @if (error()) {
      <p class="print-error" role="alert">{{ error() }}</p>
    }
  `,
  styles: [
    `
      :host {
        display: block;
        background: #ffffff;
      }
      .print-error {
        padding: 24px;
        font-family: Arial, Helvetica, sans-serif;
        color: #b42318;
      }
    `,
  ],
})
export class PrintInvoicePage implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  readonly payload = signal<PublicInvoicePayload | null>(null);
  readonly error = signal('');

  /** Payload injected by the backend PDF renderer into the pre-booted worker page. */
  private readonly onRenderEvent = (event: Event): void => {
    const detail = (event as CustomEvent<PublicInvoicePayload>).detail;
    if (!detail || !detail.invoice || !detail.business) {
      this.fail('Invalid print payload.');
      return;
    }
    window.__INVOICE_PRINT_READY__ = false;
    window.__INVOICE_PRINT_ERROR__ = '';
    this.error.set('');
    this.payload.set(detail);
    this.markReadyWhenRendered();
  };

  ngOnInit(): void {
    document.documentElement.classList.add('print-route');
    window.addEventListener('ro:print-render', this.onRenderEvent as EventListener);

    const qp = this.route.snapshot.queryParamMap;
    const token = qp.get('token') || '';
    if (token) {
      this.http
        .get<PublicInvoicePayload>(`${API_BASE}/print/invoice`, { params: new HttpParams().set('token', token) })
        .subscribe({
          next: (payload) => {
            this.payload.set(payload);
            this.markReadyWhenRendered();
          },
          error: () => this.fail('Could not load the invoice for printing.'),
        });
      return;
    }
    if (qp.has('worker')) {
      // Worker shell for the server-side PDF renderer: signal that Angular has booted and is
      // ready to receive invoice payloads via `ro:print-render` events.
      setTimeout(() => {
        window.__RO_PRINT_SHELL_READY__ = true;
      }, 40);
      return;
    }
    this.fail('Missing print token.');
  }

  ngOnDestroy(): void {
    window.removeEventListener('ro:print-render', this.onRenderEvent as EventListener);
    document.documentElement.classList.remove('print-route');
    window.__RO_PRINT_SHELL_READY__ = false;
  }

  private fail(message: string): void {
    this.error.set(message);
    window.__INVOICE_PRINT_ERROR__ = message;
  }

  /** Tell the headless renderer when Angular has painted the receipt and images/fonts are settled. */
  private markReadyWhenRendered(): void {
    window.__INVOICE_PRINT_READY__ = false;
    const started = Date.now();
    const check = async (): Promise<void> => {
      const area = document.getElementById('print-area');
      const images = area ? Array.from(area.querySelectorAll('img')) : [];
      const pending = images.some((img) => !img.complete);
      if ((!area || pending) && Date.now() - started < 8000) {
        setTimeout(() => void check(), 50);
        return;
      }
      await Promise.all(
        images.map((img) => (typeof img.decode === 'function' ? img.decode().catch(() => undefined) : Promise.resolve()))
      );
      try {
        await (document as any).fonts?.ready;
      } catch {
        /* ignore */
      }
      requestAnimationFrame(() => requestAnimationFrame(() => {
        window.__INVOICE_PRINT_READY__ = true;
      }));
    };
    setTimeout(() => void check(), 50);
  }
}
