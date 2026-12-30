import { Component, computed, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import {
  TeacherRecord,
  TeacherRegistryResponse,
  TeacherStatus,
} from '../../models/teacher/teacher-registry.model';

@Component({
  selector: 'app-teacher-registry',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './teacher-registry.component.html',
})
export class TeacherRegistryComponent implements OnInit {
  public readonly currentPage = signal(1);
  public readonly pageSize = signal(8);
  public readonly totalTeachers = signal(0);
  public readonly totalPages = signal(1);
  public readonly isLoading = signal(false);
  public readonly error = signal('');

  public readonly activeDepartment = signal<string>('');
  public readonly activeStatus = signal<string>('');
  public readonly searchQuery = signal<string>('');

  public readonly teachers = signal<TeacherRecord[]>([]);

  public readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const start = Math.max(1, Math.min(current, Math.max(1, total - 2)));
    const end = Math.min(total, start + 2);

    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  });

  public readonly visibleRangeStart = computed(() => {
    if (this.totalTeachers() === 0) return 0;
    return (this.currentPage() - 1) * this.pageSize() + 1;
  });

  public readonly visibleRangeEnd = computed(() => {
    return Math.min(this.currentPage() * this.pageSize(), this.totalTeachers());
  });

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {}

  public ngOnInit(): void {
    this.loadTeachers();
  }

  public setDepartment(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.activeDepartment.set(select.value);
    this.currentPage.set(1);
    this.loadTeachers();
  }

  public setStatus(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.activeStatus.set(select.value);
    this.currentPage.set(1);
    this.loadTeachers();
  }

  public onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchQuery.set(input.value);
    this.currentPage.set(1);
    this.loadTeachers();
  }

  public setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
      this.loadTeachers();
    }
  }

  public statusClass(status: TeacherStatus): string {
    switch (status) {
      case 'Active':
        return 'inline-flex items-center px-2 py-1 rounded bg-[#e8f5e9] text-[#1b5e20] font-label-sm text-label-sm';
      case 'Onboarding':
        return 'inline-flex items-center px-2 py-1 rounded bg-[#fff8e1] text-[#f57f17] font-label-sm text-label-sm';
      case 'On Leave':
        return 'inline-flex items-center px-2 py-1 rounded bg-slate-100 text-slate-700 font-label-sm text-label-sm';
      default:
        return 'inline-flex items-center px-2 py-1 rounded bg-slate-100 text-slate-700 font-label-sm text-label-sm';
    }
  }

  private loadTeachers(): void {
    const token = localStorage.getItem('authToken');
    if (!token) {
      this.error.set('Please log in to view the registry.');
      return;
    }

    this.isLoading.set(true);
    this.error.set('');

    const status = this.activeStatus();
    const department = this.activeDepartment();
    const search = this.searchQuery();

    const params = {
      page: this.currentPage().toString(),
      limit: this.pageSize().toString(),
      ...(status ? { status } : {}),
      ...(department ? { department } : {}),
      ...(search ? { search } : {}),
    };

    this.http
      .get<TeacherRegistryResponse>('/api/v1/faculty', {
        headers: { Authorization: `Bearer ${token}` },
        params,
      })
      .subscribe({
        next: (response) => {
          this.teachers.set(
            response.teachers.map((teacher) => ({
              ...teacher,
              initials: this.initials(teacher.name),
              avatarClass: this.avatarClass(teacher.status),
            })),
          );
          this.totalTeachers.set(response.totalTeachers);
          this.pageSize.set(response.pageSize || this.pageSize());
          this.totalPages.set(
            response.totalPages || Math.max(1, Math.ceil(response.totalTeachers / this.pageSize())),
          );
          this.currentPage.set(response.page);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.error.set(error.error?.detail || 'Unable to load teachers right now.');
        },
      });
  }

  private initials(name: string): string {
    const cleanName = name
      .replace(/^(dr\.|dr|professor|prof\.|mr\.|mr|mrs\.|mrs|ms\.)\s+/i, '')
      .trim();

    return cleanName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('');
  }

  private avatarClass(status: TeacherStatus): string {
    switch (status) {
      case 'Active':
        return 'bg-brand-blue text-primary font-bold';
      case 'Onboarding':
        return 'bg-secondary-container text-on-secondary-container font-bold';
      case 'On Leave':
        return 'bg-slate-100 text-slate-700';
      default:
        return 'bg-surface-container-highest text-on-surface';
    }
  }
}
