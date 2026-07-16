import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProfileUpdateRequest, UserProfile } from '../../models/profile/profile.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnInit {
  public readonly profileEditMode = signal(false);
  public readonly adminName = signal('');
  public readonly adminEmail = signal('');
  public readonly adminRole = signal('');
  public readonly adminPhone = signal('');
  public readonly adminDept = signal('');
  public readonly employeeId = signal('');
  public readonly username = signal('');
  public readonly lastPasswordReset = signal('');
  public readonly twoFactorEnabled = signal(false);
  public readonly lastLogin = signal('');
  public readonly profileError = signal('');
  public readonly profileLoading = signal(false);

  public readonly emailAlerts = signal(true);
  public readonly systemMessages = signal(true);
  public readonly weeklySummary = signal(false);

  constructor(private http: HttpClient, private router: Router, private auth: AuthService) { }

  public ngOnInit(): void {
    this.loadProfile();
  }

  public toggleProfileEdit(): void {
    this.profileEditMode.update(e => !e);
  }

  public saveProfile(name: string, email: string, role: string, phone: string, dept: string): void {
    const token = this.auth.getToken();
    if (!token) {
      this.profileError.set('You must be logged in to update your profile.');
      return;
    }

    const payload: ProfileUpdateRequest = {
      adminName: name || null,
      adminEmail: email || null,
      adminRole: role || null,
      adminPhone: phone || null,
      adminDept: dept || null,
    };

    this.http.put<UserProfile>('/api/v1/profile', payload, {
      headers: { Authorization: `Bearer ${token}` },
    }).subscribe({
      next: (profile) => {
        this.applyProfile(profile);
        this.profileEditMode.set(false);
        this.profileError.set('');
      },
      error: (error: HttpErrorResponse) => {
        this.profileError.set(error.error?.detail || 'Unable to update profile right now.');
      },
    });
  }

  public logout(): void {
    this.auth.logout();
    localStorage.removeItem('authUser');
    this.router.navigate(['/login']);
  }

  public toggleEmailAlerts(): void {
    this.emailAlerts.update(v => !v);
  }

  public toggleSystemMessages(): void {
    this.systemMessages.update(v => !v);
  }

  public toggleWeeklySummary(): void {
    this.weeklySummary.update(v => !v);
  }

  private loadProfile(): void {
    const token = this.auth.getToken();
    if (!token) {
      this.profileError.set('Please sign in to load your profile.');
      return;
    }

    this.profileLoading.set(true);
    this.profileError.set('');

    this.http.get<UserProfile>('/api/v1/profile', {
      headers: { Authorization: `Bearer ${token}` },
    }).subscribe({
      next: (profile) => {
        this.applyProfile(profile);
        this.profileLoading.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.profileLoading.set(false);
        this.profileError.set(error.error?.detail || 'Unable to load profile right now.');
      },
    });
  }

  private applyProfile(profile: UserProfile): void {
    this.adminName.set(profile.adminName || '');
    this.adminEmail.set(profile.adminEmail || '');
    this.adminRole.set(profile.adminRole || '');
    this.adminPhone.set(profile.adminPhone || '');
    this.adminDept.set(profile.adminDept || '');
    this.employeeId.set(profile.employeeId || '');
    this.username.set(profile.username || '');
    this.lastPasswordReset.set(profile.lastPasswordReset || '');
    this.twoFactorEnabled.set(Boolean(profile.twoFactorEnabled));
    this.lastLogin.set(profile.lastLogin || '');
  }
}
