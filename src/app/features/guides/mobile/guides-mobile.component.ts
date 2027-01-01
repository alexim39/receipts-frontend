import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GuidesPage } from '../guides';

/**
 * Native mobile GuidesPage view (phones & tablets <960px).
 * Inherits all state and data loading from GuidesPage; desktop stays untouched.
 */
@Component({
  selector: 'app-guides-mobile',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './guides-mobile.html',
  styleUrls: ['./guides-mobile.base.scss', '../../../mobile/reused-mobile.scss', './guides-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuidesMobileComponent extends GuidesPage {}
