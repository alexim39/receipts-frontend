import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { InvoiceRendererComponent } from '../../../shared/invoice-renderer/invoice-renderer';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton';
import { ErrorStateComponent } from '../../../shared/error-state/error-state';
import { SuccessStateComponent } from '../../../shared/success-state/success-state';
import { PublicViewPage } from '../public-view';

/**
 * Native mobile public-view view (phones & tablets <960px).
 * Inherits all state, data loading and dialog flows from PublicViewPage so every feature in the
 * desktop version works here; only presentation (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-public-view-mobile',
  standalone: true,
  imports: [RouterLink, DatePipe, InvoiceRendererComponent, SkeletonComponent, ErrorStateComponent, SuccessStateComponent],
  templateUrl: '../public-view.html',
  styleUrls: ['../public-view.scss', './public-view-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicViewMobileComponent extends PublicViewPage {}
