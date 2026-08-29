import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthGuard } from './auth.guard';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [AuthGuard],
    });

    guard = TestBed.inject(AuthGuard);
    router = TestBed.inject(Router);
  });

  const makeState = (url: string): RouterStateSnapshot => ({ url }) as RouterStateSnapshot;

  it('allows access when a valid token and user payload exist', () => {
    localStorage.setItem('sms_token', 'token-123');
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: false }));

    const navigateSpy = vi.spyOn(router, 'navigate');

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/student-registry'));

    expect(result).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('allows access to profile when mustResetPassword is true', () => {
    localStorage.setItem('sms_token', 'token-123');
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: true }));

    const navigateSpy = vi.spyOn(router, 'navigate');

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/profile'));

    expect(result).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('redirects to profile when mustResetPassword is true on another page', () => {
    localStorage.setItem('sms_token', 'token-123');
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: true }));

    const navigateSpy = vi.spyOn(router, 'navigate');

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/student-registry'));

    expect(result).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/profile']);
  });

  it('redirects to login when no token is present', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/student-registry'));

    expect(result).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/student-registry' },
    });
  });

  it('uses the legacy auth token when sms_token is missing', () => {
    localStorage.setItem('authToken', 'legacy-token');
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: false }));

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/teacher-registry'));

    expect(result).toBe(true);
  });

  it('ignores malformed authUser JSON without breaking access', () => {
    localStorage.setItem('sms_token', 'token-123');
    localStorage.setItem('authUser', '{bad json');

    const navigateSpy = vi.spyOn(router, 'navigate');

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/registration'));

    expect(result).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
