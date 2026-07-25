import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './onboarding.component.html',
})
export class OnboardingComponent {
  constructor(private router: Router) { }
  // Teacher Onboarding Signals
  public readonly teacherName = signal('');
  public readonly teacherEmail = signal('');
  public readonly teacherContact = signal('');
  public readonly teacherQualification = signal('');
  public readonly teacherBio = signal('');
  public readonly docDescription = signal('');

  public readonly teacherSubmitting = signal(false);
  public readonly teacherSuccess = signal(false);

  public logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    this.router.navigate(['/login']);
  }

  public cancelOnboarding(): void {
    this.router.navigate(['/']);
  }

  public onTeacherSubmit(event: Event): void {
    event.preventDefault();
    if (!this.teacherName().trim() || !this.teacherEmail().trim()) {
      alert('Please fill in the required fields (Full Name and Employee Email).');
      return;
    }

    this.teacherSubmitting.set(true);
    setTimeout(() => {
      this.teacherSubmitting.set(false);
      this.teacherSuccess.set(true);
    }, 800);
  }

  public resetTeacherForm(): void {
    this.teacherName.set('');
    this.teacherEmail.set('');
    this.teacherContact.set('');
    this.teacherQualification.set('');
    this.teacherBio.set('');
    this.docDescription.set('');
    this.teacherSuccess.set(false);
  }
}
