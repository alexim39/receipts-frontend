import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton';
import { PlanComparisonComponent } from '../../../shared/plan-comparison/plan-comparison';
import { UpgradePage } from '../upgrade';

/**
 * Native mobile UpgradePage view (phones & tablets <960px).
 * Inherits all state, data loading and dialog flows from UpgradePage so every feature in the
 * desktop version works here; only presentation (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-upgrade-mobile',
  standalone: true,
  imports: [RouterLink, SkeletonComponent, PlanComparisonComponent],
  templateUrl: './upgrade-mobile.html',
  styleUrls: ['./upgrade-mobile.base.scss', '../../../mobile/reused-mobile.scss', './upgrade-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UpgradeMobileComponent extends UpgradePage {}
