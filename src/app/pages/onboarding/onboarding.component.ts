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

  // Uploaded Files Signals
  public readonly teacherPhoto = signal<File | null>(null);
  public readonly teacherPhotoUrl = signal<string | null>(null);
  public readonly teacherPhotoName = signal<string>('');
  
  public readonly docFile = signal<File | null>(null);
  public readonly docFileName = signal<string>('');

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

  public onPhotoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.teacherPhoto.set(file);
      this.teacherPhotoName.set(file.name);

      const reader = new FileReader();
      reader.onload = (e) => {
        this.teacherPhotoUrl.set(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  }

  public removePhoto(): void {
    this.teacherPhoto.set(null);
    this.teacherPhotoUrl.set(null);
    this.teacherPhotoName.set('');
  }

  public onDocSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.docFile.set(file);
      this.docFileName.set(file.name);
    }
  }

  public removeDoc(): void {
    this.docFile.set(null);
    this.docFileName.set('');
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
    this.removePhoto();
    this.removeDoc();
  }
}
