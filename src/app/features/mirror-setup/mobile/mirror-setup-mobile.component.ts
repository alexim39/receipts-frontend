import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { InvoiceRendererComponent } from '../../../shared/invoice-renderer/invoice-renderer';
import { ErrorStateComponent } from '../../../shared/error-state/error-state';
import { PermissionDeniedComponent } from '../../../shared/permission-denied/permission-denied';
import { UiIconComponent } from '../../../shared/ui-icon/ui-icon';
import { MirrorSetupPage } from '../mirror-setup';

/**
 * Native mobile mirror-setup view (phones & tablets <960px).
 * Inherits all state, validation, Paystack lookup, uploads, drafts and save logic from
 * MirrorSetupPage so every feature in the desktop version works here; only presentation
 * (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-mirror-setup-mobile',
  standalone: true,
  imports: [FormsModule, RouterLink, InvoiceRendererComponent, ErrorStateComponent, PermissionDeniedComponent, UiIconComponent],
  templateUrl: './mirror-setup-mobile.html',
  styleUrls: ['../mirror-setup.scss', '../../../mobile/reused-mobile.scss', './mirror-setup-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MirrorSetupMobileComponent extends MirrorSetupPage {
  /** Full-screen preview replaces the wizard chrome once data has loaded. */
  readonly previewVisible = computed(() => !this.loading() && !this.loadError() && this.mobileTab() === 'preview');

  /** Step tabs always return to the edit view. */
  goToStepAndEdit(step: 1 | 2 | 3): void {
    this.goToStep(step);
    this.mobileTab.set('form');
  }

  openPreview(mode?: 'invoice' | 'public'): void {
    if (mode) this.previewMode.set(mode);
    this.mobileTab.set('preview');
  }

  closePreview(): void {
    this.mobileTab.set('form');
  }
}
