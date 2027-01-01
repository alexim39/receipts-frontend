import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InvoiceRendererComponent } from '../../../shared/invoice-renderer/invoice-renderer';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton';
import { ErrorStateComponent } from '../../../shared/error-state/error-state';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge';
import { SuccessStateComponent } from '../../../shared/success-state/success-state';
import { BuyerReceiptDetailPage } from '../buyer-receipt-detail';

/**
 * Native mobile BuyerReceiptDetailPage view (phones & tablets <960px).
 * Inherits all state, data loading and dialog flows from BuyerReceiptDetailPage so every feature in the
 * desktop version works here; only presentation (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-buyer-receipt-detail-mobile',
  standalone: true,
  imports: [RouterLink, InvoiceRendererComponent, SkeletonComponent, ErrorStateComponent, StatusBadgeComponent, SuccessStateComponent],
  templateUrl: './buyer-receipt-detail-mobile.html',
  styleUrls: ['./buyer-receipt-detail-mobile.base.scss', '../../../mobile/reused-mobile.scss', './buyer-receipt-detail-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuyerReceiptDetailMobileComponent extends BuyerReceiptDetailPage {}
