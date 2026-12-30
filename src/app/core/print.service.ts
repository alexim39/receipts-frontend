import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { PdfService } from './pdf.service';
import { InvoiceService } from './invoice.service';
import { Invoice, PublicInvoice, PublicBusiness, BusinessSnapshot } from './models';

export interface PrintJob {
  doc: any;
  business: any;
  layoutStyle: string;
  fileName: string;
  print: boolean;
}

type PrintableDoc = Invoice | PublicInvoice;

/**
 * Central off-screen print host (rendered by AppComponent) used for PDF download
 * and printing from the dashboard / dialogs. The public view page prints its own
 * in-flow #print-area.
 *
 * PDF downloads try the server-rendered PDF first (headless Chromium → selectable text,
 * reliable pagination on any device) and silently fall back to on-device capture
 * (html2canvas-pro + jsPDF) when the server renderer is unavailable.
 */
@Injectable({ providedIn: 'root' })
export class PrintService {
  private pdf = inject(PdfService);
  private invoiceService = inject(InvoiceService);
  readonly job = signal<PrintJob | null>(null);

  private layoutOf(business: any, doc: any): string {
    return (
      business?.templateConfig?.layoutStyle ||
      (doc as any)?.businessSnapshot?.templateConfig?.layoutStyle ||
      'classic-booklet'
    );
  }

  private numberOrName(doc: any): { number: string; customer: string } {
    const number = doc.documentType === 'RECEIPT' ? doc.receiptNumber || doc.invoiceNumber : doc.invoiceNumber;
    return { number: number || 'invoice', customer: doc.customer?.name || 'Customer' };
  }

  private waitFrames(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 80));
  }

  async downloadPdf(doc: PrintableDoc, business: any, onProgress?: (stage: string, pct: number) => void): Promise<void> {
    const { number, customer } = this.numberOrName(doc);
    const layoutStyle = this.layoutOf(business, doc);
    const fileName = this.pdf.fileName(number, customer);

    // 1) Server-rendered PDF (owner invoices have an id).
    const id = (doc as any)?.id;
    if (id) {
      try {
        onProgress?.('Preparing PDF…', 15);
        const blob = await firstValueFrom(this.invoiceService.downloadInvoicePdf(String(id)));
        onProgress?.('Saving PDF…', 90);
        this.pdf.saveBlob(blob, fileName);
        return;
      } catch {
        /* fall back to on-device capture below */
      }
    }

    // 2) On-device fallback: capture the off-screen rendered receipt.
    this.job.set({ doc, business, layoutStyle, fileName, print: false });
    await this.waitFrames();
    const el = document.getElementById('print-area');
    try {
      if (el) {
        await this.pdf.download(el, { layoutStyle, fileName }, onProgress);
      }
    } finally {
      this.job.set(null);
    }
  }

  async print(doc: PrintableDoc, business: any): Promise<void> {
    const layoutStyle = this.layoutOf(business, doc);
    this.job.set({ doc, business, layoutStyle, fileName: '', print: true });
    await this.waitFrames();
    const clear = () => {
      this.job.set(null);
      window.removeEventListener('afterprint', clear);
    };
    window.addEventListener('afterprint', clear);
    window.print();
    // Fallback for browsers where afterprint does not fire reliably
    setTimeout(() => {
      if (this.job()) clear();
    }, 2000);
  }
}
