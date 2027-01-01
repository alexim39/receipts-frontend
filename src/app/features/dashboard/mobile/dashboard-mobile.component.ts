import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { DashboardPage } from '../dashboard';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state';
import { ErrorStateComponent } from '../../../shared/error-state/error-state';
import { InvoiceThumbnailComponent } from '../invoice-thumbnail';
import { SearchEmptyComponent } from '../../../shared/search-empty/search-empty';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge';
import { UiIconComponent } from '../../../shared/ui-icon/ui-icon';

/**
 * Native mobile Dashboard (phones & tablets <960px).
 * Inherits all dashboard state, data loading, filters and dialog flows from DashboardPage so
 * feature parity is guaranteed; only the presentation layer is mobile-specific.
 */
@Component({
  selector: 'app-dashboard-mobile',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    StatusBadgeComponent,
    EmptyStateComponent,
    SkeletonComponent,
    ErrorStateComponent,
    SearchEmptyComponent,
    InvoiceThumbnailComponent,
    UiIconComponent,
  ],
  templateUrl: './dashboard-mobile.html',
  styleUrl: './dashboard-mobile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardMobileComponent extends DashboardPage {}
