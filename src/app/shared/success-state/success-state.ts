import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Success state: confirm what happened, reassure, then say what happens next.
 */
@Component({
  selector: 'app-success-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ok" role="status">
      <div class="ok-icon" aria-hidden="true">✓</div>
      <div class="ok-body">
        <h3 class="h3">{{ title() }}</h3>
        <p class="ok-msg">{{ message() }}</p>
        @if (next()) {
          <p class="ok-next"><strong>What happens next:</strong> {{ next() }}</p>
        }
        <div class="ok-actions">
          @if (actionLabel()) {
            <button type="button" class="btn btn-primary btn-sm" (click)="action.emit()">{{ actionLabel() }}</button>
          }
          <ng-content></ng-content>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .ok {
        display: flex;
        gap: 12px;
        align-items: flex-start;
        background: #e0f0e7;
        border: 1px solid #a3cfb8;
        border-radius: 14px;
        padding: 14px;
        color: #0f4230;
      }
      .ok-icon {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: #008751;
        color: #ffffff;
        display: grid;
        place-items: center;
        font-weight: 900;
        flex: 0 0 auto;
      }
      .ok-body {
        flex: 1;
        min-width: 0;
      }
      .ok-body .h3 {
        margin: 2px 0 2px;
        color: #0b4a33;
      }
      .ok-msg,
      .ok-next {
        margin: 0 0 4px;
        font-size: 13.5px;
        line-height: 1.45;
      }
      .ok-next {
        color: #2f4a3f;
      }
      .ok-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 6px;
      }
      .ok-actions:empty {
        display: none;
      }
    `,
  ],
})
export class SuccessStateComponent {
  readonly title = input('Done ✓');
  readonly message = input.required<string>();
  readonly next = input('');
  readonly actionLabel = input('');
  readonly action = output<void>();
}
