import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/**
 * Search with no results: explains why, fixes the likely typo for the user
 * ("Did you mean …?") and suggests what to search next.
 */
@Component({
  selector: 'app-search-empty',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="se" role="status">
      <div class="se-icon" aria-hidden="true">🔍</div>
      <h3 class="h3">No results for “{{ query() }}”</h3>
      <p class="muted se-why">
        Nothing matched that search. Usually it's a small typo, a different spelling, or the item hasn't been created yet.
      </p>

      @if (suggestions().length) {
        <div class="se-suggest">
          <span class="se-label">Did you mean:</span>
          <div class="chips-row" style="justify-content: center">
            @for (s of suggestions(); track s) {
              <button type="button" class="chip" (click)="pick.emit(s)">{{ s }}</button>
            }
          </div>
        </div>
      } @else {
        <p class="se-next muted small">
          <strong>Try next:</strong> search by customer name, invoice number (e.g. <code>INV-0001</code>) or phone number —
          or clear the search to see everything.
        </p>
      }

      <div class="se-actions">
        <button type="button" class="btn btn-primary btn-sm" (click)="clear.emit()">Clear search</button>
      </div>
    </div>
  `,
  styles: [
    `
      .se {
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        gap: 8px;
        padding: 30px 16px;
      }
      .se-icon {
        font-size: 40px;
        line-height: 1;
      }
      .se-why {
        max-width: 440px;
        margin: 0;
      }
      .se-suggest {
        display: flex;
        flex-direction: column;
        gap: 6px;
        align-items: center;
      }
      .se-label {
        font-weight: 700;
        font-size: 13.5px;
      }
      .se-next {
        max-width: 460px;
        margin: 0;
      }
      .se-actions {
        margin-top: 4px;
      }
    `,
  ],
})
export class SearchEmptyComponent {
  readonly query = input.required<string>();
  readonly suggestions = input<string[]>([]);
  readonly pick = output<string>();
  readonly clear = output<void>();
}
