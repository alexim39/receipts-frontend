import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from './config';
import { BusinessLocation, TeamOverview, TeamStaffMember } from './models';

export interface TeamResponse {
  team: TeamOverview;
}

export interface LocationPayload {
  name: string;
  address?: string;
  phone?: string;
}

export interface StaffCreatePayload {
  fullName: string;
  /** Manual login email — omit when generateEmail is true. */
  email?: string;
  phone?: string;
  locationIds: string[];
  password: string;
  /** Ask the backend to generate a short login-only email from staff name + branch + business. */
  generateEmail?: boolean;
}

export interface StaffUpdatePayload {
  fullName?: string;
  phone?: string;
  locationIds?: string[];
  status?: 'active' | 'disabled';
}

/** Owner-only Team & locations API (Business plan + active 14-day Pro trial). */
@Injectable({ providedIn: 'root' })
export class TeamService {
  private http = inject(HttpClient);
  private base = `${API_BASE}/team`;

  getTeam(): Observable<TeamResponse> {
    return this.http.get<TeamResponse>(this.base);
  }

  addLocation(payload: LocationPayload): Observable<TeamResponse & { location: BusinessLocation }> {
    return this.http.post<TeamResponse & { location: BusinessLocation }>(`${this.base}/locations`, payload);
  }

  updateLocation(id: string, payload: Partial<LocationPayload>): Observable<TeamResponse & { location: BusinessLocation }> {
    return this.http.put<TeamResponse & { location: BusinessLocation }>(
      `${this.base}/locations/${encodeURIComponent(id)}`,
      payload
    );
  }

  deleteLocation(id: string): Observable<TeamResponse & { deleted: boolean }> {
    return this.http.delete<TeamResponse & { deleted: boolean }>(`${this.base}/locations/${encodeURIComponent(id)}`);
  }

  addStaff(payload: StaffCreatePayload): Observable<TeamResponse & { staff: TeamStaffMember }> {
    return this.http.post<TeamResponse & { staff: TeamStaffMember }>(`${this.base}/staff`, payload);
  }

  updateStaff(id: string, payload: StaffUpdatePayload): Observable<TeamResponse & { staff: TeamStaffMember }> {
    return this.http.patch<TeamResponse & { staff: TeamStaffMember }>(`${this.base}/staff/${encodeURIComponent(id)}`, payload);
  }

  resetStaffPassword(id: string, password: string): Observable<TeamResponse & { reset: boolean; staff: TeamStaffMember }> {
    return this.http.post<TeamResponse & { reset: boolean; staff: TeamStaffMember }>(
      `${this.base}/staff/${encodeURIComponent(id)}/reset-password`,
      { password }
    );
  }

  removeStaff(id: string): Observable<TeamResponse & { deleted: boolean }> {
    return this.http.delete<TeamResponse & { deleted: boolean }>(`${this.base}/staff/${encodeURIComponent(id)}`);
  }
}
