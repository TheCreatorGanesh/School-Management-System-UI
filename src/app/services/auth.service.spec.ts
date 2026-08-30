import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { AuthService } from './auth.service';
import { SidebarService } from './sidebar.service';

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

    service.login('abc-token');

    expect(localStorage.getItem('sms_token')).toBe('abc-token');
    expect(localStorage.getItem('authToken')).toBe('abc-token');
    expect(sidebarService.isSidebarOpen()).toBe(false);
  });

  it('returns true when either token key is present', () => {
    localStorage.setItem('sms_token', 'token-1');
    expect(service.isLoggedIn()).toBe(true);

    localStorage.removeItem('sms_token');
    localStorage.setItem('authToken', 'token-2');
    expect(service.isLoggedIn()).toBe(true);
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

    localStorage.setItem('sms_token', 'token-1');
    localStorage.setItem('authToken', 'token-1');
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
