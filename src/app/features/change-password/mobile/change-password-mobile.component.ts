import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ChangePasswordPage } from '../change-password';

/**
 * Native mobile ChangePasswordPage view (phones & tablets <960px).
 * Inherits all state, data loading and dialog flows from ChangePasswordPage so every feature in the
 * desktop version works here; only presentation (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-change-password-mobile',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './change-password-mobile.html',
  styleUrls: ['./change-password-mobile.base.scss', '../../../mobile/reused-mobile.scss', './change-password-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordMobileComponent extends ChangePasswordPage {}
