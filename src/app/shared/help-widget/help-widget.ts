import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { supportWhatsAppLink } from '../../core/share.utils';

@Component({
  selector: 'app-help-widget',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (waLink()) {
      <a class="help-fab no-print" [href]="waLink()" target="_blank" rel="noopener" aria-label="Chat with support on WhatsApp">
        <span aria-hidden="true">💬</span>
        <span class="help-label">Need help?</span>
      </a>
    } @else {
      <a class="help-fab no-print" routerLink="/help" aria-label="Open help">
        <span aria-hidden="true">❓</span>
        <span class="help-label">Need help?</span>
      </a>
    }
  `,
  styles: [
    `
      .help-fab {
        position: fixed;
        right: 14px;
        bottom: 18px;
        z-index: 55;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 44px;
        padding: 0 14px;
        border-radius: 999px;
        background: var(--primary-bg);
        color: var(--on-primary);
        font-weight: 700;
        font-size: 13px;
        text-decoration: none;
        box-shadow: var(--shadow-soft);
      }
      @media (min-width: 768px) {
        .help-fab {
          bottom: 22px;
          right: 22px;
        }
      }
    `,
  ],
})
export class HelpWidgetComponent {
  private auth = inject(AuthService);
  readonly waLink = computed(() => supportWhatsAppLink(this.auth.supportWhatsapp()));
}
