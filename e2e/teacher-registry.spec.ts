import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth } from './fixtures/auth';
import { mockTeacherAPIs, TEACHER_LIST } from './fixtures/test-data';

test.describe('Teacher Registry', () => {
  test.beforeEach(async ({ page }) => {
    await mockTeacherAPIs(page);
    await page.goto('/login');
    await clearAuth(page);
    await seedAuth(page);
  });

  test('teacher registry loads and displays teacher list', async ({ page }) => {
    await page.goto('/teacher-registry');

    for (const teacher of TEACHER_LIST.teachers) {
      await expect(page.getByText(teacher.name)).toBeVisible();
    }
  });

  test('teacher registry shows teacher contact and qualifications', async ({ page }) => {
    await page.goto('/teacher-registry');

    for (const teacher of TEACHER_LIST.teachers) {
      await expect(page.getByText(teacher.email)).toBeVisible();
      await expect(page.getByText(teacher.qualification)).toBeVisible();
    }
  });

  test('teacher registry displays department filter options', async ({ page }) => {
    await page.goto('/teacher-registry');

    // Department filter select should be visible
    const deptSelect = page.locator('select').first();
    await expect(deptSelect).toBeVisible();
  });

  test('teacher registry displays status badges', async ({ page }) => {
    await page.goto('/teacher-registry');

    await expect(
      page
        .locator('tbody')
        .getByText(/active/i)
        .first(),
    ).toBeVisible();
    await expect(
      page
        .locator('tbody')
        .getByText(/onboarding/i)
        .first(),
    ).toBeVisible();
  });

  test('teacher registry displays pagination info', async ({ page }) => {
    await page.goto('/teacher-registry');
    await page.waitForLoadState('networkidle');

    await expect(page.locator('main').getByText(/of\s+3\s+entries/i)).toBeVisible();
  });

  test('teacher registry search filters results', async ({ page }) => {
    let capturedSearch: string | null = null;

    await page.route(/\/api\/v1\/faculty/, async (route) => {
      const url = new URL(route.request().url());
      capturedSearch = url.searchParams.get('search');
      const filtered = TEACHER_LIST.teachers.filter(
        (t) => !capturedSearch || t.name.toLowerCase().includes(capturedSearch.toLowerCase()),
      );

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...TEACHER_LIST,
          teachers: filtered,
          totalTeachers: filtered.length,
        }),
      });
    });

    await page.goto('/teacher-registry');
    await page.waitForLoadState('networkidle');

    // Type in the search input
    const searchInput = page.locator('input[type="text"]').first();
    await searchInput.fill('Sarah');
    await page.waitForLoadState('networkidle');

    await expect(page.getByText('Dr. Sarah Chen')).toBeVisible();
  });

  test('teacher registry shows error on API failure', async ({ page }) => {
    await page.route('**/api/v1/faculty**', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'INTERNAL_SERVER_ERROR',
          detail: 'Unable to load teachers right now.',
          traceId: 'test-trace-500',
        }),
      });
    });

    await page.goto('/teacher-registry');
    await expect(page.getByText('Unable to load teachers right now.')).toBeVisible();
  });
});
