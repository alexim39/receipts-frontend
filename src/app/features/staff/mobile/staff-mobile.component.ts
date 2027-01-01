import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { StatusBadgeComponent } from '../../../shared/status-badge/status-badge';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state';
import { ErrorStateComponent } from '../../../shared/error-state/error-state';
import { StaffHomePage } from '../staff-home';

/**
 * Native mobile staff view (phones & tablets <960px).
 * Inherits all state, data loading and dialog flows from StaffHomePage so every feature in the
 * desktop version works here; only presentation (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-staff-home-mobile',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, StatusBadgeComponent, SkeletonComponent, EmptyStateComponent, ErrorStateComponent],
  templateUrl: '../staff-home.html',
  styleUrls: ['../staff-home.scss', '../../../mobile/reused-mobile.scss', './staff-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StaffHomeMobileComponent extends StaffHomePage {}
