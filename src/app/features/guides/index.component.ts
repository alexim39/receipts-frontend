import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeviceService } from '../../core/ui/device.service';
import { GuidesMobileComponent } from './mobile/guides-mobile.component';
import { GuidesDesktopComponent } from './desktop/guides-desktop.component';

/**
 * Device-aware route entry: dedicated native mobile view on phones/tablets (<960px),
 * untouched desktop view on desktop-class viewports (>=960px). Uses static imports so
 * Angular prerendering still emits the full desktop content for SEO.
 */
@Component({
  selector: 'app-guides-index',
  standalone: true,
  imports: [GuidesMobileComponent, GuidesDesktopComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (device.isMobileView()) {
      <app-guides-mobile />
    } @else {
      <app-guides />
    }
  `,
})
export class GuidesIndexComponent {
  protected readonly device = inject(DeviceService);
}
