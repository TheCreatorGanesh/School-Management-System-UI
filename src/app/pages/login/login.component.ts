import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { FirebaseService } from '../../services/firebase.service';
import { ApiErrorResponse, LoginRequest, LoginResponse } from '../../models/auth/login.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule],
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

  public readonly firebaseLoading = signal(false);

  constructor(
    private router: Router,
    private http: HttpClient,
    private auth: AuthService,
    private firebaseAuth: FirebaseService
  ) { }

  public togglePasswordVisibility(): void {
    this.passwordVisible.update(v => !v);
  }

  public onGoogleLogin(forceMock = false): void {
    this.firebaseLoading.set(true);
    this.loginError.set('');

    this.firebaseAuth.signInWithGoogle(forceMock)
      .then(token => {
        this.http.post<LoginResponse>('/api/v1/auth/firebase-login', { idToken: token }).subscribe({
          next: (response) => {
            this.auth.login(response.token);
            localStorage.setItem('authUser', JSON.stringify(response.user ?? {}));
            this.firebaseLoading.set(false);
            this.loginSuccess.set(true);

            setTimeout(() => {
              const returnUrl = new URLSearchParams(window.location.search).get('returnUrl') || '/profile';
              this.router.navigate([returnUrl]);
            }, 900);
          },
          error: (error: HttpErrorResponse) => {
            this.firebaseLoading.set(false);
            const apiError = error.error as ApiErrorResponse | undefined;
            this.loginError.set(apiError?.detail || 'OAuth sign in failed. Please ensure the email is registered.');
          }
        });
      })
      .catch(err => {
        this.firebaseLoading.set(false);
        this.loginError.set(err.message || 'Firebase OAuth popup was closed or failed.');
      });
  }

  public onLogin(event: Event): void {
    event.preventDefault();
    if (!this.loginStaffId() || !this.loginPassword()) {
      this.loginError.set('Please enter both your staff ID and password.');
      return;
    }

    this.loginLoading.set(true);
    this.loginError.set('');

    this.firebaseAuth.signInWithEmailAndPassword(this.loginStaffId(), this.loginPassword())
      .then(token => {
        this.http.post<LoginResponse>('/api/v1/auth/firebase-login', { idToken: token }).subscribe({
          next: (response) => {
            this.auth.login(response.token);
            localStorage.setItem('authUser', JSON.stringify(response.user ?? {}));
            this.loginLoading.set(false);
            this.loginSuccess.set(true);

            setTimeout(() => {
              const returnUrl = new URLSearchParams(window.location.search).get('returnUrl') || '/profile';
              this.router.navigate([returnUrl]);
            }, 900);
          },
          error: (error: HttpErrorResponse) => {
            this.loginLoading.set(false);
            const apiError = error.error as ApiErrorResponse | undefined;
            this.loginError.set(apiError?.detail || 'Sign in failed. Check your credentials.');
          }
        });
      })
      .catch(err => {
        this.loginLoading.set(false);
        this.loginError.set(err.message || 'Firebase authentication failed.');
      });
  }
}
