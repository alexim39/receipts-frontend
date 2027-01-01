import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (auth.isStaff()) {
      <nav class="bottom-nav no-print" aria-label="Staff navigation">
        <a class="nav-item" routerLink="/staff" routerLinkActive="active">
          <span class="nav-icon" aria-hidden="true">🏠</span>
          <span>Home</span>
        </a>
        <a class="nav-item nav-new" routerLink="/invoices/new" [queryParams]="{ type: 'RECEIPT' }" aria-label="New receipt">
          <span class="nav-new-circle" aria-hidden="true">＋</span>
          <span>Receipt</span>
        </a>
        <a class="nav-item" routerLink="/change-password" routerLinkActive="active">
          <span class="nav-icon" aria-hidden="true">🔒</span>
          <span>Password</span>
        </a>
        <a class="nav-item" routerLink="/help" routerLinkActive="active">
          <span class="nav-icon" aria-hidden="true">❓</span>
          <span>Help</span>
        </a>
      </nav>
    } @else {
      <nav class="bottom-nav no-print" aria-label="Main navigation">
        <a class="nav-item" routerLink="/dashboard" routerLinkActive="active">
          <span class="nav-icon" aria-hidden="true">🏠</span>
          <span>Home</span>
        </a>
        <a class="nav-item" routerLink="/receipts" routerLinkActive="active">
          <span class="nav-icon" aria-hidden="true">🧾</span>
          <span>Receipts</span>
        </a>
        <a class="nav-item nav-new" routerLink="/invoices/new" routerLinkActive="active" aria-label="New invoice">
          <span class="nav-new-circle" aria-hidden="true">＋</span>
          <span>New</span>
        </a>
        <a class="nav-item" routerLink="/help" routerLinkActive="active">
          <span class="nav-icon" aria-hidden="true">❓</span>
          <span>Help</span>
        </a>
        <a class="nav-item" routerLink="/settings/account" routerLinkActive="active">
          <span class="nav-icon" aria-hidden="true">⚙️</span>
          <span>Account</span>
        </a>
      </nav>
    }
  `,
  styles: [
    `
      .bottom-nav {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 60;
        display: flex;
        background: var(--card);
        border-top: 1px solid var(--border);
        box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.16);
        padding-bottom: env(safe-area-inset-bottom, 0);
      }
      .nav-item {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        min-height: 58px;
        font-size: 11.5px;
        font-weight: 700;
        color: var(--muted);
        text-decoration: none;
        padding-top: 4px;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
      }
      .nav-icon {
        font-size: 20px;
        line-height: 1;
      }
      .nav-item.active {
        color: var(--brand-ink);
      }
      .nav-new-circle {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: var(--primary-bg);
        color: var(--on-primary);
        display: grid;
        place-items: center;
        font-size: 24px;
        font-weight: 700;
        margin-top: -22px;
        box-shadow: 0 6px 14px rgba(16, 185, 129, 0.35);
        border: 3px solid var(--card);
      }
      .nav-new.active .nav-new-circle {
        background: var(--primary-bg-hover);
      }
      /* Hidden only on desktop-class viewports (≥960px) — mobile views use bottom navigation
         on phones and tablets. */
      @media (min-width: 960px) {
        :host {
          display: none;
        }
      }
    `,
  ],
})
export class BottomNavComponent {
  readonly auth = inject(AuthService);
}
