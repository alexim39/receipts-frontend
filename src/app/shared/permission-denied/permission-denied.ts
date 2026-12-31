import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';

/**
 * Permission-denied state: explains WHY something is locked, what still works on the
 * current plan, and gives a clear way back (or forward to upgrade).
 */
@Component({
  selector: 'app-permission-denied',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="perm" [class.perm-compact]="compact()" role="note">
      <div class="perm-icon" aria-hidden="true">{{ icon() }}</div>
      <div class="perm-body">
        <div class="row-between wrap" style="gap: 6px">
          <h3 class="h3">{{ title() }}</h3>
          @if (upgrade()) {
            <span class="badge badge-pro">UPGRADE</span>
          }
        </div>
        <p class="perm-why"><strong>Why:</strong> {{ why() }}</p>
        @if (stillWorks()) {
          <p class="perm-ok"><strong>You can still:</strong> {{ stillWorks() }}</p>
        }
        <div class="perm-actions">
          @if (upgrade()) {
            <a class="btn btn-primary btn-sm" routerLink="/upgrade">See plans</a>
          }
          @if (showBack()) {
            <button type="button" class="btn btn-outline btn-sm" (click)="goBack()">{{ backLabel() }}</button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .perm {
        display: flex;
        gap: 12px;
        align-items: flex-start;
        background: #f9f1dd;
        border: 1px solid #e7d39e;
        border-radius: 14px;
        padding: 14px;
        color: #5f4508;
      }
      .perm-compact {
        padding: 10px 12px;
        border-radius: 12px;
      }
      .perm-icon {
        font-size: 22px;
        line-height: 1.1;
        flex: 0 0 auto;
      }
      .perm-body {
        flex: 1;
        min-width: 0;
      }
      .perm-body .h3 {
        margin: 0;
        color: #6b4c08;
      }
      .perm-why,
      .perm-ok {
        margin: 4px 0 0;
        font-size: 13.5px;
        line-height: 1.45;
      }
      .perm-ok {
        color: #3f4a3f;
      }
      .perm-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 8px;
      }
    `,
  ],
})
export class PermissionDeniedComponent {
  private location = inject(Location);

  readonly icon = input('🔒');
  readonly title = input('This feature is locked');
  readonly why = input.required<string>();
  readonly stillWorks = input('');
  readonly upgrade = input(false);
  readonly backLabel = input('Go back');
  readonly showBack = input(true);
  readonly compact = input(false);
  readonly back = output<void>();

  goBack(): void {
    this.back.emit();
    this.location.back();
  }
}
