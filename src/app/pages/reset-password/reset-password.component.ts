import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import {
  ApiErrorResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
} from '../../models/auth/login.model';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './reset-password.component.html',
})
export class ResetPasswordComponent implements OnInit {
  public readonly token = signal('');
  public readonly emailOrStaffId = signal('');
  public readonly newPassword = signal('');
  public readonly confirmPassword = signal('');
  public readonly passwordVisible = signal(false);
  public readonly confirmPasswordVisible = signal(false);

  public readonly isLoading = signal(false);
  public readonly errorMessage = signal('');
  public readonly successMessage = signal('');
  public readonly isTokenMissing = signal(false);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
  ) {}

  public ngOnInit(): void {
    // Read query params from email link: e.g. ?oobCode=... or ?token=... and optional ?email=...
    this.route.queryParams.subscribe((params) => {
      const resetToken = params['oobCode'] || params['token'] || '';
      const email = params['email'] || params['emailOrStaffId'] || '';

      this.token.set(resetToken);
      this.emailOrStaffId.set(email);

      if (!resetToken) {
        this.isTokenMissing.set(true);
      }
    });
  }

  public togglePasswordVisibility(): void {
    this.passwordVisible.update((v) => !v);
  }

  public toggleConfirmPasswordVisibility(): void {
    this.confirmPasswordVisible.update((v) => !v);
  }

  public get hasMinLength(): boolean {
    return this.newPassword().length >= 6;
  }

  public get hasMatch(): boolean {
    return this.newPassword().length > 0 && this.newPassword() === this.confirmPassword();
  }

  public onSubmit(event: Event): void {
    event.preventDefault();

    const resetToken = this.token().trim();
    const newPwd = this.newPassword();
    const confirmPwd = this.confirmPassword();

    if (!resetToken) {
      this.errorMessage.set('Reset token or verification code is required.');
      return;
    }

    if (!newPwd || !confirmPwd) {
      this.errorMessage.set('Please fill out all password fields.');
      return;
    }

    if (newPwd.length < 6) {
      this.errorMessage.set('Password must be at least 6 characters in length.');
      return;
    }

    if (newPwd !== confirmPwd) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const payload: ResetPasswordRequest = {
      token: resetToken,
      newPassword: newPwd,
      emailOrStaffId: this.emailOrStaffId().trim() || undefined,
    };

    this.http.post<ResetPasswordResponse>('/api/v1/auth/reset-password', payload).subscribe({
      next: (response) => {
        this.isLoading.set(false);
        this.successMessage.set(response.message || 'Password successfully updated.');

        setTimeout(() => {
          this.router.navigate(['/login']);
        }, 2000);
      },
      error: (error: HttpErrorResponse) => {
        this.isLoading.set(false);
        const apiError = error.error as ApiErrorResponse | undefined;
        this.errorMessage.set(
          apiError?.detail || 'Failed to reset password. The link may have expired.',
        );
      },
    });
  }
}
