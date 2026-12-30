import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ForgotPasswordComponent } from './forgot-password.component';

describe('ForgotPasswordComponent', () => {
  let component: ForgotPasswordComponent;
  let fixture: ComponentFixture<ForgotPasswordComponent>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent, HttpClientTestingModule],
    }).compileComponents();

    fixture = TestBed.createComponent(ForgotPasswordComponent);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('shows an error when the user submits an empty identifier', () => {
    component.onSubmit(new Event('submit'));

    expect(component.errorMessage()).toBe('Please enter your staff ID or email address.');
  });

  it('submits a password reset request and shows a success message', () => {
    component.emailOrStaffId.set('staff-01@example.com');
    component.onSubmit(new Event('submit'));

    const request = httpTesting.expectOne('/api/v1/auth/forgot-password');
    expect(request.request.body).toEqual({ emailOrStaffId: 'staff-01@example.com' });

    request.flush({ message: 'Reset link sent.' });

    expect(component.isLoading()).toBe(false);
    expect(component.successMessage()).toBe('Reset link sent.');
  });

  it('resets the form state', () => {
    component.emailOrStaffId.set('user@example.com');
    component.errorMessage.set('Oops');
    component.successMessage.set('Done');
    component.isLoading.set(true);

    component.resetForm();

    expect(component.emailOrStaffId()).toBe('');
    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('');
    expect(component.isLoading()).toBe(false);
  });
});
