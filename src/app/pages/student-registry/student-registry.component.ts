import { Component, computed, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import {
  FilterTab,
  StudentRecord,
  StudentRegistryResponse,
  StudentStatus,
} from '../../models/student/student-registry.model';

@Component({
  selector: 'app-student-registry',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './student-registry.component.html',
})
export class StudentRegistryComponent implements OnInit {
  public readonly filterTabs: FilterTab[] = ['All Students', 'Active', 'Pending', 'Graduated'];
  public readonly activeFilter = signal<FilterTab>('All Students');
  public readonly currentPage = signal(1);
  public readonly pageSize = signal(8);
  public readonly totalStudents = signal(0);
  public readonly totalPages = signal(1);
  public readonly isLoading = signal(false);
  public readonly error = signal('');

  public readonly students = signal<StudentRecord[]>([]);

  public readonly filteredStudents = computed(() => this.students());

  public readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const start = Math.max(1, Math.min(current, Math.max(1, total - 2)));
    const end = Math.min(total, start + 2);

    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  });

  public readonly visibleRangeStart = computed(() => {
    return (this.currentPage() - 1) * this.pageSize() + 1;
  });

  public readonly visibleRangeEnd = computed(() => {
    return Math.min(this.currentPage() * this.pageSize(), this.totalStudents());
  });

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}

  public ngOnInit(): void {
    this.loadStudents();
  }

  public logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    this.router.navigate(['/login']);
  }

  public setFilter(tab: FilterTab): void {
    this.activeFilter.set(tab);
    this.currentPage.set(1);
    this.loadStudents(1, tab);
  }

  public setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      this.loadStudents(page, this.activeFilter());
    }
  }

  public statusClass(status: StudentStatus): string {
    switch (status) {
      case 'Active':
        return 'bg-green-100 text-green-700';
      case 'Pending':
        return 'bg-orange-100 text-orange-700';
      case 'On Leave':
        return 'bg-blue-100 text-blue-700';
      case 'Graduated':
        return 'bg-slate-100 text-slate-700';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  }

  private loadStudents(
    page: number = this.currentPage(),
    filter: FilterTab = this.activeFilter(),
  ): void {
    const token = localStorage.getItem('authToken');
    if (!token) {
      this.error.set('Please log in to view the registry.');
      return;
    }

    this.isLoading.set(true);
    this.error.set('');

    const status = filter === 'All Students' ? undefined : filter;
    const params = {
      page: page.toString(),
      limit: this.pageSize().toString(),
      ...(status ? { status } : {}),
    };

    this.http
      .get<StudentRegistryResponse>('/api/v1/students', {
        headers: { Authorization: `Bearer ${token}` },
        params,
      })
      .subscribe({
        next: (response) => {
          this.students.set(
            response.students.map((student) => ({
              initials: this.initials(student.name),
              name: student.name,
              studentId: student.studentId,
              gradeClass: student.gradeClass,
              enrollmentDate: student.enrollmentDate,
              status: student.status,
              avatarClass: this.avatarClass(student.status),
            })),
          );
          this.totalStudents.set(response.totalStudents);
          this.pageSize.set(response.pageSize || this.pageSize());
          this.totalPages.set(
            response.totalPages || Math.max(1, Math.ceil(response.totalStudents / this.pageSize())),
          );
          this.currentPage.set(response.page);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.error.set(error.error?.detail || 'Unable to load students right now.');
        },
      });
  }

  private initials(name: string): string {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  private avatarClass(status: StudentStatus): string {
    switch (status) {
      case 'Active':
        return 'bg-primary-container text-on-primary-container';
      case 'Pending':
        return 'bg-secondary-container text-on-secondary-container';
      case 'On Leave':
        return 'bg-tertiary-container text-on-tertiary-container';
      case 'Graduated':
        return 'bg-slate-100 text-slate-700';
      default:
        return 'bg-surface-container-highest text-on-surface';
    }
  }
}
