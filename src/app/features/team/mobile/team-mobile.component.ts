import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SkeletonComponent } from '../../../shared/skeleton/skeleton';
import { ErrorStateComponent } from '../../../shared/error-state/error-state';
import { TeamPage } from '../team';

/**
 * Native mobile team view (phones & tablets <960px).
 * Inherits all state, data loading and dialog flows from TeamPage so every feature in the
 * desktop version works here; only presentation (template/stylesheet) is mobile-specific.
 */
@Component({
  selector: 'app-team-mobile',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, SkeletonComponent, ErrorStateComponent],
  templateUrl: '../team.html',
  styleUrls: ['../team.scss', '../../../mobile/reused-mobile.scss', './team-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamMobileComponent extends TeamPage {}
