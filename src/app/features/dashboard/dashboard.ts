import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../../core/auth.service';
import { PlanService } from '../../core/plan.service';
import { InvoiceService, InvoiceListQuery } from '../../core/invoice.service';
import { TeamService } from '../../core/team.service';
import { NetworkService } from '../../core/network.service';
import { ToastService } from '../../core/toast.service';
import { DraftService } from '../../core/draft.service';
import { extractApiError } from '../../core/http.utils';
import { formatDateReadable, formatDateTime, monthLabel, trialDaysText } from '../../core/date.utils';
import { formatMoney } from '../../core/money.utils';
import { BusinessLocation, Invoice, InvoiceListItem, ListMeta, Stats, TeamStaffMember } from '../../core/models';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state';
import { SkeletonComponent } from '../../shared/skeleton/skeleton';
import { ErrorStateComponent } from '../../shared/error-state/error-state';
import { SearchEmptyComponent } from '../../shared/search-empty/search-empty';
import { ShareModalComponent } from '../../shared/share-modal/share-modal';
import { RecordPaymentData, RecordPaymentResult, RecordPaymentSheetComponent } from '../../shared/record-payment-sheet/record-payment-sheet';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog';
import { InvoiceAction, InvoiceActionsSheetComponent } from './invoice-actions-sheet';
import { InvoicePreviewDialogComponent, InvoicePreviewResult } from './invoice-preview-dialog';
import { InvoiceThumbnailComponent } from './invoice-thumbnail';
import { UiIconComponent } from '../../shared/ui-icon/ui-icon';

type StatusFilter = 'ALL' | 'PAID' | 'UNPAID' | 'PARTIAL';
type DashboardView = 'list' | 'grid';
const VIEW_STORAGE_KEY = 'ro_dashboard_view';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, StatusBadgeComponent, EmptyStateComponent, SkeletonComponent, ErrorStateComponent, SearchEmptyComponent, InvoiceThumbnailComponent, UiIconComponent],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage implements OnInit {
  readonly auth = inject(AuthService);
  readonly network = inject(NetworkService);
  private plan = inject(PlanService);
  private invoiceService = inject(InvoiceService);
  private teamService = inject(TeamService);
  private bottomSheet = inject(MatBottomSheet);
  private dialog = inject(MatDialog);
  private router = inject(Router);
  private toast = inject(ToastService);
  private drafts = inject(DraftService);
  private destroyRef = inject(DestroyRef);

  readonly filters: { key: StatusFilter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'PAID', label: 'Paid ✓' },
    { key: 'PARTIAL', label: 'Partly paid' },
    { key: 'UNPAID', label: 'Not paid yet' },
  ];

  readonly stats = signal<Stats | null>(null);
  readonly items = signal<InvoiceListItem[]>([]);
  readonly loading = signal(true);
  readonly listLoading = signal(false);
  readonly statsError = signal<unknown>(null);
  readonly listError = signal<unknown>(null);
  readonly suggestions = signal<string[]>([]);
  readonly filter = signal<StatusFilter>('ALL');
  readonly search = signal('');
  readonly sort = signal<'newest' | 'due'>('newest');
  /** Team & locations filters (populated for owners; empty until loaded / when none exist). */
  readonly teamLocations = signal<BusinessLocation[]>([]);
  readonly teamStaff = signal<TeamStaffMember[]>([]);
  readonly filterLocation = signal('');
  readonly filterIssuer = signal('');
  readonly hasLocationFilters = computed(() => !!this.filterLocation() || !!this.filterIssuer());
  readonly page = signal(1);
  readonly total = signal(0);
  readonly totalPages = signal(1);
  /** Invoices are always fetched in small pages/chunks — never the whole history at once. */
  readonly pageSize = 20;
  readonly hasMore = signal(false);
  readonly nextCursor = signal<string | null>(null);
  readonly listMeta = signal<ListMeta | null>(null);
  private listRequestId = 0;
  readonly checklistHidden = signal(this.readChecklistHidden());
  /** List or paper-thumbnail grid display — saved per device. */
  readonly view = signal<DashboardView>(this.readStoredView());

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly user = this.auth.user;
  readonly business = this.auth.business;
  readonly isPro = this.auth.isPro;
  readonly planLabel = this.auth.planName;
  readonly trialBusy = signal(false);
  readonly csvBusy = signal(false);
  readonly canExportCsv = computed(() => !!this.auth.entitlements()?.features?.csvExport);
  readonly currencyCode = computed(() => this.stats()?.currencyCode || this.business()?.currencyCode || 'NGN');
  readonly monthName = computed(() => monthLabel(this.stats()?.month) || 'This month');
  readonly firstName = computed(() => (this.user()?.fullName || 'there').split(/\s+/)[0]);
  readonly quotaPercent = computed(() => {
    const q = this.stats()?.quota;
    if (!q || !q.limit) return 0;
    return Math.min(100, Math.round((q.used / q.limit) * 100));
  });

  readonly planRenewsLabel = computed(() => {
    const value = this.user()?.planRenewsAt;
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch {
      return d.toDateString();
    }
  });

  readonly checklist = computed(() => {
    const b = this.business();
    const s = this.stats();
    const u = this.user();
    return [
      {
        key: 'profile',
        label: 'Finish your business profile (name, address, bank details)',
        done: !!(u?.onboardingCompleted && b && b.businessName && b.address),
        link: '/settings/mirror',
        action: 'Open setup',
      },
      {
        key: 'logo',
        label: 'Add your logo & stamp (Starter and above)',
        done: !!(b && b.logoUrl),
        link: '/settings/mirror',
        action: 'Add logo',
      },
      {
        key: 'first',
        label: 'Create your first invoice',
        done: !!(s && s.totalIssued > 0),
        link: '/invoices/new',
        action: 'New invoice',
      },
    ];
  });

  readonly showChecklist = computed(() => !this.checklistHidden() && this.checklist().some((c) => !c.done));

  private readChecklistHidden(): boolean {
    try {
      return localStorage.getItem('ro_checklist_hidden') === '1';
    } catch {
      return false;
    }
  }

  private readStoredView(): DashboardView {
    try {
      return localStorage.getItem(VIEW_STORAGE_KEY) === 'grid' ? 'grid' : 'list';
    } catch {
      return 'list';
    }
  }

  setView(next: DashboardView): void {
    const value: DashboardView = next === 'grid' ? 'grid' : 'list';
    this.view.set(value);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, value);
    } catch {
      /* storage unavailable: view still applies for this session */
    }
  }

  ngOnInit(): void {
    if (!this.auth.business()) this.auth.loadBusiness().subscribe({ error: () => {} });
    this.loadAll();
    this.loadTeamFilters();
    const onStorage = (event: StorageEvent) => {
      if (event.key === VIEW_STORAGE_KEY) this.view.set(this.readStoredView());
    };
    if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
    this.destroyRef.onDestroy(() => {
      if (this.searchTimer) clearTimeout(this.searchTimer);
      if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
    });
  }

  /** Best-effort: owners who use Team & locations get location/staff filters on the invoice list. */
  private loadTeamFilters(): void {
    this.teamService.getTeam().subscribe({
      next: ({ team }) => {
        this.teamLocations.set(team.locations || []);
        this.teamStaff.set((team.staff || []).filter((s) => s.status === 'active'));
      },
      error: () => {},
    });
  }

  loadAll(): void {
    this.loadStats();
    this.loadList();
  }

  loadStats(): void {
    this.statsError.set(null);
    this.invoiceService.stats().subscribe({
      next: (stats) => this.stats.set(stats),
      error: (err) => {
        this.statsError.set(err);
        this.loading.set(false);
      },
    });
  }

  /**
   * Load invoices in chunks. `reset = true` fetches the first page (replaces the list);
   * `reset = false` appends the next page ("Load more").
   */
  loadList(reset = true): void {
    if (!reset && (this.listLoading() || !this.hasMore())) return;
    const pageToLoad = reset ? 1 : this.page() + 1;
    const useCursor = this.sort() !== 'due';
    const requestId = ++this.listRequestId;
    this.listLoading.set(true);
    if (reset) {
      this.listError.set(null);
      this.suggestions.set([]);
      this.listMeta.set(null);
      this.nextCursor.set(null);
    }
    const query: InvoiceListQuery = { limit: this.pageSize, sort: this.sort() };
    if (reset) {
      query.page = 1;
    } else if (useCursor && this.nextCursor()) {
      // Cursor pagination: stable even when new invoices are created while browsing.
      query.cursor = this.nextCursor() as string;
    } else {
      query.page = pageToLoad;
    }
    if (this.filter() !== 'ALL') query.status = this.filter();
    if (this.search().trim()) query.q = this.search().trim();
    if (this.filterLocation()) query.locationId = this.filterLocation();
    if (this.filterIssuer()) query.issuedBy = this.filterIssuer();
    this.invoiceService.list(query).subscribe({
      next: (res) => {
        if (requestId !== this.listRequestId) return; // a newer request superseded this one
        this.listLoading.set(false);
        this.loading.set(false);
        const merged = reset ? res.items : [...this.items(), ...res.items];
        this.items.set(merged);
        this.total.set(res.total);
        this.totalPages.set(res.totalPages);
        this.page.set(res.page);
        this.nextCursor.set(res.nextCursor ?? null);
        this.listMeta.set(res.meta ?? null);
        this.hasMore.set(
          res.hasMore !== undefined ? !!res.hasMore : res.items.length > 0 && merged.length < res.total
        );
        if (reset && res.items.length === 0 && query.q) {
          // The list response already carries typo-tolerant suggestions in meta.search for 0-result searches.
          const metaSuggestions = res.meta?.search?.suggestions;
          if (metaSuggestions) {
            this.suggestions.set(metaSuggestions);
          } else {
            // Older backend fallback — ask for typo-tolerant suggestions ("Did you mean …?").
            this.invoiceService.suggestions(query.q).subscribe({
              next: ({ suggestions }) => this.suggestions.set(suggestions || []),
              error: () => this.suggestions.set([]),
            });
          }
        }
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

  pickSuggestion(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadList();
  }

  clearSearch(): void {
    this.search.set('');
    this.page.set(1);
    this.loadList();
  }

  retry(): void {
    this.loading.set(true);
    this.loadAll();
  }

  setFilter(filter: StatusFilter): void {
    if (this.filter() === filter) return;
    this.filter.set(filter);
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

  onSortChange(value: 'newest' | 'due'): void {
    this.sort.set(value);
    this.page.set(1);
    this.loadList();
  }

  onLocationFilterChange(value: string): void {
    if (this.filterLocation() === value) return;
    this.filterLocation.set(value);
    this.page.set(1);
    this.loadList();
  }

  onIssuerFilterChange(value: string): void {
    if (this.filterIssuer() === value) return;
    this.filterIssuer.set(value);
    this.page.set(1);
    this.loadList();
  }

  clearFilters(): void {
    this.search.set('');
    this.filter.set('ALL');
    this.sort.set('newest');
    this.filterLocation.set('');
    this.filterIssuer.set('');
    this.page.set(1);
    this.loadList();
  }

  dismissChecklist(): void {
    this.checklistHidden.set(true);
    try {
      localStorage.setItem('ro_checklist_hidden', '1');
    } catch {
      /* ignore */
    }
  }

  countFor(filter: StatusFilter): number {
    const s = this.stats();
    if (!s) return 0;
    if (filter === 'ALL') return s.counts.all;
    if (filter === 'PAID') return s.counts.paid;
    if (filter === 'PARTIAL') return s.counts.partial;
    return s.counts.unpaid;
  }

  money(minor: number): string {
    return formatMoney(minor, this.currencyCode());
  }

  readableDate(value: string | null | undefined): string {
    return formatDateReadable(value);
  }

  trialDaysText(daysLeft: number): string {
    return trialDaysText(daysLeft);
  }

  goNew(): void {
    this.router.navigate(['/invoices/new']);
  }

  exportCsv(): void {
    if (this.csvBusy()) return;
    this.csvBusy.set(true);
    this.invoiceService.exportCsv().subscribe({
      next: (blob) => {
        this.csvBusy.set(false);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `receipts-online-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        this.toast.success('CSV exported ✓');
      },
      error: (err) => {
        this.csvBusy.set(false);
        this.toast.error(extractApiError(err).message);
      },
    });
  }

  startTrial(): void {
    if (this.trialBusy()) return;
    this.trialBusy.set(true);
    this.plan.startTrial().subscribe({
      next: ({ started }) => {
        this.trialBusy.set(false);
        if (started) {
          this.toast.success('Your 14-day Pro trial has started 🎉');
          this.loadAll();
        } else {
          this.toast.info('Your free trial has already been used on this account.');
        }
      },
      error: (err) => {
        this.trialBusy.set(false);
        this.toast.error(extractApiError(err).message);
      },
    });
  }

  createSample(): void {
    const items = (this.business()?.savedItems?.length ? this.business()!.savedItems.slice(0, 3) : null)?.map((item, i) => ({
      description: item.description,
      quantity: i === 0 ? 2 : 1,
      unitPriceMinor: item.defaultUnitPriceMinor,
    })) || [
      { description: 'Cement (50kg bag)', quantity: 2, unitPriceMinor: 950000 },
      { description: 'PVC Pipe 1 inch', quantity: 1, unitPriceMinor: 320000 },
    ];
    this.drafts.setPrefill({
      documentType: 'INVOICE',
      customer: { name: 'Adeola Furniture Stores', phone: '08023456789', email: '', address: '22 Mosque Street, Aba' },
      items,
      discountMinor: 0,
      vatRate: 0,
      notes: 'Delivery to site on Friday morning.',
    });
    this.router.navigate(['/invoices/new']);
  }

  /* ------------------------- Row actions ------------------------- */
  openActions(item: InvoiceListItem): void {
    const ref = this.bottomSheet.open(InvoiceActionsSheetComponent, {
      data: { item },
      panelClass: 'ro-sheet-panel',
    });
    ref.afterDismissed().subscribe((action) => {
      if (action) this.handleAction(action as InvoiceAction, item);
    });
  }

  handleAction(action: InvoiceAction, item: InvoiceListItem): void {
    switch (action) {
      case 'record':
        this.recordPayment(item);
        break;
      case 'share':
        this.openShare(item, 'share');
        break;
      case 'reminder':
        this.openShare(item, 'reminder');
        break;
      case 'preview':
        this.openPreview(item);
        break;
      case 'duplicate':
        this.duplicate(item);
        break;
      case 'public':
        if (item.publicSlug) window.open(`/v/${item.publicSlug}`, '_blank', 'noopener');
        break;
      case 'revoke':
        this.revokeLink(item);
        break;
      case 'regenerate':
        this.regenerateLink(item);
        break;
      case 'delete':
        this.deleteInvoice(item);
        break;
    }
  }

  private withInvoice(item: InvoiceListItem, cb: (invoice: Invoice) => void): void {
    this.invoiceService.get(item.id).subscribe({
      next: ({ invoice }) => cb(invoice),
      error: (err) => this.toast.error(extractApiError(err).message),
    });
  }

  openShare(item: InvoiceListItem, mode: 'share' | 'reminder'): void {
    this.withInvoice(item, (invoice) => {
      const ref = this.dialog.open(ShareModalComponent, {
        data: { invoice, mode },
        width: '480px',
        maxWidth: '94vw',
        maxHeight: '92vh',
        autoFocus: false,
      });
      ref.afterClosed().subscribe(() => this.loadAll());
    });
  }

  openPreview(item: InvoiceListItem): void {
    this.withInvoice(item, (invoice) => {
      const ref = this.dialog.open(InvoicePreviewDialogComponent, {
        data: { invoice },
        width: '800px',
        maxWidth: '96vw',
        maxHeight: '92vh',
        autoFocus: false,
      });
      ref.afterClosed().subscribe((result: InvoicePreviewResult | undefined) => {
        if (result?.changed) this.loadAll();
      });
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
      this.loadAll();
      // Use the server's next_steps hint: only offer a share sheet when the link is shareable.
      const canShareReceipt = outcome.nextSteps
        ? outcome.nextSteps.next_action === 'share_receipt' && !!outcome.nextSteps.public_link
        : outcome.full;
      if (canShareReceipt && outcome.invoice) {
        // Fully paid → offer to share the receipt straight away
        const shareRef = this.dialog.open(ShareModalComponent, {
          data: { invoice: outcome.invoice, mode: 'share' },
          width: '480px',
          maxWidth: '94vw',
          autoFocus: false,
        });
        shareRef.afterClosed().subscribe(() => this.loadAll());
      }
    });
  }

  duplicate(item: InvoiceListItem): void {
    this.withInvoice(item, (invoice) => {
      this.drafts.setPrefill({
        documentType: 'INVOICE',
        customer: { ...invoice.customer },
        items: invoice.items.map((i) => ({ description: i.description, quantity: i.quantity, unitPriceMinor: i.unitPriceMinor })),
        discountMinor: invoice.discountMinor,
        vatRate: invoice.vatRate,
        notes: invoice.notes,
        dueDate: null,
      });
      this.toast.info('Copied the details — review and save the new invoice');
      this.router.navigate(['/invoices/new']);
    });
  }

  revokeLink(item: InvoiceListItem): void {
    const data: ConfirmDialogData = {
      title: 'Stop sharing this link?',
      message: `Your customer will see “This link is no longer available” when they open ${item.publicSlug}. You can regenerate a new link at any time.`,
      confirmText: 'Stop sharing',
      destructive: true,
    };
    this.dialog
      .open(ConfirmDialogComponent, { data, width: '380px', maxWidth: '92vw' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.invoiceService.revokeLink(item.id).subscribe({
          next: () => {
            this.toast.success('Link stopped — it no longer opens');
            this.loadAll();
          },
          error: (err) => this.toast.error(extractApiError(err).message),
        });
      });
  }

  regenerateLink(item: InvoiceListItem): void {
    this.invoiceService.regenerateLink(item.id).subscribe({
      next: () => {
        this.toast.success('New link created ✓');
        this.loadAll();
      },
      error: (err) => this.toast.error(extractApiError(err).message),
    });
  }

  deleteInvoice(item: InvoiceListItem): void {
    const number = item.receiptNumber || item.invoiceNumber;
    const data: ConfirmDialogData = {
      title: `Delete ${number}?`,
      message: 'It will be hidden from your dashboard and its customer link stops working. You can undo this straight away.',
      confirmText: 'Delete',
      destructive: true,
    };
    this.dialog
      .open(ConfirmDialogComponent, { data, width: '380px', maxWidth: '92vw' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.invoiceService.remove(item.id).subscribe({
          next: () => {
            this.loadAll();
            this.toast.undo(`${number} deleted`, () => {
              this.invoiceService.restore(item.id).subscribe({
                next: () => {
                  this.toast.success(`${number} restored ✓`);
                  this.loadAll();
                },
                error: (err) => this.toast.error(extractApiError(err).message),
              });
            });
          },
          error: (err) => this.toast.error(extractApiError(err).message),
        });
      });
  }

  lastReminder(item: InvoiceListItem): string {
    return formatDateTime(item.lastReminderSentAt);
  }
}
