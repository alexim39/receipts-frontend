import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { PwaInstallService, PwaInstallSource } from '../../core/pwa-install.service';
import { UiIconComponent } from '../ui-icon/ui-icon';

/**
 * Visible "Download app" / "Install" button for browser users. Hidden automatically once the app
 * is installed / running in standalone mode. Opens the native install prompt where available,
 * otherwise a platform-specific install guide.
 */
@Component({
  selector: 'app-install-button',
  standalone: true,
  imports: [UiIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.compact]': 'compact()',
    '[class.ghost]': 'ghost()',
  },
  template: `
    @if (pwa.showInstallCta()) {
      <button
        type="button"
        class="btn install-btn"
        [class.btn-sm]="!large()"
        [class.btn-lg]="large()"
        [class.btn-primary]="primary()"
        [class.btn-outline]="!primary()"
        (click)="pwa.promptInstall(source())"
        [attr.aria-label]="ariaLabel() || label()"
      >
        <app-ui-icon class="install-ico" name="download" />
        <span class="install-label-full">{{ label() }}</span>
        <span class="install-label-short">{{ shortLabel() }}</span>
      </button>
    }
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }
      .install-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        white-space: nowrap;
        font-weight: 700;
        min-height: 38px;
        width: 100%;
      }
      .install-ico {
        font-size: 16px;
      }
      .install-label-short {
        display: none;
      }
      @media (max-width: 1180px) {
        :host(.compact) .install-label-full {
          display: none;
        }
        :host(.compact) .install-label-short {
          display: inline;
        }
      }
      :host(.ghost) .install-btn {
        background: transparent;
        border-color: transparent;
        box-shadow: none;
      }
    `,
  ],
})
export class InstallAppButtonComponent {
  readonly pwa = inject(PwaInstallService);
  readonly label = input('Download app');
  readonly shortLabel = input('Install');
  readonly primary = input(false);
  readonly large = input(false);
  readonly ghost = input(false);
  readonly compact = input(false);
  readonly source = input<PwaInstallSource>('unknown');
  readonly ariaLabel = input('');
}
