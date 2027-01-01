import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { InvoiceRendererComponent } from '../../../shared/invoice-renderer/invoice-renderer';
import { ShareBarComponent } from '../../../shared/share-bar/share-bar';
import { PlanComparisonComponent } from '../../../shared/plan-comparison/plan-comparison';
import { InstallAppButtonComponent } from '../../../shared/install-app/install-button';
import { LandingPage } from '../landing';

/**
 * Native mobile landing view (phones & tablets <960px).
 * Inherits all state, data loading and dialog flows from LandingPage so every feature in the
 * desktop version works here; only presentation (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-landing-mobile',
  standalone: true,
  imports: [RouterLink, InvoiceRendererComponent, ShareBarComponent, PlanComparisonComponent, InstallAppButtonComponent],
  templateUrl: '../landing.html',
  styleUrls: ['../landing.scss', './landing-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingMobileComponent extends LandingPage {}
