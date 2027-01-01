import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnInit, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { HttpEventType } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { BusinessService } from '../../core/business.service';
import { ToastService } from '../../core/toast.service';
import { DraftService } from '../../core/draft.service';
import { describeError, extractApiError, focusFirstInvalid } from '../../core/http.utils';
import { compressImageFile } from '../../core/image-compress';
import { normalizePhone } from '../../core/phone.utils';
import { formatMoney, parseAmountToMinor, minorToInput } from '../../core/money.utils';
import {
  BRAND_COLORS,
  CURRENCIES,
  FOOTER_DEFAULT,
  LAYOUTS,
  LAYOUT_BY_ID,
  LayoutOption,
  SAMPLE_BUSINESS,
  currencySymbol,
  defaultTemplateConfig,
  isKnownLayout,
  requiredPlanLabel,
} from '../../core/constants';
import { BusinessPreset, PRESETS } from '../../core/business-presets';
import { Business, LayoutStyle, SavedItem } from '../../core/models';
import { previewSignature, resolveSignatureConfig } from '../../core/signature.utils';
import { InvoiceRendererComponent, RenderableBusiness, RenderableDoc } from '../../shared/invoice-renderer/invoice-renderer';
import { ErrorStateComponent } from '../../shared/error-state/error-state';
import { PermissionDeniedComponent } from '../../shared/permission-denied/permission-denied';
import { UiIconComponent } from '../../shared/ui-icon/ui-icon';

interface LayoutGroupView {
  key: 'base' | 'pro' | 'business';
  label: string;
  hint: string;
  items: Array<LayoutOption & { locked: boolean }>;
}

@Component({
  selector: 'app-mirror-setup',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    InvoiceRendererComponent,
    ErrorStateComponent,
    PermissionDeniedComponent,
    UiIconComponent,
  ],
  templateUrl: './mirror-setup.html',
  styleUrl: './mirror-setup.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MirrorSetupPage implements OnInit {
  readonly auth = inject(AuthService);
  private businessService = inject(BusinessService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private drafts = inject(DraftService);
  private destroyRef = inject(DestroyRef);

  @ViewChild('mirrorForm') mirrorForm?: ElementRef<HTMLElement>;

  readonly presets = PRESETS;
  readonly classicFallback = LAYOUT_BY_ID['classic-booklet'];
  readonly requiredPlanLabel = requiredPlanLabel;
  readonly colors = BRAND_COLORS;
  readonly currencies = CURRENCIES;
  readonly footerDefault = FOOTER_DEFAULT;
  readonly symbols = (code: string) => currencySymbol(code);
  readonly money = formatMoney;

  readonly loading = signal(true);
  readonly loadError = signal<unknown>(null);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly fields = signal<Record<string, string>>({});
  readonly step = signal<1 | 2 | 3>(1);
  readonly mobileTab = signal<'form' | 'preview'>('form');
  readonly previewMode = signal<'invoice' | 'public'>('invoice');
  readonly uploading = signal<'logo' | 'stamp' | null>(null);
  readonly uploadProgress = signal(0);
  readonly pendingDraft = signal<any | null>(null);
  readonly restorePending = signal(false);
  private formReady = signal(false);
  private savedOnce = false;
  private autosaveTimer: ReturnType<typeof setTimeout> | null = null;

  readonly businessName = signal('');
  readonly tagline = signal('');
  readonly address = signal('');
  readonly phones = signal<string[]>(['']);
  readonly email = signal('');
  readonly rcNumber = signal('');
  readonly currencyCode = signal('NGN');
  readonly logoUrl = signal<string | null>(null);
  readonly stampUrl = signal<string | null>(null);

  readonly layoutStyle = signal<LayoutStyle>('classic-booklet');
  /** Layout currently stored on the business profile (used to allow keeping a downgraded design). */
  readonly savedLayout = signal<LayoutStyle>('classic-booklet');
  readonly primaryColor = signal('#008751');
  readonly headerAlignment = signal<'left' | 'center'>('center');
  readonly showBorderGrid = signal(true);
  readonly showWatermark = signal(true);
  readonly bankName = signal('');
  readonly accountName = signal('');
  readonly accountNumber = signal('');
  readonly footerNote = signal(FOOTER_DEFAULT);

  readonly savedItems = signal<SavedItem[]>([]);
  readonly newItemDescription = signal('');
  readonly newItemPrice = signal('');

  readonly canCustomBrand = this.auth.canCustomBrand;
  readonly presetItemsCount = computed(() => this.savedItems().length);

  /** True when the signed-in plan (trial-aware effectivePlan) includes this design. */
  private layoutIncluded(layout: LayoutOption | null | undefined): boolean {
    if (!layout) return false;
    if (layout.requiredPlan === 'pro') return this.auth.canUsePremiumTemplates();
    if (layout.requiredPlan === 'business') return this.auth.canUseBusinessTemplates();
    return true;
  }

  /** Grouped template picker: base designs, Pro designs and the Business-exclusive design. */
  readonly layoutGroups = computed<LayoutGroupView[]>(() => {
    const premium = this.auth.canUsePremiumTemplates();
    const business = this.auth.canUseBusinessTemplates();
    const decorate = (l: LayoutOption) => ({ ...l, locked: !this.layoutIncluded(l) });
    return [
      {
        key: 'base',
        label: 'Base designs',
        hint: 'Included on every plan, including Free.',
        items: LAYOUTS.filter((l) => l.requiredPlan === 'free').map(decorate),
      },
      {
        key: 'pro',
        label: premium ? 'Pro designs — included in your plan' : 'Pro designs — preview free, upgrade to use',
        hint: premium
          ? 'Included in Pro, Business and your 14-day Pro trial.'
          : 'Tap any design to preview it on the right. Upgrade to Pro to save it and use it on real invoices.',
        items: LAYOUTS.filter((l) => l.requiredPlan === 'pro').map(decorate),
      },
      {
        key: 'business',
        label: business ? 'Business designs — included in your plan' : 'Business designs — preview only',
        hint: business
          ? 'Exclusive to Business: Heritage Booklet and Noir Prestige.'
          : 'Exclusive to Business: Heritage Booklet and Noir Prestige. Preview them free, then upgrade to save and use them on real invoices.',
        items: LAYOUTS.filter((l) => l.requiredPlan === 'business').map(decorate),
      },
    ];
  });

  readonly selectedLayout = computed<LayoutOption>(() => LAYOUT_BY_ID[this.layoutStyle()] || this.classicFallback);
  readonly selectedLayoutLocked = computed(() => !this.layoutIncluded(this.selectedLayout()));
  /** Locked design that is NOT the saved profile choice: preview-only, saving is blocked. */
  readonly previewOnly = computed(() => this.selectedLayoutLocked() && this.layoutStyle() !== this.savedLayout());
  /** Saved premium design on a downgraded/expired account: keep it, new invoices fall back to Classic. */
  readonly keepSavedLocked = computed(() => this.selectedLayoutLocked() && this.layoutStyle() === this.savedLayout());

  readonly previewCaption = computed(() => {
    if (this.previewOnly()) {
      const l = this.selectedLayout();
      return `Preview only — ${l.name} is a ${requiredPlanLabel(l.requiredPlan)} design. Upgrade to ${requiredPlanLabel(l.requiredPlan)} to use it on real invoices.`;
    }
    if (this.keepSavedLocked()) {
      const l = this.selectedLayout();
      return `Saved design preview — new invoices use ${this.classicFallback.name} until you upgrade to ${requiredPlanLabel(l.requiredPlan)}.`;
    }
    return this.previewMode() === 'public'
      ? 'This is exactly what your customer sees when they open the link.'
      : 'Updates as you type — your real invoices use this design.';
  });

  readonly upgradeLinkText = computed(() => {
    const plan = requiredPlanLabel(this.selectedLayout().requiredPlan);
    return this.keepSavedLocked()
      ? `Upgrade to ${plan} to use it on new invoices`
      : `Upgrade to ${plan} to use this design`;
  });

  readonly previewConfig = computed(() =>
    defaultTemplateConfig({
      layoutStyle: this.layoutStyle(),
      primaryColor: this.primaryColor(),
      headerAlignment: this.headerAlignment(),
      showBorderGrid: this.showBorderGrid(),
      showWatermark: this.showWatermark(),
      bankDetails: {
        bankName: this.bankName(),
        accountName: this.accountName(),
        accountNumber: this.accountNumber(),
      },
      footerNote: this.footerNote(),
    })
  );

  readonly previewBusiness = computed<RenderableBusiness>(() => ({
    businessName: this.businessName() || 'Your Business Name',
    tagline: this.tagline(),
    address: this.address(),
    phones: this.phones().filter((p) => !!p.trim()),
    email: this.email(),
    rcNumber: this.rcNumber(),
    logoUrl: this.logoUrl(),
    stampOrSignatureUrl: this.stampUrl(),
    templateConfig: this.previewConfig(),
    signature: previewSignature(resolveSignatureConfig(this.auth.user(), this.auth.business())),
  }));

  readonly previewDoc = computed<RenderableDoc>(() => {
    const items = this.savedItems().slice(0, 3).map((item, i) => ({
      description: item.description,
      quantity: i === 0 ? 2 : 1,
      unitPriceMinor: item.defaultUnitPriceMinor,
    }));
    const docItems = items.length
      ? items
      : [
          { description: 'Cement (50kg bag)', quantity: 2, unitPriceMinor: 950000 },
          { description: 'PVC Pipe 1 inch', quantity: 1, unitPriceMinor: 320000 },
        ];
    return {
      documentType: 'INVOICE',
      invoiceNumber: 'INV-0001',
      status: this.previewMode() === 'public' ? 'UNPAID' : 'UNPAID',
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: null,
      customer: { name: 'Adeola Furniture Stores', address: '22 Mosque Street, Aba' },
      items: docItems,
      discountMinor: 0,
      vatRate: 0,
      currencyCode: this.currencyCode(),
    };
  });

  constructor() {
    // Autosave the setup form on this device (sessionStorage) so session expiry or an
    // accidental navigation never loses what the user typed.
    effect((onCleanup) => {
      const snap = this.formSnapshot();
      if (!this.formReady() || this.loading() || this.restorePending() || this.savedOnce) return;
      if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
      this.autosaveTimer = setTimeout(() => this.drafts.writeMirrorDraft(snap), 600);
      onCleanup(() => {
        if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
      });
    });
    this.destroyRef.onDestroy(() => {
      if (this.autosaveTimer) clearTimeout(this.autosaveTimer);
    });
  }

  ngOnInit(): void {
    // Flush the form synchronously before a session-expiry sign-out.
    this.auth.registerBeforeSignOut(() => {
      if (this.formReady() && !this.savedOnce) this.drafts.writeMirrorDraft(this.formSnapshot());
    });
    this.load();
  }

  private formSnapshot(): any {
    return {
      businessName: this.businessName(),
      tagline: this.tagline(),
      address: this.address(),
      phones: [...this.phones()],
      email: this.email(),
      rcNumber: this.rcNumber(),
      currencyCode: this.currencyCode(),
      layoutStyle: this.layoutStyle(),
      primaryColor: this.primaryColor(),
      headerAlignment: this.headerAlignment(),
      showBorderGrid: this.showBorderGrid(),
      showWatermark: this.showWatermark(),
      bankName: this.bankName(),
      accountName: this.accountName(),
      accountNumber: this.accountNumber(),
      footerNote: this.footerNote(),
      savedItems: this.savedItems().map((i) => ({ ...i })),
    };
  }

  private applySnapshot(data: any): void {
    if (!data || typeof data !== 'object') return;
    if (typeof data.businessName === 'string') this.businessName.set(data.businessName);
    if (typeof data.tagline === 'string') this.tagline.set(data.tagline);
    if (typeof data.address === 'string') this.address.set(data.address);
    if (Array.isArray(data.phones)) this.phones.set(data.phones.length ? [...data.phones] : ['']);
    if (typeof data.email === 'string') this.email.set(data.email);
    if (typeof data.rcNumber === 'string') this.rcNumber.set(data.rcNumber);
    if (typeof data.currencyCode === 'string') this.currencyCode.set(data.currencyCode);
    if (isKnownLayout(data.layoutStyle)) this.layoutStyle.set(data.layoutStyle);
    if (typeof data.primaryColor === 'string') this.primaryColor.set(data.primaryColor);
    if (data.headerAlignment === 'left' || data.headerAlignment === 'center') this.headerAlignment.set(data.headerAlignment);
    if (typeof data.showBorderGrid === 'boolean') this.showBorderGrid.set(data.showBorderGrid);
    if (typeof data.showWatermark === 'boolean') this.showWatermark.set(data.showWatermark);
    if (typeof data.bankName === 'string') this.bankName.set(data.bankName);
    if (typeof data.accountName === 'string') this.accountName.set(data.accountName);
    if (typeof data.accountNumber === 'string') this.accountNumber.set(data.accountNumber);
    if (typeof data.footerNote === 'string') this.footerNote.set(data.footerNote);
    if (Array.isArray(data.savedItems)) {
      this.savedItems.set(
        data.savedItems
          .filter((i: any) => i && typeof i.description === 'string' && Number.isInteger(i.defaultUnitPriceMinor))
          .map((i: any) => ({ description: i.description, defaultUnitPriceMinor: i.defaultUnitPriceMinor }))
      );
    }
  }

  restoreMirrorDraft(): void {
    const draft = this.pendingDraft();
    if (!draft) return;
    this.applySnapshot(draft);
    this.pendingDraft.set(null);
    this.restorePending.set(false);
    this.toast.success('Draft restored ✓');
  }

  discardMirrorDraft(): void {
    this.drafts.clearMirrorDraft();
    this.pendingDraft.set(null);
    this.restorePending.set(false);
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.businessService.get().subscribe({
      next: ({ business }) => {
        if (business) {
          this.businessName.set(business.businessName || '');
          this.tagline.set(business.tagline || '');
          this.address.set(business.address || '');
          this.phones.set(business.phones?.length ? [...business.phones] : ['']);
          this.email.set(business.email || '');
          this.rcNumber.set(business.rcNumber || '');
          this.currencyCode.set(business.currencyCode || 'NGN');
          this.logoUrl.set(business.logoUrl || null);
          this.stampUrl.set(business.stampOrSignatureUrl || null);
          const t = defaultTemplateConfig(business.templateConfig || {});
          this.layoutStyle.set(t.layoutStyle);
          this.savedLayout.set(t.layoutStyle);
          this.primaryColor.set(t.primaryColor);
          this.headerAlignment.set(t.headerAlignment);
          this.showBorderGrid.set(t.showBorderGrid);
          this.showWatermark.set(t.showWatermark);
          this.bankName.set(t.bankDetails.bankName);
          this.accountName.set(t.bankDetails.accountName);
          this.accountNumber.set(t.bankDetails.accountNumber);
          this.footerNote.set(t.footerNote);
          this.savedItems.set([...(business.savedItems || [])]);
        }
        this.loading.set(false);
        this.formReady.set(true);
        const draft = this.drafts.readMirrorDraft();
        if (draft && draft.data && typeof draft.data === 'object') {
          const savedJson = JSON.stringify(this.formSnapshot());
          const draftJson = JSON.stringify({ ...this.formSnapshot(), ...draft.data });
          if (savedJson !== draftJson) {
            this.pendingDraft.set(draft.data);
            this.restorePending.set(true);
          }
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.loadError.set(err);
      },
    });
  }

  /* ------------------------- Phones ------------------------- */
  updatePhone(index: number, value: string): void {
    const list = [...this.phones()];
    list[index] = value;
    this.phones.set(list);
  }

  addPhone(): void {
    if (this.phones().length >= 5) {
      this.toast.info('You can add up to 5 phone numbers.');
      return;
    }
    this.phones.set([...this.phones(), '']);
  }

  removePhone(index: number): void {
    const list = this.phones().filter((_, i) => i !== index);
    this.phones.set(list.length ? list : ['']);
  }

  /* ------------------------- Presets ------------------------- */
  applyPreset(preset: BusinessPreset): void {
    if (!this.tagline().trim()) this.tagline.set(preset.tagline);
    const t = preset.template;
    let lockedPresetLayout: LayoutOption | null = null;
    if (t.layoutStyle) {
      const option = LAYOUT_BY_ID[t.layoutStyle];
      if (option && this.layoutIncluded(option)) this.layoutStyle.set(t.layoutStyle);
      else if (option) lockedPresetLayout = option;
    }
    if (t.primaryColor) this.primaryColor.set(t.primaryColor);
    if (t.showBorderGrid !== undefined) this.showBorderGrid.set(t.showBorderGrid);
    if (t.headerAlignment) this.headerAlignment.set(t.headerAlignment);
    if (t.footerNote) this.footerNote.set(t.footerNote);
    if (this.savedItems().length === 0) {
      this.savedItems.set(preset.items.map((i) => ({ ...i })));
    }
    if (lockedPresetLayout) {
      this.toast.info(
        `${preset.name} preset applied. Its ${lockedPresetLayout.name} layout is a ${requiredPlanLabel(lockedPresetLayout.requiredPlan)} design — preview it in step 3 or upgrade to use it.`
      );
    } else {
      this.toast.success(`${preset.name} preset applied — edit anything you like`);
    }
  }

  loadSample(): void {
    const s = SAMPLE_BUSINESS;
    this.businessName.set(s.businessName);
    this.tagline.set(s.tagline);
    this.address.set(s.address);
    this.phones.set([...s.phones]);
    this.email.set(s.email);
    this.rcNumber.set(s.rcNumber);
    this.currencyCode.set(s.currencyCode);
    const t = defaultTemplateConfig(s.templateConfig);
    this.layoutStyle.set(t.layoutStyle);
    this.primaryColor.set(t.primaryColor);
    this.headerAlignment.set(t.headerAlignment);
    this.showBorderGrid.set(t.showBorderGrid);
    this.showWatermark.set(t.showWatermark);
    this.bankName.set(t.bankDetails.bankName);
    this.accountName.set(t.bankDetails.accountName);
    this.accountNumber.set(t.bankDetails.accountNumber);
    this.footerNote.set(t.footerNote);
    this.savedItems.set(s.savedItems.map((i) => ({ ...i })));
    this.toast.success('Sample business loaded — edit anything you like');
  }

  /* ------------------------- Media ------------------------- */
  async onFileSelected(event: Event, kind: 'logo' | 'stamp'): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    if (!this.canCustomBrand()) {
      this.toast.error(
        kind === 'logo'
          ? 'Custom logo is available on Starter and above. Upgrade to add yours.'
          : 'Custom stamp or signature is available on Starter and above. Upgrade to add yours.'
      );
      return;
    }
    this.error.set('');
    if (!this.businessName().trim() || !this.address().trim()) {
      this.error.set('Enter your business name and address in Step 1 first, then add your image.');
      this.step.set(1);
      return;
    }
    this.uploading.set(kind);
    try {
      const compressed = await compressImageFile(file);
      const saved = await this.saveInternal(false);
      if (!saved) {
        this.uploading.set(null);
        return;
      }
      this.uploadProgress.set(0);
      this.businessService.uploadMediaProgress(kind, compressed.dataUrl).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress.set(Math.min(99, Math.round((event.loaded / event.total) * 100)));
          } else if (event.type === HttpEventType.Response && event.body) {
            this.uploadProgress.set(100);
            this.uploading.set(null);
            if (kind === 'logo') this.logoUrl.set(event.body.url);
            else this.stampUrl.set(event.body.url);
            this.toast.success(
              kind === 'logo'
                ? 'Logo added ✓ Saved on your profile — your receipts show it.'
                : 'Stamp or signature added ✓ It now replaces the typed digital signature on your receipts.'
            );
            this.businessService.get().subscribe({
              next: ({ business }) => {
                // Uploading a stamp/signature image switches the automatic typed digital signature OFF
                // so the uploaded image is used (the checkbox in Account → Digital signature toggles between them).
                if (kind === 'stamp') this.setAutoSignature(business, false);
              },
              error: () => {},
            });
          }
        },
        error: (err) => {
          this.uploading.set(null);
          this.uploadProgress.set(0);
          const copy = describeError(err);
          this.toast.error(copy.fix || copy.what);
        },
      });
    } catch (err) {
      this.uploading.set(null);
      this.uploadProgress.set(0);
      this.toast.error(err instanceof Error ? err.message : 'That image could not be processed. Please try another photo.');
    }
  }

  removeImage(kind: 'logo' | 'stamp'): void {
    if (kind === 'logo') this.logoUrl.set(null);
    else this.stampUrl.set(null);
    if (this.auth.business()) {
      this.businessService.deleteMedia(kind).subscribe({
        next: ({ business }) => {
          this.toast.info(
            kind === 'logo' ? 'Logo removed' : 'Stamp removed — the typed digital signature is used on your receipts again.'
          );
          // Without an uploaded image the automatic typed digital signature becomes active again.
          if (kind === 'stamp') this.setAutoSignature(business, true);
        },
        error: () => {},
      });
    }
  }

  /** Persist the "Use automatic digital signature" choice (Account → Digital signature checkbox). */
  private setAutoSignature(business: Business | null, enabled: boolean): void {
    if (!business) return;
    if (business.signatureConfig?.enabled === enabled) return;
    this.businessService
      .save({
        businessName: business.businessName,
        tagline: business.tagline,
        address: business.address,
        phones: business.phones,
        email: business.email,
        rcNumber: business.rcNumber,
        currencyCode: business.currencyCode,
        logoUrl: business.logoUrl,
        stampOrSignatureUrl: business.stampOrSignatureUrl,
        templateConfig: business.templateConfig,
        savedItems: business.savedItems,
        savedCustomers: business.savedCustomers,
        signatureConfig: { enabled },
      })
      .subscribe({
        error: () =>
          this.toast.error(
            'Image saved, but the signature mode could not be switched automatically — open Account → Digital signature to switch.'
          ),
      });
  }

  /* ------------------------- Saved items ------------------------- */
  addSavedItem(): void {
    const description = this.newItemDescription().trim();
    const price = parseAmountToMinor(this.newItemPrice());
    if (!description) {
      this.toast.error('Describe the item first.');
      return;
    }
    if (price === null) {
      this.toast.error('Enter a valid price like 9500.');
      return;
    }
    if (this.savedItems().length >= 50) {
      this.toast.info('You can save up to 50 items.');
      return;
    }
    const existingIndex = this.savedItems().findIndex((i) => i.description.toLowerCase() === description.toLowerCase());
    const next = [...this.savedItems()];
    if (existingIndex >= 0) next[existingIndex] = { description, defaultUnitPriceMinor: price };
    else next.push({ description, defaultUnitPriceMinor: price });
    this.savedItems.set(next);
    this.newItemDescription.set('');
    this.newItemPrice.set('');
  }

  removeSavedItem(index: number): void {
    this.savedItems.set(this.savedItems().filter((_, i) => i !== index));
  }

  itemPriceLabel(item: SavedItem): string {
    return formatMoney(item.defaultUnitPriceMinor, this.currencyCode());
  }

  /* ------------------------- Template picker ------------------------- */
  selectLayout(id: LayoutStyle): void {
    this.layoutStyle.set(id);
    this.error.set('');
  }

  useClassicLayout(): void {
    this.selectLayout('classic-booklet');
  }

  /* ------------------------- Save ------------------------- */
  private buildPayload(complete: boolean) {
    const rawPhones = this.phones().map((p) => p.trim()).filter(Boolean);
    const normalized: string[] = [];
    const phoneErrors: Record<string, string> = {};
    rawPhones.forEach((p, i) => {
      const n = normalizePhone(p);
      if (!n) phoneErrors[`phones.${i}`] = 'Enter a valid phone number like 08031234567';
      else if (!normalized.includes(n)) normalized.push(n);
    });
    const errs: Record<string, string> = { ...phoneErrors };
    if (!this.businessName().trim()) errs['businessName'] = 'Enter your business name, e.g. Chinedu & Sons Building Materials';
    if (!this.address().trim()) errs['address'] = 'Enter your business address, e.g. 14 Market Road, Aba';
    const emailRaw = this.email().trim();
    if (emailRaw && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailRaw)) {
      errs['email'] = 'Enter a valid email address like sales@myshop.ng, or leave it blank';
    }
    if (Object.keys(errs).length) {
      this.fields.set(errs);
      this.error.set(Object.values(errs)[0]);
      this.step.set(1);
      // Point at the exact field that needs fixing.
      setTimeout(() => focusFirstInvalid(this.mirrorForm?.nativeElement, errs), 80);
      return null;
    }
    this.fields.set({});
    return {
      businessName: this.businessName().trim(),
      tagline: this.tagline().trim(),
      address: this.address().trim(),
      phones: normalized,
      email: this.email().trim(),
      rcNumber: this.rcNumber().trim(),
      currencyCode: this.currencyCode(),
      // Starter+ uploads are sent as-is; a downgraded Free account may only keep (or remove) an
      // existing upload — the server rejects any new non-null URL with 403 PRO_FEATURE.
      logoUrl: this.canCustomBrand()
        ? this.logoUrl()
        : this.logoUrl() && this.auth.business()?.logoUrl === this.logoUrl()
          ? this.logoUrl()
          : null,
      stampOrSignatureUrl: this.canCustomBrand()
        ? this.stampUrl()
        : this.stampUrl() && this.auth.business()?.stampOrSignatureUrl === this.stampUrl()
          ? this.stampUrl()
          : null,
      templateConfig: {
        layoutStyle: this.layoutStyle(),
        primaryColor: this.primaryColor(),
        headerAlignment: this.headerAlignment(),
        showBorderGrid: this.showBorderGrid(),
        showWatermark: this.showWatermark(),
        bankDetails: {
          bankName: this.bankName().trim(),
          accountName: this.accountName().trim(),
          accountNumber: this.accountNumber().trim(),
        },
        footerNote: this.footerNote().trim(),
      },
      savedItems: this.savedItems().slice(0, 50),
      ...(complete ? { onboardingCompleted: true } : {}),
    };
  }

  private saveInternal(complete: boolean): Promise<boolean> {
    if (this.previewOnly()) {
      const l = this.selectedLayout();
      const message = `${l.name} is preview only — choose an included design or upgrade to ${requiredPlanLabel(l.requiredPlan)} before saving.`;
      this.error.set(message);
      this.toast.error(message);
      return Promise.resolve(false);
    }
    const payload = this.buildPayload(complete);
    if (!payload) return Promise.resolve(false);
    return new Promise((resolve) => {
      this.businessService.save(payload).subscribe({
        next: () => resolve(true),
        error: (err) => {
          const info = extractApiError(err);
          this.error.set(info.message);
          this.fields.set(info.fields || {});
          this.toast.error(info.message);
          resolve(false);
        },
      });
    });
  }

  async save(complete: boolean): Promise<void> {
    if (this.saving() || this.previewOnly()) return;
    // Capture the design being saved: the user may change the preview while the request is in flight.
    const layoutAtSave = this.layoutStyle();
    const savedLockedDesign = !this.layoutIncluded(LAYOUT_BY_ID[layoutAtSave]);
    this.error.set('');
    this.saving.set(true);
    const ok = await this.saveInternal(complete);
    this.saving.set(false);
    if (!ok) return;
    this.savedLayout.set(layoutAtSave);
    this.savedOnce = true;
    this.drafts.clearMirrorDraft();
    this.restorePending.set(false);
    this.pendingDraft.set(null);
    const lockedNotice = 'Saved ✓ Profile updated. New invoices will use Classic receipt booklet until you upgrade.';
    if (complete) {
      this.toast.success(savedLockedDesign ? lockedNotice : 'Template saved ✓ Every new invoice will use this design — it’s live now.');
      this.router.navigate(['/dashboard']);
    } else {
      this.toast.success(savedLockedDesign ? lockedNotice : 'Saved ✓ Your receipt style is up to date. New invoices will use it.');
    }
  }

  skip(): void {
    this.drafts.clearMirrorDraft();
    this.router.navigate(['/dashboard']);
  }

  next(): void {
    if (this.step() < 3) {
      this.step.set((this.step() + 1) as 1 | 2 | 3);
      this.mobileTab.set('form');
    }
  }

  back(): void {
    if (this.step() > 1) this.step.set((this.step() - 1) as 1 | 2 | 3);
  }

  goToStep(step: 1 | 2 | 3): void {
    this.step.set(step);
  }
}
