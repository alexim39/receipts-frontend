import { ChangeDetectionStrategy, Component, effect } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ErrorStateComponent } from '../../../shared/error-state/error-state';
import { UiIconComponent } from '../../../shared/ui-icon/ui-icon';
import { BusinessLocation, TeamStaffMember } from '../../../core/models';
import { TeamPage } from '../team';

/**
 * Native mobile Team & locations view (phones & tablets <960px).
 * Inherits all state, validation, API calls, toasts and dialogs from TeamPage so every
 * feature in the desktop version works here; only presentation is mobile-specific.
 */
@Component({
  selector: 'app-team-mobile',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, ErrorStateComponent, UiIconComponent],
  templateUrl: './team-mobile.html',
  styleUrls: ['../team.scss', '../../../mobile/reused-mobile.scss', './team-mobile.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamMobileComponent extends TeamPage {
  constructor() {
    super();
    // After creating a login or resetting a password, bring the "Login ready" share card into view.
    effect(() => {
      if (!this.credentials()) return;
      setTimeout(() => document.getElementById('team-credentials')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    });
  }

  /** Usage-bar percentage (clamped 0–100). */
  pct(used: number, limit: number): number {
    if (!Number.isFinite(used) || !Number.isFinite(limit) || limit <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((used / limit) * 100)));
  }

  /** Two-letter avatar initials from a staff member's name. */
  initials(name: string): string {
    const parts = String(name || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return 'S';
    const first = parts[0][0] || '';
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return `${first}${last}`.toUpperCase() || 'S';
  }

  /* Mobile wrappers: open the inherited forms and bring them into view below the sticky topbar. */
  locationAdd(): void {
    this.openAddLocation();
    this.scrollToId('team-loc-form');
  }

  locationEdit(loc: BusinessLocation): void {
    this.openEditLocation(loc);
    this.scrollToId('team-loc-form');
  }

  staffAdd(): void {
    this.openAddStaff();
    this.scrollToId('team-staff-form');
  }

  staffEdit(staff: TeamStaffMember): void {
    this.openEditStaff(staff);
    this.scrollToId('team-staff-form');
  }

  resetOpen(staff: TeamStaffMember): void {
    this.openReset(staff);
    this.scrollToId(`reset-panel-${staff.id}`);
  }

  private scrollToId(id: string): void {
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  }
}
