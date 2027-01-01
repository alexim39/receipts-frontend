import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DeviceService } from '../../core/ui/device.service';
import { LegalMobileComponent } from './mobile/legal-mobile.component';
import { LegalDesktopComponent } from './desktop/legal-desktop.component';

/**
 * Device-aware route entry: dedicated native mobile view on phones/tablets (<960px),
 * untouched desktop view on desktop-class viewports (>=960px). Uses static imports so
 * Angular prerendering still emits the full desktop content for SEO.
 */
@Component({
  selector: 'app-legal-index',
  standalone: true,
  imports: [LegalMobileComponent, LegalDesktopComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (device.isMobileView()) {
      <app-legal-mobile />
    } @else {
      <app-legal />
    }
  `,
})
export class LegalIndexComponent {
  protected readonly device = inject(DeviceService);
}
