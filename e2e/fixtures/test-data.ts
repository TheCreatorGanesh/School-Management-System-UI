/**
 * Shared test data fixtures for API response mocking.
 */

import type { Page } from '@playwright/test';

// ── Student fixtures ──────────────────────────────────

export const STUDENT_LIST = {
  students: [
    {
      name: 'Alice Johnson',
      studentId: 'STU-001',
      gradeClass: 'Grade 10-A',
      enrollmentDate: '2024-08-15',
      status: 'Active' as const,
    },
    {
      name: 'Bob Williams',
      studentId: 'STU-002',
      gradeClass: 'Grade 11-B',
      enrollmentDate: '2023-09-01',
      status: 'Active' as const,
    },
    {
      name: 'Carol Martinez',
      studentId: 'STU-003',
      gradeClass: 'Grade 9-C',
      enrollmentDate: '2025-01-10',
      status: 'Pending' as const,
    },
    {
      name: 'David Lee',
      studentId: 'STU-004',
      gradeClass: 'Grade 12-A',
      enrollmentDate: '2021-08-20',
      status: 'Graduated' as const,
    },
  ],
  totalStudents: 4,
  page: 1,
  pageSize: 8,
  totalPages: 1,
};

export const STUDENT_DETAIL = {
  name: 'Alice Johnson',
  studentId: 'STU-001',
  status: 'ENROLLED' as const,
  joinDate: '2024-08-15',
  personalInformation: {
    dateOfBirth: '2009-05-20',
    gender: 'Female' as const,
    address: '123 Main St, Springfield',
    medicalNotes: 'None',
  },
  academicStanding: {
    currentGrade: 'Grade 10-A',
    academicYear: '2025-2026',
    subjectPerformance: [
      { subject: 'Mathematics', percentage: 92 },
      { subject: 'English', percentage: 88 },
      { subject: 'Science', percentage: 95 },
    ],
  },
  parentalContact: {
    guardianName: 'Robert Johnson',
    relationship: 'Father',
    phoneNumber: '+1-555-0123',
    email: 'r.johnson@email.com',
  },
  enrollmentHistory: [
    { grade: 'Grade 9', dateRange: '2023-2024', status: 'Completed', notes: 'Honor roll' },
    { grade: 'Grade 10', dateRange: '2024-2025', status: 'In Progress' },
  ],
};

// ── Teacher fixtures ──────────────────────────────────

export const TEACHER_LIST = {
  teachers: [
    {
      employeeId: 'EMP-001',
      name: 'Dr. Sarah Chen',
      email: 's.chen@school.edu',
      contact: '+1-555-1001',
      qualification: 'Ph.D. Mathematics',
      department: 'Mathematics',
      status: 'Active' as const,
      photoUrl: null,
      username: 'schen',
      initials: 'SC',
      avatarClass: 'bg-brand-blue text-primary font-bold',
    },
    {
      employeeId: 'EMP-002',
      name: 'Mr. James Wilson',
      email: 'j.wilson@school.edu',
      contact: '+1-555-1002',
      qualification: 'M.Ed. English Literature',
      department: 'English',
      status: 'Active' as const,
      photoUrl: null,
      username: 'jwilson',
      initials: 'JW',
      avatarClass: 'bg-brand-blue text-primary font-bold',
    },
    {
      employeeId: 'EMP-003',
      name: 'Ms. Priya Patel',
      email: 'p.patel@school.edu',
      contact: '+1-555-1003',
      qualification: 'M.Sc. Physics',
      department: 'Science',
      status: 'Onboarding' as const,
      photoUrl: null,
      username: 'ppatel',
      initials: 'PP',
      avatarClass: 'bg-secondary-container text-on-secondary-container font-bold',
    },
  ],
  totalTeachers: 3,
  page: 1,
  pageSize: 8,
  totalPages: 1,
};

// ── Profile fixtures ──────────────────────────────────

export const USER_PROFILE = {
  employeeId: 'EMP-TEST-01',
  username: 'test_staff_01',
  name: 'Test User',
  email: 'test@school.edu',
  role: 'Teacher',
  phone: '+1-555-0001',
  dept: 'Mathematics',
  lastPasswordReset: '2025-06-01T10:00:00Z',
  twoFactorEnabled: false,
  lastLogin: '2026-08-28T14:30:00Z',
  lastLoginIp: '192.168.1.100',
  mustResetPassword: false,
};

// ── Mock helpers ──────────────────────────────────────

/**
 * Sets up API mocks for student registry and details endpoints.
 */
export async function mockStudentAPIs(page: Page): Promise<void> {
  await page.route(/\/api\/v1\/students/, async (route) => {
    if (route.request().method() !== 'GET') {
      await route.continue();
      return;
    }
    const url = route.request().url();
    if (url.includes('/api/v1/students/')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(STUDENT_DETAIL),
      });
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(STUDENT_LIST),
      });
    }
  });
}

/**
 * Sets up API mocks for teacher registry endpoint.
 */
export async function mockTeacherAPIs(page: Page): Promise<void> {
  await page.route(/\/api\/v1\/faculty/, async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(TEACHER_LIST),
      });
    } else {
      await route.continue();
    }
  });
}

/**
 * Sets up API mock for profile endpoint.
 */
export async function mockProfileAPIs(page: Page): Promise<void> {
  await page.route(/\/api\/v1\/profile/, async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(USER_PROFILE),
      });
    } else if (route.request().method() === 'PUT') {
      const body = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ...USER_PROFILE, ...body }),
      });
    } else {
      await route.continue();
    }
  });
}
