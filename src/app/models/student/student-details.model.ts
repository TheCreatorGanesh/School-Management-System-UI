export type StudentDetailsStatus = 'ENROLLED' | 'PENDING' | 'GRADUATED' | 'ON_LEAVE';

export interface SubjectPerformance {
  subject: string;
  percentage: number;
}

export interface AcademicStanding {
  currentGrade: string;
  academicYear: string;
  subjectPerformance: SubjectPerformance[];
}

export interface ParentalContact {
  guardianName: string;
  relationship: string;
  phoneNumber: string;
  email: string;
  profileImage?: string;
}

export interface EnrollmentHistoryEntry {
  grade: string;
  dateRange: string;
  status: string;
  notes?: string;
}

export interface PersonalInformation {
  dateOfBirth: string;
  gender: 'Male' | 'Female' | 'Other';
  address: string;
  medicalNotes?: string;
}

export interface StudentDetails {
  name: string;
  studentId: string;
  profileImage?: string;
  status: StudentDetailsStatus;
  joinDate: string;
  personalInformation: PersonalInformation;
  academicStanding: AcademicStanding;
  parentalContact: ParentalContact;
  enrollmentHistory: EnrollmentHistoryEntry[];
}
