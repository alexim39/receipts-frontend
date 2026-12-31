import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ToastService } from './toast.service';

export type PwaPlatform = 'android' | 'ios' | 'desktop-chromium' | 'macos-safari' | 'desktop-other';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const BANNER_DISMISS_KEY = 'ro_pwa_banner_dismissed_at';
const BANNER_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;

function detectPlatform(): PwaPlatform {
  if (typeof navigator === 'undefined') return 'desktop-other';
  const ua = navigator.userAgent || '';
  const iPadOS = /Macintosh/i.test(ua) && (navigator as any).maxTouchPoints > 1;
  if (/iPad|iPhone|iPod/i.test(ua) || iPadOS) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  const safari = /Safari/i.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|SamsungBrowser|Firefox|FxiOS/i.test(ua);
  if (/Macintosh/i.test(ua) && safari) return 'macos-safari';
  if (/Chrome|Chromium|Edg|OPR|SamsungBrowser/i.test(ua)) return 'desktop-chromium';
  return 'desktop-other';
}

function readBannerDismissed(): boolean {
  try {
    const raw = Number(localStorage.getItem(BANNER_DISMISS_KEY) || '0');
    return !!raw && Date.now() - raw < BANNER_COOLDOWN_MS;
  } catch {
    return false;
  }
}

/**
 * Installable PWA experience for Receipts.online.
 *
 * - Captures Chromium's `beforeinstallprompt` so our visible Download/Install buttons open the
 *   native install dialog in one tap (Android Chrome/Edge, desktop Chrome/Edge).
 * - iOS Safari and macOS Safari have no install prompt API — the buttons open platform-specific
 *   step-by-step instructions instead.
 * - Detects standalone/installed mode (`display-mode: standalone`, iOS `navigator.standalone`,
 *   or the `appinstalled` event) and hides every install CTA automatically.
 */
@Injectable({ providedIn: 'root' })
export class PwaInstallService {
  private toast = inject(ToastService);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  private deferredPrompt: BeforeInstallPromptEvent | null = null;

  readonly isBrowser = signal(this.browser);
  readonly platform = signal<PwaPlatform>('desktop-other');
  readonly canPrompt = signal(false);
  readonly isStandalone = signal(false);
  readonly installedByEvent = signal(false);
  readonly guideOpen = signal(false);
  readonly bannerDismissed = signal(false);

  /** Installed (standalone window / home-screen app) or just installed from our prompt. */
  readonly isInstalled = computed(() => this.isStandalone() || this.installedByEvent());

  /** Show topbar/hero/account download button whenever running in a normal browser tab. */
  readonly showInstallCta = computed(() => this.isBrowser() && !this.isInstalled());

  /** Dismissible mobile banner under the header (returns after a 14-day cooldown). */
  readonly showInstallBanner = computed(() => this.showInstallCta() && !this.bannerDismissed());

  /** Platform-aware title/description for the install button and guide. */
  readonly platformLabel = computed(() => {
    switch (this.platform()) {
      case 'ios':
        return 'iPhone or iPad';
      case 'android':
        return 'Android';
      case 'macos-safari':
        return 'Mac';
      case 'desktop-chromium':
        return 'desktop';
      default:
        return 'device';
    }
  });

  constructor() {
    if (!this.browser || typeof window === 'undefined') return;
    this.platform.set(detectPlatform());
    this.bannerDismissed.set(readBannerDismissed());

    const capture = (event: Event) => {
      // Stop Chrome's own mini-infobar so our branded Download app button drives installation.
      event.preventDefault();
      if (this.isInstalled()) return;
      this.deferredPrompt = event as BeforeInstallPromptEvent;
      this.canPrompt.set(true);
    };
    window.addEventListener('beforeinstallprompt', capture);
    // The inline script in index.html may have captured the event before Angular bootstrapped.
    const early = (window as any).__roInstallPrompt as Event | null;
    if (early) {
      capture(early);
    } else {
      window.addEventListener('ro-installprompt-ready', () => {
        const ev = (window as any).__roInstallPrompt as Event | null;
        if (ev && ev !== this.deferredPrompt) capture(ev);
      });
    }

    window.addEventListener('appinstalled', () => {
      (window as any).__roInstallPrompt = null;
      this.deferredPrompt = null;
      this.canPrompt.set(false);
      this.installedByEvent.set(true);
      this.guideOpen.set(false);
      this.toast.success('Receipts.online is installed ✓ Open it from your home screen or app list.');
    });

    this.watchDisplayMode();
  }

  private watchDisplayMode(): void {
    const media = window.matchMedia('(display-mode: standalone)');
    const minimal = window.matchMedia('(display-mode: minimal-ui)');
    const apply = () => {
      const iosStandalone = (navigator as any).standalone === true;
      const standalone = media.matches || minimal.matches || iosStandalone;
      this.isStandalone.set(standalone);
      document.documentElement.classList.toggle('pwa-standalone', standalone);
    };
    apply();
    try {
      media.addEventListener('change', apply);
      minimal.addEventListener('change', apply);
    } catch {
      /* older Safari */
    }
  }

  /**
   * Called by every Download/Install button.
   * Uses the captured native install prompt when available; otherwise opens the guided sheet.
   */
  async promptInstall(): Promise<void> {
    if (!this.browser || this.isInstalled()) return;
    const ev = this.deferredPrompt;
    if (!ev) {
      this.openGuide();
      return;
    }
    this.deferredPrompt = null;
    (window as any).__roInstallPrompt = null;
    this.canPrompt.set(false);
    try {
      await ev.prompt();
      const choice = await ev.userChoice.catch(() => null);
      if (choice && choice.outcome === 'accepted') {
        // Hide install CTAs immediately; the appinstalled event also fires and shows the toast.
        this.installedByEvent.set(true);
        this.guideOpen.set(false);
      } else {
        // Dismissed the native dialog: keep the button available; next click opens the guide.
        this.deferredPrompt = null;
        this.canPrompt.set(false);
      }
    } catch {
      this.openGuide();
    }
  }

  openGuide(): void {
    if (this.isInstalled()) return;
    this.guideOpen.set(true);
  }

  closeGuide(): void {
    this.guideOpen.set(false);
  }

  dismissBanner(): void {
    this.bannerDismissed.set(true);
    try {
      localStorage.setItem(BANNER_DISMISS_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
  }
}
