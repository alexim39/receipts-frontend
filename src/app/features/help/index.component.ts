import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeviceService } from '../../core/ui/device.service';
import { HelpMobileComponent } from './mobile/help-mobile.component';
import { HelpDesktopComponent } from './desktop/help-desktop.component';

/**
 * Device-aware route entry: dedicated native mobile view on phones/tablets (<960px),
 * untouched desktop view on desktop-class viewports (>=960px). Uses static imports so
 * Angular prerendering still emits the full desktop content for SEO.
 */
@Component({
  selector: 'app-help-index',
  standalone: true,
  imports: [HelpMobileComponent, HelpDesktopComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (device.isMobileView()) {
      <app-help-mobile />
    } @else {
      <app-help />
    }
  `,
})
export class HelpIndexComponent {
  protected readonly device = inject(DeviceService);
}
