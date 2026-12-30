import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatGuideDate, GUIDE_META } from './guides.meta';

@Component({
  selector: 'app-guides',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page guides-page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a routerLink="/">Home</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Guides</span>
      </nav>

      <header class="guides-hero">
        <span class="badge badge-paid">Free resources</span>
        <h1 class="h1">Guides &amp; resources for Nigerian businesses</h1>
        <p class="muted lead">
          Practical, plain-English guides on invoicing, receipts, 7.5% VAT, amount in words and getting paid online in
          Nigeria — written for shops, traders, freelancers and service providers.
        </p>
      </header>

      <div class="guides-grid">
        @for (guide of guides; track guide.slug) {
          <article class="card guide-card">
            <div class="guide-top">
              <span class="badge badge-muted">{{ guide.category }}</span>
              <span class="muted small">{{ guide.readingMinutes }} min read</span>
            </div>
            <h2 class="h3 guide-title">
              <a [routerLink]="pathFor(guide.slug)">{{ guide.h1 }}</a>
            </h2>
            <p class="muted guide-desc">{{ guide.description }}</p>
            <div class="guide-bottom">
              <span class="muted small">Updated {{ formatDate(guide.updated) }}</span>
              <a class="read-link" [routerLink]="pathFor(guide.slug)" [attr.aria-label]="'Read guide: ' + guide.h1">Read guide →</a>
            </div>
          </article>
        }
      </div>

      <section class="card guides-cta">
        <div>
          <h2 class="h3" style="margin: 0 0 4px">Put the advice to work</h2>
          <p class="muted" style="margin: 0">
            Create a branded invoice or receipt in under a minute and share it on WhatsApp. Every new account gets full
            Pro access free for 14 days.
          </p>
        </div>
        <div class="row wrap">
          <a class="btn btn-primary" routerLink="/auth" [queryParams]="{ mode: 'register' }">Start free</a>
          <a class="btn btn-outline" routerLink="/pricing">See pricing</a>
        </div>
      </section>
    </div>
  `,
  styles: [
    `
      .guides-page {
        padding-bottom: 40px;
      }
      .crumbs {
        display: flex;
        gap: 8px;
        align-items: center;
        font-size: 13px;
        color: var(--muted);
        margin-bottom: 12px;
      }
      .crumbs a {
        color: var(--brand-ink);
        text-decoration: none;
        font-weight: 600;
      }
      .guides-hero {
        max-width: 760px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-bottom: 18px;
      }
      .guides-hero h1 {
        margin: 0;
      }
      .lead {
        font-size: 16px;
        line-height: 1.55;
        margin: 0;
      }
      .guides-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      .guide-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .guide-top,
      .guide-bottom {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .guide-title {
        margin: 0;
        line-height: 1.3;
      }
      .guide-title a {
        color: var(--ink);
        text-decoration: none;
      }
      .guide-title a:hover {
        color: var(--brand-ink);
        text-decoration: underline;
      }
      .guide-desc {
        margin: 0;
        line-height: 1.55;
        flex: 1;
      }
      .read-link {
        color: var(--brand-ink);
        font-weight: 700;
        font-size: 14px;
        text-decoration: none;
      }
      .read-link:hover {
        text-decoration: underline;
      }
      .guides-cta {
        margin-top: 18px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 14px;
        flex-wrap: wrap;
      }
      @media (max-width: 760px) {
        .guides-grid {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class GuidesPage {
  readonly guides = GUIDE_META;

  pathFor(slug: string): string {
    return `/guides/${slug}`;
  }

  formatDate(iso: string): string {
    return formatGuideDate(iso);
  }
}
