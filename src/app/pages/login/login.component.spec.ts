import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from '../../services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let httpTesting: HttpTestingController;
  let router: Router;
  let authService: AuthService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent, RouterTestingModule],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('toggles password visibility', () => {
    expect(component.passwordVisible()).toBe(false);

    component.togglePasswordVisibility();
    expect(component.passwordVisible()).toBe(true);

    component.togglePasswordVisibility();
    expect(component.passwordVisible()).toBe(false);
  });

  it('shows an error when required login fields are empty', () => {
    component.onLogin(new Event('submit'));

    expect(component.loginError()).toBe('Please enter both your staff ID and password.');
    expect(component.loginLoading()).toBe(false);
  });

  it('calls the login endpoint and redirects to profile when the user must reset password', () => {
    vi.useFakeTimers();

    try {
      const navigateSpy = vi.spyOn(router, 'navigate');
      const validJwt = `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(
        JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, sub: 'EMP-001' }),
      )}.signature`;

      component.loginStaffId.set('EMP-001');
      component.loginPassword.set('password123');
      component.loginRemember.set(true);

      component.onLogin(new Event('submit'));

      expect(component.loginLoading()).toBe(true);

      const request = httpTesting.expectOne('/api/v1/auth/login');
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({
        staffId: 'EMP-001',
        password: 'password123',
        rememberMe: true,
      });

      request.flush({ token: validJwt, user: { mustResetPassword: true } });
      vi.advanceTimersByTime(900);

      expect(authService.getToken()).toBe(validJwt);
      expect(authService.isLoggedIn()).toBe(true);
      expect(component.loginSuccess()).toBe(true);
      expect(navigateSpy).toHaveBeenCalledWith(['/profile']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('redirects to the returnUrl after a successful login', () => {
    vi.useFakeTimers();

    try {
      const navigateSpy = vi.spyOn(router, 'navigate');
      const validJwtTwo = `${btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${btoa(
        JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, sub: 'EMP-002' }),
      )}.signature`;
      window.history.pushState({}, '', '/login?returnUrl=%2Fstudent-registry');

      component.loginStaffId.set('EMP-002');
      component.loginPassword.set('password456');

      component.onLogin(new Event('submit'));

      const request = httpTesting.expectOne('/api/v1/auth/login');
      request.flush({
        token: validJwtTwo,
        user: { mustResetPassword: false },
      });

      vi.advanceTimersByTime(900);

      expect(navigateSpy).toHaveBeenCalledWith(['/student-registry']);
    } finally {
      vi.useRealTimers();
      window.history.pushState({}, '', '/login');
    }
  });

  it('updates the error message when the login request fails', () => {
    component.loginStaffId.set('EMP-003');
    component.loginPassword.set('wrongpass');

    component.onLogin(new Event('submit'));

    const request = httpTesting.expectOne('/api/v1/auth/login');
    request.flush({ detail: 'Bad credentials' }, { status: 401, statusText: 'Unauthorized' });

    expect(component.loginLoading()).toBe(false);
    expect(component.loginError()).toBe('Bad credentials');
  });
});
