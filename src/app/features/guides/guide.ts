import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { SITE_URL } from '../../core/seo.service';
import { ShareBarComponent } from '../../shared/share-bar/share-bar';
import { formatGuideDate, getGuide, Guide } from './guides.data';

@Component({
  selector: 'app-guide',
  standalone: true,
  imports: [RouterLink, ShareBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page guide-page">
      @if (guide(); as g) {
        <nav class="crumbs" aria-label="Breadcrumb">
          <a routerLink="/">Home</a>
          <span aria-hidden="true">/</span>
          <a routerLink="/guides">Guides</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ g.category }}</span>
        </nav>

        <article class="guide-article">
          <header class="article-head">
            <div class="article-top">
              <span class="badge badge-paid">{{ g.category }}</span>
              <span class="muted small">{{ g.readingMinutes }} min read · Updated {{ formatDate(g.updated) }}</span>
            </div>
            <h1 class="h1">{{ g.h1 }}</h1>
            <p class="muted lead">{{ g.description }}</p>
          </header>

          <aside class="tldr" aria-label="Quick answer">
            <strong>Quick answer</strong>
            <p>{{ g.tldr }}</p>
          </aside>

          @for (section of g.sections; track section.heading) {
            <section class="article-section">
              <h2 class="h2">{{ section.heading }}</h2>
              @for (p of section.paragraphs || []; track $index) {
                <p>{{ p }}</p>
              }
              @if (section.steps?.length) {
                <ol class="article-steps">
                  @for (step of section.steps; track $index) {
                    <li>{{ step }}</li>
                  }
                </ol>
              }
              @if (section.bullets?.length) {
                <ul class="article-bullets">
                  @for (item of section.bullets; track $index) {
                    <li>{{ item }}</li>
                  }
                </ul>
              }
              @if (section.table; as table) {
                <div class="table-wrap">
                  <table class="article-table">
                    <thead>
                      <tr>
                        @for (h of table.headers; track $index) {
                          <th scope="col">{{ h }}</th>
                        }
                      </tr>
                    </thead>
                    <tbody>
                      @for (row of table.rows; track $index) {
                        <tr>
                          @for (cell of row; track $index) {
                            <td>{{ cell }}</td>
                          }
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
              @if (section.callout) {
                <p class="callout">{{ section.callout }}</p>
              }
            </section>
          }

          @if (g.faqs.length) {
            <section class="article-section">
              <h2 class="h2">Frequently asked questions</h2>
              <div class="faq-list">
                @for (f of g.faqs; track f.q) {
                  <details class="card faq-item">
                    <summary>{{ f.q }}</summary>
                    <p class="muted">{{ f.a }}</p>
                  </details>
                }
              </div>
            </section>
          }

          <section class="card cta-card">
            <div>
              <h2 class="h3" style="margin: 0 0 4px">Create an invoice or receipt in under a minute</h2>
              <p class="muted" style="margin: 0">
                Receipts.online is built for Nigerian businesses — WhatsApp sharing, VAT, amount in words and online
                payments. Every new account gets full Pro access free for 14 days.
              </p>
            </div>
            <div class="row wrap">
              <a class="btn btn-primary" routerLink="/auth" [queryParams]="{ mode: 'register' }">Start free</a>
              <a class="btn btn-outline" routerLink="/pricing">See pricing</a>
            </div>
          </section>

          <section class="share-block">
            <app-share-bar [url]="shareUrl()" [text]="shareText()" [title]="g.h1" campaign="guides" label="Share this guide" />
          </section>

          @if (related().length) {
            <section class="related">
              <h2 class="h3">Related guides</h2>
              <ul class="related-list">
                @for (r of related(); track r.slug) {
                  <li>
                    <a [routerLink]="'/guides/' + r.slug">{{ r.h1 }}</a>
                  </li>
                }
              </ul>
            </section>
          }
        </article>
      } @else {
        <div class="missing card">
          <h1 class="h2">Guide not found</h1>
          <p class="muted">That guide does not exist or may have been moved.</p>
          <a class="btn btn-primary" routerLink="/guides">Browse all guides</a>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .guide-page {
        padding-bottom: 40px;
        max-width: 860px;
      }
      .crumbs {
        display: flex;
        gap: 8px;
        align-items: center;
        font-size: 13px;
        color: var(--muted);
        margin-bottom: 12px;
        flex-wrap: wrap;
      }
      .crumbs a {
        color: var(--brand-ink);
        text-decoration: none;
        font-weight: 600;
      }
      .article-head {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-bottom: 14px;
      }
      .article-top {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .article-head h1 {
        margin: 0;
        line-height: 1.2;
      }
      .lead {
        font-size: 16px;
        line-height: 1.55;
        margin: 0;
      }
      .tldr {
        background: var(--brand-soft);
        border: 1px solid var(--accent-border);
        border-radius: 14px;
        padding: 14px 16px;
        margin: 6px 0 18px;
      }
      .tldr strong {
        display: block;
        color: var(--brand-ink);
        font-size: 13px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        margin-bottom: 4px;
      }
      .tldr p {
        margin: 0;
        font-size: 15px;
        line-height: 1.55;
        color: var(--ink);
      }
      .article-section {
        margin-bottom: 20px;
      }
      .article-section h2 {
        margin: 0 0 8px;
      }
      .article-section p {
        margin: 0 0 10px;
        line-height: 1.65;
        font-size: 15.5px;
      }
      .article-bullets,
      .article-steps {
        margin: 0 0 10px;
        padding-left: 22px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        line-height: 1.55;
        font-size: 15.5px;
      }
      .table-wrap {
        overflow-x: auto;
        margin: 8px 0 12px;
      }
      .article-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 14px;
        min-width: 420px;
        background: var(--card);
        border: 1px solid var(--border);
        border-radius: 12px;
        overflow: hidden;
      }
      .article-table th,
      .article-table td {
        padding: 9px 10px;
        border-bottom: 1px solid var(--border);
        text-align: left;
        vertical-align: top;
      }
      .article-table thead th {
        background: var(--card-2);
        font-size: 12.5px;
        text-transform: uppercase;
        letter-spacing: 0.03em;
        color: var(--muted);
      }
      .article-table tbody tr:last-child td {
        border-bottom: none;
      }
      .callout {
        background: var(--amber-bg);
        border: 1px solid var(--amber-border);
        color: var(--amber-ink);
        border-radius: 12px;
        padding: 10px 12px;
        font-size: 14px;
        line-height: 1.5;
      }
      .faq-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .faq-item {
        padding: 0;
      }
      .faq-item summary {
        cursor: pointer;
        padding: 14px 16px;
        font-weight: 700;
        font-size: 15px;
      }
      .faq-item p {
        margin: 0;
        padding: 0 16px 14px;
        font-size: 14px;
      }
      .cta-card {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin: 22px 0;
      }
      .share-block {
        margin: 0 0 22px;
      }
      .related h2 {
        margin: 0 0 8px;
      }
      .related-list {
        margin: 0;
        padding-left: 20px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .related-list a {
        color: var(--brand-ink);
        font-weight: 600;
        text-decoration: none;
      }
      .related-list a:hover {
        text-decoration: underline;
      }
      .missing {
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
      }
    `,
  ],
})
export class GuidePage {
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);
  /** Signal-driven slug: the router reuses this component when navigating between guides. */
  private readonly slug = signal('');
  readonly guide = computed<Guide | undefined>(() => getGuide(this.slug()));
  readonly related = computed<Guide[]>(() => {
    const g = this.guide();
    if (!g) return [];
    return g.related.map((slug) => getGuide(slug)).filter((x): x is Guide => !!x);
  });

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.slug.set(params.get('slug') || '');
    });
  }

  readonly shareUrl = computed(() => {
    const g = this.guide();
    return g ? `${SITE_URL}/guides/${g.slug}` : `${SITE_URL}/guides`;
  });
  readonly shareText = computed(() => {
    const g = this.guide();
    return g ? `${g.h1} — ${g.description}` : 'Practical guides for Nigerian businesses from Receipts.online.';
  });

  formatDate(iso: string): string {
    return formatGuideDate(iso);
  }
}
