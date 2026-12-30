import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { LoginComponent } from './pages/login/login.component';
import { LogoutComponent } from './pages/logout/logout.component';
import { ForgotPasswordComponent } from './pages/forgot-password/forgot-password.component';
import { GuestGuard } from './guards/guest.guard';
import { ResetPasswordComponent } from './pages/reset-password/reset-password.component';
import { MainLayoutComponent } from './layout/main-layout.component';

describe('App routes', () => {
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes)],
    });

    router = TestBed.inject(Router);
  });

  it('has the expected public routes', () => {
    const loginRoute = routes.find((route) => route.path === 'login');
    const logoutRoute = routes.find((route) => route.path === 'logout');
    const forgotRoute = routes.find((route) => route.path === 'forgot-password');
    const resetRoute = routes.find((route) => route.path === 'reset-password');

    expect(loginRoute?.component).toBe(LoginComponent);
    expect(loginRoute?.canActivate).toContain(GuestGuard);
    expect(logoutRoute?.component).toBe(LogoutComponent);
    expect(forgotRoute?.component).toBe(ForgotPasswordComponent);
    expect(resetRoute?.component).toBe(ResetPasswordComponent);
  });

  it('defines a protected route wrapper with auth guard and child guard', () => {
    const protectedRoute = routes.find((route) => route.path === '');

    expect(protectedRoute).toBeTruthy();
    expect(protectedRoute?.component).toBe(MainLayoutComponent);
    expect(protectedRoute?.canActivate).toBeDefined();
    expect(protectedRoute?.canActivateChild).toBeDefined();
  });

  it('redirects unknown paths back to home', () => {
    const wildcard = routes.find((route) => route.path === '**');

    expect(wildcard).toBeTruthy();
    expect(wildcard?.redirectTo).toBe('');
  });
});
