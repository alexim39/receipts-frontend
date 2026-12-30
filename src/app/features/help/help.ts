import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { supportWhatsAppLink } from '../../core/share.utils';

@Component({
  selector: 'app-help',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page-narrow">
      <h1 class="h2">Help &amp; FAQ</h1>
      <p class="muted">Short guides to get the most out of Receipts.online.</p>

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
        color: #334155;
      }
    `,
  ],
})
export class HelpPage {
  readonly auth = inject(AuthService);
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
        'On Pro, upload your custom logo and your stamp or signature image — photos from your phone are compressed automatically. Free receipts show a monogram with your initials and an automatic PAID stamp.',
        'Pick one of the 3 receipt designs, choose your colour and check the live preview.',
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
      title: 'How to upgrade to Pro',
      steps: [
        'Open Dashboard → Upgrade (or Account → Upgrade).',
        'Compare Free and Pro, then tap “Upgrade to Pro”.',
        'Pay securely with Paystack. If card payment is not available yet, message support on WhatsApp to upgrade manually.',
        'Pro gives you unlimited invoices, your custom stamp or signature image, and payment reminders.',
      ],
    },
  ];

  readonly faqs = [
    { q: 'The customer says the link is not opening', a: 'Ask them to tap ⋮ in WhatsApp and choose “Open in browser”. The link works on any phone browser without an account.' },
    { q: 'My OTP code did not arrive', a: 'Wait 30 seconds and tap “Resend code”. In local development mode the code is shown on screen instead of being sent by SMS.' },
    { q: 'How do I stop a link from working?', a: 'Open the invoice from the dashboard and choose “Stop sharing link”. The old link will show “This link is no longer available”. You can regenerate a fresh link at any time.' },
    { q: 'Can I edit an invoice after sharing it?', a: 'Yes — open it from the dashboard, make your changes and save. The customer link stays the same and shows the updated details.' },
    { q: 'My customer paid in two parts', a: 'Record the first amount as a partial payment. The balance due updates automatically. Record the rest later and the invoice becomes a receipt.' },
    { q: 'Can I add my own logo, stamp or signature?', a: 'Yes — custom logo, stamp and signature uploads are Pro features. Every new account gets full Pro access free for 14 days from sign-up, so you can upload both right away in Receipt style & business profile → Logo & stamp. After the trial (or on the free plan) your receipts show a neat monogram with your business initials, and paid receipts get an automatic “PAID — your business name” stamp. Upgrade to Pro anytime to keep your custom branding.' },
    { q: 'Can I share receipts by SMS?', a: 'Sharing by WhatsApp, email or link is free. SMS sharing is available on the Pro plan, together with unlimited invoices, your custom logo, stamp or signature image and payment reminders.' },
    { q: 'Who built Receipts.online?', a: 'Receipts.online is powered by Async Solutions.' },
  ];
}
