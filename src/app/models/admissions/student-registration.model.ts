export interface StudentRegistrationRequest {
  studentName: string;
  studentDob: string;
  studentGender: string;
  studentGrade: string;
  parentName: string;
  parentRelation: string;
  parentPhone: string;
  parentEmail: string;
  prevSchool?: string | null;
  prevGpa?: number | string | null;
  prevYear?: string | null;
}

export interface StudentRegistrationResponse {
  registrationId: string;
  status: string;
  registrationDate?: string;
  studentId?: string | null;
}

export interface ApiErrorResponse {
  error: string;
  detail: string;
  traceId: string;
}
