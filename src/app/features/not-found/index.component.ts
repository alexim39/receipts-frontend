import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeviceService } from '../../core/ui/device.service';
import { NotFoundMobileComponent } from './mobile/not-found-mobile.component';
import { NotFoundDesktopComponent } from './desktop/not-found-desktop.component';

/**
 * Device-aware route entry: dedicated native mobile view on phones/tablets (<960px),
 * untouched desktop view on desktop-class viewports (>=960px). Uses static imports so
 * Angular prerendering still emits the full desktop content for SEO.
 */
@Component({
  selector: 'app-not-found-index',
  standalone: true,
  imports: [NotFoundMobileComponent, NotFoundDesktopComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (device.isMobileView()) {
      <app-not-found-mobile />
    } @else {
      <app-not-found />
    }
  `,
})
export class NotFoundIndexComponent {
  protected readonly device = inject(DeviceService);
}
