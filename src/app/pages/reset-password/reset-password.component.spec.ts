import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { ResetPasswordComponent } from './reset-password.component';

describe('ResetPasswordComponent', () => {
  let component: ResetPasswordComponent;
  let fixture: ComponentFixture<ResetPasswordComponent>;
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ResetPasswordComponent, HttpClientTestingModule, RouterTestingModule],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: {
              subscribe: (cb: (params: any) => void) =>
                cb({ token: 'reset-token', email: 'staff@example.com' }),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ResetPasswordComponent);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('reads the reset token from query params and sets the email', () => {
    expect(component.token()).toBe('reset-token');
    expect(component.emailOrStaffId()).toBe('staff@example.com');
  });

  it('validates required fields before submitting', () => {
    component.token.set('token-1');
    component.newPassword.set('');
    component.confirmPassword.set('');

    component.onSubmit(new Event('submit'));

    expect(component.errorMessage()).toBe('Please fill out all password fields.');
  });

  it('rejects short or mismatched passwords', () => {
    component.token.set('token-1');
    component.newPassword.set('123');
    component.confirmPassword.set('123');
    component.onSubmit(new Event('submit'));
    expect(component.errorMessage()).toBe('Password must be at least 6 characters in length.');

    component.newPassword.set('password1');
    component.confirmPassword.set('different');
    component.onSubmit(new Event('submit'));
    expect(component.errorMessage()).toBe('Passwords do not match.');
  });

  it('submits the reset request and redirects to login', () => {
    vi.useFakeTimers();

    try {
      const navigateSpy = vi.spyOn(router, 'navigate');

      component.token.set('token-1');
      component.emailOrStaffId.set('staff@example.com');
      component.newPassword.set('newpass123');
      component.confirmPassword.set('newpass123');

      component.onSubmit(new Event('submit'));

      const request = httpTesting.expectOne('/api/v1/auth/reset-password');
      expect(request.request.body).toEqual({
        token: 'token-1',
        newPassword: 'newpass123',
        emailOrStaffId: 'staff@example.com',
      });

      request.flush({ message: 'Password successfully updated.' });
      vi.advanceTimersByTime(2000);

      expect(component.successMessage()).toBe('Password successfully updated.');
      expect(navigateSpy).toHaveBeenCalledWith(['/login']);
    } finally {
      vi.useRealTimers();
    }
  });
});
