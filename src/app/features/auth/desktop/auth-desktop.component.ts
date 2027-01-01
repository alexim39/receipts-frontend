import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthPage } from '../auth';
import { UiIconComponent } from '../../../shared/ui-icon/ui-icon';

/**
 * Desktop auth branch (≥960px): a dedicated split-screen login/register experience.
 * Inherits every auth flow (login, register, OTP, forgot/reset password) from AuthPage so feature
 * parity is guaranteed; the mobile auth view keeps its own template/styles untouched.
 */
@Component({
  selector: 'app-auth-desktop',
  standalone: true,
  imports: [FormsModule, RouterLink, UiIconComponent],
  templateUrl: './auth-desktop.html',
  styleUrl: './auth-desktop.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthDesktopComponent extends AuthPage {}
