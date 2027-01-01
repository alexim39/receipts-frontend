import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeviceService } from '../../core/ui/device.service';
import { LandingMobileComponent } from './mobile/landing-mobile.component';
import { LandingDesktopComponent } from './desktop/landing-desktop.component';

/**
 * Device-aware route entry for /: dedicated native mobile view on
 * phones/tablets (<960px), untouched desktop view on desktop-class viewports (>=960px).
 */
@Component({
  selector: 'app-landing-index',
  standalone: true,
  imports: [LandingMobileComponent, LandingDesktopComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (device.isMobileView()) {
      <app-landing-mobile />
    } @else {
      <app-landing />
    }
  `,
})
export class LandingIndexComponent {
  protected readonly device = inject(DeviceService);
}
