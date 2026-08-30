import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { AuthService } from './auth.service';
import { SidebarService } from './sidebar.service';

function createTestJwt(expOffsetSeconds = 3600, extraClaims = {}): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + expOffsetSeconds,
      sub: 'user123',
      ...extraClaims,
    }),
  );
  return `${header}.${payload}.mock-signature`;
}

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpClient;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [AuthService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('stores a token in both the new and legacy localStorage keys and closes sidebar', () => {
    const sidebarService = TestBed.inject(SidebarService);
    sidebarService.toggle();
    sidebarService.setHovered(true);
    expect(sidebarService.isSidebarOpen()).toBe(true);

    const token = createTestJwt(3600);
    service.login(token);

    expect(localStorage.getItem('sms_token')).toBe(token);
    expect(localStorage.getItem('authToken')).toBe(token);
    expect(sidebarService.isSidebarOpen()).toBe(false);
  });

  it('returns true for isLoggedIn when a valid non-expired token is present in either key', () => {
    const validToken = createTestJwt(3600);
    localStorage.setItem('sms_token', validToken);
    expect(service.isLoggedIn()).toBe(true);

    localStorage.removeItem('sms_token');
    localStorage.setItem('authToken', validToken);
    expect(service.isLoggedIn()).toBe(true);
  });

  it('returns false for isLoggedIn when token is expired or malformed', () => {
    const expiredToken = createTestJwt(-100);
    localStorage.setItem('sms_token', expiredToken);
    expect(service.isLoggedIn()).toBe(false);
    expect(service.isTokenValid()).toBe(false);
    expect(service.isTokenExpired()).toBe(true);

    localStorage.setItem('sms_token', 'malformed.token');
    expect(service.isLoggedIn()).toBe(false);
  });

  it('decodes token payload correctly', () => {
    const token = createTestJwt(3600, { email: 'admin@school.com', role: 'Admin' });
    localStorage.setItem('sms_token', token);
    const payload = service.decodeToken();
    expect(payload).toBeTruthy();
    expect(payload?.email).toBe('admin@school.com');
    expect(payload?.role).toBe('Admin');
  });

  it('returns null when decoding invalid or non-JWT tokens', () => {
    localStorage.setItem('sms_token', 'not-a-jwt');
    expect(service.decodeToken()).toBeNull();

    localStorage.removeItem('sms_token');
    expect(service.decodeToken()).toBeNull();
  });

  it('returns the current token from either storage key', () => {
    localStorage.setItem('sms_token', 'new-token');
    expect(service.getToken()).toBe('new-token');

    localStorage.removeItem('sms_token');
    localStorage.setItem('authToken', 'legacy-token');
    expect(service.getToken()).toBe('legacy-token');
  });

  it('clears all auth values and closes sidebar on logout', () => {
    const sidebarService = TestBed.inject(SidebarService);
    sidebarService.toggle();
    sidebarService.setHovered(true);
    expect(sidebarService.isSidebarOpen()).toBe(true);

    const token = createTestJwt(3600);
    localStorage.setItem('sms_token', token);
    localStorage.setItem('authToken', token);
    localStorage.setItem('authUser', JSON.stringify({ id: 1 }));

    const postSpy = vi.spyOn(http, 'post').mockReturnValue(of(null));

    service.logout();

    expect(postSpy).toHaveBeenCalledWith('/api/v1/auth/logout', {});
    expect(localStorage.getItem('sms_token')).toBeNull();
    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('authUser')).toBeNull();
    expect(sidebarService.isSidebarOpen()).toBe(false);
  });

  it('does not call logout endpoint if no token exists', () => {
    const postSpy = vi.spyOn(http, 'post');

    service.logout();

    expect(postSpy).not.toHaveBeenCalled();
    expect(localStorage.getItem('sms_token')).toBeNull();
  });
});

