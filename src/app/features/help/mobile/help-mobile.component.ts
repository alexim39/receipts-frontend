import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HelpPage } from '../help';
import { HelpTutorialVideoComponent } from '../tutorial-video/tutorial-video.component';

/**
 * Native mobile HelpPage view (phones & tablets <960px).
 * Inherits all state and data loading from HelpPage; desktop stays untouched.
 */
@Component({
  selector: 'app-help-mobile',
  standalone: true,
  imports: [RouterLink, HelpTutorialVideoComponent],
  templateUrl: './help-mobile.html',
  styleUrls: ['./help-mobile.base.scss', '../../../mobile/reused-mobile.scss', './help-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HelpMobileComponent extends HelpPage {}
