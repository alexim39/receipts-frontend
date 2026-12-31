import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PwaInstallService } from '../../core/pwa-install.service';
import { UiIconComponent } from '../ui-icon/ui-icon';

/** Prominent, dismissible download banner shown below the header on phones/tablets. */
@Component({
  selector: 'app-install-banner',
  standalone: true,
  imports: [UiIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pwa.showInstallBanner()) {
      <div class="install-banner-wrap no-print">
        <div class="install-banner" role="region" aria-label="Download the Receipts.online app">
          <img class="ib-icon" src="icons/icon-192.png" alt="" width="42" height="42" />
          <div class="ib-copy">
            <strong class="ib-title-long">Get the Receipts.online app</strong>
            <strong class="ib-title-short">Get the app</strong>
            <span class="ib-sub">Full-screen, faster &amp; works offline — free.</span>
          </div>
          <button type="button" class="btn btn-primary btn-sm ib-cta" (click)="pwa.promptInstall('banner')" aria-label="Download the Receipts.online app">
            <app-ui-icon name="download" />
            <span>Download</span>
          </button>
          <button type="button" class="ib-close" aria-label="Dismiss app download banner" (click)="pwa.dismissBanner()">✕</button>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .install-banner-wrap {
        padding: 8px 12px 0;
        background: transparent;
      }
      .install-banner {
        max-width: 1120px;
        margin: 0 auto;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 10px;
        border-radius: 14px;
        background: linear-gradient(135deg, var(--accent-bg) 0%, var(--card-2) 100%);
        border: 1px solid var(--accent-border);
        box-shadow: var(--shadow-card);
      }
      .ib-icon {
        flex: 0 0 auto;
        border-radius: 11px;
        box-shadow: 0 2px 6px rgba(0, 60, 35, 0.2);
      }
      .ib-copy {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        flex-direction: column;
        line-height: 1.25;
      }
      .ib-copy strong {
        font-size: 13px;
        color: var(--ink-strong);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ib-copy .ib-sub {
        display: none;
        font-size: 11.5px;
        color: var(--text-3);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ib-copy .ib-title-short {
        display: none;
      }
      @media (max-width: 559px) {
        .ib-copy .ib-title-long {
          display: none;
        }
        .ib-copy .ib-title-short {
          display: block;
        }
      }
      @media (min-width: 560px) {
        .ib-copy .ib-title-long {
          display: block;
        }
        .ib-copy .ib-sub {
          display: block;
        }
      }
      .ib-cta {
        flex: 0 0 auto;
        min-height: 38px;
        padding: 0 12px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-weight: 700;
      }
      .ib-cta app-ui-icon {
        font-size: 15px;
      }
      .ib-close {
        flex: 0 0 auto;
        width: 34px;
        height: 34px;
        border: 0;
        border-radius: 50%;
        background: transparent;
        color: var(--text-3);
        font-size: 14px;
        cursor: pointer;
        display: grid;
        place-items: center;
      }
      .ib-close:hover {
        background: var(--card-2);
      }
      @media (max-width: 340px) {
        .ib-cta span {
          display: none;
        }
        .ib-cta {
          width: 40px;
          padding: 0;
        }
      }
      @media (min-width: 1024px) {
        .install-banner-wrap {
          display: none;
        }
      }
    `,
  ],
})
export class InstallBannerComponent {
  readonly pwa = inject(PwaInstallService);
}
