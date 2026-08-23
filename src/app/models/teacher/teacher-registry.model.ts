export type TeacherStatus = 'Active' | 'Onboarding' | 'On Leave';

export interface TeacherRecord {
  employeeId: string;
  name: string;
  email: string;
  contact: string;
  qualification: string;
  department: string;
  status: TeacherStatus;
  photoUrl: string | null;
  username: string;
  initials: string;
  avatarClass: string;
}

export interface TeacherRegistryResponse {
  teachers: TeacherRecord[];
  totalTeachers: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
