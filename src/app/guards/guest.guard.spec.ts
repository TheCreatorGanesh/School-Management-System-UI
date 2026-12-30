import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { GuestGuard } from './guest.guard';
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

describe('GuestGuard', () => {
  let guard: GuestGuard;
  let router: Router;
  let authService: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [GuestGuard, provideHttpClient(), provideHttpClientTesting()],
    });

    guard = TestBed.inject(GuestGuard);
    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
  });

  const makeSnapshot = (queryParams: Record<string, string> = {}): ActivatedRouteSnapshot =>
    ({ queryParams }) as unknown as ActivatedRouteSnapshot;
  const makeState = (url: string): RouterStateSnapshot => ({ url }) as RouterStateSnapshot;

  it('allows access to login when no token is present', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl');

    const result = guard.canActivate(makeSnapshot(), makeState('/login'));

    expect(result).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
    expect(navigateByUrlSpy).not.toHaveBeenCalled();
  });

  it('allows access to login when token is expired', () => {
    const expiredToken = createTestJwt(-300);
    localStorage.setItem('sms_token', expiredToken);

    const navigateSpy = vi.spyOn(router, 'navigate');
    const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl');

    const result = guard.canActivate(makeSnapshot(), makeState('/login'));

    expect(result).toBe(true);
    expect(navigateSpy).not.toHaveBeenCalled();
    expect(navigateByUrlSpy).not.toHaveBeenCalled();
  });

  it('redirects to / when token is valid and no returnUrl is present', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: false }));

    const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl');

    const result = guard.canActivate(makeSnapshot(), makeState('/login'));

    expect(result).toBe(false);
    expect(navigateByUrlSpy).toHaveBeenCalledWith('/');
  });

  it('redirects to returnUrl when token is valid and returnUrl query parameter is present', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: false }));

    const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl');

    const result = guard.canActivate(
      makeSnapshot({ returnUrl: '/student-registry' }),
      makeState('/login?returnUrl=/student-registry'),
    );

    expect(result).toBe(false);
    expect(navigateByUrlSpy).toHaveBeenCalledWith('/student-registry');
  });

  it('redirects to / when returnUrl is /login to avoid loop', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);

    const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl');

    const result = guard.canActivate(
      makeSnapshot({ returnUrl: '/login' }),
      makeState('/login?returnUrl=/login'),
    );

    expect(result).toBe(false);
    expect(navigateByUrlSpy).toHaveBeenCalledWith('/');
  });

  it('redirects to /profile when token is valid and mustResetPassword is true', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);
    localStorage.setItem('authUser', JSON.stringify({ mustResetPassword: true }));

    const navigateSpy = vi.spyOn(router, 'navigate');

    const result = guard.canActivate(makeSnapshot(), makeState('/login'));

    expect(result).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/profile']);
  });

  it('handles malformed authUser JSON and redirects to /', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);
    localStorage.setItem('authUser', '{bad-json');

    const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl');

    const result = guard.canActivate(makeSnapshot(), makeState('/login'));

    expect(result).toBe(false);
    expect(navigateByUrlSpy).toHaveBeenCalledWith('/');
  });

  it('recognizes valid legacy authToken and redirects to /', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('authToken', validToken);

    const navigateByUrlSpy = vi.spyOn(router, 'navigateByUrl');

    const result = guard.canActivate(makeSnapshot(), makeState('/login'));

    expect(result).toBe(false);
    expect(navigateByUrlSpy).toHaveBeenCalledWith('/');
  });
});
