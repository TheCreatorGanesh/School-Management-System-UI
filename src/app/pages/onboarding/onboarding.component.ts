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
  // Teacher Onboarding Signals with default values from Stitch mock
  public readonly teacherName = signal('Dr. Julian Sterling');
  public readonly teacherEmail = signal('j.sterling@stacademic.edu');
  public readonly teacherContact = signal('+1 (555) 012-3456');
  public readonly teacherQualification = signal('PhD in Education');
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
    this.teacherQualification.set('PhD in Education');
    this.teacherBio.set('');
    this.docDescription.set('');
    this.teacherSuccess.set(false);
  }
}
