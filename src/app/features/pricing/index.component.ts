import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeviceService } from '../../core/ui/device.service';
import { PricingMobileComponent } from './mobile/pricing-mobile.component';
import { PricingDesktopComponent } from './desktop/pricing-desktop.component';

/**
 * Device-aware route entry: dedicated native mobile view on phones/tablets (<960px),
 * untouched desktop view on desktop-class viewports (>=960px). Uses static imports so
 * Angular prerendering still emits the full desktop content for SEO.
 */
@Component({
  selector: 'app-pricing-index',
  standalone: true,
  imports: [PricingMobileComponent, PricingDesktopComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (device.isMobileView()) {
      <app-pricing-mobile />
    } @else {
      <app-pricing />
    }
  `,
})
export class PricingIndexComponent {
  protected readonly device = inject(DeviceService);
}
