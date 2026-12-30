import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  StudentDetails,
  StudentDetailsStatus,
  SubjectPerformance,
} from '../../models/student/student-details.model';

@Component({
  selector: 'app-student-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './student-details.component.html',
})
export class StudentDetailsComponent implements OnInit {
  public readonly studentId = signal<string | null>(null);
  public readonly student = signal<StudentDetails | null>(null);
  public readonly isLoading = signal(false);
  public readonly error = signal('');

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private router: Router,
  ) {}

  public ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('studentId');
    if (id) {
      this.studentId.set(id);
      this.loadStudentDetails(id);
    } else {
      this.error.set('No Student ID provided.');
    }
  }

  public logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    this.router.navigate(['/login']);
  }

  private loadStudentDetails(id: string): void {
    const token = localStorage.getItem('authToken');
    if (!token) {
      this.error.set('Please log in to view the student details.');
      return;
    }

    this.isLoading.set(true);
    this.error.set('');

    this.http
      .get<StudentDetails>(`/api/v1/students/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .subscribe({
        next: (response) => {
          this.student.set(response);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.error.set(error.error?.detail || 'Unable to load student details right now.');
        },
      });
  }

  public getStatusClass(status: StudentDetailsStatus): string {
    switch (status) {
      case 'ENROLLED':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
        return 'bg-orange-100 text-orange-800';
      case 'ON_LEAVE':
        return 'bg-blue-100 text-blue-800';
      case 'GRADUATED':
        return 'bg-slate-100 text-slate-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  }

  public getStatusText(status: StudentDetailsStatus): string {
    switch (status) {
      case 'ENROLLED':
        return 'Enrolled';
      case 'PENDING':
        return 'Pending';
      case 'ON_LEAVE':
        return 'On Leave';
      case 'GRADUATED':
        return 'Graduated';
      default:
        return status;
    }
  }

  public getLetterGrade(percentage: number): string {
    if (percentage >= 95) return 'A+';
    if (percentage >= 90) return 'A';
    if (percentage >= 85) return 'B+';
    if (percentage >= 80) return 'B';
    if (percentage >= 75) return 'C+';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
  }

  public calculateGPA(subjectPerformance: SubjectPerformance[]): string {
    if (!subjectPerformance || subjectPerformance.length === 0) return '0.00';

    const gpaValues: number[] = subjectPerformance.map((subject) => {
      const p = subject.percentage;
      if (p >= 95) return 4.0;
      if (p >= 90) return 3.7;
      if (p >= 85) return 3.3;
      if (p >= 80) return 3.0;
      if (p >= 75) return 2.7;
      if (p >= 70) return 2.3;
      if (p >= 65) return 2.0;
      if (p >= 60) return 1.0;
      return 0.0;
    });

    const sum = gpaValues.reduce((acc, val) => acc + val, 0);
    const avg = sum / gpaValues.length;
    return avg.toFixed(2);
  }

  public getInitials(name: string): string {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }
}
