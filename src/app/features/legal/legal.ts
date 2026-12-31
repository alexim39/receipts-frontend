import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-legal',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page-narrow">
      <a class="muted back" routerLink="/">← Back to home</a>
      @if (kind === 'privacy') {
        <article class="card stack">
          <h1 class="h2">Privacy Policy</h1>
          <p class="muted">Last updated: December 2026 · This summary is aligned with the Nigeria Data Protection Act (NDPA) 2023.</p>

          <h2 class="h3">1. Who we are</h2>
          <p>
            Receipts.online helps businesses create digital invoices and receipts and share them with their customers.
            Business owners are the controllers of the customer information they enter; Receipts.online processes it to
            provide the service.
          </p>

          <h2 class="h3">2. What we collect</h2>
          <ul class="stack-sm">
            <li><strong>Business owner account:</strong> full name, phone number, optional email, and password (stored only as a secure hash).</li>
            <li><strong>Staff accounts (Business plan or trial):</strong> when a business owner adds receptionist logins, we store each staff member’s full name, email address, optional phone number, assigned locations, password (secure hash only), status and last login time. Receipts record who issued them and from which branch for the business owner’s records, but staff names are never shown to customers.</li>
            <li><strong>Business profile:</strong> business name, address, phone numbers, email, RC number, bank account details, logo/stamp images, saved items and saved customers.</li>
            <li><strong>Invoice data:</strong> customer name, phone, email, address (when entered by the business), items, amounts, payments and notes.</li>
            <li><strong>Technical data:</strong> minimal request logs (IP address, device/browser) needed to keep the service secure.</li>
            <li><strong>Anonymous visit analytics:</strong> when someone opens a shared or campaign link (e.g. with <code>?ref=</code> or <code>utm_</code> parameters), we record the referral code, UTM parameters, landing page, external referring site and a random ID kept in the browser’s local storage. No IP address, device fingerprint or account id is stored with it. It is used only to count visits and see which links lead to signups, and is deleted automatically after 400 days.</li>
          </ul>

          <h2 class="h3">3. What customers see on a public invoice link</h2>
          <p>
            Anyone with the share link can view the invoice. The public page shows the business details, invoice items and
            totals, and the customer’s <strong>name and address only</strong>. Customer phone numbers and email addresses
            are never shown on public links. Public invoice pages ask search engines not to index them (<code>noindex, nofollow</code>)
            and <code>robots.txt</code> disallows <code>/v/</code>.
          </p>
          <p>
            <strong>Optional signatures:</strong> a customer who adds a signature when downloading or printing a receipt
            keeps it on their own device/copy only unless they tick <strong>“Save to this receipt”</strong>, in which case
            the signature name (and any optional email/phone they entered) is stored on that receipt and shown on its
            public link. Customers can also optionally sign a printed copy by hand.
          </p>

          <h2 class="h3">4. Sharing and storage</h2>
          <p>
            Data is stored on encrypted MongoDB Atlas databases. Images are processed to remove metadata (such as GPS
            location) before storage. We do not sell personal data. Payment processing for paid plan upgrades is handled by
            Paystack (or our support team); we never store card details.
          </p>

          <h2 class="h3">5. Retention</h2>
          <ul class="stack-sm">
            <li>Invoices you delete are recoverable for 30 days, then automatically purged.</li>
            <li>Deleting your account removes your account, business profile, invoices, counters, sessions and uploaded images.</li>
            <li>Security logs are kept only as long as needed for fraud prevention and troubleshooting.</li>
          </ul>

          <h2 class="h3">6. Your rights</h2>
          <p>
            You can download a copy of your data (Account → Download my data) and delete your account at any time
            (Account → Delete my account). If you believe a business has shared your invoice wrongly, use the
            “Stop sharing” option in your dashboard or contact us — links can be revoked and regenerated instantly.
          </p>

          <h2 class="h3">7. Contact</h2>
          <p>
            For privacy questions or complaints, reach us on WhatsApp through the support link on the Help page or at
            <a routerLink="/help">receipts.online/help</a>.
          </p>
        </article>
      } @else {
        <article class="card stack">
          <h1 class="h2">Terms of Service</h1>
          <p class="muted">Last updated: December 2026</p>

          <h2 class="h3">1. The service</h2>
          <p>
            Receipts.online lets you create digital invoices and receipts, mirror your paper receipt design, and share
            them through links, WhatsApp, SMS or email. The Free plan allows up to 10 finalized invoices or receipts per
            calendar month (Africa/Lagos). Starter and above add your custom logo, stamp or signature image, SMS sharing
            and automated payment reminders; Pro and Business remove the monthly invoice limit. Business (and the 14-day
            Pro trial) also includes Team &amp; locations — up to 3 office branches and 5 receptionist logins that issue
            receipts on the business’s behalf.
          </p>

          <h2 class="h3">2. Your responsibilities</h2>
          <ul class="stack-sm">
            <li>Use accurate business and pricing information and keep your login details private.</li>
            <li>If you create staff logins, you are responsible for who you give access to and for disabling or removing staff who should no longer have access. Staff sign in with their own email and password and can issue receipts/record payments only at their assigned locations.</li>
            <li>Only add customer information you are allowed to share, and revoke links if you shared one by mistake.</li>
            <li>Do not use the service for unlawful, misleading or abusive content.</li>
          </ul>

          <h2 class="h3">3. Paid plan billing &amp; renewal</h2>
          <p>
            Paid plans (Starter, Pro and Business) are billed in Naira per month or per year with no hidden charges.
            Unless cancelled, a paid plan renews manually or automatically depending on the payment method used. If a
            paid period ends without renewal, the account returns to the Free plan — all invoices, receipts and links stay
            available and nothing is deleted. Team &amp; locations is included on Business and during the 14-day Pro trial;
            if your plan no longer includes it, staff logins are suspended until Business is active again, while your
            locations, staff records and receipts stay safe.
          </p>

          <h2 class="h3">4. Availability &amp; data</h2>
          <p>
            We work hard to keep Receipts.online available and your data safe, but the service is provided “as is”. You can
            export your data at any time from Account settings.
          </p>

          <h2 class="h3">5. Contact</h2>
          <p>Reach us through the WhatsApp support link on the <a routerLink="/help">Help page</a>.</p>
        </article>
      }
    </div>
  `,
  styles: [
    `
      .back {
        display: inline-block;
        margin-bottom: 10px;
        text-decoration: none;
        font-weight: 600;
      }
      p, li {
        font-size: 14px;
        line-height: 1.6;
      }
      ul {
        padding-left: 18px;
        margin: 0;
      }
    `,
  ],
})
export class LegalPage {
  private route = inject(ActivatedRoute);
  readonly kind: 'privacy' | 'terms' = this.route.snapshot.data['kind'] === 'terms' ? 'terms' : 'privacy';
}
