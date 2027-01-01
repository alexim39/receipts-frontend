import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Type, effect, inject, signal } from '@angular/core';
import { DeviceService } from '../../core/ui/device.service';
import { RouteSkeletonComponent } from '../../shared/route-skeleton/route-skeleton';

/**
 * Device-aware route entry: dedicated native mobile view on phones/tablets (<960px) and untouched
 * desktop view on desktop-class viewports (>=960px). Each branch is lazily loaded on demand.
 */
@Component({
  selector: 'app-buyer-receipt-detail-index',
  standalone: true,
  imports: [NgComponentOutlet, RouteSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (branch(); as cmp) {
      <ng-container *ngComponentOutlet="cmp" />
    } @else {
      <app-route-skeleton page="buyer-receipt" [mobile]="device.isMobileView()" />
    }
  `,
})
export class BuyerReceiptDetailIndexComponent {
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
        ? import('./mobile/buyer-receipt-detail-mobile.component').then((m) => m.BuyerReceiptDetailMobileComponent)
        : import('./desktop/buyer-receipt-detail-desktop.component').then((m) => m.BuyerReceiptDetailDesktopComponent);
      loader
        .then((cmp) => {
          this.cache.set(key, cmp);
          if ((this.device.isMobileView() ? 'mobile' : 'desktop') === key) this.branch.set(cmp);
        })
        .catch(() => {});
    });
  }
}
