import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

function createTestJwt(expOffsetSeconds = 3600): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + expOffsetSeconds,
      sub: 'user123',
    }),
  );
  return `${header}.${payload}.mock-signature`;
}

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let router: Router;
  let authService: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [AuthGuard, provideHttpClient(), provideHttpClientTesting()],
    });

    guard = TestBed.inject(AuthGuard);
    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
  });

  const makeState = (url: string): RouterStateSnapshot => ({ url }) as RouterStateSnapshot;

  it('allows access when a valid non-expired token and user payload exist', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: false }));

    const navigateSpy = vi.spyOn(router, 'navigate');

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/student-registry'));

    expect(result).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('allows access to child routes via canActivateChild when token is valid', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: false }));

    const navigateSpy = vi.spyOn(router, 'navigate');

    const result = guard.canActivateChild(
      {} as ActivatedRouteSnapshot,
      makeState('/teacher-registry'),
    );

    expect(result).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('redirects to login and logs out when token is expired', () => {
    const expiredToken = createTestJwt(-300);
    localStorage.setItem('sms_token', expiredToken);
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: false }));

    const navigateSpy = vi.spyOn(router, 'navigate');
    const logoutSpy = vi.spyOn(authService, 'logout');

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/student-registry'));

    expect(result).toBe(false);
    expect(logoutSpy).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/student-registry' },
    });
  });

  it('allows access to profile when mustResetPassword is true', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: true }));

    const navigateSpy = vi.spyOn(router, 'navigate');

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/profile'));

    expect(result).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('redirects to profile when mustResetPassword is true on another page', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);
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
    const validToken = createTestJwt(3600);
    localStorage.setItem('authToken', validToken);
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: false }));

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/teacher-registry'));

    expect(result).toBe(true);
  });

  it('ignores malformed authUser JSON without breaking access', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);
    localStorage.setItem('authUser', '{bad json');

    const navigateSpy = vi.spyOn(router, 'navigate');

    const result = guard.canActivate({} as ActivatedRouteSnapshot, makeState('/registration'));

    expect(result).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
