import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ShareBarComponent } from '../../../shared/share-bar/share-bar';
import { PlanComparisonComponent } from '../../../shared/plan-comparison/plan-comparison';
import { PricingPage } from '../pricing';

/**
 * Native mobile PricingPage view (phones & tablets <960px).
 * Inherits all state and data loading from PricingPage; desktop stays untouched.
 */
@Component({
  selector: 'app-pricing-mobile',
  standalone: true,
  imports: [RouterLink, ShareBarComponent, PlanComparisonComponent],
  templateUrl: './pricing-mobile.html',
  styleUrls: ['./pricing-mobile.base.scss', '../../../mobile/reused-mobile.scss', './pricing-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PricingMobileComponent extends PricingPage {}
