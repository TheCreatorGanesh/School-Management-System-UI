import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './auth-service';

/**
 * Secures routing access. Only allows authenticated users to proceed.
 */
export const authGuard = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    return true;
  }

  // Pure strict security audit redirect
  return router.navigateByUrl('/login');
};

/**
 * Restricts auth access. Redirects already authenticated users to the principal workspace.
 */
export const noAuthGuard = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return true;
  }

  // Prevent logged in users from returning to credentials input page
  return router.navigateByUrl('/');
};
