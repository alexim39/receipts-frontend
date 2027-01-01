import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Type, effect, inject, signal } from '@angular/core';
import { DeviceService } from '../../core/ui/device.service';
import { RouteSkeletonComponent } from '../../shared/route-skeleton/route-skeleton';

/**
 * Route entry for /dashboard — renders the dedicated native mobile Dashboard on phones/tablets
 * (<960px) and the untouched desktop Dashboard on desktop-class viewports. Each branch is
 * loaded lazily on demand so mobile users never download desktop view code.
 */
@Component({
  selector: 'app-dashboard-index',
  standalone: true,
  imports: [NgComponentOutlet, RouteSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (branch(); as cmp) {
      <ng-container *ngComponentOutlet="cmp" />
    } @else {
      <app-route-skeleton page="dashboard" [mobile]="device.isMobileView()" />
    }
  `,
})
export class DashboardIndexComponent {
  protected readonly device = inject(DeviceService);
  private readonly cache = new Map<'mobile' | 'desktop', Type<unknown>>();

  readonly branch = signal<Type<unknown> | null>(null);

  constructor() {
    effect(() => {
      const mobile = this.device.isMobileView();
      const key: 'mobile' | 'desktop' = mobile ? 'mobile' : 'desktop';
      const cached = this.cache.get(key);
      if (cached) {
        queueMicrotask(() => {
          if ((this.device.isMobileView() ? 'mobile' : 'desktop') === key) this.branch.set(cached);
        });
        return;
      }
      const loader = mobile
        ? import('./mobile/dashboard-mobile.component').then((m) => m.DashboardMobileComponent)
        : import('./desktop/dashboard-desktop.component').then((m) => m.DashboardDesktopComponent);
      loader
        .then((cmp) => {
          this.cache.set(key, cmp);
          if ((this.device.isMobileView() ? 'mobile' : 'desktop') === key) this.branch.set(cmp);
        })
        .catch(() => {});
    });
  }
}
