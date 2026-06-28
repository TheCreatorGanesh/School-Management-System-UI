import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-registration',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './registration.component.html',
})
export class RegistrationComponent {
  // Student Registration Signals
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

  public onStudentSubmit(event: Event): void {
    event.preventDefault();
    if (!this.studentName() || !this.parentName() || !this.parentEmail()) {
      alert('Please fill in the required fields (Legal Name, Guardian Name, and Guardian Email).');
      return;
    }

    this.studentSubmitting.set(true);
    setTimeout(() => {
      this.studentSubmitting.set(false);
      this.studentSuccess.set(true);
    }, 1200);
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
  }
}
