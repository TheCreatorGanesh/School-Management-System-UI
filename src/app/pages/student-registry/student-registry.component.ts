import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

export type StudentStatus = 'Active' | 'Pending' | 'On Leave' | 'Graduated';

export interface StudentRecord {
  initials: string;
  name: string;
  studentId: string;
  gradeClass: string;
  enrollmentDate: string;
  status: StudentStatus;
  avatarClass: string;
}

type FilterTab = 'All Students' | 'Active' | 'Pending' | 'Graduated';

@Component({
  selector: 'app-student-registry',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './student-registry.component.html',
})
export class StudentRegistryComponent {
  public readonly filterTabs: FilterTab[] = ['All Students', 'Active', 'Pending', 'Graduated'];
  public readonly activeFilter = signal<FilterTab>('All Students');
  public readonly currentPage = signal(1);
  public readonly pageSize = 8;
  public readonly totalStudents = 152;

  public readonly students = signal<StudentRecord[]>([
    { initials: 'AJ', name: 'Alex Johnson', studentId: 'STU-2024-0412', gradeClass: 'Grade 11-B', enrollmentDate: 'Aug 15, 2024', status: 'Active', avatarClass: 'bg-primary-container text-on-primary-container' },
    { initials: 'SM', name: 'Sophia Martinez', studentId: 'STU-2024-0413', gradeClass: 'Grade 10-A', enrollmentDate: 'Aug 18, 2024', status: 'Pending', avatarClass: 'bg-secondary-container text-on-secondary-container' },
    { initials: 'LW', name: 'Lucas White', studentId: 'STU-2024-0414', gradeClass: 'Grade 12-C', enrollmentDate: 'Aug 12, 2024', status: 'On Leave', avatarClass: 'bg-tertiary-container text-on-tertiary-container' },
    { initials: 'EK', name: 'Emily Kim', studentId: 'STU-2024-0415', gradeClass: 'Grade 11-A', enrollmentDate: 'Sep 01, 2024', status: 'Active', avatarClass: 'bg-primary-fixed-dim text-primary' },
    { initials: 'DB', name: 'David Brown', studentId: 'STU-2024-0416', gradeClass: 'Grade 9-D', enrollmentDate: 'Sep 05, 2024', status: 'Active', avatarClass: 'bg-surface-container-highest text-on-surface' },
    { initials: 'OG', name: 'Olivia Garcia', studentId: 'STU-2024-0417', gradeClass: 'Grade 10-B', enrollmentDate: 'Aug 22, 2024', status: 'Pending', avatarClass: 'bg-secondary-fixed text-on-secondary-container' },
    { initials: 'MW', name: 'Marcus Williams', studentId: 'STU-2024-0418', gradeClass: 'Grade 12-A', enrollmentDate: 'Aug 10, 2024', status: 'Active', avatarClass: 'bg-tertiary-fixed text-on-tertiary-fixed-variant' },
    { initials: 'ST', name: 'Sarah Taylor', studentId: 'STU-2024-0419', gradeClass: 'Grade 11-C', enrollmentDate: 'Aug 25, 2024', status: 'Active', avatarClass: 'bg-primary-container/20 text-primary' },
  ]);

  public readonly filteredStudents = computed(() => {
    const filter = this.activeFilter();
    if (filter === 'All Students') {
      return this.students();
    }
    return this.students().filter((student) => student.status === filter);
  });

  public readonly totalPages = computed(() => Math.ceil(this.totalStudents / this.pageSize));

  public setFilter(tab: FilterTab): void {
    this.activeFilter.set(tab);
    this.currentPage.set(1);
  }

  public setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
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
    }
  }
}
