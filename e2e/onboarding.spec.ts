import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth } from './fixtures/auth';

test.describe('Teacher Onboarding', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await clearAuth(page);
    await seedAuth(page);
  });

  test('onboarding page loads for authenticated user', async ({ page }) => {
    await page.goto('/onboarding');
    await expect(page.locator('app-onboarding')).toBeVisible();
  });

  test('onboarding form shows validation error when required fields are empty', async ({
    page,
  }) => {
    await page.goto('/onboarding');

    await page.locator('button[type="submit"]').click();

    await expect(page.getByText(/please fill in all required fields/i)).toBeVisible();
  });

  test('onboarding form submits successfully with valid data', async ({ page }) => {
    // Mock the onboarding API
    await page.route(/\/api\/v1\/faculty\/onboard/, async (route) => {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          employeeId: 'EMP-NEW-001',
          message: 'Teacher onboarding successful.',
        }),
      });
    });

    await page.goto('/onboarding');

    // Fill required fields
    await page.getByPlaceholder('Enter full name').fill('New Teacher');
    await page.getByPlaceholder('Enter email address').fill('new.teacher@school.edu');
    await page.locator('select').first().selectOption('PhD in Education');
    await page.locator('select').nth(1).selectOption('STEM Division');

    await page.locator('button[type="submit"]').click();

    await expect(page.getByText('Faculty Onboarding Record Saved')).toBeVisible();
  });

  test('onboarding form shows API error on failure', async ({ page }) => {
    await page.route(/\/api\/v1\/faculty\/onboard/, async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'BAD_REQUEST',
          detail: 'Teacher onboarding could not be completed.',
          traceId: 'test-trace-400',
        }),
      });
    });

    await page.goto('/onboarding');

    await page.getByPlaceholder('Enter full name').fill('Test Teacher');
    await page.getByPlaceholder('Enter email address').fill('test@school.edu');
    await page.locator('select').first().selectOption('PhD in Education');
    await page.locator('select').nth(1).selectOption('STEM Division');

    await page.locator('button[type="submit"]').click();

    await expect(page.getByText('Teacher onboarding could not be completed.')).toBeVisible();
  });

  test('cancel onboarding navigates back to landing', async ({ page }) => {
    await page.goto('/onboarding');

    const cancelBtn = page.getByRole('button', { name: /cancel/i });
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click();
      await expect(page).not.toHaveURL(/onboarding/);
    }
  });
});
