import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { AuthService } from '../../core/auth.service';
import { InvoiceListQuery, InvoiceService } from '../../core/invoice.service';
import { NetworkService } from '../../core/network.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError } from '../../core/http.utils';
import { formatDateReadable } from '../../core/date.utils';
import { formatMoney } from '../../core/money.utils';
import { Invoice, InvoiceListItem } from '../../core/models';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge';
import { SkeletonComponent } from '../../shared/skeleton/skeleton';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state';
import { ErrorStateComponent } from '../../shared/error-state/error-state';
import { ShareModalComponent } from '../../shared/share-modal/share-modal';
import {
  RecordPaymentData,
  RecordPaymentResult,
  RecordPaymentSheetComponent,
} from '../../shared/record-payment-sheet/record-payment-sheet';
import { InvoicePreviewDialogComponent, InvoicePreviewResult } from '../dashboard/invoice-preview-dialog';

type StatusFilter = 'ALL' | 'PAID' | 'PARTIAL' | 'UNPAID';

/**
 * Receptionist workspace: issue receipts/invoices for the assigned location(s), record
 * payments, share/print, and browse receipts issued at their branch. No billing/settings.
 */
@Component({
  selector: 'app-staff-home',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    StatusBadgeComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  templateUrl: './staff-home.html',
  styleUrl: './staff-home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StaffHomePage implements OnInit {
  readonly auth = inject(AuthService);
  readonly network = inject(NetworkService);
  private invoiceService = inject(InvoiceService);
  private router = inject(Router);
  private dialog = inject(MatDialog);
  private bottomSheet = inject(MatBottomSheet);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  readonly filters: { key: StatusFilter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'UNPAID', label: 'Not paid yet' },
    { key: 'PARTIAL', label: 'Partly paid' },
    { key: 'PAID', label: 'Paid ✓' },
  ];

  readonly locations = computed(() => this.auth.business()?.locations || []);
  readonly locationId = signal('');
  readonly currentLocation = computed(() => this.locations().find((l) => l.id === this.locationId()) || null);
  readonly firstName = computed(() => (this.auth.user()?.fullName || 'there').split(/\s+/)[0]);
  readonly businessName = computed(() => this.auth.business()?.businessName || this.auth.user()?.staff?.businessName || '');

  readonly items = signal<InvoiceListItem[]>([]);
  readonly filter = signal<StatusFilter>('ALL');
  readonly mineOnly = signal(false);
  readonly search = signal('');
  readonly loading = signal(true);
  readonly listLoading = signal(false);
  readonly listError = signal<unknown>(null);
  readonly page = signal(1);
  readonly total = signal(0);
  readonly hasMore = signal(false);
  readonly nextCursor = signal<string | null>(null);
  readonly pageSize = 20;

  readonly currencyCode = computed(() => this.items()[0]?.currencyCode || this.auth.business()?.currencyCode || 'NGN');
  readonly hasActiveFilters = computed(
    () => this.filter() !== 'ALL' || this.mineOnly() || this.search().trim().length > 0
  );

  private listRequestId = 0;
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    if (this.auth.business()) {
      this.initLocation();
    } else {
      this.auth.loadBusiness().subscribe({
        next: () => this.initLocation(),
        error: () => {
          this.loading.set(false);
          this.initLocation();
        },
      });
    }
    this.destroyRef.onDestroy(() => {
      if (this.searchTimer) clearTimeout(this.searchTimer);
    });
  }

  private initLocation(): void {
    const locs = this.locations();
    if (!this.locationId() || !locs.some((l) => l.id === this.locationId())) {
      this.locationId.set(locs[0]?.id || '');
    }
    this.loadList();
  }

  onLocationChange(value: string): void {
    if (this.locationId() === value) return;
    this.locationId.set(value);
    this.page.set(1);
    this.loadList();
  }

  loadList(reset = true): void {
    if (!reset && (this.listLoading() || !this.hasMore())) return;
    const requestId = ++this.listRequestId;
    this.listLoading.set(true);
    if (reset) {
      this.loading.set(true);
      this.listError.set(null);
      this.nextCursor.set(null);
    }
    const query: InvoiceListQuery = { limit: this.pageSize, sort: 'newest' };
    if (reset) query.page = 1;
    else if (this.nextCursor()) query.cursor = this.nextCursor() as string;
    else query.page = this.page() + 1;
    if (this.locationId()) query.locationId = this.locationId();
    if (this.filter() !== 'ALL') query.status = this.filter();
    if (this.mineOnly()) query.issuedBy = 'me';
    if (this.search().trim()) query.q = this.search().trim();

    this.invoiceService.list(query).subscribe({
      next: (res) => {
        if (requestId !== this.listRequestId) return;
        this.listLoading.set(false);
        this.loading.set(false);
        this.items.set(reset ? res.items : [...this.items(), ...res.items]);
        this.total.set(res.total);
        this.page.set(res.page);
        this.nextCursor.set(res.nextCursor ?? null);
        this.hasMore.set(res.hasMore ?? (res.items.length > 0 && this.items().length < res.total));
      },
      error: (err) => {
        if (requestId !== this.listRequestId) return;
        this.listLoading.set(false);
        this.loading.set(false);
        this.listError.set(err);
      },
    });
  }

  loadMore(): void {
    this.loadList(false);
  }

  retry(): void {
    this.loading.set(true);
    this.loadList();
  }

  setFilter(filter: StatusFilter): void {
    if (this.filter() === filter) return;
    this.filter.set(filter);
    this.page.set(1);
    this.loadList();
  }

  toggleMine(): void {
    this.mineOnly.set(!this.mineOnly());
    this.page.set(1);
    this.loadList();
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.page.set(1);
      this.loadList();
    }, 350);
  }

  clearFilters(): void {
    this.search.set('');
    this.filter.set('ALL');
    this.mineOnly.set(false);
    this.page.set(1);
    this.loadList();
  }

  goNew(type: 'RECEIPT' | 'INVOICE'): void {
    this.router.navigate(['/invoices/new'], {
      queryParams: { type, ...(this.locationId() ? { locationId: this.locationId() } : {}) },
    });
  }

  money(minor: number): string {
    return formatMoney(minor, this.currencyCode());
  }

  readableDate(value: string | null | undefined): string {
    return formatDateReadable(value);
  }

  private withInvoice(item: InvoiceListItem, cb: (invoice: Invoice) => void): void {
    this.invoiceService.get(item.id).subscribe({
      next: ({ invoice }) => cb(invoice),
      error: (err) => this.toast.error(extractApiError(err).message),
    });
  }

  openPreview(item: InvoiceListItem): void {
    this.withInvoice(item, (invoice) => {
      const ref = this.dialog.open(InvoicePreviewDialogComponent, {
        data: { invoice, restricted: true },
        width: '800px',
        maxWidth: '96vw',
        maxHeight: '92vh',
        autoFocus: false,
      });
      ref.afterClosed().subscribe((result: InvoicePreviewResult | undefined) => {
        if (result?.changed) this.loadList();
      });
    });
  }

  share(item: InvoiceListItem): void {
    this.withInvoice(item, (invoice) => {
      const ref = this.dialog.open(ShareModalComponent, {
        data: { invoice, mode: 'share' },
        width: '480px',
        maxWidth: '94vw',
        maxHeight: '92vh',
        autoFocus: false,
      });
      ref.afterClosed().subscribe(() => this.loadList());
    });
  }

  recordPayment(item: InvoiceListItem): void {
    const data: RecordPaymentData = {
      invoiceId: item.id,
      invoiceNumber: item.receiptNumber || item.invoiceNumber,
      customerName: item.customerName || 'Customer',
      balanceDueMinor: item.balanceDueMinor,
      grandTotalMinor: item.grandTotalMinor,
      amountPaidMinor: item.amountPaidMinor,
      currencyCode: item.currencyCode,
      paymentClaimed: item.paymentClaimed,
    };
    const ref = this.bottomSheet.open(RecordPaymentSheetComponent, { data, panelClass: 'ro-sheet-panel' });
    ref.afterDismissed().subscribe((result) => {
      const outcome = result as RecordPaymentResult | undefined;
      if (!outcome) return;
      this.loadList();
      const canShare = outcome.nextSteps
        ? outcome.nextSteps.next_action === 'share_receipt' && !!outcome.nextSteps.public_link
        : outcome.full;
      if (canShare && outcome.invoice) {
        const shareRef = this.dialog.open(ShareModalComponent, {
          data: { invoice: outcome.invoice, mode: 'share' },
          width: '480px',
          maxWidth: '94vw',
          maxHeight: '92vh',
          autoFocus: false,
        });
        shareRef.afterClosed().subscribe(() => this.loadList());
      }
    });
  }
}
