import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth, hasAuthTokens } from './fixtures/auth';

test.describe('Error States & Edge Cases', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await clearAuth(page);
    await seedAuth(page);
  });

  // ──────────────────────────────────────────────
  // 401 Interceptor behavior
  // ──────────────────────────────────────────────

  test('401 API response clears tokens and redirects to /login', async ({ page }) => {
    // Mock student API to return 401
    await page.route('**/api/v1/students**', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'UNAUTHORIZED',
          detail: 'Token expired',
          traceId: 'test-401',
        }),
      });
    });

    await page.goto('/student-registry');

    // The AuthInterceptor should clear tokens and redirect to /login
    await page.waitForURL('**/login**', { timeout: 5000 });

    // Tokens should be cleared
    const tokensExist = await hasAuthTokens(page);
    expect(tokensExist).toBe(false);
  });

  // ──────────────────────────────────────────────
  // Non-401 error (should NOT log out)
  // ──────────────────────────────────────────────

  test('500 API error shows error message but does NOT log out', async ({ page }) => {
    await page.route('**/api/v1/students**', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'INTERNAL_SERVER_ERROR',
          detail: 'Unable to load students right now.',
          traceId: 'test-500',
        }),
      });
    });

    await page.goto('/student-registry');

    // Should show error message
    await expect(page.getByText('Unable to load students right now.')).toBeVisible();

    // Should NOT redirect to login
    await expect(page).not.toHaveURL(/login/);

    // Tokens should still exist
    const tokensExist = await hasAuthTokens(page);
    expect(tokensExist).toBe(true);
  });

  // ──────────────────────────────────────────────
  // Empty states
  // ──────────────────────────────────────────────

  test('empty student registry renders correctly', async ({ page }) => {
    await page.route('**/api/v1/students', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          students: [],
          totalStudents: 0,
          page: 1,
          pageSize: 8,
          totalPages: 0,
        }),
      });
    });

    await page.goto('/student-registry');
    await page.waitForLoadState('networkidle');

    // Should not show student rows
    await expect(page.locator('text=STU-001')).not.toBeVisible();
  });

  test('empty teacher registry renders correctly', async ({ page }) => {
    await page.route('**/api/v1/faculty**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          teachers: [],
          totalTeachers: 0,
          page: 1,
          pageSize: 8,
          totalPages: 0,
        }),
      });
    });

    await page.goto('/teacher-registry');
    await page.waitForLoadState('networkidle');

    // Should not show teacher rows
    await expect(page.locator('text=EMP-001')).not.toBeVisible();
  });

  // ──────────────────────────────────────────────
  // Form validation errors
  // ──────────────────────────────────────────────

  test('login form shows validation error for empty fields', async ({ page }) => {
    await clearAuth(page);
    await page.goto('/login');

    await page.getByRole('button', { name: /login/i }).click();
    await expect(page.getByText('Please enter both your staff ID and password.')).toBeVisible();
  });

  // ──────────────────────────────────────────────
  // Wildcard route
  // ──────────────────────────────────────────────

  test('wildcard route redirects authenticated user to landing', async ({ page }) => {
    await page.goto('/totally-nonexistent-path');
    // Should redirect to / (landing, since authenticated)
    await expect(page).not.toHaveURL(/login/);
    await expect(page).not.toHaveURL(/nonexistent/);
  });
});
