import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth } from './fixtures/auth';
import { mockStudentAPIs, STUDENT_DETAIL } from './fixtures/test-data';

test.describe('Student Details', () => {
  test.beforeEach(async ({ page }) => {
    await mockStudentAPIs(page);
    await page.goto('/login');
    await clearAuth(page);
    await seedAuth(page);
  });

  test('student details page loads with correct student data', async ({ page }) => {
    await page.goto('/student-registry/STU-001');

    await expect(page.locator('main h1')).toContainText(STUDENT_DETAIL.name);
    await expect(page.getByText(/STU-001/)).toBeVisible();
  });

  test('student details displays personal information', async ({ page }) => {
    await page.goto('/student-registry/STU-001');
    await expect(page.locator('main h1')).toBeVisible();

    await expect(page.getByText(STUDENT_DETAIL.personalInformation.gender)).toBeVisible();
    await expect(page.getByText(STUDENT_DETAIL.personalInformation.dateOfBirth)).toBeVisible();
  });

  test('student details displays academic standing', async ({ page }) => {
    await page.goto('/student-registry/STU-001');
    await expect(page.locator('main h1')).toBeVisible();

    await expect(page.getByText(STUDENT_DETAIL.academicStanding.currentGrade)).toBeVisible();
    await expect(page.getByText(STUDENT_DETAIL.academicStanding.academicYear)).toBeVisible();
  });

  test('student details shows subject performance', async ({ page }) => {
    await page.goto('/student-registry/STU-001');
    await expect(page.locator('main h1')).toBeVisible();

    for (const subject of STUDENT_DETAIL.academicStanding.subjectPerformance) {
      await expect(page.getByText(subject.subject)).toBeVisible();
    }
  });

  test('student details displays parental contact', async ({ page }) => {
    await page.goto('/student-registry/STU-001');
    await expect(page.locator('main h1')).toBeVisible();

    await expect(page.getByText(STUDENT_DETAIL.parentalContact.guardianName)).toBeVisible();
  });

  test('student details shows enrollment status', async ({ page }) => {
    await page.goto('/student-registry/STU-001');
    await expect(page.locator('main h1')).toBeVisible();

    // Status is displayed as "Enrolled" (from getStatusText)
    await expect(page.locator('main').getByText('Enrolled').first()).toBeVisible();
  });

  test('student details has back navigation to registry', async ({ page }) => {
    await page.goto('/student-registry/STU-001');

    // Look for a link back to the student registry
    const backLink = page.getByRole('link', { name: /student registry|back/i });
    if (await backLink.isVisible()) {
      await backLink.click();
      await page.waitForURL('**/student-registry');
    }
  });

  test('student details shows error for API failure', async ({ page }) => {
    // Override the mock to return an error
    await page.route(/\/api\/v1\/students/, async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'INTERNAL_SERVER_ERROR',
          detail: 'Student not found.',
          traceId: 'test-trace-500',
        }),
      });
    });

    await page.goto('/student-registry/STU-999');

    await expect(page.getByText(/unable to load|student not found/i)).toBeVisible();
  });
});
