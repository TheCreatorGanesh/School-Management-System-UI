import { Page } from '@playwright/test';

/**
 * localStorage keys used by AuthGuard and AuthInterceptor.
 *
 * sms_token  – primary token key
 * authToken  – legacy key (checked as fallback)
 * authUser   – serialised UserProfile object
 */
const TOKEN_KEY = 'sms_token';
const LEGACY_TOKEN_KEY = 'authToken';
const USER_KEY = 'authUser';

/** A minimal fake JWT-shaped token for seeding localStorage with future expiry. */
const FAKE_TOKEN = `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(
  JSON.stringify({ exp: 2524608000, sub: 'test_staff_01' }),
)}.e2e-signature`;

/** Default user profile without mustResetPassword. */
export const DEFAULT_USER = {
  staffId: 'test_staff_01',
  employeeId: 'EMP-TEST-01',
  username: 'test_staff_01',
  name: 'Test User',
  firstName: 'Test',
  lastName: 'User',
  email: 'test@school.edu',
  role: 'Teacher',
  phone: '+1-555-0001',
  dept: 'Mathematics',
  mustResetPassword: false,
};

/** User profile that forces password reset. */
export const MUST_RESET_USER = {
  ...DEFAULT_USER,
  staffId: 'reset_staff_01',
  employeeId: 'EMP-RESET-01',
  username: 'reset_staff_01',
  firstName: 'Reset',
  name: 'Reset User',
  mustResetPassword: true,
};

/**
 * Seed localStorage with a valid auth session.
 * Must be called AFTER `page.goto()` so localStorage belongs to the correct origin.
 *
 * Usage:
 *   await page.goto('/login');          // navigate first to establish origin
 *   await seedAuth(page);              // seed tokens
 *   await page.goto('/');              // now protected routes are accessible
 */
export async function seedAuth(
  page: Page,
  user: Record<string, unknown> = DEFAULT_USER,
  token: string = FAKE_TOKEN,
): Promise<void> {
  await page.evaluate(
    ({ token, legacyToken, userKey, user, tokenKey, legacyTokenKey }) => {
      localStorage.setItem(tokenKey, token);
      localStorage.setItem(legacyTokenKey, legacyToken);
      localStorage.setItem(userKey, JSON.stringify(user));
    },
    {
      token,
      legacyToken: token,
      userKey: USER_KEY,
      user,
      tokenKey: TOKEN_KEY,
      legacyTokenKey: LEGACY_TOKEN_KEY,
    },
  );
}

/**
 * Clear all auth-related localStorage keys.
 */
export async function clearAuth(page: Page): Promise<void> {
  await page.evaluate(
    ({ tokenKey, legacyTokenKey, userKey }) => {
      localStorage.removeItem(tokenKey);
      localStorage.removeItem(legacyTokenKey);
      localStorage.removeItem(userKey);
    },
    { tokenKey: TOKEN_KEY, legacyTokenKey: LEGACY_TOKEN_KEY, userKey: USER_KEY },
  );
}

/**
 * Check if auth tokens exist in localStorage.
 */
export async function hasAuthTokens(page: Page): Promise<boolean> {
  return page.evaluate(
    ({ tokenKey, legacyTokenKey }) => {
      return !!(localStorage.getItem(tokenKey) || localStorage.getItem(legacyTokenKey));
    },
    { tokenKey: TOKEN_KEY, legacyTokenKey: LEGACY_TOKEN_KEY },
  );
}
