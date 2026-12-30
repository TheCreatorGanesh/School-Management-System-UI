import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ApiErrorResponse, LoginRequest, LoginResponse } from '../../models/auth/login.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  public readonly loginStaffId = signal('');
  public readonly loginPassword = signal('');
  public readonly passwordVisible = signal(false);
  public readonly loginLoading = signal(false);
  public readonly loginSuccess = signal(false);
  public readonly loginRemember = signal(false);
  public readonly loginError = signal('');

  constructor(
    private router: Router,
    private http: HttpClient,
    private auth: AuthService,
  ) {}

  public togglePasswordVisibility(): void {
    this.passwordVisible.update((v) => !v);
  }

  public onLogin(event: Event): void {
    event.preventDefault();
    if (!this.loginStaffId() || !this.loginPassword()) {
      this.loginError.set('Please enter both your staff ID and password.');
      return;
    }

    this.loginLoading.set(true);
    this.loginError.set('');

    this.http
      .post<LoginResponse>('/api/v1/auth/login', {
        staffId: this.loginStaffId(),
        password: this.loginPassword(),
        rememberMe: this.loginRemember(),
      })
      .subscribe({
        next: (response) => {
          this.auth.login(response.token);
          localStorage.setItem('authUser', JSON.stringify(response.user ?? {}));
          this.loginLoading.set(false);
          this.loginSuccess.set(true);

          setTimeout(() => {
            if (response.user?.mustResetPassword) {
              this.router.navigate(['/profile']);
            } else {
              const returnUrl =
                new URLSearchParams(window.location.search).get('returnUrl') || '/profile';
              this.router.navigate([returnUrl]);
            }
          }, 900);
        },
        error: (error: HttpErrorResponse) => {
          this.loginLoading.set(false);
          const apiError = error.error as ApiErrorResponse | undefined;
          this.loginError.set(apiError?.detail || 'Sign in failed. Check your credentials.');
        },
      });
  }
}
