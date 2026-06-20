import { Component, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth-service';

@Component({
  selector: 'app-login-view',
  imports: [CommonModule],
  templateUrl: './login-view.html',
  styleUrls: ['./login-view.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoginView {
  authService = inject(AuthService);
  router = inject(Router);

  // Mode state: 'LOGIN' | 'REGISTER'
  mode = signal<'LOGIN' | 'REGISTER'>('LOGIN');

  // Input signals
  email = signal<string>('');
  password = signal<string>('');
  showPassword = signal<boolean>(false);

  // UI state signals
  isSubmitting = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  // Touched signals
  emailTouched = signal<boolean>(false);
  passwordTouched = signal<boolean>(false);

  // Field validation diagnostics (computed)
  isEmailInvalid = computed(() => {
    const value = this.email().trim();
    if (!this.emailTouched()) return false;
    // Simple secure RFC email pattern check
    const pattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return !pattern.test(value);
  });

  isPasswordInvalid = computed(() => {
    const value = this.password();
    if (!this.passwordTouched()) return false;
    
    if (this.mode() === 'REGISTER') {
      // Register password enforces entropy guidelines
      const pattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
      return !pattern.test(value);
    } else {
      // In login mode, just check defined
      return value.length < 1;
    }
  });

  isFormInvalid = computed(() => {
    const hasEmailError = this.isEmailInvalid() || !this.email().trim();
    const hasPasswordError = this.isPasswordInvalid() || !this.password();
    return hasEmailError || hasPasswordError;
  });

  securityLogs = this.authService.securityLogs;

  switchMode() {
    this.mode.set(this.mode() === 'LOGIN' ? 'REGISTER' : 'LOGIN');
    this.email.set('');
    this.password.set('');
    this.emailTouched.set(false);
    this.passwordTouched.set(false);
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  async onSubmit() {
    // Audit check
    if (this.isFormInvalid()) {
      this.errorMessage.set('Submission aborted: Input parameters do not satisfy validation policy.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const emailValue = this.email().trim();
    const pwdValue = this.password();

    try {
      if (this.mode() === 'LOGIN') {
        await this.authService.login(emailValue, pwdValue);
        this.successMessage.set('Authentication successfully verified. Granting secure container environment access...');
        // Let the user view the beautiful feedback for a split second, then navigate root
        setTimeout(() => {
          this.router.navigateByUrl('/');
        }, 800);
      } else {
        await this.authService.register(emailValue, pwdValue);
        this.successMessage.set('User registry allocated on secure ledger. You may now login using your credentials.');
        // Automatic login transition
        this.mode.set('LOGIN');
        this.password.set('');
        this.passwordTouched.set(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.errorMessage.set(msg);
    } finally {
      this.isSubmitting.set(false);
    }
  }

  fillSimulatedCredentials() {
    this.email.set('admin@school.edu');
    this.password.set('admin123');
    this.emailTouched.set(true);
    this.passwordTouched.set(true);
  }
}
