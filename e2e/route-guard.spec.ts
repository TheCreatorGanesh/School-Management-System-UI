import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth, DEFAULT_USER, MUST_RESET_USER } from './fixtures/auth';

test.describe('Route Guard Protection', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await clearAuth(page);
  });

  // ──────────────────────────────────────────────
  // Unauthenticated access
  // ──────────────────────────────────────────────

  test('unauthenticated user is redirected to /login from / @smoke', async ({ page }) => {
    await page.goto('/');
    await page.waitForURL('**/login**');
    await expect(page.locator('h2')).toContainText('Staff Login');
  });

  test('unauthenticated user is redirected to /login from /student-registry', async ({ page }) => {
    await page.goto('/student-registry');
    await page.waitForURL('**/login**');
  });

  test('unauthenticated user is redirected to /login from /teacher-registry', async ({ page }) => {
    await page.goto('/teacher-registry');
    await page.waitForURL('**/login**');
  });

  test('unauthenticated user is redirected to /login from /profile', async ({ page }) => {
    await page.goto('/profile');
    await page.waitForURL('**/login**');
  });

  test('unauthenticated user is redirected to /login from /registration', async ({ page }) => {
    await page.goto('/registration');
    await page.waitForURL('**/login**');
  });

  test('unauthenticated user is redirected to /login from /onboarding', async ({ page }) => {
    await page.goto('/onboarding');
    await page.waitForURL('**/login**');
  });

  // ──────────────────────────────────────────────
  // returnUrl preservation
  // ──────────────────────────────────────────────

  test('returnUrl is preserved when redirected to /login @smoke', async ({ page }) => {
    await page.goto('/student-registry');
    await page.waitForURL('**/login**');

    const url = new URL(page.url());
    expect(url.searchParams.get('returnUrl')).toBe('/student-registry');
  });

  test('returnUrl preserves nested paths', async ({ page }) => {
    await page.goto('/student-registry/stu-123');
    await page.waitForURL('**/login**');

    const url = new URL(page.url());
    expect(url.searchParams.get('returnUrl')).toBe('/student-registry/stu-123');
  });

  // ──────────────────────────────────────────────
  // Authenticated access
  // ──────────────────────────────────────────────

  test('authenticated user can access / (landing) @smoke', async ({ page }) => {
    await seedAuth(page);
    await page.goto('/');
    // Should NOT be redirected to login
    await expect(page).not.toHaveURL(/login/);
  });

  test('authenticated user can access /student-registry', async ({ page }) => {
    await seedAuth(page);
    await page.goto('/student-registry');
    await expect(page).not.toHaveURL(/login/);
  });

  test('authenticated user can access /profile', async ({ page }) => {
    await seedAuth(page);
    await page.goto('/profile');
    await expect(page).not.toHaveURL(/login/);
  });

  // ──────────────────────────────────────────────
  // Authenticated user trying to access /login
  // ──────────────────────────────────────────────

  test('authenticated user is redirected away from /login to / @smoke', async ({ page }) => {
    await seedAuth(page);
    await page.goto('/login');
    await expect(page).not.toHaveURL(/login/);
  });

  test('authenticated user navigating to /login with returnUrl is redirected to returnUrl', async ({
    page,
  }) => {
    await seedAuth(page);
    await page.goto('/login?returnUrl=/student-registry');
    await page.waitForURL('**/student-registry');
    await expect(page).toHaveURL(/student-registry/);
  });

  test('authenticated user with mustResetPassword navigating to /login is redirected to /profile', async ({
    page,
  }) => {
    await seedAuth(page, MUST_RESET_USER);
    await page.goto('/login');
    await page.waitForURL('**/profile');
    await expect(page).toHaveURL(/profile/);
  });

  // ──────────────────────────────────────────────
  // mustResetPassword enforcement
  // ──────────────────────────────────────────────

  test('mustResetPassword user is redirected to /profile from / @smoke', async ({ page }) => {
    await seedAuth(page, MUST_RESET_USER);
    await page.goto('/');
    await page.waitForURL('**/profile');
  });

  test('mustResetPassword user is redirected to /profile from /student-registry', async ({
    page,
  }) => {
    await seedAuth(page, MUST_RESET_USER);
    await page.goto('/student-registry');
    await page.waitForURL('**/profile');
  });

  test('mustResetPassword user can access /profile', async ({ page }) => {
    await seedAuth(page, MUST_RESET_USER);
    await page.goto('/profile');
    await expect(page).toHaveURL(/profile/);
    // Confirm they're not redirected away
    await expect(page).not.toHaveURL(/login/);
  });

  // ──────────────────────────────────────────────
  // Wildcard / 404 route
  // ──────────────────────────────────────────────

  test('unknown routes redirect to / (which redirects to login if unauthenticated)', async ({
    page,
  }) => {
    await page.goto('/non-existent-page');
    await page.waitForURL('**/login**');
  });

  test('unknown routes redirect to / (landing) when authenticated', async ({ page }) => {
    await seedAuth(page);
    await page.goto('/non-existent-page');
    // Should end up at root landing, not login
    await expect(page).not.toHaveURL(/login/);
  });
});
