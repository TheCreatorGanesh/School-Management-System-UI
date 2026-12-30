import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { ApiErrorResponse, ForgotPasswordResponse } from '../../models/auth/login.model';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './forgot-password.component.html',
})
export class ForgotPasswordComponent {
  public readonly emailOrStaffId = signal('');
  public readonly isLoading = signal(false);
  public readonly errorMessage = signal('');
  public readonly successMessage = signal('');

  constructor(private http: HttpClient) {}

  public onSubmit(event: Event): void {
    event.preventDefault();
    const identifier = this.emailOrStaffId().trim();
    if (!identifier) {
      this.errorMessage.set('Please enter your staff ID or email address.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.http
      .post<ForgotPasswordResponse>('/api/v1/auth/forgot-password', {
        emailOrStaffId: identifier,
      })
      .subscribe({
        next: (response) => {
          this.isLoading.set(false);
          this.successMessage.set(
            response.message ||
              'If an account with that email or staff ID exists, a password reset link has been sent to the registered email address.',
          );
        },
        error: (error: HttpErrorResponse) => {
          this.isLoading.set(false);
          const apiError = error.error as ApiErrorResponse | undefined;
          this.errorMessage.set(
            apiError?.detail || 'Failed to initiate password reset. Please try again.',
          );
        },
      });
  }

  public resetForm(): void {
    this.emailOrStaffId.set('');
    this.errorMessage.set('');
    this.successMessage.set('');
    this.isLoading.set(false);
  }
}
