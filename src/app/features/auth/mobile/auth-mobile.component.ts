import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthPage } from '../auth';

/**
 * Native mobile auth view (phones & tablets <960px).
 * Inherits all state, data loading and dialog flows from AuthPage so every feature in the
 * desktop version works here; only presentation (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-auth-mobile',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: '../auth.html',
  styleUrls: ['../auth.scss', './auth-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthMobileComponent extends AuthPage {}
