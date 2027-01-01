import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShareBarComponent } from '../../../shared/share-bar/share-bar';
import { AboutPage } from '../about';

/**
 * Native mobile AboutPage view (phones & tablets <960px).
 * Inherits all state and data loading from AboutPage; desktop stays untouched.
 */
@Component({
  selector: 'app-about-mobile',
  standalone: true,
  imports: [RouterLink, ShareBarComponent],
  templateUrl: './about-mobile.html',
  styleUrls: ['./about-mobile.base.scss', '../../../mobile/reused-mobile.scss', './about-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutMobileComponent extends AboutPage {}
