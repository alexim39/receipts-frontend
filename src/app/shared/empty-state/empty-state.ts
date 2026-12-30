import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Empty state: says WHY it is empty, then gives a clear step forward.
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty-state" role="status">
      <div class="empty-icon" aria-hidden="true">{{ icon() }}</div>
      <h3 class="h3">{{ title() }}</h3>
      @if (message()) {
        <p class="muted">{{ message() }}</p>
      }
      @if (reason()) {
        <p class="empty-reason"><strong>Why:</strong> {{ reason() }}</p>
      }
      @if (nextStep()) {
        <p class="empty-next"><strong>Next step:</strong> {{ nextStep() }}</p>
      }
      @if (actionLabel()) {
        <button type="button" class="btn btn-primary" (click)="action.emit()">{{ actionLabel() }}</button>
      }
      <ng-content></ng-content>
    </div>
  `,
  styles: [
    `
      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 8px;
        padding: 32px 16px;
      }
      .empty-icon {
        font-size: 44px;
        line-height: 1;
      }
      .empty-state p {
        max-width: 440px;
        margin: 0 0 4px;
      }
      .empty-reason,
      .empty-next {
        font-size: 13.5px;
      }
    `,
  ],
})
export class EmptyStateComponent {
  readonly icon = input('📄');
  readonly title = input.required<string>();
  readonly message = input('');
  /** Why is it empty? */
  readonly reason = input('');
  /** What to do next. */
  readonly nextStep = input('');
  readonly actionLabel = input('');
  readonly action = output<void>();
}
