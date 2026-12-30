import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth, DEFAULT_USER } from './fixtures/auth';
import { mockStudentAPIs, STUDENT_LIST } from './fixtures/test-data';

/**
 * Smoke tests — minimal, fast, high-confidence subset of the full E2E suite.
 * Tag: @smoke
 *
 * These tests validate the critical happy paths. Run on every PR.
 * Use `npx playwright test --grep @smoke` to run only these.
 */

test.describe('Smoke Tests @smoke', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await clearAuth(page);
    if (!page.url().includes('/login')) {
      await page.goto('/login');
    }
  });

  test('login page renders @smoke', async ({ page }) => {
    await expect(page.locator('h2')).toContainText('Staff Login');
    await expect(page.locator('#staff-id')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
  });

  test('unauthenticated user cannot access protected routes @smoke', async ({ page }) => {
    await page.goto('/');
    await page.waitForURL('**/login**');
  });

  test('authenticated user can access landing page @smoke', async ({ page }) => {
    await seedAuth(page);
    await page.goto('/');
    await expect(page).not.toHaveURL(/login/);
    await expect(page.locator('app-sidebar')).toBeAttached();
  });

  test('login with valid credentials works @smoke', async ({ page }) => {
    await page.route('**/api/v1/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          token: `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(
            JSON.stringify({ exp: 2524608000, sub: 'test_staff_01' }),
          )}.smoke-signature`,
          user: DEFAULT_USER,
        }),
      });
    });

    await page.locator('#staff-id').fill('test_staff_01');
    await page.locator('#password').fill('password123');
    await page.getByRole('button', { name: /login/i }).click();

    await expect(page.getByText('Success')).toBeVisible();
  });

  test('logout clears session @smoke', async ({ page }) => {
    await seedAuth(page);
    await page.goto('/logout');
    await page.waitForURL('**/login', { timeout: 5000 });

    const tokensExist = await page.evaluate(() => {
      return !!(localStorage.getItem('sms_token') || localStorage.getItem('authToken'));
    });
    expect(tokensExist).toBe(false);
  });

  test('returnUrl is preserved on redirect @smoke', async ({ page }) => {
    await page.goto('/student-registry');
    await page.waitForURL('**/login**');

    const url = new URL(page.url());
    expect(url.searchParams.get('returnUrl')).toBe('/student-registry');
  });

  test('student registry accessible when authenticated @smoke', async ({ page }) => {
    await mockStudentAPIs(page);
    await seedAuth(page);
    await page.goto('/student-registry');
    await expect(page).not.toHaveURL(/login/);
    await expect(page.getByRole('heading', { name: 'Student Registry' })).toBeVisible();
  });

  // ──────────────────────────────────────────────
  // Mobile viewport smoke (375px width)
  // ──────────────────────────────────────────────

  test('login page renders on mobile viewport @smoke', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/login');

    await expect(page.locator('h2')).toContainText('Staff Login');
    await expect(page.locator('#staff-id')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
  });

  test('landing page renders on mobile viewport @smoke', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await seedAuth(page);
    await page.goto('/');

    await expect(page).not.toHaveURL(/login/);
  });
});
