import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { supportWhatsAppLink } from '../../core/share.utils';
import { HELP_FAQS } from '../../core/seo-content';
import { HELP_TUTORIAL } from './help-tutorial';
import { HelpTutorialVideoComponent } from './tutorial-video/tutorial-video.component';

@Component({
  selector: 'app-help',
  standalone: true,
  imports: [RouterLink, HelpTutorialVideoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page-narrow">
      <h1 class="h2">Help &amp; FAQ</h1>
      <p class="muted">Short guides to get the most out of Receipts.online.</p>

      <app-help-tutorial-video [video]="tutorialVideo" />

      @if (waLink()) {
        <a class="btn btn-whatsapp btn-block mt-12" [href]="waLink()" target="_blank" rel="noopener">
          <span aria-hidden="true">💬</span> Chat with support on WhatsApp
        </a>
      } @else {
        <p class="banner banner-info mt-12">💬 WhatsApp support is not configured yet — ask your administrator to set SUPPORT_WHATSAPP.</p>
      }

      <h2 class="h3 mt-24">Quick guides</h2>
      <div class="stack">
        @for (g of guides; track g.title) {
          <details class="card guide" open>
            <summary>{{ g.icon }} {{ g.title }}</summary>
            <ol class="guide-steps">
              @for (step of g.steps; track step) {
                <li>{{ step }}</li>
              }
            </ol>
          </details>
        }
      </div>

      <h2 class="h3 mt-24">Common questions</h2>
      <div class="stack">
        @for (f of faqs; track f.q) {
          <details class="card guide">
            <summary>{{ f.q }}</summary>
            <p class="muted">{{ f.a }}</p>
          </details>
        }
      </div>

      <div class="text-center mt-24">
        <a class="btn btn-primary" routerLink="/dashboard">Go to Dashboard</a>
      </div>
    </div>
  `,
  styles: [
    `
      .guide {
        padding: 0;
      }
      .guide summary {
        cursor: pointer;
        padding: 14px 16px;
        font-weight: 700;
        font-size: 15px;
        list-style: none;
      }
      .guide summary::-webkit-details-marker {
        display: none;
      }
      .guide p {
        margin: 0;
        padding: 0 16px 14px;
        font-size: 14px;
      }
      .guide-steps {
        margin: 0;
        padding: 0 16px 14px 34px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 14px;
        color: var(--text-2);
      }
    `,
  ],
})
export class HelpPage {
  readonly auth = inject(AuthService);
  readonly tutorialVideo = HELP_TUTORIAL;
  readonly waLink = computed(() =>
    supportWhatsAppLink(this.auth.supportWhatsapp(), 'Hello Receipts.online support, I need help with my account.')
  );

  readonly guides = [
    {
      icon: '🏪',
      title: 'How to set up your receipt style',
      steps: [
        'Open Account → Receipt style & business profile (or tap “Set up” on the dashboard).',
        'Enter your business name, address, phone numbers and bank details — or choose a business type preset.',
        'On Starter and above, upload your custom logo and your stamp or signature image — photos from your phone are compressed automatically. Free receipts show a monogram with your initials and an automatic PAID stamp.',
        'Pick a receipt design — 3 base designs are included on every plan; Pro adds Metro Minimal, Emerald Bold, Executive Letterhead, Global Invoice and Studio Serif (8 designs), and Business adds exclusive Heritage Booklet and Noir Prestige (10 designs). Tap any premium design to preview it, choose your colour and check the live preview.',
        'Tap “Save & finish” — every new invoice will use this design.',
      ],
    },
    {
      icon: '🧾',
      title: 'How to create and share an invoice on WhatsApp',
      steps: [
        'Tap “＋ New Invoice” (bottom centre on phones, or the button on the dashboard).',
        'Choose Bill (request for payment) or Receipt (proof of payment).',
        'Enter the customer name and phone number — or pick a saved customer. Your number is formatted automatically.',
        'Tap a saved item or service chip (e.g. Cement, Haircut, Consultation) or add a line with description, quantity and price (e.g. 2 hours). Totals, VAT and amount in words update automatically.',
        'Tap “Save & Share”, then tap the big green “Send via WhatsApp” button. The message is ready — you can edit it first.',
      ],
    },
    {
      icon: '💳',
      title: 'How to record a payment',
      steps: [
        'On the dashboard, find the invoice and tap “Record payment” (or the card actions).',
        'Choose how it was paid: Bank transfer, Cash, POS or Other.',
        'Tap “Full amount received” — or enter a partial amount and tap “Record … payment”.',
        'When fully paid, the invoice becomes an official receipt. You can share the receipt on WhatsApp in one tap.',
        'Made a mistake? Open the invoice and tap “Undo” next to the payment.',
      ],
    },
    {
      icon: '📤',
      title: 'How to choose a plan',
      steps: [
        'Open Dashboard → Upgrade (or Account → Upgrade).',
        'Compare Free, Starter, Pro and Business, then pick your plan.',
        'Pay securely with Paystack. If card payment is not available yet, message support on WhatsApp to upgrade manually.',
        'Starter adds your custom logo & stamp, SMS sharing and reminders; Pro adds unlimited invoices, 8 designs, no footer and priority support; Business adds Team & locations (5 staff logins across 3 branches), all 10 designs, CSV export and 300 reminder SMS a month.',
      ],
    },
    {
      icon: '👥',
      title: 'How to add staff & multiple office locations (Business + trial)',
      steps: [
        'Open Account → Team & locations (included on Business and unlocked during your 14-day Pro trial).',
        'Add each office or branch — name, address and phone (up to 3 locations). Branch details are printed on receipts issued from there.',
        'Tap “Add staff”, enter the receptionist’s name, email, optional phone, choose their location(s) and keep or generate a temporary password.',
        'Copy the login details or share them on WhatsApp. The staff member signs in with their email + temporary password and is asked to set their own password on first login.',
        'Staff issue receipts/invoices and record payments at their assigned location from /staff. Every receipt stays in your account showing who issued it and where; only you can edit, delete, void, export or change business settings.',
      ],
    },
  ];

  readonly faqs = HELP_FAQS;
}
