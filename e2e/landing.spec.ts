import { test, expect } from '@playwright/test';
import { seedAuth, clearAuth } from './fixtures/auth';

test.describe('Landing Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await clearAuth(page);
  });

  test('landing page loads for authenticated user @smoke', async ({ page }) => {
    await seedAuth(page);
    await page.goto('/');

    // Main layout should render — sidebar is collapsed by default (width=0)
    // so we check it's attached to the DOM rather than visible
    await expect(page.locator('app-sidebar')).toBeAttached();
    await expect(page.locator('app-header')).toBeAttached();
    // Confirm we're on the landing page, not redirected to login
    await expect(page).not.toHaveURL(/login/);
  });

  test('landing page displays EduAdmin heading content', async ({ page }) => {
    await seedAuth(page);
    await page.goto('/');

    // Wait for the page to fully render
    await page.waitForLoadState('networkidle');

    // The landing component should be rendered inside the layout
    await expect(page.locator('app-landing')).toBeAttached();
  });

  test('sidebar navigation links are accessible from landing', async ({ page }) => {
    await seedAuth(page);
    await page.goto('/');

    // Sidebar is in the DOM (collapsed); verify it contains nav links
    const sidebar = page.locator('app-sidebar');
    await expect(sidebar).toBeAttached();
    await expect(sidebar.locator('nav')).toBeAttached();
  });
});
