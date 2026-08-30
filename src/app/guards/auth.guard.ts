import { Injectable, inject } from '@angular/core';
import {
  CanActivate,
  CanActivateChild,
  Router,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
} from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate, CanActivateChild {
  private router = inject(Router);
  private authService = inject(AuthService);

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    return this.checkAuth(state);
  }

  canActivateChild(childRoute: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    return this.checkAuth(state);
  }

  private checkAuth(state: RouterStateSnapshot): boolean {
    if (!this.authService.isTokenValid()) {
      this.authService.logout();
      this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
      return false;
    }

    const userJson = localStorage.getItem('authUser');
    if (userJson) {
      try {
        const user = JSON.parse(userJson);
        if (user.mustResetPassword) {
          const urlPath = state.url.split('?')[0];
          if (urlPath === '/profile') {
            return true;
          }
          this.router.navigate(['/profile']);
          return false;
        }
      } catch (e) {
        // ignore
      }
    }
    return true;
  }
}

