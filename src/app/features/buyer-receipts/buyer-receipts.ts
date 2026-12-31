import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { BuyerReceiptQuery, BuyerService } from '../../core/buyer.service';
import { formatDateReadable } from '../../core/date.utils';
import { extractApiError } from '../../core/http.utils';
import { formatMoney } from '../../core/money.utils';
import { BuyerReceiptItem, BuyerSummary, ListMeta } from '../../core/models';
import { NetworkService } from '../../core/network.service';
import { ToastService } from '../../core/toast.service';
import { EmptyStateComponent } from '../../shared/empty-state/empty-state';
import { ErrorStateComponent } from '../../shared/error-state/error-state';
import { SkeletonComponent } from '../../shared/skeleton/skeleton';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge';

type StatusFilter = '' | 'PAID' | 'PARTIAL' | 'UNPAID';

@Component({
  selector: 'app-my-receipts',
  standalone: true,
  imports: [FormsModule, RouterLink, SkeletonComponent, ErrorStateComponent, EmptyStateComponent, StatusBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page receipts-page">
      <a class="muted back" routerLink="/dashboard">← Dashboard</a>
      <div class="row-between wrap page-head">
        <div class="grow">
          <h1 class="h2" style="margin: 0">My receipts</h1>
          <p class="muted" style="margin: 4px 0 0">
            Every receipt and invoice businesses sent to your phone or email — from any seller on Receipts.online,
            gathered in one place.
          </p>
        </div>
        <div class="row wrap">
          <a class="btn btn-outline btn-sm" routerLink="/dashboard">My business dashboard</a>
          <a class="btn btn-primary btn-sm" routerLink="/invoices/new">＋ New invoice</a>
        </div>
      </div>

      @if (network.offline()) {
        <p class="banner banner-warn small mt-12" role="status">
          You're offline — showing the receipts saved on this device. Reconnect to refresh.
        </p>
      }

      <!-- Verified contacts / identity -->
      <section class="card stack mt-12 identity-card" aria-labelledby="identity-title">
        <div class="row-between wrap">
          <div class="grow">
            <h2 class="h3" id="identity-title" style="margin: 0">How your receipts are matched</h2>
            <p class="muted small" style="margin: 2px 0 0">
              Sellers record your phone number or email on their receipt. When it matches your verified details below, the
              receipt appears here automatically — from every seller on Receipts.online.
            </p>
          </div>
        </div>

        <div class="identity-grid">
          <div class="identity-item">
            <span class="field-label">Phone number</span>
            <div class="row wrap">
              <strong>{{ user()?.phone }}</strong>
              <span class="badge badge-paid">Verified ✓</span>
            </div>
            <p class="hint" style="margin: 4px 0 0">Receipts addressed to this phone number appear here automatically.</p>
          </div>

          <div class="identity-item">
            <span class="field-label">Email address</span>
            @if (emailVerified()) {
              <div class="row wrap">
                <strong>{{ user()?.email }}</strong>
                <span class="badge badge-paid">Verified ✓</span>
              </div>
              <p class="hint" style="margin: 4px 0 0">Receipts sent to this email appear here automatically.</p>
            } @else {
              <div class="email-add-row">
                <input
                  class="plain-input"
                  type="email"
                  inputmode="email"
                  autocomplete="email"
                  aria-label="Email address for receipts"
                  placeholder="you@example.com"
                  [ngModel]="emailInput()"
                  (ngModelChange)="emailInput.set($event)"
                />
                <button type="button" class="btn btn-primary btn-sm" [disabled]="emailSaving() || codeSending()" (click)="saveAndVerifyEmail()">
                  {{ emailSaving() ? 'Saving…' : codeSending() ? 'Sending code…' : hasEmail() ? 'Verify email' : 'Add & verify' }}
                </button>
              </div>
              @if (emailError()) {
                <p class="error-text" style="margin: 4px 0 0" role="alert">{{ emailError() }}</p>
              } @else if (hasEmail()) {
                <p class="hint" style="margin: 4px 0 0">
                  Not verified yet — verify this email to include receipts sellers sent only to your email.
                </p>
              } @else {
                <p class="hint" style="margin: 4px 0 0">
                  Add and verify an email so receipts addressed to your email appear here too.
                </p>
              }
            }

            @if (verifySent()) {
              <div class="verify-box">
                <p class="small" style="margin: 0 0 6px">
                  Enter the 6-digit code sent to <strong>{{ verifyHint() || user()?.email }}</strong>.
                </p>
                @if (verifyDevOtp()) {
                  <p class="hint" style="margin: 0 0 6px">
                    Development mode: your code is <strong>{{ verifyDevOtp() }}</strong>
                  </p>
                }
                <div class="email-add-row">
                  <input
                    class="plain-input"
                    type="text"
                    inputmode="numeric"
                    maxlength="6"
                    autocomplete="one-time-code"
                    aria-label="6-digit email verification code"
                    placeholder="6-digit code"
                    [ngModel]="verifyCode()"
                    (ngModelChange)="verifyCode.set($event)"
                  />
                  <button type="button" class="btn btn-primary btn-sm" [disabled]="verifyBusy()" (click)="confirmEmail()">
                    {{ verifyBusy() ? 'Verifying…' : 'Verify email' }}
                  </button>
                </div>
                @if (verifyError()) {
                  <p class="error-text" style="margin: 4px 0 0" role="alert">{{ verifyError() }}</p>
                }
                <div class="row wrap" style="margin-top: 6px">
                  <button type="button" class="btn btn-ghost btn-sm" [disabled]="codeSending()" (click)="requestEmailVerify()">
                    {{ codeSending() ? 'Sending…' : 'Resend code' }}
                  </button>
                  <button type="button" class="btn btn-ghost btn-sm" (click)="cancelVerify()">Cancel</button>
                </div>
              </div>
            }
          </div>
        </div>

        @if (pendingEmail() > 0 && !verifySent()) {
          <div class="banner banner-info small" role="status">
            <span>
              <strong>{{ pendingEmail() }}</strong> receipt{{ pendingEmail() === 1 ? '' : 's' }} {{ pendingEmail() === 1 ? 'was' : 'were' }}
              sent to <strong>{{ user()?.email }}</strong> but {{ pendingEmail() === 1 ? 'is' : 'are' }} not shown yet —
              verify your email above to add {{ pendingEmail() === 1 ? 'it' : 'them' }} to My receipts.
            </span>
          </div>
        }
      </section>

      @if (loading()) {
        <div class="mt-12" aria-busy="true">
          <app-skeleton variant="stat" label="Loading your receipts overview" />
          <div class="mt-12">
            <app-skeleton variant="invoice-row" label="Loading your receipts" [items]="[1, 2, 3, 4]" />
          </div>
        </div>
      } @else if (loadError()) {
        <div class="mt-12">
          <app-error-state [error]="loadError()" retryLabel="Try again" (retry)="reloadAll()" />
        </div>
      } @else {
        <!-- Summary -->
        <div class="summary-grid mt-12">
          <div class="card stat-card">
            <span class="muted small">Receipts & invoices</span>
            <strong class="stat-num">{{ summary()?.totalReceipts ?? total() }}</strong>
            <span class="hint">from {{ summary()?.sellersCount ?? 0 }} seller{{ (summary()?.sellersCount ?? 0) === 1 ? '' : 's' }}</span>
          </div>
          <div class="card stat-card">
            <span class="muted small">Paid receipts</span>
            <strong class="stat-num">{{ summary()?.paidReceipts ?? 0 }}</strong>
            <span class="hint">confirmed payments</span>
          </div>
          <div class="card stat-card stat-wide">
            <span class="muted small">Total paid</span>
            @if ((summary()?.totalsByCurrency?.length ?? 0) > 0) {
              <div class="totals-list">
                @for (t of summary()!.totalsByCurrency; track t.currencyCode) {
                  <strong class="stat-num">{{ money(t.totalPaidMinor, t.currencyCode) }}</strong>
                  <span class="hint">{{ t.count }} paid receipt{{ t.count === 1 ? '' : 's' }} ({{ t.currencyCode }})</span>
                }
              </div>
            } @else {
              <strong class="stat-num">—</strong>
              <span class="hint">no paid receipts yet</span>
            }
          </div>
        </div>

        <!-- Search & filters -->
        <div class="card filters-card mt-12">
          <div class="search-row">
            <label class="sr-only" for="receipt-search">Search receipts by seller or number</label>
            <input
              id="receipt-search"
              class="plain-input grow"
              type="search"
              placeholder="Search by seller, invoice or receipt number…"
              [ngModel]="searchInput()"
              (ngModelChange)="onSearchInput($event)"
              (keyup.enter)="applySearch()"
            />
            <button type="button" class="btn btn-outline btn-sm" (click)="applySearch()">Search</button>
          </div>
          <div class="chips-row" role="group" aria-label="Filter receipts by status">
            <button type="button" class="chip" [class.active]="statusFilter() === ''" [attr.aria-pressed]="statusFilter() === ''" (click)="setStatus('')">All</button>
            <button type="button" class="chip" [class.active]="statusFilter() === 'PAID'" [attr.aria-pressed]="statusFilter() === 'PAID'" (click)="setStatus('PAID')">Paid receipts</button>
            <button type="button" class="chip" [class.active]="statusFilter() === 'PARTIAL'" [attr.aria-pressed]="statusFilter() === 'PARTIAL'" (click)="setStatus('PARTIAL')">Partly paid</button>
            <button type="button" class="chip" [class.active]="statusFilter() === 'UNPAID'" [attr.aria-pressed]="statusFilter() === 'UNPAID'" (click)="setStatus('UNPAID')">Not paid yet</button>
            <span class="grow"></span>
            <button type="button" class="btn btn-ghost btn-sm" (click)="toggleSort()">
              {{ sort() === 'newest' ? 'Newest first ↓' : 'Oldest first ↑' }}
            </button>
          </div>
          @if (filtered()) {
            <p class="hint" style="margin: 0">
              Showing {{ total() }} of {{ summary()?.totalReceipts ?? total() }} receipt{{ total() === 1 ? '' : 's' }} ·
              <button type="button" class="link-btn" (click)="clearFilters()">Clear filters</button>
            </p>
          }
        </div>

        <!-- List -->
        @if (items().length === 0 && filtered()) {
          <div class="card mt-12">
            <app-empty-state
              icon="🔍"
              [title]="emptyCopy().title"
              [message]="'Nothing matched ' + (appliedSearch() ? '“' + appliedSearch() + '”' : 'these filters') + ' in your receipts.'"
              [reason]="emptyCopy().reason"
              [nextStep]="emptyCopy().nextStep"
            >
              <button type="button" class="btn btn-primary btn-sm" (click)="clearFilters()">Clear filters</button>
            </app-empty-state>
          </div>
        } @else if (items().length === 0) {
          <div class="card mt-12">
            <app-empty-state
              icon="🧾"
              [title]="emptyCopy().title"
              message="When a business on Receipts.online sends you an invoice or receipt, it will show up here automatically if it has your verified phone number or email."
              [reason]="emptyCopy().reason"
              [nextStep]="emptyCopy().nextStep"
            >
              <div class="row wrap" style="justify-content: center">
                <a class="btn btn-primary btn-sm" routerLink="/dashboard">Go to dashboard</a>
                <a class="btn btn-outline btn-sm" routerLink="/help">How receipts work</a>
              </div>
            </app-empty-state>
          </div>
        } @else {
          <div class="receipt-list mt-12">
            @for (item of items(); track item.id) {
              <article class="card receipt-card">
                <div class="rc-logo" aria-hidden="true">
                  @if (item.businessLogoUrl && !logoFailed(item.id)) {
                    <img [src]="item.businessLogoUrl" [alt]="" loading="lazy" (error)="markLogoFailed(item.id)" />
                  } @else {
                    <span>{{ initials(item.businessName) }}</span>
                  }
                </div>
                <div class="rc-main">
                  <div class="rc-top">
                    <strong class="rc-seller">{{ item.businessName }}</strong>
                    <app-status-badge [status]="item.status" />
                  </div>
                  <div class="rc-meta muted small">
                    {{ item.documentType === 'RECEIPT' ? 'Receipt' : 'Invoice' }}
                    {{ item.documentType === 'RECEIPT' ? item.receiptNumber || item.invoiceNumber : item.invoiceNumber }}
                    · {{ formatDate(item.issueDate) }}
                    @if (item.source === 'saved') {
                      · Saved by you
                    } @else if (item.source === 'phone') {
                      · Matched by phone
                    } @else {
                      · Matched by email
                    }
                  </div>
                  @if (item.status === 'PARTIAL') {
                    <div class="muted small">Balance due: {{ money(item.balanceDueMinor, item.currencyCode) }}</div>
                  }
                </div>
                <div class="rc-right">
                  <strong class="rc-amount">{{ money(item.grandTotalMinor, item.currencyCode) }}</strong>
                  <a class="btn btn-outline btn-sm" [routerLink]="['/receipts', item.id]">View receipt →</a>
                </div>
              </article>
            }
          </div>

          @if (hasMore()) {
            <div class="text-center mt-12">
              <button type="button" class="btn btn-outline" [disabled]="loadingMore()" (click)="loadMore()">
                {{ loadingMore() ? 'Loading more…' : 'Load more receipts' }}
              </button>
              @if (moreError()) {
                <p class="error-text" style="margin: 6px 0 0" role="alert">
                  Couldn't load more just now. Check your connection and tap “Load more receipts” again.
                </p>
              }
            </div>
          }
        }
      }
    </div>
  `,
  styles: [
    `
      .receipts-page {
        padding-bottom: 40px;
      }
      .back {
        display: inline-block;
        text-decoration: none;
        font-weight: 600;
        margin-bottom: 6px;
      }
      .page-head {
        gap: 10px;
        align-items: flex-start;
      }
      .identity-card {
        gap: 10px;
      }
      .identity-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      .identity-item {
        background: var(--card-2);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 12px;
      }
      .email-add-row {
        display: flex;
        gap: 8px;
        align-items: center;
        margin-top: 4px;
      }
      .email-add-row input {
        flex: 1;
        min-width: 0;
      }
      .verify-box {
        margin-top: 10px;
        padding: 10px;
        border: 1px dashed var(--accent-border);
        border-radius: 10px;
        background: var(--accent-bg);
      }
      .summary-grid {
        display: grid;
        grid-template-columns: 1fr 1fr 1.4fr;
        gap: 12px;
      }
      .stat-card {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .stat-num {
        font-size: 24px;
        font-weight: 800;
        color: var(--ink);
        line-height: 1.1;
      }
      .totals-list {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        align-items: baseline;
      }
      .totals-list .hint {
        margin-right: 6px;
      }
      .filters-card {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .search-row {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .chips-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
      }
      .chip {
        border: 1px solid var(--border);
        background: var(--card);
        color: var(--ink);
        border-radius: 999px;
        padding: 6px 12px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .chip.active {
        background: var(--primary-bg);
        border-color: var(--primary-bg);
        color: var(--on-primary);
      }
      .link-btn {
        border: none;
        background: none;
        padding: 0;
        color: var(--brand-ink);
        font-weight: 700;
        text-decoration: underline;
        cursor: pointer;
        font-size: inherit;
      }
      .receipt-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .receipt-card {
        display: flex;
        gap: 12px;
        align-items: center;
        padding: 14px;
      }
      .rc-logo {
        width: 46px;
        height: 46px;
        border-radius: 12px;
        background: var(--brand-soft);
        color: var(--brand-ink);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-weight: 800;
        font-size: 16px;
        flex: 0 0 auto;
        overflow: hidden;
      }
      .rc-logo img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        background: var(--paper);
        display: block;
      }
      .rc-main {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .rc-top {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-wrap: wrap;
      }
      .rc-seller {
        font-size: 15.5px;
        color: var(--ink);
      }
      .rc-meta {
        line-height: 1.4;
      }
      .rc-right {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 6px;
        flex: 0 0 auto;
      }
      .rc-amount {
        font-size: 16px;
        font-weight: 800;
        white-space: nowrap;
      }
      @media (max-width: 820px) {
        .summary-grid {
          grid-template-columns: 1fr 1fr;
        }
        .stat-wide {
          grid-column: 1 / -1;
        }
      }
      @media (max-width: 640px) {
        .identity-grid {
          grid-template-columns: 1fr;
        }
        .receipt-card {
          flex-wrap: wrap;
          align-items: flex-start;
        }
        .rc-right {
          flex-direction: row;
          width: 100%;
          align-items: center;
          justify-content: space-between;
          padding-left: 58px;
        }
      }
    `,
  ],
})
export class MyReceiptsPage implements OnInit {
  private buyer = inject(BuyerService);
  readonly auth = inject(AuthService);
  private toast = inject(ToastService);
  readonly network = inject(NetworkService);

  readonly loading = signal(true);
  readonly loadError = signal<unknown>(null);
  readonly summary = signal<BuyerSummary | null>(null);
  readonly items = signal<BuyerReceiptItem[]>([]);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly hasMore = signal(false);
  readonly nextCursor = signal<string | null>(null);
  readonly listMeta = signal<ListMeta | null>(null);
  readonly loadingMore = signal(false);
  readonly moreError = signal(false);

  readonly statusFilter = signal<StatusFilter>('');
  readonly searchInput = signal('');
  readonly appliedSearch = signal('');
  readonly sort = signal<'newest' | 'oldest'>('newest');

  readonly emailInput = signal('');
  readonly emailSaving = signal(false);
  readonly emailError = signal('');
  readonly codeSending = signal(false);
  readonly verifySent = signal(false);
  readonly verifyHint = signal('');
  readonly verifyDevOtp = signal('');
  readonly verifyCode = signal('');
  readonly verifyBusy = signal(false);
  readonly verifyError = signal('');

  private readonly failedLogos = signal<Set<string>>(new Set());
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly user = this.auth.user;
  readonly hasEmail = computed(() => !!this.user()?.email);
  readonly emailVerified = computed(() => !!this.user()?.emailVerified);
  readonly pendingEmail = computed(() => this.summary()?.pendingEmailReceipts ?? 0);
  readonly filtered = computed(() => this.statusFilter() !== '' || this.appliedSearch().trim() !== '');

  /** Empty-state copy driven by the backend `meta.reason` / `meta.next_action` context. */
  readonly emptyCopy = computed(() => {
    const meta = this.listMeta();
    if (this.filtered()) {
      const reason = meta?.reason || 'no_matches';
      const clear = meta ? meta.next_action === 'clear_search' : true;
      return {
        title: reason === 'no_matches' ? 'No receipts match your search' : 'No receipts match these filters',
        reason: clear
          ? 'Clear the filters to see all your receipts again.'
          : 'Try a shorter seller name or invoice/receipt number, or clear the filters.',
        nextStep: clear
          ? 'Clear the filters to see all your receipts again.'
          : 'Try a shorter seller name or invoice/receipt number.',
      };
    }
    const reason = meta?.reason || 'no_receipts_yet';
    return {
      title: reason === 'no_receipts_yet' ? 'No receipts yet' : 'Nothing here yet',
      reason: 'Sellers can only match you when they record your phone number or email on the receipt — or when you save a receipt from its link yourself.',
      nextStep:
        meta?.next_action === 'none' || !meta
          ? 'Open any receipt link shared with you and tap “Save to my receipts”, or check back after your next purchase.'
          : 'Open any receipt link shared with you and save it to your receipts.',
    };
  });

  ngOnInit(): void {
    this.emailInput.set(this.user()?.email || '');
    this.reloadAll();
  }

  private query(page: number, cursor?: string | null): BuyerReceiptQuery {
    const q: BuyerReceiptQuery = {
      page,
      limit: 20,
      q: this.appliedSearch(),
      status: this.statusFilter(),
      sort: this.sort(),
    };
    if (cursor) q.cursor = cursor;
    return q;
  }

  private applyListPage(list: {
    items: BuyerReceiptItem[];
    total: number;
    page: number;
    totalPages: number;
    hasMore?: boolean;
    nextCursor?: string | null;
    meta?: ListMeta;
  }): void {
    this.items.set(list.items);
    this.total.set(list.total);
    this.page.set(list.page);
    this.totalPages.set(list.totalPages);
    this.nextCursor.set(list.nextCursor ?? null);
    this.listMeta.set(list.meta ?? null);
    this.hasMore.set(list.hasMore !== undefined ? !!list.hasMore : list.items.length > 0 && list.items.length < list.total);
  }

  reloadAll(): void {
    this.loading.set(true);
    this.loadError.set(null);
    forkJoin({ summary: this.buyer.summary(), list: this.buyer.list(this.query(1)) }).subscribe({
      next: ({ summary, list }) => {
        this.summary.set(summary);
        this.applyListPage(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(err);
        this.loading.set(false);
      },
    });
  }

  private reloadList(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.buyer.list(this.query(1)).subscribe({
      next: (list) => {
        this.applyListPage(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loadError.set(err);
        this.loading.set(false);
      },
    });
  }

  private refreshSummary(): void {
    this.buyer.summary().subscribe({
      next: (summary) => this.summary.set(summary),
      error: () => {},
    });
  }

  onSearchInput(value: string): void {
    this.searchInput.set(value);
    if (this.searchTimer) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.searchTimer = null;
      this.applySearch();
    }, 400);
  }

  applySearch(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
    const next = this.searchInput().trim();
    if (next === this.appliedSearch()) return;
    this.appliedSearch.set(next);
    this.reloadList();
  }

  setStatus(status: StatusFilter): void {
    if (this.statusFilter() === status) return;
    this.statusFilter.set(status);
    this.reloadList();
  }

  toggleSort(): void {
    this.sort.set(this.sort() === 'newest' ? 'oldest' : 'newest');
    this.reloadList();
  }

  clearFilters(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
    this.statusFilter.set('');
    this.searchInput.set('');
    this.appliedSearch.set('');
    this.reloadList();
  }

  loadMore(): void {
    if (this.loadingMore() || !this.hasMore()) return;
    this.loadingMore.set(true);
    this.moreError.set(false);
    const useCursor = this.sort() !== 'oldest' && !!this.nextCursor();
    const nextPage = this.page() + 1;
    this.buyer.list(this.query(nextPage, useCursor ? this.nextCursor() : null)).subscribe({
      next: (list) => {
        const seen = new Set(this.items().map((i) => i.id));
        const merged = [...this.items(), ...list.items.filter((i) => !seen.has(i.id))];
        this.items.set(merged);
        this.total.set(list.total);
        this.page.set(list.page);
        this.totalPages.set(list.totalPages);
        this.nextCursor.set(list.nextCursor ?? null);
        this.listMeta.set(list.meta ?? null);
        this.hasMore.set(
          list.hasMore !== undefined ? !!list.hasMore : list.items.length > 0 && merged.length < list.total
        );
        this.loadingMore.set(false);
      },
      error: () => {
        this.moreError.set(true);
        this.loadingMore.set(false);
      },
    });
  }

  /* ---------------- Email verification ---------------- */

  saveAndVerifyEmail(): void {
    if (this.emailSaving() || this.codeSending()) return;
    this.emailError.set('');
    const value = this.emailInput().trim().toLowerCase();
    if (!value) {
      this.emailError.set('Enter your email address first.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      this.emailError.set('Enter a valid email address like you@example.com.');
      return;
    }
    const current = (this.user()?.email || '').toLowerCase();
    if (current === value) {
      // Email unchanged — just send the verification code.
      this.requestEmailVerify();
      return;
    }
    this.emailInput.set(value);
    this.emailSaving.set(true);
    this.auth.updateProfile({ email: value }).subscribe({
      next: () => {
        this.emailSaving.set(false);
        this.toast.success('Email saved — now verify it to include email receipts.');
        this.requestEmailVerify();
      },
      error: (err) => {
        this.emailSaving.set(false);
        this.emailError.set(extractApiError(err).message);
      },
    });
  }

  requestEmailVerify(): void {
    if (this.codeSending()) return;
    this.emailError.set('');
    this.verifyError.set('');
    this.codeSending.set(true);
    this.auth.requestEmailVerification().subscribe({
      next: (res) => {
        this.codeSending.set(false);
        if (res.alreadyVerified) {
          this.verifySent.set(false);
          this.toast.info('This email is already verified ✓');
          this.reloadAll();
          return;
        }
        this.verifySent.set(true);
        this.verifyHint.set(res.emailHint || '');
        this.verifyDevOtp.set(res.devOtp || '');
        this.toast.success('Verification code sent — enter it below.');
      },
      error: (err) => {
        this.codeSending.set(false);
        const info = extractApiError(err);
        if (this.verifySent()) this.verifyError.set(info.message);
        else this.emailError.set(info.message);
      },
    });
  }

  confirmEmail(): void {
    if (this.verifyBusy()) return;
    this.verifyError.set('');
    const code = this.verifyCode().trim();
    if (!/^\d{6}$/.test(code)) {
      this.verifyError.set('Enter the 6-digit code from the email (numbers only).');
      return;
    }
    this.verifyBusy.set(true);
    this.auth.verifyEmail(code).subscribe({
      next: () => {
        this.verifyBusy.set(false);
        this.verifySent.set(false);
        this.verifyCode.set('');
        this.verifyDevOtp.set('');
        this.verifyHint.set('');
        this.toast.success('Email verified ✓ Receipts sent to your email now appear in My receipts.');
        this.reloadAll();
      },
      error: (err) => {
        this.verifyBusy.set(false);
        this.verifyError.set(extractApiError(err).message);
      },
    });
  }

  cancelVerify(): void {
    this.verifySent.set(false);
    this.verifyCode.set('');
    this.verifyError.set('');
    this.verifyDevOtp.set('');
  }

  /* ---------------- display helpers ---------------- */

  money(minor: number, code: string): string {
    return formatMoney(minor, code || 'NGN');
  }

  formatDate(value: string | null | undefined): string {
    return formatDateReadable(value) || '—';
  }

  initials(name: string): string {
    const parts = String(name || 'Business').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'B';
    return ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] || '' : '')).toUpperCase();
  }

  logoFailed(id: string): boolean {
    return this.failedLogos().has(id);
  }

  markLogoFailed(id: string): void {
    const next = new Set(this.failedLogos());
    next.add(id);
    this.failedLogos.set(next);
  }
}
