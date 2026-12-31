import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { ErrorCopy, describeError } from '../../core/http.utils';

/**
 * Standard error state: what went wrong, whose fault it is, and how to fix it —
 * plus a retry action. Accepts either the raw error (HttpErrorResponse etc.) or
 * an ErrorCopy object.
 */
@Component({
  selector: 'app-error-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="err" [class.err-compact]="compact()" role="alert">
      <div class="err-icon" aria-hidden="true">⚠️</div>
      <div class="err-body">
        <h3 class="h3">{{ heading() }}</h3>
        <p class="err-what">{{ copy().what }}</p>
        <dl class="err-details">
          <div>
            <dt>Whose fault</dt>
            <dd>{{ copy().fault }}</dd>
          </div>
          <div>
            <dt>How to fix it</dt>
            <dd>{{ copy().fix }}</dd>
          </div>
        </dl>
        <div class="err-actions">
          @if (copy().canRetry && retryLabel()) {
            <button type="button" class="btn btn-primary btn-sm" (click)="retry.emit()">↻ {{ retryLabel() }}</button>
          }
          <ng-content></ng-content>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .err {
        display: flex;
        gap: 12px;
        align-items: flex-start;
        background: var(--danger-bg);
        border: 1px solid var(--danger-border);
        border-radius: 14px;
        padding: 14px 14px;
        color: var(--danger-ink);
      }
      .err-compact {
        padding: 10px 12px;
        border-radius: 12px;
      }
      .err-icon {
        font-size: 22px;
        line-height: 1.1;
        flex: 0 0 auto;
      }
      .err-body {
        flex: 1;
        min-width: 0;
      }
      .err-body .h3 {
        margin: 0 0 2px;
        color: var(--danger-ink);
      }
      .err-what {
        margin: 0 0 6px;
        font-size: 14px;
        font-weight: 600;
      }
      .err-details {
        margin: 0 0 8px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .err-details > div {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 8px;
        font-size: 13px;
        line-height: 1.4;
      }
      .err-details dt {
        font-weight: 800;
        text-transform: uppercase;
        font-size: 10.5px;
        letter-spacing: 0.5px;
        color: var(--danger);
        min-width: 92px;
        padding-top: 1px;
      }
      .err-details dd {
        margin: 0;
        flex: 1 1 200px;
      }
      .err-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .err-actions:empty {
        display: none;
      }
      .err-compact .err-details {
        flex-direction: column;
      }
    `,
  ],
})
export class ErrorStateComponent {
  /** Raw error (HttpErrorResponse, ApiErrorInfo) or an ErrorCopy object. */
  readonly error = input<unknown>(null);
  readonly title = input('');
  readonly retryLabel = input('Try again');
  readonly compact = input(false);
  readonly retry = output<void>();

  readonly copy = computed<ErrorCopy>(() => describeError(this.error()));
  readonly heading = computed(() => this.title() || this.copy().title);
}
