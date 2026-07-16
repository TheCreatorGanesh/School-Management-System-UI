import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './onboarding.component.html',
})
export class OnboardingComponent {
  constructor(private router: Router) { }
  // Teacher Onboarding Signals
  public readonly teacherName = signal('');
  public readonly teacherRole = signal('');
  public readonly teacherDept = signal('');
  public readonly teacherEmail = signal('');
  public readonly teacherSubmitting = signal(false);
  public readonly teacherSuccess = signal(false);

  public logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    this.router.navigate(['/login']);
  }

  public onTeacherSubmit(event: Event): void {
    event.preventDefault();
    if (!this.teacherName() || !this.teacherRole() || !this.teacherEmail()) {
      alert('Please fill in the required fields (Teacher Name, Role, and Email).');
      return;
    }

    this.teacherSubmitting.set(true);
    setTimeout(() => {
      this.teacherSubmitting.set(false);
      this.teacherSuccess.set(true);
    }, 1200);
  }

  public resetTeacherForm(): void {
    this.teacherName.set('');
    this.teacherRole.set('');
    this.teacherDept.set('');
    this.teacherEmail.set('');
    this.teacherSuccess.set(false);
  }
}
