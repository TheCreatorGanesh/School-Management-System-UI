import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';

export interface UploadedDoc {
  id: string;
  fileName: string;
  description: string;
  file?: File;
  isEditing?: boolean;
}

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './onboarding.component.html',
})
export class OnboardingComponent {
  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}
  // Teacher Onboarding Signals
  public readonly teacherName = signal('');
  public readonly teacherEmail = signal('');
  public readonly teacherContact = signal('');
  public readonly teacherQualification = signal('');
  public readonly teacherDept = signal('');
  public readonly teacherBio = signal('');
  public readonly docDescription = signal('');
  public readonly teacherError = signal('');

  // Uploaded Files Signals
  public readonly teacherPhoto = signal<File | null>(null);
  public readonly teacherPhotoUrl = signal<string | null>(null);
  public readonly teacherPhotoName = signal<string>('');

  // Multi-document uploads
  public readonly uploadedDocs = signal<UploadedDoc[]>([
    {
      id: '1',
      fileName: 'transcript_sterling.pdf',
      description: 'Official Transcript',
      isEditing: false,
    },
  ]);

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
      const description = this.docDescription().trim() || 'Supporting Document';

      this.uploadedDocs.update((docs) => [
        ...docs,
        {
          id: Date.now().toString(),
          fileName: file.name,
          description: description,
          file: file,
          isEditing: false,
        },
      ]);

      // Reset the document inputs
      this.docDescription.set('');
      input.value = '';
    }
  }

  public removeDoc(id: string): void {
    this.uploadedDocs.update((docs) => docs.filter((doc) => doc.id !== id));
  }

  public toggleEditDoc(id: string): void {
    this.uploadedDocs.update((docs) =>
      docs.map((doc) => {
        if (doc.id === id) {
          return { ...doc, isEditing: !doc.isEditing };
        }
        return doc;
      }),
    );
  }

  public updateDocDescription(id: string, newDesc: string): void {
    this.uploadedDocs.update((docs) =>
      docs.map((doc) => {
        if (doc.id === id) {
          return { ...doc, description: newDesc || 'Supporting Document', isEditing: false };
        }
        return doc;
      }),
    );
  }

  public onTeacherSubmit(event: Event): void {
    event.preventDefault();
    if (
      !this.teacherName().trim() ||
      !this.teacherEmail().trim() ||
      !this.teacherQualification().trim() ||
      !this.teacherDept().trim()
    ) {
      this.teacherError.set(
        'Please fill in all required fields (Full Name, Employee Email, Highest Qualification, and Faculty Department).',
      );
      return;
    }

    const token = localStorage.getItem('authToken');
    if (!token) {
      this.teacherError.set('You must log in before onboarding a teacher.');
      return;
    }

    this.teacherSubmitting.set(true);
    this.teacherError.set('');

    const payload = {
      teacherName: this.teacherName().trim(),
      teacherRole: this.teacherQualification().trim(),
      teacherDept: this.teacherDept().trim(),
      teacherEmail: this.teacherEmail().trim(),
      contactNumber: this.teacherContact().trim() || null,
      professionalBio: this.teacherBio().trim() || null,
      photoUrl: this.teacherPhotoUrl() || null,
    };

    this.http
      .post<any>('/api/v1/faculty/onboard', payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .subscribe({
        next: () => {
          this.teacherSubmitting.set(false);
          this.teacherSuccess.set(true);
        },
        error: (error: HttpErrorResponse) => {
          this.teacherSubmitting.set(false);
          const apiError = error.error as { detail?: string } | undefined;
          this.teacherError.set(apiError?.detail || 'Teacher onboarding could not be completed.');
        },
      });
  }

  public resetTeacherForm(): void {
    this.teacherName.set('');
    this.teacherEmail.set('');
    this.teacherContact.set('');
    this.teacherQualification.set('');
    this.teacherDept.set('');
    this.teacherBio.set('');
    this.docDescription.set('');
    this.teacherSuccess.set(false);
    this.teacherError.set('');
    this.removePhoto();
    this.uploadedDocs.set([
      {
        id: '1',
        fileName: 'transcript_sterling.pdf',
        description: 'Official Transcript',
        isEditing: false,
      },
    ]);
  }
}
