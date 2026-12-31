import { Injectable } from '@angular/core';
import { isThermalLayout } from './constants';

export interface PdfOptions {
  layoutStyle: string;
  fileName: string;
}

@Injectable({ providedIn: 'root' })
export class PdfService {
  /** Trigger a browser download for a PDF blob (e.g. the server-rendered PDF). */
  saveBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName || 'invoice.pdf';
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /** Build a meaningful, filesystem-safe filename like INV-0001-Adeola-Furniture-Stores.pdf */
  fileName(invoiceNumber: string, customerName: string): string {
    const num = String(invoiceNumber || 'invoice').replace(/[^a-zA-Z0-9-]/g, '') || 'invoice';
    const safe =
      String(customerName || 'Customer')
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'Customer';
    return `${num}-${safe}.pdf`;
  }

  private async waitForAssets(element: HTMLElement): Promise<void> {
    try {
      const fonts = (document as any).fonts;
      if (fonts && fonts.ready) await fonts.ready;
    } catch {
      /* ignore */
    }
    const images = Array.from(element.querySelectorAll('img'));
    await Promise.all(
      images.map(
        (img) =>
          new Promise<void>((resolve) => {
            if (img.complete) return resolve();
            img.onload = () => resolve();
            img.onerror = () => resolve();
          })
      )
    );
  }

  /**
   * Capture the rendered invoice element and download a real PDF.
   * - A4 designs (Classic, Modern, Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice,
   *   Studio Serif, Heritage Booklet, Noir Prestige): A4, multi-page sliced vertically
   * - thermal-pos: single tall 80mm-wide receipt page
   */
  async download(element: HTMLElement, opts: PdfOptions, onProgress?: (stage: string, pct: number) => void): Promise<void> {
    const notify = (stage: string, pct: number) => {
      try {
        onProgress?.(stage, pct);
      } catch {
        /* ignore */
      }
    };
    notify('Preparing images…', 15);
    await this.waitForAssets(element);
    notify('Loading PDF tools…', 35);
    const html2canvas = (await import('html2canvas-pro')).default;
    const { jsPDF } = await import('jspdf');
    notify('Rendering receipt…', 55);

    const canvas = await html2canvas(element, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
    } as any);
    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    notify('Saving PDF…', 85);

    if (isThermalLayout(opts.layoutStyle)) {
      const pageWidth = 80;
      const margin = 4;
      const contentWidth = pageWidth - margin * 2;
      const pageHeight = Math.max(60, (canvas.height * contentWidth) / canvas.width + margin * 2);
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [pageWidth, pageHeight] });
      pdf.addImage(imgData, 'JPEG', margin, margin, contentWidth, pageHeight - margin * 2);
      pdf.save(opts.fileName);
      return;
    }

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 8;
    const contentWidth = pageWidth - margin * 2;
    const usableHeight = pageHeight - margin * 2;
    const imgHeight = (canvas.height * contentWidth) / canvas.width;

    let pageIndex = 0;
    while (pageIndex * usableHeight < imgHeight) {
      if (pageIndex > 0) pdf.addPage();
      const y = margin - pageIndex * usableHeight;
      pdf.addImage(imgData, 'JPEG', margin, y, contentWidth, imgHeight);
      pageIndex += 1;
      if (pageIndex > 30) break; // safety guard for runaway content
    }
    pdf.save(opts.fileName);
  }
}
