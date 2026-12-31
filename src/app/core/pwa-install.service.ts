import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { API_BASE } from './config';
import { ToastService } from './toast.service';

export type PwaPlatform = 'android' | 'ios' | 'desktop-chromium' | 'macos-safari' | 'desktop-other';
export type PwaInstallSource = 'topbar' | 'hero' | 'banner' | 'band' | 'account' | 'guide' | 'app_launch' | 'unknown';
type PwaAnalyticsEvent = 'download_click' | 'guide_open' | 'prompt_accepted' | 'prompt_dismissed' | 'installed' | 'standalone_launch';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const BANNER_DISMISS_KEY = 'ro_pwa_banner_dismissed_at';
const BANNER_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;
const DEVICE_ID_KEY = 'ro_device_id';
const LAUNCH_SESSION_KEY = 'ro_app_launch_tracked';
const TOKEN_KEY = 'ro_tokens';
const DEVICE_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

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
  private lastClickSource: PwaInstallSource = 'unknown';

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
      this.track('installed', this.lastClickSource);
      this.toast.success('Receipts.online is installed ✓ Open it from your home screen or app list.');
    });

    this.watchDisplayMode();
  }

  /** Random anonymous device id (localStorage) used to count unique devices for install stats. */
  private deviceId(): string {
    try {
      const existing = localStorage.getItem(DEVICE_ID_KEY);
      if (existing && DEVICE_ID_RE.test(existing)) return existing;
      const created =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem(DEVICE_ID_KEY, created);
      return created;
    } catch {
      return '';
    }
  }

  /** Best-effort analytics ping to the admin app-install metrics endpoint (never throws). */
  private track(event: PwaAnalyticsEvent, source: PwaInstallSource = 'unknown'): void {
    if (!this.browser || typeof fetch !== 'function') return;
    try {
      const deviceId = this.deviceId();
      if (!deviceId) return;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      try {
        const raw = localStorage.getItem(TOKEN_KEY);
        const token = raw ? JSON.parse(raw)?.accessToken : '';
        if (token) headers['Authorization'] = `Bearer ${token}`;
      } catch {
        /* ignore malformed stored session */
      }
      void fetch(`${API_BASE}/public/app-events`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          event,
          deviceId,
          platform: this.platform(),
          source,
          path: typeof location !== 'undefined' ? location.pathname : '',
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* analytics must never affect the app */
    }
  }

  /** Record an installed-app launch once per browser session (standalone mode). */
  private trackStandaloneLaunch(): void {
    try {
      if (sessionStorage.getItem(LAUNCH_SESSION_KEY)) return;
      sessionStorage.setItem(LAUNCH_SESSION_KEY, '1');
    } catch {
      /* private mode: still send (server dedupes per device × day) */
    }
    this.track('standalone_launch', 'app_launch');
  }

  private watchDisplayMode(): void {
    const media = window.matchMedia('(display-mode: standalone)');
    const minimal = window.matchMedia('(display-mode: minimal-ui)');
    const apply = () => {
      const iosStandalone = (navigator as any).standalone === true;
      const standalone = media.matches || minimal.matches || iosStandalone;
      this.isStandalone.set(standalone);
      document.documentElement.classList.toggle('pwa-standalone', standalone);
      if (standalone) this.trackStandaloneLaunch();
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
   * Tracks download clicks, guide opens, native prompt outcomes and install events for admin stats.
   */
  async promptInstall(source: PwaInstallSource = 'unknown'): Promise<void> {
    if (!this.browser || this.isInstalled()) return;
    this.lastClickSource = source;
    this.track('download_click', source);
    const ev = this.deferredPrompt;
    if (!ev) {
      this.openGuide(source);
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
        this.track('prompt_accepted', source);
      } else {
        // Dismissed the native dialog: keep the button available; next click opens the guide.
        this.deferredPrompt = null;
        this.canPrompt.set(false);
        this.track('prompt_dismissed', source);
      }
    } catch {
      this.openGuide(source);
    }
  }

  openGuide(source: PwaInstallSource = 'unknown'): void {
    if (this.isInstalled()) return;
    this.guideOpen.set(true);
    this.track('guide_open', source);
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
