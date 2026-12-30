import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth, DEFAULT_USER, MUST_RESET_USER } from './fixtures/auth';

test.describe('Authentication Flows', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to establish origin, clear leftover tokens, and ensure /login is loaded
    await page.goto('/login');
    await clearAuth(page);
    if (!page.url().includes('/login')) {
      await page.goto('/login');
    }
  });

  // ──────────────────────────────────────────────
  // Login
  // ──────────────────────────────────────────────

  test('login page renders with staff ID and password fields', async ({ page }) => {
    await expect(page.locator('h2')).toContainText('Staff Login');
    await expect(page.locator('#staff-id')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.getByRole('button', { name: /login/i })).toBeVisible();
  });

  test('login shows validation error when fields are empty', async ({ page }) => {
    await page.getByRole('button', { name: /login/i }).click();
    await expect(page.getByText('Please enter both your staff ID and password.')).toBeVisible();
  });

  test('login with valid credentials redirects to protected area @smoke', async ({ page }) => {
    await page.route(/\/api\/v1\/auth\/login/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          token: `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(
            JSON.stringify({ exp: 2524608000, sub: 'test_staff_01' }),
          )}.e2e-signature`,
          user: DEFAULT_USER,
        }),
      });
    });

    await page.locator('#staff-id').fill('test_staff_01');
    await page.locator('#password').fill('password123');
    await page.getByRole('button', { name: /login/i }).click();

    await expect(page.getByText('Success')).toBeVisible();
  });

  test('login with invalid credentials shows API error', async ({ page }) => {
    await page.route(/\/api\/v1\/auth\/login/, async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'BAD_REQUEST',
          detail: 'Invalid staff ID or password.',
          traceId: 'test-trace-001',
        }),
      });
    });

    await page.locator('#staff-id').fill('bad_user');
    await page.locator('#password').fill('wrongpass');
    await page.getByRole('button', { name: /login/i }).click();

    await expect(page.getByText('Invalid staff ID or password.')).toBeVisible();
  });

  test('login with mustResetPassword redirects to /profile', async ({ page }) => {
    await page.route('**/api/v1/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          token: `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(
            JSON.stringify({ exp: 2524608000, sub: 'reset_staff_01' }),
          )}.e2e-signature`,
          user: MUST_RESET_USER,
        }),
      });
    });

    await page.locator('#staff-id').fill('reset_staff_01');
    await page.locator('#password').fill('password123');
    await page.getByRole('button', { name: /login/i }).click();

    await page.waitForURL('**/profile', { timeout: 5000 });
  });

  test('password visibility toggle works', async ({ page }) => {
    const passwordInput = page.locator('#password');
    await expect(passwordInput).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: /visibility/i }).click();
    await expect(passwordInput).toHaveAttribute('type', 'text');

    await page.getByRole('button', { name: /visibility/i }).click();
    await expect(passwordInput).toHaveAttribute('type', 'password');
  });

  test('"Forgot password?" link navigates to /forgot-password', async ({ page }) => {
    await page.getByText('Forgot password?').click();
    await page.waitForURL('**/forgot-password');
    await expect(page.locator('h2')).toContainText('Forgot Password');
  });

  // ──────────────────────────────────────────────
  // Logout
  // ──────────────────────────────────────────────

  test('logout clears tokens and redirects to /login @smoke', async ({ page }) => {
    // Seed auth so user is "logged in"
    await seedAuth(page);

    // Navigate to logout route
    await page.goto('/logout');

    // The logout component shows "Signing Out" then redirects after 600ms
    await expect(page.getByText('Signing Out')).toBeVisible();

    // Wait for redirect to login
    await page.waitForURL('**/login', { timeout: 5000 });

    // Verify tokens are cleared
    const tokensExist = await page.evaluate(() => {
      return !!(localStorage.getItem('sms_token') || localStorage.getItem('authToken'));
    });
    expect(tokensExist).toBe(false);
  });

  // ──────────────────────────────────────────────
  // Forgot Password
  // ──────────────────────────────────────────────

  test('forgot-password page loads and submits request', async ({ page }) => {
    await page.route(/\/api\/v1\/auth\/forgot-password/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          message:
            'If an account with that email or staff ID exists, a password reset link has been sent.',
        }),
      });
    });

    await page.goto('/forgot-password');
    await expect(page.locator('h2')).toContainText('Forgot Password');
    await expect(page.locator('#staff-identifier')).toBeVisible();

    await page.locator('#staff-identifier').fill('test@school.edu');
    await page.getByRole('button', { name: /send reset instructions/i }).click();

    // Success state shows "Check Your Inbox"
    await expect(page.getByText('Check Your Inbox')).toBeVisible();
  });

  test('forgot-password shows error when field is empty', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.getByRole('button', { name: /send reset instructions/i }).click();
    await expect(page.getByText('Please enter your staff ID or email address.')).toBeVisible();
  });

  test('forgot-password "Back to Login" link works', async ({ page }) => {
    await page.goto('/forgot-password');
    await page.getByText('Back to Login').click();
    await page.waitForURL('**/login');
  });

  // ──────────────────────────────────────────────
  // Reset Password
  // ──────────────────────────────────────────────

  test('reset-password page loads with token from query params', async ({ page }) => {
    await page.goto('/reset-password?token=test-reset-token-123&email=test@school.edu');
    await expect(page.locator('h2')).toContainText('Set New Password');
  });

  test('reset-password shows error when no token is provided', async ({ page }) => {
    await page.goto('/reset-password');
    // The component sets isTokenMissing when no token query param is present
    await expect(page.getByText('Reset code or token not detected in URL')).toBeVisible();
  });

  test('reset-password submits and redirects to /login on success', async ({ page }) => {
    await page.route(/\/api\/v1\/auth\/reset-password/, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Password successfully updated.' }),
      });
    });

    await page.goto('/reset-password?token=valid-token-123');

    // Fill new password fields
    await page.locator('#new-password').fill('newPassword123');
    await page.locator('#confirm-password').fill('newPassword123');

    await page.locator('button[type="submit"]').click();

    await expect(page.getByRole('heading', { name: 'Password Reset Complete' })).toBeVisible();
    // Component redirects to /login after 2000ms
    await page.waitForURL('**/login', { timeout: 5000 });
  });

  test('reset-password shows checklist status for mismatched passwords', async ({ page }) => {
    await page.goto('/reset-password?token=valid-token-123');

    await page.locator('#new-password').fill('newPassword123');
    await page.locator('#confirm-password').fill('differentPassword');

    // The submit button is disabled when passwords do not match
    await expect(page.getByRole('button', { name: /update password/i })).toBeDisabled();
  });
});
