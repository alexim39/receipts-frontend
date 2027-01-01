import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShareBarComponent } from '../../../shared/share-bar/share-bar';
import { GuidePage } from '../guide';

/**
 * Native mobile GuidePage view (phones & tablets <960px).
 * Inherits all state and data loading from GuidePage; desktop stays untouched.
 */
@Component({
  selector: 'app-guide-mobile',
  standalone: true,
  imports: [RouterLink, ShareBarComponent],
  templateUrl: './guide-mobile.html',
  styleUrls: ['./guide-mobile.base.scss', '../../../mobile/reused-mobile.scss', './guide-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuideMobileComponent extends GuidePage {}
