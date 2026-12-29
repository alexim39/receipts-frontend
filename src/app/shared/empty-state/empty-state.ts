import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty-state">
      <div class="empty-icon" aria-hidden="true">{{ icon() }}</div>
      <h3 class="h3">{{ title() }}</h3>
      @if (message()) {
        <p class="muted">{{ message() }}</p>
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
        max-width: 420px;
        margin: 0 0 6px;
      }
    `,
  ],
})
export class EmptyStateComponent {
  readonly icon = input('📄');
  readonly title = input.required<string>();
  readonly message = input('');
  readonly actionLabel = input('');
  readonly action = output<void>();
}
