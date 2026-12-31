import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../../core/auth.service';
import { DraftService } from '../../core/draft.service';
import { InvoiceSaveBody, InvoiceService } from '../../core/invoice.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError, focusFirstInvalid } from '../../core/http.utils';
import { addDays, formatDateReadable, todayWAT } from '../../core/date.utils';
import { computeTotalsClient, formatMoney, minorToInput, parseAmountToMinor } from '../../core/money.utils';
import { normalizePhone } from '../../core/phone.utils';
import { currencySymbol, defaultTemplateConfig, effectiveLayoutForPlan } from '../../core/constants';
import { previewSignature, resolveSignatureConfig } from '../../core/signature.utils';
import { DocumentType, Invoice, SavedCustomer, SavedItem } from '../../core/models';
import { InvoiceRendererComponent, RenderableBusiness, RenderableDoc } from '../../shared/invoice-renderer/invoice-renderer';
import { ErrorStateComponent } from '../../shared/error-state/error-state';
import { ShareModalComponent } from '../../shared/share-modal/share-modal';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog';
import { CustomerPreviewDialogComponent } from './customer-preview-dialog';

interface EditorItem {
  key: string;
  description: string;
  quantity: number;
  priceInput: string;
}

interface EditorSnapshot {
  documentType: DocumentType;
  locationId?: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  items: { description: string; quantity: number; priceInput: string }[];
  discountInput: string;
  vatEnabled: boolean;
  issueDate: string;
  dueDate: string;
  notes: string;
}

const VAT_RATE = 7.5;

function validDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

@Component({
  selector: 'app-invoice-editor',
  standalone: true,
  imports: [FormsModule, RouterLink, InvoiceRendererComponent, ErrorStateComponent],
  templateUrl: './invoice-editor.html',
  styleUrl: './invoice-editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceEditorPage implements OnInit {
  readonly auth = inject(AuthService);
  private invoiceService = inject(InvoiceService);
  private drafts = inject(DraftService);
  private toast = inject(ToastService);
  private dialog = inject(MatDialog);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  readonly editId: string | null = this.route.snapshot.paramMap.get('id');
  readonly isEdit = signal(!!this.editId);

  @ViewChild('editorForm') editorForm?: ElementRef<HTMLElement>;

  // Remote / draft state
  readonly loading = signal(false);
  readonly loadError = signal<unknown>(null);
  private unregisterSignOut: (() => void) | null = null;
  readonly saving = signal(false);
  readonly error = signal('');
  readonly fields = signal<Record<string, string>>({});
  readonly loadedInvoice = signal<Invoice | null>(null);
  readonly draftKey = signal('');
  readonly pendingDraft = signal<{ key: string; data: EditorSnapshot; updatedAt: string } | null>(null);
  readonly restorePending = signal(false);
  readonly hasDraftError = signal(false);
  readonly draftSavedAt = signal<Date | null>(null);
  readonly mobileTab = signal<'form' | 'preview'>('form');

  // Form fields
  readonly documentType = signal<DocumentType>('INVOICE');
  readonly locationId = signal('');
  readonly customerName = signal('');
  readonly customerPhone = signal('');
  readonly customerEmail = signal('');
  readonly customerAddress = signal('');
  readonly saveCustomer = signal(true);
  readonly items = signal<EditorItem[]>([this.blankItem()]);
  readonly discountInput = signal('');
  readonly vatEnabled = signal(false);
  readonly issueDate = signal(todayWAT());
  readonly dueDate = signal('');
  readonly notes = signal('');
  readonly saveItems = signal(true);

  private autosaveTimer: ReturnType<typeof setTimeout> | null = null;
  private lastPersistedJson = '';
  private finalizeRequestId: string | null = null;
  private saved = false;

  readonly isPro = this.auth.isPro;
  readonly isStaff = this.auth.isStaff;
  readonly savedItemsList = computed<SavedItem[]>(() => this.auth.business()?.savedItems || []);
  readonly savedCustomersList = computed<SavedCustomer[]>(() => this.auth.business()?.savedCustomers || []);
  /** Owner sees every branch; staff only receive their assigned locations from GET /business. */
  readonly locations = computed(() => this.auth.business()?.locations || []);
  readonly selectedLocation = computed(() => this.locations().find((l) => l.id === this.locationId()) || null);
  readonly currencyCode = computed(
    () => this.loadedInvoice()?.currencyCode || this.auth.business()?.currencyCode || 'NGN'
  );
  readonly symbol = computed(() => currencySymbol(this.currencyCode()));
  readonly docTitle = computed(() =>
    this.isEdit()
      ? `Edit ${this.loadedInvoice()?.invoiceNumber || 'invoice'}`
      : this.isStaff() && this.documentType() === 'RECEIPT'
        ? 'New receipt'
        : 'New invoice'
  );

  readonly parsedItems = computed(() =>
    this.items()
      .map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity) || 0,
        unitPriceMinor: parseAmountToMinor(item.priceInput) ?? 0,
      }))
      .filter((item) => item.description.length > 0 || item.unitPriceMinor > 0)
  );

  readonly totals = computed(() =>
    computeTotalsClient(
      this.parsedItems(),
      parseAmountToMinor(this.discountInput()) ?? 0,
      this.vatEnabled() ? VAT_RATE : 0
    )
  );

  readonly previewDoc = computed<RenderableDoc>(() => {
    const inv = this.loadedInvoice();
    return {
      documentType: this.documentType(),
      invoiceNumber: inv?.invoiceNumber || 'INV-0001',
      receiptNumber: inv?.receiptNumber || null,
      status: 'UNPAID',
      issueDate: this.issueDate(),
      dueDate: this.dueDate() || null,
      customer: {
        name: this.customerName().trim() || 'Customer name',
        address: this.customerAddress().trim(),
        phone: this.customerPhone().trim(),
        email: this.customerEmail().trim(),
      },
      items: this.totals().items,
      discountMinor: this.totals().discountMinor,
      vatRate: this.totals().vatRate,
      amountPaidMinor: 0,
      balanceDueMinor: this.totals().grandTotalMinor,
      notes: this.notes().trim(),
      currencyCode: this.currencyCode(),
    };
  });

  readonly previewBusiness = computed<RenderableBusiness>(() => {
    const snap = this.loadedInvoice()?.businessSnapshot;
    if (snap) return snap;
    const b = this.auth.business();
    if (b) {
      return {
        businessName: b.businessName,
        tagline: b.tagline,
        address: b.address,
        phones: b.phones,
        email: b.email,
        rcNumber: b.rcNumber,
        logoUrl: b.logoUrl,
        stampOrSignatureUrl: b.stampOrSignatureUrl,
        location: this.selectedLocation()
          ? {
              name: this.selectedLocation()!.name,
              address: this.selectedLocation()!.address || '',
              phone: this.selectedLocation()!.phone || '',
            }
          : null,
        // Match the server: a saved premium design on a downgraded/expired account falls back to
        // Classic booklet for new invoices (the saved profile choice is kept for future upgrades).
        templateConfig: {
          ...b.templateConfig,
          layoutStyle: effectiveLayoutForPlan(
            b.templateConfig.layoutStyle,
            this.auth.entitlements()?.effectivePlan ?? this.auth.user()?.plan
          ),
        },
        signature: previewSignature(resolveSignatureConfig(this.auth.user(), b)),
      };
    }
    return {
      businessName: 'Your Business Name',
      phones: [],
      templateConfig: defaultTemplateConfig(),
      signature: previewSignature(resolveSignatureConfig(this.auth.user(), null)),
    };
  });

  private readonly formSnapshot = computed<EditorSnapshot>(() => ({
    documentType: this.documentType(),
    locationId: this.locationId(),
    customerName: this.customerName(),
    customerPhone: this.customerPhone(),
    customerEmail: this.customerEmail(),
    customerAddress: this.customerAddress(),
    items: this.items().map((i) => ({ description: i.description, quantity: Number(i.quantity) || 0, priceInput: i.priceInput })),
    discountInput: this.discountInput(),
    vatEnabled: this.vatEnabled(),
    issueDate: this.issueDate(),
    dueDate: this.dueDate(),
    notes: this.notes(),
  }));

  constructor() {
    effect((onCleanup) => {
      const snapshot = this.formSnapshot();
      if (this.loading() || this.restorePending() || this.saved || !this.isMeaningful(snapshot)) return;
      if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
      this.autosaveTimer = setTimeout(() => this.persistDraft(snapshot), 800);
      onCleanup(() => {
        if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
      });
    });

    this.destroyRef.onDestroy(() => {
      if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
      this.unregisterSignOut?.();
    });
  }

  ngOnInit(): void {
    // Always refresh the business profile (signature settings, logo, template, saved items,
    // locations) so the live preview reflects the latest saved changes — even if they were
    // updated in Account settings or another tab after login.
    this.auth.loadBusiness().subscribe({
      next: () => this.ensureDefaultLocation(),
      error: () => {},
    });
    // Session expiry: save the work in progress on this device BEFORE signing out, so the
    // user can continue right where they left off after logging back in.
    this.unregisterSignOut = this.auth.registerBeforeSignOut(() => {
      this.flushDraftLocal();
    });
    if (this.editId) this.loadForEdit(this.editId);
    else this.initNew();
  }

  /** Save the current form to this device immediately (used on session expiry and page close). */
  flushDraftLocal(): boolean {
    if (this.saved || this.loading() || this.restorePending()) return true;
    const snapshot = this.formSnapshot();
    if (!this.isMeaningful(snapshot)) return true;
    const key = this.isEdit() ? `edit_${this.editId}` : this.draftKey();
    const local = this.drafts.writeLocal(key, snapshot);
    if (!local) {
      this.hasDraftError.set(true);
      return false;
    }
    this.hasDraftError.set(false);
    this.draftSavedAt.set(new Date());
    this.lastPersistedJson = JSON.stringify(snapshot);
    return true;
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    this.flushDraftLocal();
    if (this.hasDraftError()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  private blankItem(): EditorItem {
    return { key: this.drafts.newKey(), description: '', quantity: 1, priceInput: '' };
  }

  private isMeaningful(data: any): boolean {
    if (!data) return false;
    if (data.customerName || data.customerPhone || data.customerEmail || data.customerAddress) return true;
    if (data.notes) return true;
    if (Array.isArray(data.items) && data.items.some((i: any) => (i?.description || '').trim() || (i?.priceInput || '').trim())) return true;
    return false;
  }

  private markBaseline(): void {
    this.lastPersistedJson = JSON.stringify(this.formSnapshot());
    this.hasDraftError.set(false);
  }

  /* ------------------------- Init ------------------------- */
  /** Staff always issue from an assigned location; owners may use the main office (no location). */
  private ensureDefaultLocation(): void {
    if (this.isEdit()) return;
    const locs = this.locations();
    if (this.locationId() && locs.some((l) => l.id === this.locationId())) return;
    const qp = this.route.snapshot.queryParamMap.get('locationId');
    if (qp && locs.some((l) => l.id === qp)) {
      this.locationId.set(qp);
      return;
    }
    if (this.isStaff()) {
      this.locationId.set(locs[0]?.id || '');
      return;
    }
    this.locationId.set('');
  }

  private initNew(): void {
    this.loading.set(false);
    const typeParam = this.route.snapshot.queryParamMap.get('type');
    this.ensureDefaultLocation();
    const prefill = this.drafts.takePrefill();
    if (prefill) {
      const key = this.drafts.newKey();
      this.draftKey.set(key);
      this.drafts.setActiveNewKey(key);
      this.applyData(prefill);
      this.restorePending.set(false);
      this.pendingDraft.set(null);
      this.markBaseline();
      this.toast.info('Details copied — review and save');
      return;
    }
    if (typeParam === 'RECEIPT') this.documentType.set('RECEIPT');
    const activeKey = this.drafts.getActiveNewKey();
    const local = activeKey ? this.drafts.readLocal(activeKey) : null;
    if (activeKey && local && this.isMeaningful(local.data)) {
      this.draftKey.set(activeKey);
      this.pendingDraft.set({ key: activeKey, data: local.data, updatedAt: local.updatedAt });
      this.restorePending.set(true);
    } else {
      const key = this.drafts.newKey();
      this.draftKey.set(key);
      this.drafts.setActiveNewKey(key);
    }
  }

  loadForEdit(id: string): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.invoiceService.get(id).subscribe({
      next: ({ invoice }) => {
        this.applyInvoice(invoice);
        this.loadedInvoice.set(invoice);
        this.loading.set(false);
        const local = this.drafts.readLocal(`edit_${id}`);
        if (local && this.isMeaningful(local.data)) {
          this.pendingDraft.set({ key: `edit_${id}`, data: local.data, updatedAt: local.updatedAt });
          this.restorePending.set(true);
        } else {
          this.markBaseline();
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.loadError.set(err);
      },
    });
  }

  private applyInvoice(inv: Invoice): void {
    this.documentType.set(inv.documentType);
    this.locationId.set(inv.locationId || '');
    this.customerName.set(inv.customer?.name || '');
    this.customerPhone.set(inv.customer?.phone || '');
    this.customerEmail.set(inv.customer?.email || '');
    this.customerAddress.set(inv.customer?.address || '');
    this.items.set(
      (inv.items || []).map((i) => ({
        key: this.drafts.newKey(),
        description: i.description || '',
        quantity: i.quantity || 1,
        priceInput: minorToInput(i.unitPriceMinor),
      }))
    );
    if (!inv.items?.length) this.items.set([this.blankItem()]);
    this.discountInput.set(inv.discountMinor ? minorToInput(inv.discountMinor) : '');
    this.vatEnabled.set((inv.vatRate || 0) > 0);
    this.issueDate.set(inv.issueDate || todayWAT());
    this.dueDate.set(inv.dueDate || '');
    this.notes.set(inv.notes || '');
  }

  private applyData(data: any): void {
    if (!data) return;
    if (data.documentType === 'INVOICE' || data.documentType === 'RECEIPT') this.documentType.set(data.documentType);
    if (typeof data.locationId === 'string' && this.locations().some((l) => l.id === data.locationId)) {
      this.locationId.set(data.locationId);
    }
    this.customerName.set(data.customerName ?? data.customer?.name ?? '');
    this.customerPhone.set(data.customerPhone ?? data.customer?.phone ?? '');
    this.customerEmail.set(data.customerEmail ?? data.customer?.email ?? '');
    this.customerAddress.set(data.customerAddress ?? data.customer?.address ?? '');
    if (Array.isArray(data.items)) {
      const items: EditorItem[] = data.items.map((i: any) => ({
        key: this.drafts.newKey(),
        description: i.description || '',
        quantity: Number(i.quantity) > 0 ? Number(i.quantity) : 1,
        priceInput: typeof i.priceInput === 'string' ? i.priceInput : minorToInput(i.unitPriceMinor ?? 0),
      }));
      this.items.set(items.length ? items : [this.blankItem()]);
    }
    this.discountInput.set(typeof data.discountInput === 'string' ? data.discountInput : data.discountMinor ? minorToInput(data.discountMinor) : '');
    this.vatEnabled.set(!!data.vatEnabled || Number(data.vatRate) > 0);
    if (data.issueDate && validDateOnly(data.issueDate)) this.issueDate.set(data.issueDate);
    this.dueDate.set(data.dueDate || '');
    this.notes.set(data.notes || '');
  }

  restoreDraft(): void {
    const pending = this.pendingDraft();
    if (!pending) return;
    this.applyData(pending.data);
    this.pendingDraft.set(null);
    this.restorePending.set(false);
    this.markBaseline();
    this.toast.success('Draft restored ✓');
  }

  discardDraft(): void {
    const pending = this.pendingDraft();
    if (pending) {
      this.drafts.clearLocal(pending.key);
      if (!this.isEdit()) this.invoiceService.deleteDraft(pending.key).subscribe({ error: () => {} });
    }
    if (this.isEdit()) {
      this.drafts.clearLocal(`edit_${this.editId}`);
    } else {
      const key = this.drafts.newKey();
      this.draftKey.set(key);
      this.drafts.setActiveNewKey(key);
      this.resetForm();
    }
    this.pendingDraft.set(null);
    this.restorePending.set(false);
    this.markBaseline();
  }

  private resetForm(): void {
    this.documentType.set('INVOICE');
    this.customerName.set('');
    this.customerPhone.set('');
    this.customerEmail.set('');
    this.customerAddress.set('');
    this.items.set([this.blankItem()]);
    this.discountInput.set('');
    this.vatEnabled.set(false);
    this.issueDate.set(todayWAT());
    this.dueDate.set('');
    this.notes.set('');
    this.fields.set({});
    this.error.set('');
    this.ensureDefaultLocation();
  }

  /* ------------------------- Items & customer helpers ------------------------- */
  fieldError(key: string): string {
    return this.fields()[key] || '';
  }

  addItem(): void {
    this.items.set([...this.items(), this.blankItem()]);
  }

  removeItem(index: number): void {
    const list = [...this.items()];
    if (list.length <= 1) {
      this.items.set([this.blankItem()]);
      return;
    }
    const [removed] = list.splice(index, 1);
    this.items.set(list);
    this.toast.undo('Item removed', () => {
      const current = [...this.items()];
      current.splice(Math.min(index, current.length), 0, removed);
      this.items.set(current);
    });
  }

  updateItem(index: number, patch: Partial<EditorItem>): void {
    const list = [...this.items()];
    if (!list[index]) return;
    list[index] = { ...list[index], ...patch };
    this.items.set(list);
  }

  changeQty(index: number, delta: number): void {
    const item = this.items()[index];
    if (!item) return;
    const next = Math.max(1, Math.round(((Number(item.quantity) || 0) + delta) * 100) / 100);
    this.updateItem(index, { quantity: next });
  }

  setQty(index: number, value: string | number): void {
    const n = Number(value);
    this.updateItem(index, { quantity: Number.isFinite(n) && n > 0 ? n : 1 });
  }

  lineTotalMinor(item: EditorItem): number | null {
    const price = parseAmountToMinor(item.priceInput);
    const qty = Number(item.quantity);
    if (price === null || !Number.isFinite(qty) || qty <= 0) return null;
    return Math.round(qty * price);
  }

  addSavedItem(saved: SavedItem): void {
    const existing = this.items().findIndex((i) => i.description.toLowerCase() === saved.description.toLowerCase());
    if (existing >= 0) {
      const list = [...this.items()];
      list[existing] = { ...list[existing], quantity: (Number(list[existing].quantity) || 0) + 1 };
      this.items.set(list);
      return;
    }
    const list = this.items().filter((i) => i.description.trim() || i.priceInput.trim());
    list.push({
      key: this.drafts.newKey(),
      description: saved.description,
      quantity: 1,
      priceInput: minorToInput(saved.defaultUnitPriceMinor),
    });
    this.items.set(list);
  }

  onCustomerNameChange(value: string): void {
    this.customerName.set(value);
    const match = this.savedCustomersList().find((c) => c.name.toLowerCase() === value.trim().toLowerCase());
    if (match) this.applySavedCustomer(match, true);
  }

  applySavedCustomer(customer: SavedCustomer, onlyEmpty = false): void {
    if (!onlyEmpty || !this.customerName().trim()) this.customerName.set(customer.name);
    if (!onlyEmpty || !this.customerPhone().trim()) this.customerPhone.set(customer.phone || '');
    if (!onlyEmpty || !this.customerEmail().trim()) this.customerEmail.set(customer.email || '');
    if (!onlyEmpty || !this.customerAddress().trim()) this.customerAddress.set(customer.address || '');
  }

  setDueChip(days: number | null): void {
    this.dueDate.set(days === null ? '' : addDays(todayWAT(), days));
  }

  isDueChip(days: number | null): boolean {
    if (days === null) return !this.dueDate();
    return this.dueDate() === addDays(todayWAT(), days);
  }

  /* ------------------------- Preview & drafts ------------------------- */
  openCustomerPreview(): void {
    this.dialog.open(CustomerPreviewDialogComponent, {
      data: { doc: this.previewDoc(), business: this.previewBusiness() },
      width: '580px',
      maxWidth: '96vw',
      maxHeight: '92vh',
      autoFocus: false,
    });
  }

  draftStatusText(): string {
    if (this.hasDraftError()) return 'Draft could not be saved on this device';
    if (!this.draftSavedAt()) return '';
    return `Draft saved on this device ✓ ${this.draftSavedAt()!.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }

  hasUnsavedChanges(): boolean {
    return !this.saved && this.hasDraftError() && JSON.stringify(this.formSnapshot()) !== this.lastPersistedJson;
  }

  private persistDraft(snapshot: EditorSnapshot): void {
    if (this.saved || this.restorePending() || this.loading()) return;
    if (!this.isMeaningful(snapshot)) return;
    const key = this.isEdit() ? `edit_${this.editId}` : this.draftKey();
    const local = this.drafts.writeLocal(key, snapshot);
    if (!local) {
      this.hasDraftError.set(true);
      return;
    }
    this.hasDraftError.set(false);
    this.draftSavedAt.set(new Date());
    this.lastPersistedJson = JSON.stringify(snapshot);
    if (!this.isEdit()) {
      this.invoiceService.saveDraft(this.draftKey(), snapshot).subscribe({ error: () => {} });
    }
  }

  /* ------------------------- Validation & save ------------------------- */
  private validate(): boolean {
    const fields: Record<string, string> = {};
    if (!this.isEdit() && this.isStaff() && !this.selectedLocation()) {
      fields['locationId'] = 'Choose the location you are issuing from';
    }
    if (!this.customerName().trim()) fields['customer.name'] = 'Enter the customer name';
    const phoneRaw = this.customerPhone().trim();
    if (phoneRaw && !normalizePhone(phoneRaw)) fields['customer.phone'] = 'Enter a valid phone number like 08031234567';
    const emailRaw = this.customerEmail().trim();
    if (emailRaw && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailRaw)) fields['customer.email'] = 'Enter a valid email address';

    let completeRows = 0;
    this.items().forEach((row, i) => {
      const desc = row.description.trim();
      const priceInput = row.priceInput.trim();
      if (!desc && !priceInput) return; // untouched empty row is ignored
      if (!desc) fields[`items.${i}.description`] = 'Describe this item';
      const price = parseAmountToMinor(priceInput);
      if (!priceInput || price === null) fields[`items.${i}.priceInput`] = 'Enter a valid price like 9500';
      const qty = Number(row.quantity);
      if (!Number.isFinite(qty) || qty <= 0) fields[`items.${i}.quantity`] = 'Enter a quantity of 1 or more';
      if (desc && price !== null && qty > 0) completeRows++;
    });
    if (completeRows === 0) fields['items'] = 'Add at least one item with a description and price';

    const discountRaw = this.discountInput().trim();
    const discount = discountRaw ? parseAmountToMinor(discountRaw) : 0;
    if (discount === null || discount < 0) fields['discount'] = 'Enter a valid discount amount like 500';
    else if (discount > this.totals().subTotalMinor) fields['discount'] = 'Discount cannot be more than the subtotal';

    if (!validDateOnly(this.issueDate())) fields['issueDate'] = 'Choose the invoice date';
    if (this.dueDate() && !validDateOnly(this.dueDate())) fields['dueDate'] = 'Choose a valid due date';

    this.fields.set(fields);
    const keys = Object.keys(fields);
    this.error.set(keys.length ? fields['items'] || fields['customer.name'] || fields[keys[0]] : '');
    return keys.length === 0;
  }

  private buildBody(): InvoiceSaveBody {
    const items = this.items()
      .filter((row) => row.description.trim() && parseAmountToMinor(row.priceInput) !== null)
      .map((row) => ({
        description: row.description.trim(),
        quantity: Math.round((Number(row.quantity) || 1) * 100) / 100,
        unitPriceMinor: parseAmountToMinor(row.priceInput) as number,
      }));
    const phoneRaw = this.customerPhone().trim();
    const discountRaw = this.discountInput().trim();
    return {
      documentType: this.documentType(),
      locationId: this.locationId() || null,
      customer: {
        name: this.customerName().trim(),
        phone: phoneRaw ? normalizePhone(phoneRaw) || phoneRaw : '',
        email: this.customerEmail().trim(),
        address: this.customerAddress().trim(),
      },
      issueDate: this.issueDate(),
      dueDate: this.dueDate() || null,
      items,
      discountMinor: discountRaw ? parseAmountToMinor(discountRaw) ?? 0 : 0,
      vatRate: this.vatEnabled() ? VAT_RATE : 0,
      notes: this.notes().trim(),
      saveCustomer: this.saveCustomer(),
      saveItems: this.saveItems(),
    };
  }

  save(andShare = false): void {
    if (this.saving() || this.saved) return;
    this.error.set('');
    if (!this.validate()) {
      this.toast.error(this.error() || 'Please check the highlighted fields.');
      this.mobileTab.set('form');
      // Point the user straight at the exact field that needs fixing.
      setTimeout(() => focusFirstInvalid(this.editorForm?.nativeElement, this.fields()), 60);
      return;
    }
    this.saving.set(true);
    const body = this.buildBody();

    if (this.isEdit() && this.editId) {
      this.invoiceService.update(this.editId, body).subscribe({
        next: ({ invoice }) => {
          this.saving.set(false);
          this.saved = true;
          this.drafts.clearLocal(`edit_${this.editId}`);
          this.toast.success(`${invoice.invoiceNumber} updated ✓`);
          this.afterSaved(invoice, andShare);
        },
        error: (err) => this.handleSaveError(err),
      });
      return;
    }

    if (!this.finalizeRequestId) {
      this.finalizeRequestId = `inv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }
    const key = this.draftKey();
    body.draftKey = key;
    body.clientRequestId = this.finalizeRequestId;
    this.invoiceService.create(body).subscribe({
      next: ({ invoice, next_steps }) => {
        this.saving.set(false);
        this.saved = true;
        if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
        this.drafts.clearLocal(key);
        this.drafts.clearActiveNewKey();
        const number = invoice.documentType === 'RECEIPT' ? invoice.receiptNumber || invoice.invoiceNumber : invoice.invoiceNumber;
        // Use the server's next_steps hint: when sharing is the next action, offer it right from the toast.
        const nextAction = next_steps?.next_action;
        const shareLink = next_steps?.public_link || null;
        const nextText = andShare
          ? 'Now send it to your customer.'
          : nextAction === 'share_receipt'
            ? 'Receipt ready — share it with your customer.'
            : 'Customers can open the link without an account.';
        const message = `${number} saved — it's live ✓ ${nextText}`;
        if (!andShare && shareLink) {
          this.toast.successNext(message, 'Share now', () => {
            this.dialog.open(ShareModalComponent, {
              data: { invoice, mode: 'share' },
              width: '480px',
              maxWidth: '94vw',
              maxHeight: '92vh',
              autoFocus: false,
            });
          });
        } else {
          this.toast.success(message);
        }
        this.afterSaved(invoice, andShare);
      },
      error: (err) => this.handleSaveError(err),
    });
  }

  private afterSaved(invoice: Invoice, andShare: boolean): void {
    const home = this.isStaff() ? '/staff' : '/dashboard';
    if (andShare) {
      const ref = this.dialog.open(ShareModalComponent, {
        data: { invoice, mode: 'share' },
        width: '480px',
        maxWidth: '94vw',
        autoFocus: false,
      });
      ref.afterClosed().subscribe(() => this.router.navigate([home]));
    } else {
      this.router.navigate([home]);
    }
  }

  private handleSaveError(err: unknown): void {
    this.saving.set(false);
    const info = extractApiError(err);
    if (info.code === 'PLAN_LIMIT_REACHED') {
      const data: ConfirmDialogData = {
        title: 'You’ve used all 10 free invoices this month',
        message: `${info.message} Upgrade to Starter for 50 invoices a month plus your custom logo & stamp, or Pro for unlimited invoices.`,
        confirmText: 'See plans',
        cancelText: 'Not now',
      };
      this.dialog
        .open(ConfirmDialogComponent, { data, width: '400px', maxWidth: '92vw' })
        .afterClosed()
        .subscribe((ok) => {
          if (ok) this.router.navigate(['/upgrade']);
        });
      return;
    }
    if (info.fields && Object.keys(info.fields).length) this.fields.set(info.fields);
    this.error.set(info.message);
    this.toast.error(info.message);
  }

  /* ------------------------- Template helpers ------------------------- */
  money(minor: number): string {
    return formatMoney(minor, this.currencyCode());
  }

  readableDate(value: string | null | undefined): string {
    return formatDateReadable(value);
  }

  trackByIndex(index: number): number {
    return index;
  }
}
