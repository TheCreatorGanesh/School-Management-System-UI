import { Injectable, inject } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class GuestGuard implements CanActivate {
  private router = inject(Router);
  private authService = inject(AuthService);

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    if (this.authService.isTokenValid()) {
      const userJson = localStorage.getItem('authUser');
      if (userJson) {
        try {
          const user = JSON.parse(userJson);
          if (user.mustResetPassword) {
            this.router.navigate(['/profile']);
            return false;
          }
        } catch (e) {
          // ignore
        }
      }

      const returnUrl = route.queryParams['returnUrl'];
      const targetUrl = returnUrl && returnUrl !== '/login' ? returnUrl : '/';
      this.router.navigateByUrl(targetUrl);
      return false;
    }

    return true;
  }
}
