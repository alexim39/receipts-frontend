import { ChangeDetectionStrategy, Component, HostListener, computed, inject } from '@angular/core';
import { PwaInstallService, PwaPlatform } from '../../core/pwa-install.service';
import { UiIconComponent } from '../ui-icon/ui-icon';

/**
 * Platform-aware install instructions (bottom sheet on phones, centred dialog on desktop).
 * Shown when the browser has no native install prompt (iOS Safari, macOS Safari, Firefox) or
 * after the native prompt was dismissed.
 */
@Component({
  selector: 'app-install-guide',
  standalone: true,
  imports: [UiIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (pwa.guideOpen()) {
      <div class="ig-backdrop" (click)="pwa.closeGuide()" role="presentation">
        <section
          class="ig-sheet"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          (click)="$event.stopPropagation()"
        >
          <button type="button" class="ig-close" aria-label="Close install instructions" (click)="pwa.closeGuide()">✕</button>

          <header class="ig-head">
            <img class="ig-icon" src="icons/icon-192.png" alt="Receipts.online app icon" width="62" height="62" />
            <div class="ig-head-copy">
              <h2 id="install-guide-title">Install Receipts.online</h2>
              <p>Add the app to your {{ platformName() }} — it opens full-screen with its own icon and works offline.</p>
            </div>
          </header>

          @if (pwa.canPrompt()) {
            <button type="button" class="btn btn-primary btn-block ig-install-now" (click)="pwa.promptInstall('guide')">
              <app-ui-icon name="download" /> Install app now
            </button>
            <p class="hint text-center" style="margin: 6px 0 0">One tap opens your browser’s secure install dialog.</p>
          }

          <div class="ig-platform">{{ platformHeading() }}</div>
          <ol class="ig-steps">
            @for (step of steps(); track $index) {
              <li>
                <span class="ig-num" aria-hidden="true">{{ $index + 1 }}</span>
                <span>{{ step }}</span>
              </li>
            }
          </ol>

          <ul class="ig-benefits">
            <li><app-ui-icon name="check" /> App icon on your home screen or desktop</li>
            <li><app-ui-icon name="check" /> Full-screen — no browser bars</li>
            <li><app-ui-icon name="check" /> Opens faster and works offline</li>
            <li><app-ui-icon name="check" /> Always up to date — no app store needed</li>
          </ul>

          <button type="button" class="btn btn-outline btn-block" (click)="pwa.closeGuide()">Got it</button>
          <p class="hint text-center" style="margin: 8px 0 0">Already installed? Open Receipts.online from your home screen or app list.</p>
        </section>
      </div>
    }
  `,
  styles: [
    `
      .ig-backdrop {
        position: fixed;
        inset: 0;
        z-index: 200;
        background: var(--overlay);
        backdrop-filter: blur(3px);
        display: flex;
        align-items: flex-end;
        justify-content: center;
      }
      .ig-sheet {
        position: relative;
        width: 100%;
        max-width: 520px;
        max-height: 90vh;
        overflow-y: auto;
        background: var(--card);
        color: var(--ink);
        border-radius: 22px 22px 0 0;
        padding: 20px 18px calc(18px + env(safe-area-inset-bottom, 0px));
        box-shadow: var(--shadow-modal);
        box-sizing: border-box;
      }
      @media (min-width: 640px) {
        .ig-backdrop {
          align-items: center;
          padding: 20px;
        }
        .ig-sheet {
          border-radius: 20px;
          padding: 24px 24px 20px;
          max-height: 88vh;
        }
      }
      .ig-close {
        position: absolute;
        top: 10px;
        right: 10px;
        width: 38px;
        height: 38px;
        border: 0;
        border-radius: 50%;
        background: var(--card-2);
        color: var(--text-2);
        font-size: 15px;
        cursor: pointer;
        display: grid;
        place-items: center;
      }
      .ig-close:hover {
        background: var(--btn-neutral-bg-hover);
      }
      .ig-head {
        display: flex;
        align-items: center;
        gap: 14px;
        padding-right: 34px;
      }
      .ig-icon {
        flex: 0 0 auto;
        border-radius: 15px;
        box-shadow: 0 5px 14px rgba(0, 60, 35, 0.22);
      }
      .ig-head-copy h2 {
        margin: 0;
        font-size: 20px;
        line-height: 1.2;
        font-weight: 800;
      }
      .ig-head-copy p {
        margin: 4px 0 0;
        font-size: 13px;
        line-height: 1.4;
        color: var(--text-3);
      }
      .ig-install-now {
        margin-top: 14px;
        min-height: 46px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        font-weight: 800;
      }
      .ig-platform {
        margin-top: 16px;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--brand-ink);
      }
      .ig-steps {
        list-style: none;
        margin: 8px 0 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .ig-steps li {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 14px;
        line-height: 1.42;
        color: var(--ink);
      }
      .ig-num {
        flex: 0 0 auto;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: var(--accent-bg);
        color: var(--brand-ink);
        font-size: 12px;
        font-weight: 800;
        display: grid;
        place-items: center;
        margin-top: 1px;
      }
      .ig-benefits {
        list-style: none;
        margin: 16px 0;
        padding: 12px 14px;
        border-radius: 12px;
        background: var(--card-2);
        border: 1px solid var(--border);
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px 12px;
      }
      .ig-benefits li {
        display: flex;
        align-items: flex-start;
        gap: 6px;
        font-size: 12px;
        line-height: 1.35;
        color: var(--text-2);
      }
      .ig-benefits app-ui-icon {
        color: var(--brand-ink);
        font-size: 14px;
        margin-top: 1px;
      }
      @media (max-width: 420px) {
        .ig-benefits {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class InstallGuideComponent {
  readonly pwa = inject(PwaInstallService);

  readonly platformName = computed(() => {
    switch (this.pwa.platform()) {
      case 'ios':
        return 'iPhone or iPad';
      case 'android':
        return 'Android phone or tablet';
      case 'macos-safari':
        return 'Mac';
      case 'desktop-chromium':
        return 'computer';
      default:
        return 'device';
    }
  });

  readonly platformHeading = computed(() => {
    const map: Record<PwaPlatform, string> = {
      ios: 'On iPhone & iPad — Safari',
      android: 'On Android — Chrome, Edge or Samsung Internet',
      'desktop-chromium': 'On Windows, macOS or Linux — Chrome / Edge',
      'macos-safari': 'On Mac — Safari',
      'desktop-other': 'On this browser',
    };
    return map[this.pwa.platform()];
  });

  readonly steps = computed<string[]>(() => {
    const p = this.pwa.platform();
    if (p === 'ios') {
      return [
        'Open this page in Safari (on iPhone or iPad, Safari gives the best installed-app experience).',
        'Tap the Share button — the square with an arrow pointing up — in the toolbar.',
        'Scroll down the share sheet and tap “Add to Home Screen”.',
        'Tap “Add” in the top corner. The Receipts.online icon appears on your Home Screen and opens like an app.',
      ];
    }
    if (p === 'android') {
      return [
        'If the native install prompt appeared, tap “Install” to add Receipts.online to your home screen and app drawer.',
        'Otherwise tap the browser menu (⋮) at the top right.',
        'Tap “Install app” (or “Add to Home screen”).',
        'Confirm by tapping “Install” / “Add”.',
      ];
    }
    if (p === 'macos-safari') {
      return [
        'In Safari, open the File menu (or click the Share button in the toolbar).',
        'Choose “Add to Dock…”.',
        'Click “Add”. Receipts.online appears in your Dock and opens in its own window like a desktop app.',
      ];
    }
    if (p === 'desktop-chromium') {
      return [
        'Click the install icon in the address bar (a monitor with a down arrow) — or tap “Download app” in the top bar.',
        'Click “Install” in the prompt.',
        'Receipts.online opens in its own window and appears in your Start Menu / Applications folder with its own icon.',
      ];
    }
    return [
      'For one-click installation on desktop, open Receipts.online in Google Chrome or Microsoft Edge.',
      'Click “Download app” in the top bar (or the install icon in the address bar) and confirm “Install”.',
      'On macOS, Safari users can also use File → Add to Dock.',
    ];
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.pwa.guideOpen()) this.pwa.closeGuide();
  }
}
