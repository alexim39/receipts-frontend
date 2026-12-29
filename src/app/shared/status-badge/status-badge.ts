import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { STATUS_LABELS } from '../../core/constants';
import { InvoiceStatus } from '../../core/models';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge" [class]="badgeClass()">{{ label() }}</span>
    @if (claimed()) {
      <span class="badge badge-info">Customer says paid</span>
    }
    @if (dueState() === 'overdue') {
      <span class="badge badge-unpaid">Overdue</span>
    } @else if (dueState() === 'due-soon') {
      <span class="badge badge-partial">Due soon</span>
    }
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        gap: 4px;
        flex-wrap: wrap;
        align-items: center;
      }
    `,
  ],
})
export class StatusBadgeComponent {
  readonly status = input.required<InvoiceStatus>();
  readonly claimed = input(false);
  readonly dueState = input<'overdue' | 'due-soon' | null>(null);

  readonly label = computed(() => STATUS_LABELS[this.status()] || this.status());
  readonly badgeClass = computed(() =>
    this.status() === 'PAID' ? 'badge badge-paid' : this.status() === 'PARTIAL' ? 'badge badge-partial' : 'badge badge-unpaid'
  );
}
