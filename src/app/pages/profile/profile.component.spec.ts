import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from '../../services/auth.service';
import { ProfileComponent } from './profile.component';

describe('ProfileComponent', () => {
  let component: ProfileComponent;
  let fixture: ComponentFixture<ProfileComponent>;
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ProfileComponent, HttpClientTestingModule, RouterTestingModule],
      providers: [AuthService],
    }).compileComponents();

    fixture = TestBed.createComponent(ProfileComponent);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('loads the profile from local storage and then refreshes from the API', () => {
    localStorage.setItem(
      'authUser',
      JSON.stringify({ name: 'Local User', role: 'Admin', email: 'local@example.com' }),
    );
    localStorage.setItem('sms_token', 'token-1');

    fixture.detectChanges();

    const firstRequest = httpTesting.expectOne('/api/v1/profile');
    expect(firstRequest.request.method).toBe('GET');

    firstRequest.flush({
      name: 'Server User',
      email: 'server@example.com',
      role: 'Teacher',
      phone: '123456',
      dept: 'Science',
      employeeId: 'EMP-1',
      username: 'server-user',
      twoFactorEnabled: true,
      mustResetPassword: true,
    });

    expect(component.name()).toBe('Server User');
    expect(component.email()).toBe('server@example.com');
    expect(component.role()).toBe('Teacher');
    expect(component.mustResetPassword()).toBe(true);
  });

  it('saves the profile and shows a success message', () => {
    localStorage.setItem('sms_token', 'token-1');

    component.saveProfile('Alice Smith', 'alice@example.com', 'Registrar', '555-1111', 'Math');

    const request = httpTesting.expectOne('/api/v1/profile');
    expect(request.request.method).toBe('PUT');

    request.flush({
      name: 'Alice Smith',
      email: 'alice@example.com',
      role: 'Registrar',
      phone: '555-1111',
      dept: 'Math',
      employeeId: 'EMP-2',
      username: 'alice',
      mustResetPassword: false,
    });

    expect(component.profileSuccess()).toBe('Profile updated successfully.');
    expect(component.profileEditMode()).toBe(false);
  });

  it('validates and submits password changes successfully', () => {
    localStorage.setItem('sms_token', 'token-1');
    localStorage.setItem(
      'authUser',
      JSON.stringify({ name: 'Alice Smith', mustResetPassword: true }),
    );

    component.openChangePasswordModal();
    component.currentPassword.set('old-pass');
    component.newPassword.set('new-pass-123');
    component.confirmPassword.set('new-pass-123');

    component.changePassword();

    const request = httpTesting.expectOne('/api/v1/auth/change-password');
    expect(request.request.body).toEqual({
      currentPassword: 'old-pass',
      newPassword: 'new-pass-123',
    });

    request.flush({});

    expect(component.showChangePasswordModal()).toBe(false);
    expect(component.mustResetPassword()).toBe(false);
    expect(component.profileSuccess()).toBe('Your password has been successfully updated.');
    const user = JSON.parse(localStorage.getItem('authUser') ?? '{}');
    expect(user.mustResetPassword).toBe(false);
  });

  it('shows validation errors for invalid password reset inputs', () => {
    component.currentPassword.set('old');
    component.newPassword.set('123');
    component.confirmPassword.set('456');

    component.changePassword();

    expect(component.passwordChangeError()).toBe('New password must be at least 6 characters.');

    component.newPassword.set('new-password');
    component.confirmPassword.set('new-password');
    component.currentPassword.set('new-password');

    component.changePassword();

    expect(component.passwordChangeError()).toBe(
      'New password cannot be the same as current password.',
    );

    component.currentPassword.set('old-password');
    component.newPassword.set('new-password');
    component.confirmPassword.set('different-password');

    component.changePassword();

    expect(component.passwordChangeError()).toBe('New passwords do not match.');
  });

  it('navigates to login when logout is triggered', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    component.logout();

    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
