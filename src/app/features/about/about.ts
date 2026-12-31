import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { SITE_URL } from '../../core/seo.service';
import { supportWhatsAppLink } from '../../core/share.utils';
import { ShareBarComponent } from '../../shared/share-bar/share-bar';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RouterLink, ShareBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page-narrow about-page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a routerLink="/">Home</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">About</span>
      </nav>

      <header class="about-hero">
        <span class="badge badge-paid">Built in Nigeria</span>
        <h1 class="h1">About Receipts.online</h1>
        <p class="lead muted">
          Receipts.online turns the paper receipt booklet your customers already trust into a smart digital link you
          can share on WhatsApp in seconds — with your logo, stamp, bank details and payment options.
        </p>
      </header>

      <section class="card stack">
        <h2 class="h2">What we do</h2>
        <p class="muted">
          We help Nigerian shops, traders, freelancers and service providers create professional invoices and receipts
          on any phone. Instead of learning accounting software or hiring a designer, you set up your business once and
          every invoice or receipt carries your design, calculates VAT and amount in words automatically, and can be
          viewed, downloaded as a PDF and paid online by your customer — no app or account needed on their side.
        </p>
      </section>

      <section class="card stack">
        <h2 class="h2">Who it is for</h2>
        <ul class="about-list">
          <li><strong>Shops &amp; traders</strong> — building materials, provisions, fashion, electronics, food and general retail.</li>
          <li><strong>Service providers</strong> — salons, beauty, repairs, technical services, home and trade services.</li>
          <li><strong>Freelancers &amp; consultants</strong> — consultants, agencies, tutors and independent professionals.</li>
          <li><strong>Growing businesses</strong> — teams and multi-branch businesses that need unlimited invoices, staff logins, SMS sharing, reminders and online payments.</li>
        </ul>
      </section>

      <section class="card stack">
        <h2 class="h2">What makes Receipts.online different</h2>
        <div class="about-grid">
          <article class="about-feature">
            <h3 class="h3">Mirrors your paper booklet</h3>
            <p class="muted">Ten professional receipt and invoice designs — from Classic booklet, Modern corporate and thermal POS to premium Metro Minimal, Emerald Bold (made for electronics &amp; retail counters), Executive Letterhead, Global Invoice, Studio Serif, Heritage Booklet and Noir Prestige — built to be used anywhere in the world.</p>
          </article>
          <article class="about-feature">
            <h3 class="h3">WhatsApp-first sharing</h3>
            <p class="muted">Send a ready-made message with a link that shows a rich preview: business name, invoice number and amount.</p>
          </article>
          <article class="about-feature">
            <h3 class="h3">Built for Naira</h3>
            <p class="muted">₦ formatting, 7.5% VAT, discounts and amount in words are calculated for you automatically.</p>
          </article>
          <article class="about-feature">
            <h3 class="h3">Get paid online</h3>
            <p class="muted">Connect your bank account once and let customers pay by card, transfer, USSD or QR via Paystack.</p>
          </article>
          <article class="about-feature">
            <h3 class="h3">Team &amp; multiple locations</h3>
            <p class="muted">On Business (and during the 14-day Pro trial), add up to 3 office branches and 5 receptionist logins. Staff sign in with their own email and password and issue receipts at their assigned branch — every receipt stays in your account showing who issued it and where.</p>
          </article>
        </div>
      </section>

      <section class="card stack">
        <h2 class="h2">Who builds it</h2>
        <p class="muted">
          Receipts.online is built and operated by <strong>Async Solutions</strong>, a Nigerian software company. We
          focus on practical tools that help small businesses look professional, get paid faster and keep clean records.
        </p>
        <p class="muted">
          Every new account gets full Pro access free for 14 days from sign-up — no card needed. When the trial ends,
          your account simply moves to the Free plan unless you choose a paid tier.
        </p>
      </section>

      <section class="card stack">
        <h2 class="h2">Contact &amp; support</h2>
        <p class="muted">
          Need help with your account, an invoice or online payments? Start with our <a routerLink="/help">Help &amp; FAQ</a>,
          read the <a routerLink="/guides">guides</a>, or reach our support team directly.
        </p>
        <div class="row wrap">
          @if (waLink()) {
            <a class="btn btn-whatsapp" [href]="waLink()" target="_blank" rel="noopener">Chat with support on WhatsApp</a>
          }
          <a class="btn btn-outline" routerLink="/pricing">See plans &amp; pricing</a>
          <a class="btn btn-outline" routerLink="/auth" [queryParams]="{ mode: 'register' }">Create a free account</a>
        </div>
        <p class="hint">
          Privacy questions? See our <a routerLink="/privacy">Privacy Policy</a>. Using the service is governed by our
          <a routerLink="/terms">Terms of Service</a>.
        </p>
        <div class="share-cta">
          <app-share-bar
            [url]="shareUrl"
            [text]="shareText"
            title="About Receipts.online"
            campaign="about"
            label="Share Receipts.online"
          />
        </div>
      </section>
    </div>
  `,
  styles: [
    `
      .about-page {
        padding-bottom: 40px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .crumbs {
        display: flex;
        gap: 8px;
        align-items: center;
        font-size: 13px;
        color: var(--muted);
      }
      .crumbs a {
        color: var(--brand-ink);
        text-decoration: none;
        font-weight: 600;
      }
      .about-hero {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .about-hero h1 {
        margin: 0;
      }
      .lead {
        font-size: 16px;
        line-height: 1.55;
        margin: 0;
      }
      .about-page h2 {
        margin: 0;
      }
      .about-page p {
        margin: 0;
        line-height: 1.6;
      }
      .about-list {
        margin: 0;
        padding-left: 20px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        color: var(--muted);
        line-height: 1.5;
      }
      .about-list strong {
        color: var(--ink);
      }
      .about-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      .about-feature {
        background: var(--card-2);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 14px;
      }
      .about-feature h3 {
        margin: 0 0 4px;
      }
      .share-cta {
        margin-top: 6px;
      }
      @media (max-width: 600px) {
        .about-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class AboutPage {
  private auth = inject(AuthService);
  readonly shareUrl = `${SITE_URL}/about`;
  readonly shareText =
    'Receipts.online — branded digital invoices & receipts for Nigerian businesses, built by Async Solutions. Share on WhatsApp, get paid online and track payments.';
  readonly waLink = computed(() =>
    supportWhatsAppLink(this.auth.supportWhatsapp(), 'Hello Receipts.online support, I have a question about Receipts.online.')
  );
}
