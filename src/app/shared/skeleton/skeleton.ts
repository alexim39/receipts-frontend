import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type SkeletonVariant =
  | 'text'
  | 'title'
  | 'card'
  | 'stat'
  | 'invoice-row'
  | 'invoice-grid'
  | 'receipt-paper'
  | 'form'
  | 'list'
  | 'plan-card'
  | 'signature-card'
  | 'profile';

/**
 * Loading state that shows the SHAPE of what is coming (never a bare spinner).
 * Purely presentational; announces "Loading…" to assistive tech via role=status.
 */
@Component({
  selector: 'app-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sk-root" role="status" aria-live="polite" aria-busy="true">
      <span class="sr-only">{{ label() }}</span>
      @switch (variant()) {
        @case ('title') {
          <div class="skeleton sk-line sk-title"></div>
        }
        @case ('text') {
          @for (i of items(); track i) {
            <div class="skeleton sk-line" [style.width]="i % 3 === 0 ? '78%' : '100%'"></div>
          }
        }
        @case ('card') {
          @for (i of items(); track i) {
            <div class="skeleton sk-card"></div>
          }
        }
        @case ('stat') {
          <div class="sk-stats">
            @for (i of [1, 2, 3, 4]; track i) {
              <div class="sk-stat">
                <div class="skeleton sk-line" style="width: 62%"></div>
                <div class="skeleton sk-line sk-big" style="width: 78%"></div>
              </div>
            }
          </div>
        }
        @case ('invoice-row') {
          <div class="sk-rows">
            @for (i of items(); track i) {
              <div class="sk-row">
                <div class="sk-row-main">
                  <div class="skeleton sk-line" style="width: 42%; height: 15px"></div>
                  <div class="skeleton sk-line" style="width: 62%"></div>
                  <div class="skeleton sk-pill"></div>
                </div>
                <div class="skeleton sk-line sk-big" style="width: 96px"></div>
                <div class="sk-row-actions">
                  <div class="skeleton sk-btn"></div>
                  <div class="skeleton sk-btn sk-btn-primary"></div>
                </div>
              </div>
            }
          </div>
        }
        @case ('invoice-grid') {
          <div class="sk-inv-grid">
            @for (i of items(); track i) {
              <div class="sk-inv-card">
                <div class="sk-inv-thumb"><div class="skeleton sk-paper-sm"></div></div>
                <div class="skeleton sk-line" style="width: 58%; height: 14px"></div>
                <div class="skeleton sk-line" style="width: 76%"></div>
                <div class="sk-inv-foot">
                  <div class="skeleton sk-line sk-big" style="width: 78px"></div>
                  <div class="sk-inv-actions">
                    <div class="skeleton sk-btn" style="width: 58px; height: 30px"></div>
                    <div class="skeleton sk-btn sk-btn-primary" style="width: 76px; height: 30px"></div>
                  </div>
                </div>
              </div>
            }
          </div>
        }
        @case ('receipt-paper') {
          <div class="sk-paper-wrap">
            <div class="sk-paper">
              <div class="skeleton sk-circle"></div>
              <div class="skeleton sk-line sk-center" style="width: 58%; height: 18px"></div>
              <div class="skeleton sk-line sk-center" style="width: 42%; height: 10px"></div>
              <div class="skeleton sk-line sk-center" style="width: 48%; height: 10px"></div>
              <div class="skeleton sk-banner"></div>
              <div class="sk-paper-cols">
                <div>
                  <div class="skeleton sk-line" style="width: 36%; height: 10px"></div>
                  <div class="skeleton sk-line" style="width: 60%; height: 13px"></div>
                  <div class="skeleton sk-line" style="width: 50%; height: 10px"></div>
                </div>
                <div class="skeleton sk-pill" style="width: 84px; height: 28px"></div>
              </div>
              <div class="sk-table">
                <div class="skeleton sk-line" style="height: 22px"></div>
                @for (i of [1, 2, 3, 4]; track i) {
                  <div class="skeleton sk-line" style="height: 26px; opacity: {{ 1 - i * 0.12 }}"></div>
                }
              </div>
              <div class="sk-paper-totals">
                <div class="skeleton sk-line" style="width: 44%; height: 10px"></div>
                <div class="skeleton sk-line" style="width: 34%; height: 10px"></div>
                <div class="skeleton sk-total"></div>
              </div>
            </div>
          </div>
        }
        @case ('form') {
          <div class="sk-form">
            @for (i of items(); track i) {
              <div class="sk-field">
                <div class="skeleton sk-line" style="width: 32%; height: 11px"></div>
                <div class="skeleton sk-input"></div>
              </div>
            }
          </div>
        }
        @case ('list') {
          <div class="sk-list">
            @for (i of items(); track i) {
              <div class="sk-list-row">
                <div class="skeleton sk-avatar"></div>
                <div class="sk-list-text">
                  <div class="skeleton sk-line" style="width: 46%"></div>
                  <div class="skeleton sk-line" style="width: 70%; height: 10px"></div>
                </div>
              </div>
            }
          </div>
        }
        @case ('plan-card') {
          <div class="sk-plans">
            @for (i of [1, 2]; track i) {
              <div class="sk-plan">
                <div class="skeleton sk-line" style="width: 30%; height: 16px"></div>
                <div class="skeleton sk-line sk-big" style="width: 50%"></div>
                @for (f of [1, 2, 3, 4]; track f) {
                  <div class="skeleton sk-line" style="width: 82%; height: 11px"></div>
                }
                <div class="skeleton sk-input" style="margin-top: 10px"></div>
              </div>
            }
          </div>
        }
        @case ('signature-card') {
          <div class="sk-sig">
            <div class="skeleton sk-line" style="width: 44%; height: 20px; margin: 0 auto 8px"></div>
            <div class="skeleton sk-line sk-center" style="width: 58%; height: 11px"></div>
            <div class="skeleton sk-line sk-center" style="width: 46%; height: 10px"></div>
            <div class="skeleton sk-line sk-center" style="width: 38%; height: 10px"></div>
          </div>
        }
        @case ('profile') {
          <div class="sk-profile">
            <div class="skeleton sk-avatar"></div>
            <div class="sk-list-text">
              <div class="skeleton sk-line" style="width: 38%; height: 15px"></div>
              <div class="skeleton sk-line" style="width: 54%"></div>
            </div>
          </div>
        }
        @default {
          <div class="skeleton sk-card"></div>
        }
      }
    </div>
  `,
  styles: [
    `
      :host { display: block; }
      .sk-root { width: 100%; }
      .sk-line { height: 12px; border-radius: 6px; }
      .sk-title { height: 22px; width: 46%; margin-bottom: 4px; }
      .sk-big { height: 22px; }
      .sk-center { margin-left: auto; margin-right: auto; }
      .sk-card { height: 92px; border-radius: 16px; }
      .sk-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .sk-stat { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; gap: 8px; }
      .sk-rows { display: flex; flex-direction: column; gap: 10px; }
      .sk-row { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
      .sk-row-main { display: flex; flex-direction: column; gap: 6px; }
      .sk-pill { height: 18px; width: 78px; border-radius: 999px; margin-top: 4px; }
      .sk-row-actions { display: flex; gap: 8px; justify-content: flex-end; }
      .sk-inv-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .sk-inv-card { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 10px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
      .sk-inv-thumb { aspect-ratio: 1 / 1.23; border-radius: 12px; background: var(--card-2); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; }
      .sk-paper-sm { width: 84%; height: 84%; border-radius: 4px; }
      .sk-inv-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .sk-inv-actions { display: flex; gap: 6px; justify-content: flex-end; margin-left: auto; }
      .sk-btn { height: 34px; width: 84px; border-radius: 10px; }
      .sk-btn-primary { background: linear-gradient(90deg, var(--skeleton-a) 25%, var(--skeleton-b) 50%, var(--skeleton-a) 75%); background-size: 800px 100%; }
      .sk-paper-wrap { background: var(--card); border-radius: 18px; padding: 10px; border: 1px solid var(--border); }
      .sk-paper { background: #ffffff; border: 3px solid var(--border); border-radius: 6px; padding: 26px 22px; display: flex; flex-direction: column; gap: 10px; }
      .sk-circle { width: 62px; height: 62px; border-radius: 50%; margin: 0 auto 4px; }
      .sk-banner { height: 34px; border-radius: 4px; margin-top: 6px; }
      .sk-paper-cols { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-top: 4px; }
      .sk-paper-cols > div { display: flex; flex-direction: column; gap: 6px; flex: 1; }
      .sk-table { display: flex; flex-direction: column; gap: 6px; }
      .sk-paper-totals { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; margin-top: 6px; }
      .sk-total { height: 30px; width: 180px; max-width: 70%; border-radius: 6px; }
      .sk-form { display: grid; grid-template-columns: 1fr; gap: 14px; }
      .sk-field { display: flex; flex-direction: column; gap: 6px; }
      .sk-input { height: 44px; border-radius: 10px; }
      .sk-list { display: flex; flex-direction: column; gap: 10px; }
      .sk-list-row { display: flex; align-items: center; gap: 12px; padding: 10px 0; }
      .sk-avatar { width: 42px; height: 42px; border-radius: 50%; flex: 0 0 auto; }
      .sk-list-text { flex: 1; display: flex; flex-direction: column; gap: 7px; }
      .sk-plans { display: grid; grid-template-columns: 1fr; gap: 14px; }
      .sk-plan { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 16px; display: flex; flex-direction: column; gap: 9px; }
      .sk-sig { background: var(--card-2); border: 1px dashed var(--border); border-radius: 12px; padding: 18px 14px; }
      .sk-profile { display: flex; align-items: center; gap: 12px; }
      @media (min-width: 720px) {
        .sk-inv-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .sk-stats { grid-template-columns: repeat(4, minmax(0, 1fr)); }
        .sk-plans { grid-template-columns: 1fr 1fr; }
        .sk-form { grid-template-columns: 1fr 1fr; }
        .sk-row { flex-direction: row; align-items: center; justify-content: space-between; }
        .sk-row-main { flex: 1; }
      }
    `,
  ],
})
export class SkeletonComponent {
  readonly variant = input<SkeletonVariant>('card');
  readonly label = input('Loading…');
  /** Repeat count for text / card / invoice-row / form / list variants. */
  readonly items = input<number[]>([1, 2, 3]);
}
