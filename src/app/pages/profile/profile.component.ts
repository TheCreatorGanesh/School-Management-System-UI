import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ProfileUpdateRequest, UserProfile } from '../../models/profile/profile.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnInit {
  public readonly profileEditMode = signal(false);
  public readonly name = signal('');
  public readonly email = signal('');
  public readonly role = signal('');
  public readonly phone = signal('');
  public readonly dept = signal('');
  public readonly employeeId = signal('');
  public readonly username = signal('');
  public readonly lastPasswordReset = signal('');
  public readonly twoFactorEnabled = signal(false);
  public readonly lastLogin = signal('');
  public readonly profileError = signal('');
  public readonly profileSuccess = signal('');
  public readonly profileLoading = signal(false);
  public readonly mustResetPassword = signal(false);

  // Change Password Modal signals
  public readonly showChangePasswordModal = signal(false);
  public readonly currentPassword = signal('');
  public readonly newPassword = signal('');
  public readonly confirmPassword = signal('');
  public readonly passwordChangeError = signal('');
  public readonly passwordChangeLoading = signal(false);

  public readonly emailAlerts = signal(true);
  public readonly systemMessages = signal(true);
  public readonly weeklySummary = signal(false);

  constructor(
    private http: HttpClient,
    private router: Router,
    private auth: AuthService,
  ) {}

  public ngOnInit(): void {
    // Check local storage first for fast/offline render
    const localUserStr = localStorage.getItem('authUser');
    if (localUserStr) {
      try {
        const localProfile = JSON.parse(localUserStr) as UserProfile;
        this.applyProfile(localProfile);
      } catch (e) {
        // ignore
      }
    }
    this.loadProfile();
  }

  public toggleProfileEdit(): void {
    this.profileEditMode.update((e) => !e);
    this.profileError.set('');
    this.profileSuccess.set('');
  }

  public saveProfile(name: string, email: string, role: string, phone: string, dept: string): void {
    const token = this.auth.getToken();
    if (!token) {
      this.profileError.set('You must be logged in to update your profile.');
      this.profileSuccess.set('');
      return;
    }

    const payload: ProfileUpdateRequest = {
      name: name || null,
      email: email || null,
      role: role || null,
      phone: phone || null,
      dept: dept || null,
    };

    this.profileError.set('');
    this.profileSuccess.set('');

    this.http
      .put<UserProfile>('/api/v1/profile', payload, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .subscribe({
        next: (profile) => {
          this.applyProfile(profile);
          this.profileEditMode.set(false);
          this.profileError.set('');
          this.profileSuccess.set('Profile updated successfully.');
        },
        error: (error: HttpErrorResponse) => {
          this.profileError.set(error.error?.detail || 'Unable to update profile right now.');
          this.profileSuccess.set('');
        },
      });
  }

  public logout(): void {
    this.auth.logout();
    localStorage.removeItem('authUser');
    this.router.navigate(['/login']);
  }

  public toggleEmailAlerts(): void {
    this.emailAlerts.update((v) => !v);
  }

  public toggleSystemMessages(): void {
    this.systemMessages.update((v) => !v);
  }

  public toggleWeeklySummary(): void {
    this.weeklySummary.update((v) => !v);
  }

  private loadProfile(): void {
    const token = this.auth.getToken();
    if (!token) {
      this.profileError.set('Please sign in to load your profile.');
      this.profileSuccess.set('');
      return;
    }

    this.profileLoading.set(true);
    this.profileError.set('');
    this.profileSuccess.set('');

    this.http
      .get<UserProfile>('/api/v1/profile', {
        headers: { Authorization: `Bearer ${token}` },
      })
      .subscribe({
        next: (profile) => {
          this.applyProfile(profile);
          this.profileLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.profileLoading.set(false);
          this.profileError.set(error.error?.detail || 'Unable to load profile right now.');
          this.profileSuccess.set('');
        },
      });
  }

  private applyProfile(profile: UserProfile): void {
    this.name.set(profile.name || profile.adminName || '');
    this.email.set(profile.email || profile.adminEmail || '');
    this.role.set(profile.role || profile.adminRole || '');
    this.phone.set(profile.phone || profile.adminPhone || '');
    this.dept.set(profile.dept || profile.adminDept || '');
    this.employeeId.set(profile.employeeId || '');
    this.username.set(profile.username || '');
    this.lastPasswordReset.set(profile.lastPasswordReset || '');
    this.twoFactorEnabled.set(Boolean(profile.twoFactorEnabled));
    this.lastLogin.set(profile.lastLogin || '');
    this.mustResetPassword.set(Boolean(profile.mustResetPassword));
    if (profile.mustResetPassword) {
      this.openChangePasswordModal();
    }
  }

  public openChangePasswordModal(): void {
    this.currentPassword.set('');
    this.newPassword.set('');
    this.confirmPassword.set('');
    this.passwordChangeError.set('');
    this.passwordChangeLoading.set(false);
    this.showChangePasswordModal.set(true);
    this.profileSuccess.set('');
    this.profileError.set('');
  }

  public closeChangePasswordModal(): void {
    this.showChangePasswordModal.set(false);
  }

  public changePassword(): void {
    const currentPwd = this.currentPassword();
    const newPwd = this.newPassword();
    const confirmPwd = this.confirmPassword();

    if (!currentPwd || !newPwd || !confirmPwd) {
      this.passwordChangeError.set('All fields are required.');
      return;
    }

    if (newPwd.length < 6) {
      this.passwordChangeError.set('New password must be at least 6 characters.');
      return;
    }

    if (newPwd === currentPwd) {
      this.passwordChangeError.set('New password cannot be the same as current password.');
      return;
    }

    if (newPwd !== confirmPwd) {
      this.passwordChangeError.set('New passwords do not match.');
      return;
    }

    this.passwordChangeLoading.set(true);
    this.passwordChangeError.set('');

    const token = this.auth.getToken();
    if (!token) {
      this.passwordChangeLoading.set(false);
      this.passwordChangeError.set('Authentication token is missing. Please log in again.');
      return;
    }

    this.http
      .post<any>(
        '/api/v1/auth/change-password',
        {
          currentPassword: currentPwd,
          newPassword: newPwd,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      )
      .subscribe({
        next: () => {
          this.passwordChangeLoading.set(false);
          this.showChangePasswordModal.set(false);
          this.profileSuccess.set('Your password has been successfully updated.');
          this.mustResetPassword.set(false);

          // Update authUser in localStorage
          const userJson = localStorage.getItem('authUser');
          if (userJson) {
            try {
              const user = JSON.parse(userJson);
              user.mustResetPassword = false;
              user.lastPasswordReset = new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              localStorage.setItem('authUser', JSON.stringify(user));
            } catch (e) {
              // ignore
            }
          }

          // Update the last password reset date in the UI
          const today = new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
          this.lastPasswordReset.set(today);
        },
        error: (error: HttpErrorResponse) => {
          this.passwordChangeLoading.set(false);
          this.passwordChangeError.set(
            error.error?.detail || 'Failed to update password on server.',
          );
        },
      });
  }
}
