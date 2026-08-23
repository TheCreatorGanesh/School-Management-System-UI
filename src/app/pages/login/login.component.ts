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

  constructor(
    private router: Router,
    private http: HttpClient,
    private auth: AuthService,
    private firebaseAuth: FirebaseService
  ) { }

  public togglePasswordVisibility(): void {
    this.passwordVisible.update(v => !v);
  }

  public onLogin(event: Event): void {
    event.preventDefault();
    if (!this.loginStaffId() || !this.loginPassword()) {
      this.loginError.set('Please enter both your staff ID and password.');
      return;
    }

    this.loginLoading.set(true);
    this.loginError.set('');

    const isShiftPressed = (window.event as KeyboardEvent | MouseEvent)?.shiftKey || false;

    this.firebaseAuth.signInWithEmailAndPassword(this.loginStaffId(), this.loginPassword(), isShiftPressed)
      .then(token => {
        this.http.post<LoginResponse>('/api/v1/auth/firebase-login', { idToken: token }).subscribe({
          next: (response) => {
            this.auth.login(response.token);
            localStorage.setItem('authUser', JSON.stringify(response.user ?? {}));
            this.loginLoading.set(false);
            this.loginSuccess.set(true);

            setTimeout(() => {
              if (response.user?.mustResetPassword) {
                this.router.navigate(['/profile']);
              } else {
                const returnUrl = new URLSearchParams(window.location.search).get('returnUrl') || '/profile';
                this.router.navigate([returnUrl]);
              }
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
        let errorMsg = err.message || 'Firebase authentication failed.';
        if (err.code === 'auth/network-request-failed' || errorMsg.toLowerCase().includes('offline')) {
          errorMsg = 'Network Error: Cannot contact Firebase Auth servers. If you are offline, behind a proxy, or using an adblocker (e.g. Brave Shields / uBlock Origin), please disable it for localhost. Alternatively, hold the Shift key while clicking Login to run in offline developer simulation mode.';
        }
        this.loginError.set(errorMsg);
      });
  }
}
