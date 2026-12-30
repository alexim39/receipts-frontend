import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { BusinessService } from '../../core/business.service';
import { ToastService } from '../../core/toast.service';
import { DraftService } from '../../core/draft.service';
import { extractApiError } from '../../core/http.utils';
import { compressImageFile } from '../../core/image-compress';
import { normalizePhone } from '../../core/phone.utils';
import { formatMoney, parseAmountToMinor, minorToInput } from '../../core/money.utils';
import {
  BRAND_COLORS,
  BusinessPreset,
  CURRENCIES,
  FOOTER_DEFAULT,
  LAYOUTS,
  PRESETS,
  SAMPLE_BUSINESS,
  currencySymbol,
  defaultTemplateConfig,
} from '../../core/constants';
import { LayoutStyle, SavedItem } from '../../core/models';
import { previewSignature, resolveSignatureConfig } from '../../core/signature.utils';
import { InvoiceRendererComponent, RenderableBusiness, RenderableDoc } from '../../shared/invoice-renderer/invoice-renderer';

@Component({
  selector: 'app-mirror-setup',
  standalone: true,
  imports: [FormsModule, RouterLink, InvoiceRendererComponent],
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

  readonly layouts = LAYOUTS;
  readonly presets = PRESETS;
  readonly colors = BRAND_COLORS;
  readonly currencies = CURRENCIES;
  readonly footerDefault = FOOTER_DEFAULT;
  readonly symbols = (code: string) => currencySymbol(code);
  readonly money = formatMoney;

  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly saving = signal(false);
  readonly error = signal('');
  readonly fields = signal<Record<string, string>>({});
  readonly step = signal<1 | 2 | 3>(1);
  readonly mobileTab = signal<'form' | 'preview'>('form');
  readonly previewMode = signal<'invoice' | 'public'>('invoice');
  readonly uploading = signal<'logo' | 'stamp' | null>(null);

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

  readonly isPro = computed(() => this.auth.isPro());
  readonly presetItemsCount = computed(() => this.savedItems().length);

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

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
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
      },
      error: (err) => {
        this.loading.set(false);
        this.loadError.set(extractApiError(err).message);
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
    if (t.layoutStyle) this.layoutStyle.set(t.layoutStyle);
    if (t.primaryColor) this.primaryColor.set(t.primaryColor);
    if (t.showBorderGrid !== undefined) this.showBorderGrid.set(t.showBorderGrid);
    if (t.headerAlignment) this.headerAlignment.set(t.headerAlignment);
    if (t.footerNote) this.footerNote.set(t.footerNote);
    if (this.savedItems().length === 0) {
      this.savedItems.set(preset.items.map((i) => ({ ...i })));
    }
    this.toast.success(`${preset.name} preset applied — edit anything you like`);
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
    if (!this.isPro()) {
      this.toast.error(
        kind === 'logo'
          ? 'Custom logo is a Pro feature. Upgrade to add yours.'
          : 'Custom stamp or signature is a Pro feature. Upgrade to add yours.'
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
      this.businessService.uploadMedia(kind, compressed.dataUrl).subscribe({
        next: ({ url }) => {
          this.uploading.set(null);
          if (kind === 'logo') this.logoUrl.set(url);
          else this.stampUrl.set(url);
          this.toast.success(kind === 'logo' ? 'Logo added ✓' : 'Stamp or signature added ✓');
          this.businessService.get().subscribe({ error: () => {} });
        },
        error: (err) => {
          this.uploading.set(null);
          this.toast.error(extractApiError(err).message);
        },
      });
    } catch (err) {
      this.uploading.set(null);
      this.toast.error(err instanceof Error ? err.message : 'That image could not be processed. Please try another photo.');
    }
  }

  removeImage(kind: 'logo' | 'stamp'): void {
    if (kind === 'logo') this.logoUrl.set(null);
    else this.stampUrl.set(null);
    if (this.auth.business()) {
      this.businessService.deleteMedia(kind).subscribe({
        next: () => this.toast.info(kind === 'logo' ? 'Logo removed' : 'Stamp removed'),
        error: () => {},
      });
    }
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
    if (!this.businessName().trim()) errs['businessName'] = 'Enter your business name';
    if (!this.address().trim()) errs['address'] = 'Enter your business address';
    if (Object.keys(errs).length) {
      this.fields.set(errs);
      this.error.set(Object.values(errs)[0]);
      this.step.set(1);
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
      // Pro uploads are sent as-is; a downgraded free account may only keep (or remove) an
      // existing upload — the server rejects any new non-null URL with 403 PRO_FEATURE.
      logoUrl: this.isPro()
        ? this.logoUrl()
        : this.logoUrl() && this.auth.business()?.logoUrl === this.logoUrl()
          ? this.logoUrl()
          : null,
      stampOrSignatureUrl: this.isPro()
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
    if (this.saving()) return;
    this.error.set('');
    this.saving.set(true);
    const ok = await this.saveInternal(complete);
    this.saving.set(false);
    if (!ok) return;
    if (complete) {
      this.toast.success(complete && this.auth.business() ? 'Template saved — your invoice will look like this ✓' : 'Saved ✓');
      this.router.navigate(['/dashboard']);
    } else {
      this.toast.success('Saved ✓ Your receipt style is up to date.');
    }
  }

  skip(): void {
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
