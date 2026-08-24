import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import {
  ApiErrorResponse,
  StudentRegistrationRequest,
  StudentRegistrationResponse,
} from '../../models/admissions/student-registration.model';

@Component({
  selector: 'app-registration',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './registration.component.html',
})
export class RegistrationComponent {
  public readonly studentName = signal('');
  public readonly studentDob = signal('');
  public readonly studentGender = signal('');
  public readonly studentGrade = signal('');
  public readonly parentName = signal('');
  public readonly parentRelation = signal('');
  public readonly parentPhone = signal('');
  public readonly parentEmail = signal('');
  public readonly prevSchool = signal('');
  public readonly prevGpa = signal('');
  public readonly prevYear = signal('');
  public readonly studentSubmitting = signal(false);
  public readonly studentSuccess = signal(false);
  public readonly studentError = signal('');

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}

  public onStudentSubmit(event: Event): void {
    event.preventDefault();
    if (!this.studentName() || !this.parentName() || !this.parentEmail()) {
      this.studentError.set(
        'Please fill in the required fields (Legal Name, Guardian Name, and Guardian Email).',
      );
      return;
    }

    const token = localStorage.getItem('authToken');
    if (!token) {
      this.studentError.set('You must log in before submitting a registration.');
      return;
    }

    this.studentSubmitting.set(true);
    this.studentError.set('');

    const payload: StudentRegistrationRequest = {
      studentName: this.studentName(),
      studentDob: this.studentDob() || new Date().toISOString(),
      studentGender: this.studentGender() || 'Unknown',
      studentGrade: this.studentGrade() || 'Unknown',
      parentName: this.parentName(),
      parentRelation: this.parentRelation() || 'Guardian',
      parentPhone: this.parentPhone() || '',
      parentEmail: this.parentEmail(),
      prevSchool: this.prevSchool() || null,
      prevGpa: this.prevGpa() ? Number(this.prevGpa()) : null,
      prevYear: this.prevYear() || null,
    };

    this.http
      .post<StudentRegistrationResponse>('/api/admissions/register', payload, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .subscribe({
        next: () => {
          this.studentSubmitting.set(false);
          this.studentSuccess.set(true);
        },
        error: (error: HttpErrorResponse) => {
          this.studentSubmitting.set(false);
          const apiError = error.error as ApiErrorResponse | undefined;
          this.studentError.set(apiError?.detail || 'Registration could not be completed.');
        },
      });
  }

  public logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    this.router.navigate(['/login']);
  }

  public resetStudentForm(): void {
    this.studentName.set('');
    this.studentDob.set('');
    this.studentGender.set('');
    this.studentGrade.set('');
    this.parentName.set('');
    this.parentRelation.set('');
    this.parentPhone.set('');
    this.parentEmail.set('');
    this.prevSchool.set('');
    this.prevGpa.set('');
    this.prevYear.set('');
    this.studentSuccess.set(false);
    this.studentError.set('');
  }
}
