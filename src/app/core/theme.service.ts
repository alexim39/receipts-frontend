import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type AppTheme = 'light' | 'dark';

const THEME_KEY = 'ro_theme';
const LIGHT_THEME_COLOR = '#008751';
const DARK_THEME_COLOR = '#08120e';

function readStoredTheme(): AppTheme {
  if (typeof localStorage === 'undefined') return 'light';
  try {
    // Only an explicit "dark" switches the app; missing/invalid values stay light.
    return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/**
 * Opt-in dark theme for the customer frontend.
 *
 * - Light is the default for everyone; the OS `prefers-color-scheme` setting is ignored.
 * - The only switch lives inside Account settings; choosing dark persists in localStorage
 *   (`ro_theme`) for this device and syncs across tabs via the `storage` event.
 * - `public/theme-init.js` applies the saved value before first paint to avoid flashing light.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly theme = signal<AppTheme>(this.browser ? readStoredTheme() : 'light');
  readonly isDark = computed(() => this.theme() === 'dark');

  constructor() {
    if (!this.browser || typeof window === 'undefined' || typeof document === 'undefined') return;
    this.apply(this.theme());
    window.addEventListener('storage', (event) => {
      if (event.key !== THEME_KEY) return;
      const next = readStoredTheme();
      this.theme.set(next);
      this.apply(next);
    });
  }

  setDark(dark: boolean): void {
    this.setTheme(dark ? 'dark' : 'light');
  }

  setTheme(theme: AppTheme): void {
    const next: AppTheme = theme === 'dark' ? 'dark' : 'light';
    this.theme.set(next);
    if (this.browser) {
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        /* storage unavailable: theme still applies for this session */
      }
      this.apply(next);
    }
  }

  private apply(theme: AppTheme): void {
    const root = document.documentElement;
    if (theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    root.style.colorScheme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
  }
}
