import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeviceService } from '../../core/ui/device.service';
import { AboutMobileComponent } from './mobile/about-mobile.component';
import { AboutDesktopComponent } from './desktop/about-desktop.component';

/**
 * Device-aware route entry: dedicated native mobile view on phones/tablets (<960px),
 * untouched desktop view on desktop-class viewports (>=960px). Uses static imports so
 * Angular prerendering still emits the full desktop content for SEO.
 */
@Component({
  selector: 'app-about-index',
  standalone: true,
  imports: [AboutMobileComponent, AboutDesktopComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (device.isMobileView()) {
      <app-about-mobile />
    } @else {
      <app-about />
    }
  `,
})
export class AboutIndexComponent {
  protected readonly device = inject(DeviceService);
}
