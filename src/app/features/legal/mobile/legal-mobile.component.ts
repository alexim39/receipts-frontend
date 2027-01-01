import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LegalPage } from '../legal';

/**
 * Native mobile LegalPage view (phones & tablets <960px).
 * Inherits all state and data loading from LegalPage; desktop stays untouched.
 */
@Component({
  selector: 'app-legal-mobile',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './legal-mobile.html',
  styleUrls: ['./legal-mobile.base.scss', '../../../mobile/reused-mobile.scss', './legal-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LegalMobileComponent extends LegalPage {}
