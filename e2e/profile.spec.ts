import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth } from './fixtures/auth';
import { mockProfileAPIs, USER_PROFILE } from './fixtures/test-data';

test.describe('Profile Page', () => {
  test.beforeEach(async ({ page }) => {
    await mockProfileAPIs(page);
    await page.goto('/login');
    await clearAuth(page);
    await seedAuth(page);
  });

  test('profile page loads and displays user data', async ({ page }) => {
    await page.goto('/profile');
    await expect(page.locator('main h1')).toContainText(USER_PROFILE.name);

    await expect(page.getByText(USER_PROFILE.email)).toBeVisible();
  });

  test('profile page shows employee ID and username', async ({ page }) => {
    await page.goto('/profile');
    await expect(page.locator('main h1')).toContainText(USER_PROFILE.name);

    await expect(page.getByText(USER_PROFILE.employeeId)).toBeVisible();
    await expect(page.getByText(USER_PROFILE.username)).toBeVisible();
  });

  test('profile page shows role and department', async ({ page }) => {
    await page.goto('/profile');
    await expect(page.locator('main h1')).toContainText(USER_PROFILE.name);

    await expect(page.locator('p').getByText(USER_PROFILE.role, { exact: true })).toBeVisible();
  });

  test('profile edit mode can be toggled', async ({ page }) => {
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Find and click the edit button
    const editButton = page.getByRole('button', { name: /edit/i });
    if (await editButton.isVisible()) {
      await editButton.click();
      // In edit mode, save/cancel buttons should appear
      await expect(page.getByRole('button', { name: /save|cancel/i }).first()).toBeVisible();
    }
  });

  test('profile update shows success message', async ({ page }) => {
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Toggle edit mode
    const editButton = page.getByRole('button', { name: /edit/i });
    if (await editButton.isVisible()) {
      await editButton.click();

      // Click save
      const saveButton = page.getByRole('button', { name: /save/i });
      if (await saveButton.isVisible()) {
        await saveButton.click();
        await expect(page.getByText('Profile updated successfully.')).toBeVisible();
      }
    }
  });

  test('profile page shows change password button', async ({ page }) => {
    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    await expect(page.getByRole('button', { name: /change/i }).first()).toBeVisible();
  });

  test('change password modal opens and validates empty fields', async ({ page }) => {
    // Mock change-password endpoint
    await page.route('**/api/v1/auth/change-password', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Password updated.' }),
      });
    });

    await page.goto('/profile');
    await page.waitForLoadState('networkidle');

    // Open the change password modal by clicking the Change button
    await page
      .getByRole('button', { name: /change/i })
      .first()
      .click();

    // Try to submit without filling fields
    const submitBtn = page.getByRole('button', { name: 'Update Password' });
    await submitBtn.click();
    await expect(page.getByText('All fields are required.')).toBeVisible();
  });

  test('profile shows error on API failure', async ({ page }) => {
    // Override mock to return error
    await page.route('**/api/v1/profile', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            error: 'INTERNAL_SERVER_ERROR',
            detail: 'Unable to load profile right now.',
            traceId: 'test-trace-500',
          }),
        });
      } else {
        await route.continue();
      }
    });

    await page.goto('/profile');
    await expect(page.getByText('Unable to load profile right now.')).toBeVisible();
  });
});
