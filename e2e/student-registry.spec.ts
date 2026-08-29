import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth } from './fixtures/auth';
import { mockStudentAPIs, STUDENT_LIST } from './fixtures/test-data';

test.describe('Student Registry', () => {
  test.beforeEach(async ({ page }) => {
    await mockStudentAPIs(page);
    await page.goto('/login');
    await clearAuth(page);
    await seedAuth(page);
  });

  test('student registry loads and displays student list', async ({ page }) => {
    await page.goto('/student-registry');
    await expect(page.locator('tbody')).toBeVisible();

    // Wait for student data to load
    for (const student of STUDENT_LIST.students) {
      await expect(page.getByText(student.name)).toBeVisible();
    }
  });

  test('student registry shows student IDs', async ({ page }) => {
    await page.goto('/student-registry');
    await expect(page.locator('tbody')).toBeVisible();

    for (const student of STUDENT_LIST.students) {
      await expect(page.locator('tbody')).toContainText(student.studentId);
    }
  });

  test('student registry displays status badges', async ({ page }) => {
    await page.goto('/student-registry');

    // Check that status badges render for at least one student
    await expect(page.getByText('Active').first()).toBeVisible();
  });

  test('student registry filter tabs are visible', async ({ page }) => {
    await page.goto('/student-registry');

    await expect(page.getByText('All Students')).toBeVisible();
    await expect(page.getByText('Active', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Pending', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Graduated', { exact: true }).first()).toBeVisible();
  });

  test('clicking a filter tab reloads data', async ({ page }) => {
    let requestedStatus: string | undefined;

    // Override the student route to capture the filter parameter
    await page.route(/\/api\/v1\/students/, async (route) => {
      const url = new URL(route.request().url());
      requestedStatus = url.searchParams.get('status') ?? undefined;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...STUDENT_LIST,
          students: STUDENT_LIST.students.filter(
            (s) => !requestedStatus || s.status === requestedStatus,
          ),
        }),
      });
    });

    await page.goto('/student-registry');
    await expect(page.locator('tbody')).toBeVisible();

    // Click the "Pending" filter button
    await page.getByRole('button', { name: 'Pending', exact: true }).click();

    // Wait for new data and verify only Pending students show
    await expect(page.getByText('Carol Martinez')).toBeVisible();
  });

  test('student registry displays pagination info', async ({ page }) => {
    await page.goto('/student-registry');
    await expect(page.locator('tbody')).toBeVisible();

    await expect(page.getByText(/showing \d+ to \d+ of \d+ students/i)).toBeVisible();
  });

  test('clicking a student row navigates to student details', async ({ page }) => {
    await page.goto('/student-registry');
    await expect(page.locator('tbody')).toContainText(STUDENT_LIST.students[0].name);

    // Click "View Profile" for the first student
    await page
      .getByRole('link', { name: /view profile/i })
      .first()
      .click();

    await page.waitForURL('**/student-registry/STU-001', { timeout: 5000 });
  });
});
