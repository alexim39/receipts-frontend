import { ChangeDetectionStrategy, Component, DestroyRef, afterNextRender, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { AuthService } from './core/auth.service';
import { NetworkService } from './core/network.service';
import { PlanService } from './core/plan.service';
import { PrintService } from './core/print.service';
import { PwaInstallService } from './core/pwa-install.service';
import { SeoService } from './core/seo.service';
import { ThemeService } from './core/theme.service';
import { BottomNavComponent } from './shared/bottom-nav/bottom-nav';
import { HelpWidgetComponent } from './shared/help-widget/help-widget';
import { InvoiceRendererComponent } from './shared/invoice-renderer/invoice-renderer';
import { InstallAppButtonComponent } from './shared/install-app/install-button';
import { InstallBannerComponent } from './shared/install-app/install-banner';
import { InstallGuideComponent } from './shared/install-app/install-guide';
import { UiIconComponent } from './shared/ui-icon/ui-icon';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    BottomNavComponent,
    HelpWidgetComponent,
    InvoiceRendererComponent,
    InstallAppButtonComponent,
    InstallBannerComponent,
    InstallGuideComponent,
    UiIconComponent,
    DatePipe,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: { '[class.auth-route]': 'isAuthView()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  readonly auth = inject(AuthService);
  readonly network = inject(NetworkService);
  readonly pwa = inject(PwaInstallService);
  readonly theme = inject(ThemeService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private seo = inject(SeoService);
  private plan = inject(PlanService);
  private snack = inject(MatSnackBar);
  private destroyRef = inject(DestroyRef);
  private swUpdate = inject(SwUpdate, { optional: true });
  readonly print = inject(PrintService);

  private readonly url = signal(this.router.url);

  readonly isPublicView = computed(() => this.url().startsWith('/v/'));
  readonly platform = computed(() => this.plan.pricing()?.platform ?? null);
  readonly maintenanceNotice = computed(() => {
    const m = this.platform()?.maintenance;
    return m && m.enabled ? m : null;
  });
  readonly dismissedAnnouncement = signal<string>(
    typeof window !== 'undefined' ? window.localStorage.getItem('ro_announcement_dismissed') || '' : ''
  );
  readonly announcement = computed(() => {
    const ann = this.platform()?.announcement;
    if (!ann || !ann.enabled || !ann.message) return null;
    return this.dismissedAnnouncement() === ann.message ? null : ann;
  });
  /** Internal receipt-only route rendered by the server-side PDF renderer — no app chrome. */
  readonly isPrintView = computed(() => this.url().startsWith('/print/'));
  readonly isAuthView = computed(() => this.url().startsWith('/auth'));
  // Logged-in pages already have Help in the top/bottom navigation, so the floating
  // widget is only shown on public marketing/auth pages to avoid overlapping save bars.
  // Desktop auth has its own support link in the form panel, so app.scss hides the floating
  // pill there at >=960px (mobile keeps the existing widget).
  readonly showHelpWidget = computed(() => !this.isPublicView() && !this.isPrintView() && !this.auth.isLoggedIn());
  readonly showBottomNav = computed(() => this.auth.isLoggedIn() && !this.isPublicView() && !this.isPrintView());
  /**
   * Install banner: shown to visitors on public marketing/auth pages (acquisition) and on the
   * staff workspace (staff have no Account page install CTA). Hidden inside the owner/buyer app
   * shell so it doesn't push every authenticated page down — Account → App & download keeps
   * the install action one tap away.
   */
  readonly showInstallBanner = computed(
    () =>
      !this.isPublicView() &&
      !this.isPrintView() &&
      (!this.auth.isLoggedIn() || (this.auth.isStaff() && this.url().startsWith('/staff')))
  );

  constructor() {
    // Remove the inline first-paint splash as soon as the Angular shell has rendered once.
    // Never wait for API calls or lazy route data here — the route skeletons take over instantly.
    afterNextRender(() => this.dismissSplash());
    this.plan.loadPricing();

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        this.url.set(event.urlAfterRedirects);
        // Keeps title, description, canonical, robots, OG/Twitter tags and JSON-LD in sync
        // with the active route (also runs during Angular prerendering).
        this.seo.applyFromRoute(this.route.snapshot, event.urlAfterRedirects);
        // Refresh plan/trial countdown (throttled) so long-open sessions never show stale days-left.
        if (this.auth.isLoggedIn()) this.auth.refreshUser();
      });

    // Refresh the user when the tab regains focus/visibility (throttled inside AuthService).
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      const refreshOnReturn = () => {
        if (document.visibilityState === 'visible' && this.auth.isLoggedIn()) this.auth.refreshUser();
      };
      window.addEventListener('focus', refreshOnReturn);
      document.addEventListener('visibilitychange', refreshOnReturn);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('focus', refreshOnReturn);
        document.removeEventListener('visibilitychange', refreshOnReturn);
      });
    }

    if (this.swUpdate && this.swUpdate.isEnabled) {
      this.swUpdate.versionUpdates
        .pipe(
          filter((event) => event.type === 'VERSION_READY'),
          takeUntilDestroyed(this.destroyRef)
        )
        .subscribe(() => {
          const ref = this.snack.open('New version available — Refresh to update', 'Refresh', {
            duration: 15000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom',
          });
          ref.onAction().subscribe(() => window.location.reload());
        });
    }
  }

  retryConnection(): void {
    this.network.ping();
  }

  /** Fade out and remove the inline index.html splash overlay once the app shell is ready. */
  private dismissSplash(): void {
    if (typeof document === 'undefined') return;
    const splash = document.getElementById('app-splash');
    if (!splash) return;
    splash.classList.add('is-hiding');
    window.setTimeout(() => splash.remove(), 240);
  }

  dismissAnnouncement(message: string): void {
    this.dismissedAnnouncement.set(message);
    try {
      window.localStorage.setItem('ro_announcement_dismissed', message);
    } catch {
      /* storage unavailable */
    }
  }

  announcementBannerClass(type: string): string {
    const map: Record<string, string> = { info: 'banner-info', success: 'banner-success', warning: 'banner-warn', danger: 'banner-danger' };
    return map[type] || 'banner-info';
  }
}
