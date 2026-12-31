import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '../../core/auth.service';
import { TeamService } from '../../core/team.service';
import { ToastService } from '../../core/toast.service';
import { extractApiError } from '../../core/http.utils';
import { copyToClipboard, whatsappShareLink } from '../../core/share.utils';
import { BusinessLocation, TeamOverview, TeamStaffMember } from '../../core/models';
import { ErrorStateComponent } from '../../shared/error-state/error-state';
import { SkeletonComponent } from '../../shared/skeleton/skeleton';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/confirm-dialog/confirm-dialog';

interface StaffCredentials {
  fullName: string;
  email: string;
  password: string;
}

/**
 * Owner-only Team & locations page.
 * - Business plan (or the 14-day Pro trial) can add up to 3 locations and 5 receptionist logins.
 * - Each receptionist gets an email + temporary password (shown once to share), must set their
 *   own password on first login, and can only issue/view receipts at their assigned locations.
 */
@Component({
  selector: 'app-team',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, SkeletonComponent, ErrorStateComponent],
  templateUrl: './team.html',
  styleUrl: './team.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamPage implements OnInit {
  readonly auth = inject(AuthService);
  private teamService = inject(TeamService);
  private toast = inject(ToastService);
  private dialog = inject(MatDialog);

  readonly team = signal<TeamOverview | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal<unknown>(null);
  readonly busy = signal('');
  readonly credentials = signal<StaffCredentials | null>(null);

  // Location form
  readonly locationFormOpen = signal(false);
  readonly editingLocationId = signal<string | null>(null);
  readonly locName = signal('');
  readonly locAddress = signal('');
  readonly locPhone = signal('');
  readonly locError = signal('');
  readonly locFields = signal<Record<string, string>>({});

  // Staff form (add / edit)
  readonly staffFormOpen = signal(false);
  readonly editingStaffId = signal<string | null>(null);
  readonly staffFullName = signal('');
  readonly staffEmail = signal('');
  readonly staffPhone = signal('');
  readonly staffPassword = signal('');
  readonly staffLocationIds = signal<string[]>([]);
  readonly staffError = signal('');
  readonly staffFields = signal<Record<string, string>>({});

  // Inline owner-issued password reset
  readonly resetStaffId = signal<string | null>(null);
  readonly resetPassword = signal('');
  readonly resetError = signal('');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.teamService.getTeam().subscribe({
      next: ({ team }) => {
        this.team.set(team);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.loadError.set(err);
      },
    });
  }

  private applyTeam(team: TeamOverview): void {
    this.team.set(team);
    if (!team.enabled) {
      this.closeLocationForm();
      this.closeStaffForm();
    }
  }

  locField(key: string): string {
    return this.locFields()[key] || '';
  }

  staffField(key: string): string {
    return this.staffFields()[key] || '';
  }

  /* ------------------------- Locations ------------------------- */

  openAddLocation(): void {
    this.editingLocationId.set(null);
    this.locName.set('');
    this.locAddress.set('');
    this.locPhone.set('');
    this.locError.set('');
    this.locFields.set({});
    this.locationFormOpen.set(true);
    this.closeStaffForm();
    this.resetStaffId.set(null);
  }

  openEditLocation(loc: BusinessLocation): void {
    this.editingLocationId.set(loc.id);
    this.locName.set(loc.name);
    this.locAddress.set(loc.address || '');
    this.locPhone.set(loc.phone || '');
    this.locError.set('');
    this.locFields.set({});
    this.locationFormOpen.set(true);
    this.closeStaffForm();
    this.resetStaffId.set(null);
  }

  closeLocationForm(): void {
    this.locationFormOpen.set(false);
    this.editingLocationId.set(null);
    this.locError.set('');
    this.locFields.set({});
  }

  saveLocation(): void {
    if (this.busy()) return;
    const name = this.locName().trim();
    const fields: Record<string, string> = {};
    if (!name) fields['name'] = 'Enter a location name like Lekki Branch';
    this.locFields.set(fields);
    if (Object.keys(fields).length) {
      this.locError.set('Enter a location name.');
      return;
    }
    this.locError.set('');
    const payload = { name, address: this.locAddress().trim(), phone: this.locPhone().trim() };
    const id = this.editingLocationId();
    this.busy.set('location');
    const req$ = id ? this.teamService.updateLocation(id, payload) : this.teamService.addLocation(payload);
    req$.subscribe({
      next: (res) => {
        this.busy.set('');
        this.applyTeam(res.team);
        this.closeLocationForm();
        this.toast.success(id ? 'Location updated ✓' : 'Location added ✓');
      },
      error: (err) => {
        this.busy.set('');
        const info = extractApiError(err);
        this.locError.set(info.message);
        this.locFields.set(info.fields || {});
      },
    });
  }

  removeLocation(loc: BusinessLocation): void {
    const data: ConfirmDialogData = {
      title: `Remove ${loc.name}?`,
      message:
        'Existing receipts keep this location’s details. Staff assigned only to this location must be reassigned before you can remove it.',
      confirmText: 'Remove location',
      destructive: true,
    };
    this.dialog
      .open(ConfirmDialogComponent, { data, width: '400px', maxWidth: '92vw' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.busy.set(`loc-del-${loc.id}`);
        this.teamService.deleteLocation(loc.id).subscribe({
          next: (res) => {
            this.busy.set('');
            this.applyTeam(res.team);
            this.toast.success('Location removed');
          },
          error: (err) => {
            this.busy.set('');
            this.toast.error(extractApiError(err).message);
          },
        });
      });
  }

  /* ------------------------- Staff ------------------------- */

  openAddStaff(): void {
    const locations = this.team()?.locations || [];
    this.editingStaffId.set(null);
    this.staffFullName.set('');
    this.staffEmail.set('');
    this.staffPhone.set('');
    this.staffPassword.set(this.makeTempPassword());
    this.staffLocationIds.set(locations.length === 1 ? [locations[0].id] : []);
    this.staffError.set('');
    this.staffFields.set({});
    this.staffFormOpen.set(true);
    this.closeLocationForm();
    this.resetStaffId.set(null);
  }

  openEditStaff(staff: TeamStaffMember): void {
    this.editingStaffId.set(staff.id);
    this.staffFullName.set(staff.fullName);
    this.staffEmail.set(staff.email);
    this.staffPhone.set(staff.phone || '');
    this.staffPassword.set('');
    this.staffLocationIds.set([...staff.locationIds]);
    this.staffError.set('');
    this.staffFields.set({});
    this.staffFormOpen.set(true);
    this.closeLocationForm();
    this.resetStaffId.set(null);
  }

  closeStaffForm(): void {
    this.staffFormOpen.set(false);
    this.editingStaffId.set(null);
    this.staffError.set('');
    this.staffFields.set({});
  }

  toggleStaffLocation(id: string): void {
    const current = this.staffLocationIds();
    this.staffLocationIds.set(current.includes(id) ? current.filter((x) => x !== id) : [...current, id]);
  }

  generateStaffPassword(): void {
    this.staffPassword.set(this.makeTempPassword());
  }

  saveStaff(): void {
    if (this.busy()) return;
    const editing = this.editingStaffId();
    const fullName = this.staffFullName().trim();
    const email = this.staffEmail().trim().toLowerCase();
    const fields: Record<string, string> = {};
    if (fullName.length < 2) fields['fullName'] = 'Enter the staff member’s full name';
    if (!editing) {
      if (!email) fields['email'] = 'Enter an email address — it is their login';
      else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fields['email'] = 'Enter a valid email address';
      if (this.staffPassword().length < 8) fields['password'] = 'Temporary password must be at least 8 characters';
    }
    if (!this.staffLocationIds().length) fields['locationIds'] = 'Choose at least one location';
    this.staffFields.set(fields);
    if (Object.keys(fields).length) {
      this.staffError.set(fields['locationIds'] || fields['fullName'] || fields['email'] || fields['password'] || 'Please check the form.');
      return;
    }
    this.staffError.set('');
    const phone = this.staffPhone().trim();
    this.busy.set('staff');
    if (editing) {
      this.teamService
        .updateStaff(editing, { fullName, phone, locationIds: this.staffLocationIds() })
        .subscribe({
          next: (res) => {
            this.busy.set('');
            this.applyTeam(res.team);
            this.closeStaffForm();
            this.toast.success('Staff member updated ✓');
          },
          error: (err) => {
            this.busy.set('');
            const info = extractApiError(err);
            this.staffError.set(info.message);
            this.staffFields.set(info.fields || {});
          },
        });
      return;
    }
    const password = this.staffPassword();
    this.teamService
      .addStaff({ fullName, email, phone, locationIds: this.staffLocationIds(), password })
      .subscribe({
        next: (res) => {
          this.busy.set('');
          this.applyTeam(res.team);
          this.closeStaffForm();
          this.credentials.set({ fullName, email, password });
          this.toast.success('Staff account created ✓ — share the login details');
        },
        error: (err) => {
          this.busy.set('');
          const info = extractApiError(err);
          this.staffError.set(info.message);
          this.staffFields.set(info.fields || {});
        },
      });
  }

  toggleStaffStatus(staff: TeamStaffMember): void {
    if (this.busy()) return;
    const next = staff.status === 'active' ? 'disabled' : 'active';
    this.busy.set(`status-${staff.id}`);
    this.teamService.updateStaff(staff.id, { status: next }).subscribe({
      next: (res) => {
        this.busy.set('');
        this.applyTeam(res.team);
        this.toast.success(next === 'disabled' ? `${staff.fullName} disabled — signed out` : `${staff.fullName} enabled`);
      },
      error: (err) => {
        this.busy.set('');
        this.toast.error(extractApiError(err).message);
      },
    });
  }

  openReset(staff: TeamStaffMember): void {
    this.resetStaffId.set(staff.id);
    this.resetPassword.set(this.makeTempPassword());
    this.resetError.set('');
    this.closeLocationForm();
    this.closeStaffForm();
  }

  cancelReset(): void {
    this.resetStaffId.set(null);
    this.resetPassword.set('');
    this.resetError.set('');
  }

  generateResetPassword(): void {
    this.resetPassword.set(this.makeTempPassword());
  }

  saveReset(staff: TeamStaffMember): void {
    if (this.busy()) return;
    const password = this.resetPassword();
    if (password.length < 8) {
      this.resetError.set('Temporary password must be at least 8 characters.');
      return;
    }
    this.resetError.set('');
    this.busy.set(`reset-${staff.id}`);
    this.teamService.resetStaffPassword(staff.id, password).subscribe({
      next: (res) => {
        this.busy.set('');
        this.applyTeam(res.team);
        this.resetStaffId.set(null);
        this.credentials.set({ fullName: staff.fullName, email: staff.email, password });
        this.toast.success('Password reset ✓ — share the new temporary password');
      },
      error: (err) => {
        this.busy.set('');
        this.resetError.set(extractApiError(err).message);
      },
    });
  }

  removeStaff(staff: TeamStaffMember): void {
    const data: ConfirmDialogData = {
      title: `Remove ${staff.fullName}?`,
      message:
        'Their login stops working immediately and the staff seat is freed. Receipts they issued stay in your records with their name.',
      confirmText: 'Remove staff',
      destructive: true,
    };
    this.dialog
      .open(ConfirmDialogComponent, { data, width: '400px', maxWidth: '92vw' })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.busy.set(`remove-${staff.id}`);
        this.teamService.removeStaff(staff.id).subscribe({
          next: (res) => {
            this.busy.set('');
            this.applyTeam(res.team);
            this.toast.success(`${staff.fullName} removed`);
          },
          error: (err) => {
            this.busy.set('');
            this.toast.error(extractApiError(err).message);
          },
        });
      });
  }

  /* ------------------------- Credentials ------------------------- */

  private makeTempPassword(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    const bytes = new Uint8Array(12);
    try {
      crypto.getRandomValues(bytes);
    } catch {
      for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, (b) => chars[b % chars.length]).join('');
  }

  signInUrl(): string {
    const origin = typeof location !== 'undefined' ? location.origin : 'https://receipts.online';
    return `${origin}/auth?mode=login`;
  }

  credentialMessage(creds: StaffCredentials): string {
    const origin = typeof location !== 'undefined' ? location.origin : 'https://receipts.online';
    return [
      `Hi ${creds.fullName}, here are your Receipts.online staff login details:`,
      `Email: ${creds.email}`,
      `Temporary password: ${creds.password}`,
      `Sign in here: ${origin}/auth?mode=login`,
      'You will be asked to choose your own password on first login.',
    ].join('\n');
  }

  credentialsWhatsAppLink(): string {
    const creds = this.credentials();
    return creds ? whatsappShareLink(this.credentialMessage(creds)) : '';
  }

  copyCredentials(): void {
    const creds = this.credentials();
    if (!creds) return;
    copyToClipboard(this.credentialMessage(creds)).then((ok) => {
      if (ok) this.toast.success('Login details copied ✓');
      else this.toast.error('Could not copy automatically — select the details and copy manually.');
    });
  }

  dismissCredentials(): void {
    this.credentials.set(null);
  }
}
