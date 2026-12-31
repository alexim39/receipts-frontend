import { ChangeDetectionStrategy, Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { BuyerService } from '../../core/buyer.service';
import { InvoiceService } from '../../core/invoice.service';
import { NetworkService } from '../../core/network.service';
import { PdfService } from '../../core/pdf.service';
import { ToastService } from '../../core/toast.service';
import { ErrorCopy, describeError, extractApiError } from '../../core/http.utils';
import { formatMoney } from '../../core/money.utils';
import { normalizePhone } from '../../core/phone.utils';
import { copyToClipboard, isWhatsAppBrowser, toWaMeLink, whatsappShareLink } from '../../core/share.utils';
import { appLink } from '../../shared/share-modal/share-messages';
import { randomCustomerRef } from '../../core/signature.utils';
import { BuyerLookup, InvoiceStatus, PublicBusiness, PublicInvoice, PublicInvoicePayload, SignatureSnapshot } from '../../core/models';
import { InvoiceRendererComponent } from '../../shared/invoice-renderer/invoice-renderer';
import { SkeletonComponent } from '../../shared/skeleton/skeleton';
import { ErrorStateComponent } from '../../shared/error-state/error-state';
import { SuccessStateComponent } from '../../shared/success-state/success-state';
import {
  CustomerSignatureDialogComponent,
  CustomerSignatureDialogData,
  CustomerSignatureDialogResult,
} from './customer-signature-dialog';

@Component({
  selector: 'app-public-view',
  standalone: true,
  imports: [RouterLink, DatePipe, InvoiceRendererComponent, SkeletonComponent, ErrorStateComponent, SuccessStateComponent],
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
  private dialog = inject(MatDialog);
  readonly auth = inject(AuthService);
  private buyer = inject(BuyerService);
  readonly network = inject(NetworkService);

  @ViewChild('paper') paper?: ElementRef<HTMLElement>;

  readonly slug = this.route.snapshot.paramMap.get('slug') || '';

  readonly loading = signal(true);
  readonly slowLoad = signal(false);
  /** Buyer-wallet status for a signed-in viewer (My receipts): Save to my receipts / already included. */
  readonly walletLookup = signal<BuyerLookup | null>(null);
  readonly savingToWallet = signal(false);
  readonly goneState = signal<'gone' | 'not_found' | 'error' | null>(null);
  readonly goneMessage = signal('');
  readonly goneError = signal<unknown>(null);
  readonly payload = signal<PublicInvoicePayload | null>(null);
  readonly claiming = signal(false);
  readonly claimedSuccess = signal(false);
  readonly copied = signal(false);
  readonly downloading = signal(false);
  readonly downloadStage = signal('');
  readonly downloadPct = signal(0);
  readonly downloadError = signal<ErrorCopy | null>(null);
  /** Lite view: skips logo, stamp & watermark for slow connections / data saver. */
  readonly lite = signal(false);
  /** Customer signature applied to this session's downloaded/printed copy only (not saved to the receipt). */
  readonly localCustomerSignature = signal<SignatureSnapshot | null>(null);

  /* Online payments (Paystack checkout → return → verify) */
  readonly paying = signal(false);
  readonly verifyingPayment = signal(false);
  readonly paymentError = signal('');
  readonly paymentSuccess = signal<{ amountMinor: number; status: InvoiceStatus; note: string } | null>(null);
  readonly pendingReference = signal('');
  private verifyTried = false;

  readonly waBrowser = isWhatsAppBrowser();
  private slowTimer: ReturnType<typeof setTimeout> | null = null;

  readonly invoice = computed<PublicInvoice | null>(() => this.payload()?.invoice || null);
  readonly business = computed<PublicBusiness | null>(() => this.payload()?.business || null);

  /** Business view for rendering — in lite mode, heavy branding images/watermark are skipped. */
  readonly displayBusiness = computed<PublicBusiness | null>(() => {
    const biz = this.business();
    if (!biz) return null;
    if (!this.lite()) return biz;
    return {
      ...biz,
      logoUrl: null,
      stampOrSignatureUrl: null,
      templateConfig: { ...biz.templateConfig, showWatermark: false },
    };
  });

  readonly goneInfo = computed<unknown>(() => {
    const state = this.goneState();
    if (state === 'gone') {
      return { status: 410, code: 'LINK_UNAVAILABLE', message: this.goneMessage() };
    }
    if (state === 'not_found') {
      return { status: 404, code: 'NOT_FOUND', message: this.goneMessage() || "We couldn't find this invoice. Please check the link and try again." };
    }
    return this.goneError() || { status: 0, code: 'UNKNOWN', message: 'We could not load this receipt.' };
  });

  readonly currencyCode = computed(() => this.invoice()?.currencyCode || 'NGN');
  readonly isPaid = computed(() => this.invoice()?.status === 'PAID');
  readonly canPayOnline = computed(() => !!this.invoice()?.canPayOnline && this.invoice()?.status !== 'PAID');
  readonly bank = computed(() => this.business()?.templateConfig?.bankDetails || { bankName: '', accountName: '', accountNumber: '' });
  readonly hasBank = computed(() => !!(this.bank().accountNumber || this.bank().bankName));
  readonly paymentClaimed = computed(() => !!this.invoice()?.paymentClaimed || this.claimedSuccess());
  readonly docNumber = computed(() => {
    const inv = this.invoice();
    if (!inv) return '';
    return inv.documentType === 'RECEIPT' ? inv.receiptNumber || inv.invoiceNumber : inv.invoiceNumber;
  });

  /** Saved-to-receipt signature wins; otherwise the local download-only signature. */
  readonly customerSignatureView = computed<SignatureSnapshot | null>(() => {
    const saved = this.payload()?.invoice?.customerSignature;
    if (saved && saved.displayName) {
      return {
        displayName: saved.displayName,
        email: saved.email || '',
        phone: saved.phone || '',
        style: saved.style || 'classic',
        signedAt: saved.signedAt || null,
        ref: saved.ref || '',
      };
    }
    return this.localCustomerSignature();
  });

  readonly whatsappBusinessLink = computed(() => {
    const biz = this.business();
    if (!biz) return '';
    const rawPhone = biz.location?.phone || (biz.phones && biz.phones[0]) || '';
    const phone = normalizePhone(rawPhone);
    if (!phone) return '';
    const label = this.invoice()?.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice';
    return toWaMeLink(phone, `Hello ${biz.businessName}, I'm contacting you about ${label} ${this.docNumber()}.`);
  });

  ngOnInit(): void {
    this.meta.updateTag({ name: 'robots', content: 'noindex, nofollow' });
    // Lite view is opt-in only (?lite=1 or the "Switch to lite view" button) so uploaded
    // branding (logo, stamp, watermark) is never hidden by surprise.
    const liteParam = this.route.snapshot.queryParamMap.get('lite');
    if (liteParam === '1') this.lite.set(true);
    // Returning from Paystack checkout: Paystack appends ?trxref=…&reference=… to our callback URL.
    const qp = this.route.snapshot.queryParamMap;
    const ref = qp.get('reference') || qp.get('trxref') || '';
    if (/^roip_[A-Za-z0-9_-]{6,100}$/.test(ref)) this.pendingReference.set(ref);
    this.load();
    // Session restore may finish after the receipt loads — check the buyer wallet once auth is ready.
    void this.auth.whenReady().then(() => {
      if (this.auth.isLoggedIn()) this.refreshWalletLookup();
    });
  }

  /** Ask the API whether this receipt is already in the signed-in viewer's My receipts. */
  private refreshWalletLookup(): void {
    // Staff accounts are work logins (no buyer wallet) — skip the owner-only buyer API.
    if (!this.auth.isLoggedIn() || this.auth.isStaff() || !this.slug) {
      this.walletLookup.set(null);
      return;
    }
    this.buyer.lookup(this.slug).subscribe({
      next: (lookup) => this.walletLookup.set(lookup),
      error: () => this.walletLookup.set(null),
    });
  }

  /** Explicitly save this receipt to the signed-in viewer's My receipts (covers mismatched contact details). */
  saveToReceipts(): void {
    if (this.savingToWallet()) return;
    this.savingToWallet.set(true);
    this.buyer.save(this.slug).subscribe({
      next: (res) => {
        this.savingToWallet.set(false);
        if (res.own) {
          this.walletLookup.set({ exists: true, ownInvoice: true, autoMatched: false, savedManually: false, inWallet: false, id: null });
          this.toast.info('This is your own invoice — manage it from your dashboard.');
          return;
        }
        this.walletLookup.set({
          exists: true,
          ownInvoice: false,
          autoMatched: res.autoIncluded,
          savedManually: true,
          inWallet: true,
          id: res.invoiceId,
        });
        this.toast.success(
          res.autoIncluded ? 'This receipt is in My receipts ✓' : 'Saved to My receipts ✓ Find it under My receipts any time.'
        );
      },
      error: (err) => {
        this.savingToWallet.set(false);
        const info = extractApiError(err);
        this.toast.error(info.message);
      },
    });
  }

  toggleLite(): void {
    this.lite.set(!this.lite());
  }

  load(): void {
    this.loading.set(true);
    this.slowLoad.set(false);
    this.goneState.set(null);
    this.goneError.set(null);
    if (this.slowTimer) clearTimeout(this.slowTimer);
    this.slowTimer = setTimeout(() => {
      if (this.loading()) this.slowLoad.set(true);
    }, 6000);
    this.invoiceService.getPublic(this.slug).subscribe({
      next: (payload) => {
        if (this.slowTimer) clearTimeout(this.slowTimer);
        this.payload.set(payload);
        this.loading.set(false);
        const inv = payload.invoice;
        const label = inv.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice';
        this.title.setTitle(`${label} ${inv.invoiceNumber} — ${payload.business.businessName || 'Receipts.online'}`);
        this.refreshWalletLookup();
        this.maybeVerifyPendingPayment();
      },
      error: (err) => {
        if (this.slowTimer) clearTimeout(this.slowTimer);
        this.loading.set(false);
        const info = extractApiError(err);
        if (info.code === 'LINK_UNAVAILABLE') this.goneState.set('gone');
        else if (info.status === 404) this.goneState.set('not_found');
        else this.goneState.set('error');
        this.goneMessage.set(info.message);
        this.goneError.set(err);
      },
    });
  }

  money(minor: number): string {
    return formatMoney(minor, this.currencyCode());
  }

  /* ------------------- Online payments (Paystack) ------------------- */

  private maybeVerifyPendingPayment(): void {
    const ref = this.pendingReference();
    if (!ref || this.verifyTried) return;
    this.verifyTried = true;
    this.verifyOnlinePayment(ref);
  }

  /** Confirm a checkout reference with the server (which re-verifies it with Paystack and updates the receipt). */
  verifyOnlinePayment(reference: string): void {
    if (this.verifyingPayment()) return;
    this.paymentError.set('');
    this.verifyingPayment.set(true);
    this.invoiceService.verifyOnlinePayment(this.slug, reference).subscribe({
      next: (res) => {
        this.verifyingPayment.set(false);
        this.loading.set(false);
        this.goneState.set(null);
        this.payload.set({ invoice: res.invoice, business: res.business });
        this.refreshWalletLookup();
        const inv = res.invoice;
        const label = inv.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice';
        this.title.setTitle(`${label} ${inv.invoiceNumber} — ${res.business.businessName || 'Receipts.online'}`);
        const credited = res.payment.creditedMinor ?? res.payment.amountMinor;
        let note = '';
        if (res.payment.alreadyPaid && !res.payment.alreadyProcessed) {
          note = 'This invoice was already fully paid — if you were charged again, please contact the business for a refund.';
        } else if (res.payment.alreadyProcessed) {
          note = 'This payment was already confirmed — your receipt is up to date.';
        }
        this.paymentSuccess.set({
          amountMinor: res.payment.alreadyProcessed ? 0 : credited,
          status: inv.status,
          note,
        });
        this.pendingReference.set('');
        this.clearPaymentQueryParams();
        try {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch {
          /* ignore */
        }
      },
      error: (err) => {
        this.verifyingPayment.set(false);
        this.loading.set(false);
        const info = extractApiError(err);
        this.paymentError.set(info.message || 'We could not confirm this payment yet. Please try again.');
        if (info.code === 'LINK_UNAVAILABLE' || info.status === 404) {
          this.goneState.set(info.code === 'LINK_UNAVAILABLE' ? 'gone' : 'not_found');
          this.goneMessage.set(info.message);
          this.payload.set(null);
        }
      },
    });
  }

  retryVerify(): void {
    const ref = this.pendingReference();
    if (ref) this.verifyOnlinePayment(ref);
  }

  /** Start a Paystack checkout for the outstanding balance; the browser is redirected to Paystack. */
  payOnline(): void {
    const inv = this.invoice();
    if (!inv || this.paying()) return;
    this.paymentError.set('');
    this.paying.set(true);
    this.invoiceService.startOnlinePayment(this.slug).subscribe({
      next: ({ authorizationUrl }) => {
        window.location.href = authorizationUrl;
      },
      error: (err) => {
        this.paying.set(false);
        const info = extractApiError(err);
        this.paymentError.set(info.message || 'We could not start the online payment. Please try again.');
        if (info.code === 'INVOICE_ALREADY_PAID' || info.code === 'ONLINE_PAYMENT_UNAVAILABLE') {
          this.load();
        }
      },
    });
  }

  private clearPaymentQueryParams(): void {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('reference');
      url.searchParams.delete('trxref');
      window.history.replaceState({}, '', url.pathname + url.search);
    } catch {
      /* ignore */
    }
  }

  /** Let the customer forward the receipt: native share sheet where available, else WhatsApp share. */
  async shareReceipt(): Promise<void> {
    const p = this.payload();
    if (!p) return;
    const inv = p.invoice;
    const bizName = p.business?.businessName || this.business()?.businessName || 'Receipts.online';
    const label = inv.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice';
    const number = this.docNumber();
    const total = this.money(inv.grandTotalMinor);
    const statusLine =
      inv.status === 'PAID' ? 'Paid ✓' : inv.status === 'PARTIAL' ? `Balance due ${this.money(inv.balanceDueMinor)}` : 'Unpaid';
    const text = `${label} ${number} from ${bizName} — ${total} · ${statusLine}`;
    const url = appLink(this.slug);
    const nav = navigator as any;
    if (typeof nav?.share === 'function') {
      try {
        await nav.share({ title: `${label} ${number} — ${bizName}`, text, url });
        return;
      } catch (err: any) {
        // User dismissed the share sheet → stop. Any other failure → fall back to WhatsApp.
        if (err && err.name === 'AbortError') return;
      }
    }
    window.open(whatsappShareLink(`${text}\n\n${url}`), '_blank', 'noopener');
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
    this.downloadError.set(null);
    this.downloading.set(true);
    this.downloadStage.set('Preparing your PDF…');
    this.downloadPct.set(8);
    const fileName = this.pdf.fileName(this.docNumber(), inv.customer?.name || 'Customer');

    // 1) Server-rendered PDF (headless Chromium): selectable text, reliable on any device.
    //    A download-only customer signature (never saved to the receipt) is sent along with the request.
    try {
      const localSig = !inv.customerSignature ? this.localCustomerSignature() : null;
      const blob = await firstValueFrom(
        this.invoiceService.downloadPublicInvoicePdf(
          this.slug,
          localSig
            ? { displayName: localSig.displayName, email: localSig.email || '', phone: localSig.phone || '', style: localSig.style || 'classic' }
            : undefined
        )
      );
      this.downloadPct.set(100);
      this.pdf.saveBlob(blob, fileName);
      this.toast.success('PDF downloaded ✓ Check your Downloads folder.');
      this.downloading.set(false);
      this.downloadStage.set('');
      return;
    } catch {
      /* server renderer unavailable or failed → fall back to on-device generation below */
    }

    // 2) On-device fallback (html2canvas-pro + jsPDF).
    this.downloadStage.set('Preparing PDF…');
    this.downloadPct.set(5);
    try {
      const el = this.paper?.nativeElement;
      if (!el) throw new Error('missing');
      const layoutStyle = this.business()?.templateConfig?.layoutStyle || 'classic-booklet';
      await this.pdf.download(
        el,
        { layoutStyle, fileName },
        (stage, pct) => {
          this.downloadStage.set(stage);
          this.downloadPct.set(Math.min(100, pct));
        }
      );
      this.downloadPct.set(100);
      this.toast.success('PDF downloaded ✓ Check your Downloads folder.');
    } catch {
      this.downloadError.set({
        title: 'We could not create the PDF on this device',
        what: 'The receipt image could not be captured — usually a low-memory browser tab or a blocked file download.',
        fault: "It's a limitation of this phone/browser, not your receipt.",
        fix: 'Tap “Print → Save as PDF” or open this page in your phone browser (Chrome/Safari), then download again.',
        canRetry: true,
        code: 'PDF_FAILED',
        status: 0,
      });
    } finally {
      this.downloading.set(false);
      this.downloadStage.set('');
    }
  }

  print(): void {
    window.print();
  }

  /* ------------------- Optional customer signature ------------------- */
  openSignatureDialog(): void {
    const inv = this.invoice();
    if (!inv) return;
    const existing = this.customerSignatureView();
    const data: CustomerSignatureDialogData = {
      name: existing?.displayName || inv.customer?.name || '',
      email: existing?.email || '',
      phone: existing?.phone || '',
      style: existing?.style || 'classic',
      existing: !!existing,
    };
    const ref = this.dialog.open(CustomerSignatureDialogComponent, {
      data,
      width: '500px',
      maxWidth: '94vw',
      autoFocus: false,
    });
    ref.afterClosed().subscribe((result: CustomerSignatureDialogResult | undefined) => {
      if (result) this.applyCustomerSignature(result);
    });
  }

  private applyCustomerSignature(result: CustomerSignatureDialogResult): void {
    const signedAt = new Date().toISOString();
    const localSnapshot: SignatureSnapshot = {
      displayName: result.displayName,
      email: result.email,
      phone: result.phone,
      style: result.style,
      signedAt,
      ref: randomCustomerRef(),
    };

    if (result.saveToReceipt) {
      this.invoiceService
        .saveCustomerSignature(this.slug, {
          displayName: result.displayName,
          email: result.email,
          phone: result.phone,
          style: result.style,
        })
        .subscribe({
          next: ({ customerSignature }) => {
            this.localCustomerSignature.set(null);
            this.payload.update((p) => (p ? { ...p, invoice: { ...p.invoice, customerSignature } } : p));
            this.toast.success('Signature saved to this receipt ✓');
          },
          error: (err) => {
            this.localCustomerSignature.set(localSnapshot);
            this.toast.error(
              `${extractApiError(err).message} — your signature was added to this downloaded/printed copy only.`
            );
          },
        });
      return;
    }

    // Default: downloaded/printed copy only (not stored on the receipt)
    this.localCustomerSignature.set(localSnapshot);
    this.toast.success('Signature added — it will appear on your downloaded PDF and printout');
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
          const copy = describeError(err);
          this.toast.error(copy.fix);
        }
      },
    });
  }
}
