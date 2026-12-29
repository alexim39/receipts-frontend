import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SwUpdate } from '@angular/service-worker';
import { filter } from 'rxjs';
import { AuthService } from './core/auth.service';
import { PlanService } from './core/plan.service';
import { PrintService } from './core/print.service';
import { BottomNavComponent } from './shared/bottom-nav/bottom-nav';
import { HelpWidgetComponent } from './shared/help-widget/help-widget';
import { InvoiceRendererComponent } from './shared/invoice-renderer/invoice-renderer';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BottomNavComponent, HelpWidgetComponent, InvoiceRendererComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  readonly auth = inject(AuthService);
  private router = inject(Router);
  private plan = inject(PlanService);
  private snack = inject(MatSnackBar);
  private destroyRef = inject(DestroyRef);
  private swUpdate = inject(SwUpdate, { optional: true });
  readonly print = inject(PrintService);

  private readonly url = signal(this.router.url);
  readonly offline = signal(typeof navigator !== 'undefined' ? !navigator.onLine : false);

  readonly isPublicView = computed(() => this.url().startsWith('/v/'));
  // Logged-in pages already have Help in the top/bottom navigation, so the floating
  // widget is only shown on public marketing/auth pages to avoid overlapping save bars.
  readonly showHelpWidget = computed(() => !this.isPublicView() && !this.auth.isLoggedIn());
  readonly showBottomNav = computed(() => this.auth.isLoggedIn() && !this.isPublicView());

  constructor() {
    this.plan.loadPricing();

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => this.url.set(event.urlAfterRedirects));

    if (typeof window !== 'undefined') {
      const setOnline = () => this.offline.set(!navigator.onLine);
      window.addEventListener('online', setOnline);
      window.addEventListener('offline', setOnline);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('online', setOnline);
        window.removeEventListener('offline', setOnline);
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
}
