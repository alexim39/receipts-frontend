import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UiIconComponent } from '../../../shared/ui-icon/ui-icon';
import { AccountPage } from '../account';

/**
 * Native mobile AccountPage view (phones & tablets <960px).
 * Inherits all state, data loading and dialog flows from AccountPage so every feature in the
 * desktop version works here; only presentation (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-account-mobile',
  standalone: true,
  imports: [FormsModule, RouterLink, UiIconComponent],
  templateUrl: './account-mobile.html',
  styleUrls: ['./account-mobile.base.scss', '../../../mobile/reused-mobile.scss', './account-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountMobileComponent extends AccountPage {}
