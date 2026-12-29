import { ChangeDetectionStrategy, Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { InvoiceService } from '../../core/invoice.service';
import { PdfService } from '../../core/pdf.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError } from '../../core/http.utils';
import { formatMoney } from '../../core/money.utils';
import { normalizePhone } from '../../core/phone.utils';
import { copyToClipboard, isWhatsAppBrowser, toWaMeLink } from '../../core/share.utils';
import { PublicBusiness, PublicInvoice, PublicInvoicePayload } from '../../core/models';
import { InvoiceRendererComponent } from '../../shared/invoice-renderer/invoice-renderer';

@Component({
  selector: 'app-public-view',
  standalone: true,
  imports: [RouterLink, InvoiceRendererComponent],
  templateUrl: './public-view.html',
  styleUrl: './public-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicViewPage implements OnInit {
  private route = inject(ActivatedRoute);
  private invoiceService = inject(InvoiceService);
  private pdf = inject(PdfService);
  private toast = inject(ToastService);
  private title = inject(Title);
  private meta = inject(Meta);

  @ViewChild('paper') paper?: ElementRef<HTMLElement>;

  readonly slug = this.route.snapshot.paramMap.get('slug') || '';

  readonly loading = signal(true);
  readonly goneState = signal<'gone' | 'not_found' | 'error' | null>(null);
  readonly goneMessage = signal('');
  readonly payload = signal<PublicInvoicePayload | null>(null);
  readonly claiming = signal(false);
  readonly claimedSuccess = signal(false);
  readonly copied = signal(false);
  readonly downloading = signal(false);
  readonly downloadError = signal('');

  readonly waBrowser = isWhatsAppBrowser();

  readonly invoice = computed<PublicInvoice | null>(() => this.payload()?.invoice || null);
  readonly business = computed<PublicBusiness | null>(() => this.payload()?.business || null);
  readonly currencyCode = computed(() => this.invoice()?.currencyCode || 'NGN');
  readonly isPaid = computed(() => this.invoice()?.status === 'PAID');
  readonly bank = computed(() => this.business()?.templateConfig?.bankDetails || { bankName: '', accountName: '', accountNumber: '' });
  readonly hasBank = computed(() => !!(this.bank().accountNumber || this.bank().bankName));
  readonly paymentClaimed = computed(() => !!this.invoice()?.paymentClaimed || this.claimedSuccess());
  readonly docNumber = computed(() => {
    const inv = this.invoice();
    if (!inv) return '';
    return inv.documentType === 'RECEIPT' ? inv.receiptNumber || inv.invoiceNumber : inv.invoiceNumber;
  });

  readonly whatsappBusinessLink = computed(() => {
    const biz = this.business();
    if (!biz || !biz.phones?.length) return '';
    const phone = normalizePhone(biz.phones[0]);
    if (!phone) return '';
    const label = this.invoice()?.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice';
    return toWaMeLink(phone, `Hello ${biz.businessName}, I'm contacting you about ${label} ${this.docNumber()}.`);
  });

  ngOnInit(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.goneState.set(null);
    this.invoiceService.getPublic(this.slug).subscribe({
      next: (payload) => {
        this.payload.set(payload);
        this.loading.set(false);
        const inv = payload.invoice;
        const label = inv.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice';
        this.title.setTitle(`${label} ${inv.invoiceNumber} — ${payload.business.businessName || 'Receipts.online'}`);
      },
      error: (err) => {
        this.loading.set(false);
        const info = extractApiError(err);
        if (info.code === 'LINK_UNAVAILABLE') this.goneState.set('gone');
        else if (info.status === 404) this.goneState.set('not_found');
        else this.goneState.set('error');
        this.goneMessage.set(info.message);
      },
    });
  }

  money(minor: number): string {
    return formatMoney(minor, this.currencyCode());
  }

  async copyAccount(): Promise<void> {
    const acct = this.bank().accountNumber;
    if (!acct) return;
    const ok = await copyToClipboard(acct);
    if (ok) {
      this.copied.set(true);
      this.toast.success('Account number copied — paste it in your bank app ✓');
      setTimeout(() => this.copied.set(false), 4000);
    } else {
      this.toast.error('Could not copy automatically. Press and hold the account number to copy it.');
    }
  }

  async downloadPdf(): Promise<void> {
    const inv = this.invoice();
    if (!inv || this.downloading()) return;
    this.downloadError.set('');
    this.downloading.set(true);
    try {
      const el = this.paper?.nativeElement;
      if (!el) throw new Error('missing');
      const layoutStyle = this.business()?.templateConfig?.layoutStyle || 'classic-booklet';
      await this.pdf.download(el, { layoutStyle, fileName: this.pdf.fileName(this.docNumber(), inv.customer?.name || 'Customer') });
    } catch {
      this.downloadError.set('We could not create the PDF on this device. Try “Print” and choose “Save as PDF”, or open this page in your phone browser.');
    } finally {
      this.downloading.set(false);
    }
  }

  print(): void {
    window.print();
  }

  claimPayment(): void {
    if (this.claiming() || this.paymentClaimed()) return;
    this.claiming.set(true);
    this.invoiceService.claimPayment(this.slug).subscribe({
      next: () => {
        this.claiming.set(false);
        this.claimedSuccess.set(true);
        const current = this.payload();
        if (current) {
          this.payload.set({ ...current, invoice: { ...current.invoice, paymentClaimed: true } });
        }
        this.toast.success('Thank you! We let the business know — they will confirm shortly.');
      },
      error: (err) => {
        this.claiming.set(false);
        const info = extractApiError(err);
        if (info.code === 'INVOICE_ALREADY_PAID') {
          this.toast.info('This has already been marked as paid. Thank you!');
          this.load();
        } else if (info.code === 'LINK_UNAVAILABLE' || info.status === 404) {
          this.goneState.set(info.code === 'LINK_UNAVAILABLE' ? 'gone' : 'not_found');
          this.goneMessage.set(info.message);
        } else {
          this.toast.error(info.message);
        }
      },
    });
  }
}
