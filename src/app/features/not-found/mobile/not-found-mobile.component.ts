import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotFoundPage } from '../not-found';

/**
 * Native mobile NotFoundPage view (phones & tablets <960px).
 * Inherits all state and data loading from NotFoundPage; desktop stays untouched.
 */
@Component({
  selector: 'app-not-found-mobile',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './not-found-mobile.html',
  styleUrls: ['./not-found-mobile.base.scss', '../../../mobile/reused-mobile.scss', './not-found-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundMobileComponent extends NotFoundPage {}
