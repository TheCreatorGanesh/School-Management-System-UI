import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth } from './fixtures/auth';

test.describe('Student Registration', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await clearAuth(page);
    await seedAuth(page);
  });

  test('registration page loads for authenticated user', async ({ page }) => {
    await page.goto('/registration');
    await expect(page.locator('app-registration')).toBeVisible();
  });

  test('registration form shows validation error when required fields are empty', async ({
    page,
  }) => {
    await page.goto('/registration');

    // Submit without filling required fields
    const submitBtn = page.getByRole('button', { name: 'Submit Application' });
    await submitBtn.click();

    await expect(page.getByText(/please fill in the required fields/i)).toBeVisible();
  });

  test('registration form submits successfully with valid data', async ({ page }) => {
    // Mock the registration API
    await page.route('**/api/admissions/register', async (route) => {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          studentId: 'STU-NEW-001',
          message: 'Student registration successful.',
        }),
      });
    });

    await page.goto('/registration');

    // Fill required fields
    await page.getByPlaceholder('Enter first and last name').fill('New Student');
    await page.getByPlaceholder('Guardian name').fill('Parent Name');
    await page.getByPlaceholder('guardian@email.com').fill('parent@email.com');

    // Submit
    const submitBtn = page.getByRole('button', { name: 'Submit Application' });
    await submitBtn.click();

    // Should show success state
    await expect(page.getByText('Application Submitted Successfully')).toBeVisible();
  });

  test('registration form shows API error on failure', async ({ page }) => {
    await page.route('**/api/admissions/register', async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'BAD_REQUEST',
          detail: 'Registration could not be completed.',
          traceId: 'test-trace-400',
        }),
      });
    });

    await page.goto('/registration');

    // Fill minimal required data
    await page.getByPlaceholder('Enter first and last name').fill('Test Student');
    await page.getByPlaceholder('Guardian name').fill('Test Parent');
    await page.getByPlaceholder('guardian@email.com').fill('test@email.com');

    const submitBtn = page.getByRole('button', { name: 'Submit Application' });
    await submitBtn.click();

    await expect(page.getByText('Registration could not be completed.')).toBeVisible();
  });
});
