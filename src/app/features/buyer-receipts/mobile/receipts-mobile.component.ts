import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MyReceiptsPage } from '../buyer-receipts';
import { InvoiceThumbnailComponent } from '../../dashboard/invoice-thumbnail';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state';
import { ErrorStateComponent } from '../../../shared/error-state/error-state';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge';
import { UiIconComponent } from '../../../shared/ui-icon/ui-icon';

/**
 * Native mobile My receipts wallet (phones & tablets <960px).
 * Inherits all wallet logic (identity matching, email verification, filters, chunked loading,
 * List/Grid views) from MyReceiptsPage; presentation is mobile-specific.
 */
@Component({
  selector: 'app-receipts-mobile',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    SkeletonComponent,
    ErrorStateComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    InvoiceThumbnailComponent,
    UiIconComponent,
  ],
  templateUrl: './receipts-mobile.html',
  styleUrl: './receipts-mobile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReceiptsMobileComponent extends MyReceiptsPage {}
