import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Type, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { DeviceService } from '../../core/ui/device.service';
import { RouteSkeletonComponent } from '../../shared/route-skeleton/route-skeleton';

/**
 * Device-aware route entry for /auth: renders the dedicated native mobile view on
 * phones/tablets (<960px) and the untouched desktop view on desktop-class viewports (>=960px).
 * Each branch is lazily loaded on demand so mobile never downloads desktop view code.
 */
@Component({
  selector: 'app-auth-index',
  standalone: true,
  imports: [NgComponentOutlet, RouteSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (branch(); as cmp) {
      <ng-container *ngComponentOutlet="cmp" />
    } @else {
      <app-route-skeleton [page]="skeletonPage()" [mobile]="device.isMobileView()" />
    }
  `,
})
export class AuthIndexComponent {
  protected readonly device = inject(DeviceService);
  private readonly route = inject(ActivatedRoute);
  private readonly cache = new Map<'mobile' | 'desktop', Type<unknown>>();

  readonly branch = signal<Type<unknown> | null>(null);
  private readonly authMode = toSignal(
    this.route.queryParamMap.pipe(map((params) => (params.get('mode') === 'register' ? ('register' as const) : ('login' as const)))),
    { initialValue: this.route.snapshot.queryParamMap.get('mode') === 'register' ? ('register' as const) : ('login' as const) }
  );
  protected readonly skeletonPage = computed(() => {
    if (this.device.isMobileView()) return 'auth' as const;
    return this.authMode() === 'register' ? ('auth-register' as const) : ('auth-login' as const);
  });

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
        ? import('./mobile/auth-mobile.component').then((m) => m.AuthMobileComponent)
        : import('./desktop/auth-desktop.component').then((m) => m.AuthDesktopComponent);
      loader
        .then((cmp) => {
          this.cache.set(key, cmp);
          if ((this.device.isMobileView() ? 'mobile' : 'desktop') === key) this.branch.set(cmp);
        })
        .catch(() => {});
    });
  }
}
