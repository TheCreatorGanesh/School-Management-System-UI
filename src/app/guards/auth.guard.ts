import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private router: Router) { }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    const token = localStorage.getItem('sms_token') || localStorage.getItem('authToken');
    if (token) {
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

    this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
    return false;
  }
}
