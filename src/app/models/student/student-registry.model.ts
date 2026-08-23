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

export interface StudentRegistryResponse {
  students: Array<{
    name: string;
    studentId: string;
    gradeClass: string;
    enrollmentDate: string;
    status: StudentStatus;
  }>;
  totalStudents: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export type FilterTab = 'All Students' | 'Active' | 'Pending' | 'Graduated';
