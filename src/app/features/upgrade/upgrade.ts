import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { SkeletonComponent } from '../../shared/skeleton/skeleton';
import { PlanService } from '../../core/plan.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError } from '../../core/http.utils';
import { formatMoney } from '../../core/money.utils';
import { supportWhatsAppLink } from '../../core/share.utils';

@Component({
  selector: 'app-upgrade',
  standalone: true,
  imports: [RouterLink, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page-narrow">
      <a class="muted back" routerLink="/dashboard">← Dashboard</a>
      <h1 class="h2">Upgrade to Pro</h1>
      <p class="muted">More invoices, your custom stamp and payment reminders — simple monthly pricing in Naira.</p>

      @if (verifying()) {
        <p class="banner banner-info mt-12" role="status">⏳ Confirming your payment with Paystack… please keep this page open.</p>
        <div class="mt-12" aria-busy="true">
          <app-skeleton variant="plan-card" label="Confirming your payment" />
        </div>
      }
      @if (error()) {
        <p class="banner banner-danger mt-12" role="alert">{{ error() }}</p>
      }

      @if (isPro()) {
        <div class="card mt-12 pro-active">
          <div class="big-emoji" aria-hidden="true">🎉</div>
          <h2 class="h3">You're on Pro</h2>
          <p class="muted">
            Unlimited invoices &amp; receipts, your custom stamp or signature image, and payment reminders are active.
            @if (renewsLabel()) {
              <br />Renews on <strong>{{ renewsLabel() }}</strong>.
            }
          </p>
          <div class="row wrap" style="justify-content: center">
            <a class="btn btn-primary" routerLink="/invoices/new">Create an invoice</a>
            <a class="btn btn-outline" routerLink="/settings/mirror">Add your stamp</a>
          </div>
        </div>
      } @else {
        <div class="pricing-grid mt-16">
          <article class="card price-card">
            <h2 class="price-name">Free</h2>
            <div class="price-amount">₦0<span>/month</span></div>
            <ul class="price-list">
              @for (f of freeFeatures(); track f) {
                <li><span aria-hidden="true">✓</span> {{ f }}</li>
              }
            </ul>
            <span class="btn btn-outline btn-block current-pill">Your current plan</span>
          </article>

          <article class="card price-card pro-card">
            <span class="badge badge-pro price-badge">RECOMMENDED</span>
            <h2 class="price-name">Pro</h2>
            <div class="price-amount">{{ priceLabel() }}<span>/month</span></div>
            <ul class="price-list">
              @for (f of proFeatures(); track f) {
                <li><span aria-hidden="true">✓</span> {{ f }}</li>
              }
            </ul>
            @if (paymentsReady()) {
              <button type="button" class="btn btn-primary btn-lg btn-block" [disabled]="upgrading()" (click)="upgrade()">
                {{ upgrading() ? 'Starting secure payment…' : 'Upgrade to Pro' }}
              </button>
              <p class="hint text-center">Secure payment via Paystack. No hidden charges.</p>
            } @else {
              <div class="banner banner-warn stack-sm">
                <strong>Card payments aren’t set up yet.</strong>
                <span class="small">Message our support team on WhatsApp and we’ll upgrade you to Pro manually.</span>
                @if (supportLink()) {
                  <a class="btn btn-whatsapp btn-sm" [href]="supportLink()" target="_blank" rel="noopener">💬 Chat on WhatsApp to upgrade</a>
                }
              </div>
              @if (isLocalhost) {
                <button type="button" class="btn btn-outline btn-block mt-8" [disabled]="devBusy()" (click)="devUpgrade()">
                  {{ devBusy() ? 'Activating…' : '🧪 Dev only: activate Pro now' }}
                </button>
                <p class="hint text-center">Local testing shortcut (hidden in production).</p>
              }
            }
          </article>
        </div>

        <div class="card mt-16 stack">
          <h2 class="h3" style="margin: 0">Questions about Pro</h2>
          <details>
            <summary>What happens when my Pro month ends?</summary>
            <p class="muted">You can renew from this page. If you don’t renew, your account returns to the Free plan — all your invoices, receipts and links stay available and nothing is deleted.</p>
          </details>
          <details>
            <summary>What happens if I don’t upgrade on Free?</summary>
            <p class="muted">You keep all your invoices and links. Once you’ve used your 10 free invoices for the month, you simply can’t create new ones until the 1st of next month or until you upgrade.</p>
          </details>
          <details>
            <summary>Can I add my own logo, stamp or signature?</summary>
            <p class="muted">Yes — Pro lets you upload your custom logo and a stamp or signature image in Receipt style &amp; business profile; both appear on your receipts. Free receipts show a monogram with your initials and an automatic “PAID — your business name” stamp instead.</p>
          </details>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .back {
        display: inline-block;
        margin-bottom: 6px;
        text-decoration: none;
        font-weight: 600;
      }
      .pricing-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 14px;
      }
      .price-card {
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .pro-card {
        border: 2px solid #008751;
        box-shadow: 0 10px 28px rgba(0, 135, 81, 0.12);
      }
      .price-badge {
        position: absolute;
        top: -12px;
        right: 16px;
      }
      .price-name {
        margin: 0;
        font-size: 18px;
        font-weight: 800;
      }
      .price-amount {
        font-size: 32px;
        font-weight: 800;
        line-height: 1.1;
      }
      .price-amount span {
        font-size: 14px;
        font-weight: 600;
        color: #64748b;
      }
      .price-list {
        list-style: none;
        padding: 0;
        margin: 6px 0 10px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 14px;
      }
      .price-list li {
        display: flex;
        gap: 8px;
        align-items: flex-start;
      }
      .price-list span {
        color: #008751;
        font-weight: 800;
      }
      .current-pill {
        pointer-events: none;
        opacity: 0.75;
      }
      .pro-active {
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 26px 18px;
      }
      .big-emoji {
        font-size: 44px;
        line-height: 1;
      }
      details summary {
        cursor: pointer;
        font-weight: 700;
        font-size: 14px;
        padding: 4px 0;
      }
      details p {
        margin: 4px 0 0;
        font-size: 13.5px;
      }
      @media (min-width: 720px) {
        .pricing-grid {
          grid-template-columns: 1fr 1fr;
        }
      }
    `,
  ],
})
export class UpgradePage implements OnInit {
  private auth = inject(AuthService);
  private plan = inject(PlanService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly pricing = this.plan.pricing;
  readonly user = this.auth.user;
  readonly isPro = this.auth.isPro;

  readonly upgrading = signal(false);
  readonly verifying = signal(false);
  readonly devBusy = signal(false);
  readonly error = signal('');

  readonly isLocalhost = typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname);

  readonly supportLink = computed(() =>
    supportWhatsAppLink(this.auth.supportWhatsapp(), 'Hello Receipts.online, I want to upgrade to Pro.')
  );
  readonly paymentsReady = computed(() => !!this.pricing()?.paymentsConfigured);
  readonly priceLabel = computed(() => {
    const p = this.pricing();
    return p ? formatMoney(p.pro.priceMinor, p.pro.currency) : '₦2,500.00';
  });
  readonly freeFeatures = computed(
    () =>
      this.pricing()?.free.features ?? [
        'Up to 10 invoices or receipts each month',
        'All 3 receipt designs',
        'Share by WhatsApp, email or link',
        'Public customer view with PDF download',
      ]
  );
  readonly proFeatures = computed(
    () =>
      this.pricing()?.pro.features ?? [
        'All free tier features',
        'Unlimited invoices & receipts',
        'Share by SMS too',
        'Your custom logo, stamp or signature image',
        'Payment reminders',
        'Priority WhatsApp support',
      ]
  );
  readonly renewsLabel = computed(() => {
    const value = this.user()?.planRenewsAt;
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-NG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch {
      return d.toDateString();
    }
  });

  ngOnInit(): void {
    this.plan.loadPricing(true);
    const reference = this.route.snapshot.queryParamMap.get('reference');
    if (reference) this.verifyReference(reference);
  }

  private verifyReference(reference: string): void {
    this.verifying.set(true);
    this.error.set('');
    this.plan.verify(reference).subscribe({
      next: () => {
        this.verifying.set(false);
        this.toast.success('Welcome to Pro! 🎉 Unlimited invoices unlocked.');
        this.router.navigate([], { queryParams: {}, replaceUrl: true });
      },
      error: (err) => {
        this.verifying.set(false);
        this.error.set(extractApiError(err).message);
      },
    });
  }

  upgrade(): void {
    if (!this.paymentsReady()) {
      this.error.set("Card payments aren't set up yet. Message support on WhatsApp and we'll upgrade you manually.");
      return;
    }
    this.error.set('');
    this.upgrading.set(true);
    this.plan.upgrade().subscribe({
      next: ({ authorizationUrl }) => {
        window.location.href = authorizationUrl;
      },
      error: (err) => {
        this.upgrading.set(false);
        this.error.set(extractApiError(err).message);
      },
    });
  }

  devUpgrade(): void {
    if (this.devBusy()) return;
    this.devBusy.set(true);
    this.error.set('');
    this.plan.devUpgrade().subscribe({
      next: () => {
        this.devBusy.set(false);
        this.toast.success('Pro activated (dev mode) ✓');
      },
      error: (err) => {
        this.devBusy.set(false);
        this.error.set(extractApiError(err).message);
      },
    });
  }
}
