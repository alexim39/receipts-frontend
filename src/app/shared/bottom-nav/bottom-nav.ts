import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-bottom-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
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
        box-shadow: 0 -4px 16px rgba(15, 23, 42, 0.06);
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
        color: #64748b;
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
        color: #008751;
      }
      .nav-new-circle {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: #008751;
        color: #ffffff;
        display: grid;
        place-items: center;
        font-size: 24px;
        font-weight: 700;
        margin-top: -22px;
        box-shadow: 0 6px 14px rgba(0, 135, 81, 0.35);
        border: 3px solid var(--card);
      }
      .nav-new.active .nav-new-circle {
        background: #005c36;
      }
      @media (min-width: 768px) {
        :host {
          display: none;
        }
      }
    `,
  ],
})
export class BottomNavComponent {}
