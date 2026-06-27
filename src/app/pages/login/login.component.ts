import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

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

  constructor(private router: Router) {}

  public togglePasswordVisibility(): void {
    this.passwordVisible.update(v => !v);
  }

  public onLogin(event: Event): void {
    event.preventDefault();
    if (!this.loginStaffId() || !this.loginPassword()) return;

    this.loginLoading.set(true);
    setTimeout(() => {
      this.loginLoading.set(false);
      this.loginSuccess.set(true);
      
      setTimeout(() => {
        this.router.navigate(['/profile']);
      }, 1200);
    }, 1000);
  }
}
