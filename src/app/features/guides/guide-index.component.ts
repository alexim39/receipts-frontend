import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeviceService } from '../../core/ui/device.service';
import { GuideMobileComponent } from './mobile/guide-mobile.component';
import { GuideDesktopComponent } from './desktop/guide-desktop.component';

/**
 * Device-aware route entry: dedicated native mobile view on phones/tablets (<960px),
 * untouched desktop view on desktop-class viewports (>=960px). Uses static imports so
 * Angular prerendering still emits the full desktop content for SEO.
 */
@Component({
  selector: 'app-guide-index',
  standalone: true,
  imports: [GuideMobileComponent, GuideDesktopComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (device.isMobileView()) {
      <app-guide-mobile />
    } @else {
      <app-guide />
    }
  `,
})
export class GuideIndexComponent {
  protected readonly device = inject(DeviceService);
}
