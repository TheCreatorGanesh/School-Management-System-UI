import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RegistrationComponent } from './registration.component';

describe('RegistrationComponent', () => {
  let component: RegistrationComponent;
  let fixture: ComponentFixture<RegistrationComponent>;
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [RegistrationComponent, HttpClientTestingModule],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(RegistrationComponent);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('validates required registration fields before submission', () => {
    component.studentName.set('');
    component.parentName.set('');
    component.parentEmail.set('');

    component.onStudentSubmit(new Event('submit'));

    expect(component.studentError()).toBe(
      'Please fill in the required fields (Legal Name, Guardian Name, and Guardian Email).',
    );
  });

  it('prevents submission when auth token is missing', () => {
    component.studentName.set('Sam Lee');
    component.parentName.set('Rita Lee');
    component.parentEmail.set('rita@example.com');

    component.onStudentSubmit(new Event('submit'));

    expect(component.studentError()).toBe('You must log in before submitting a registration.');
    httpTesting.expectNone('/api/admissions/register');
  });

  it('submits a student registration successfully when authenticated', () => {
    localStorage.setItem('authToken', 'registration-token');
    component.studentName.set('Sam Lee');
    component.parentName.set('Rita Lee');
    component.parentEmail.set('rita@example.com');
    component.studentGrade.set('Grade 6');
    component.parentPhone.set('555-3333');

    component.onStudentSubmit(new Event('submit'));

    const request = httpTesting.expectOne('/api/admissions/register');
    expect(request.request.body).toEqual({
      studentName: 'Sam Lee',
      studentDob: expect.any(String),
      studentGender: 'Unknown',
      studentGrade: 'Grade 6',
      parentName: 'Rita Lee',
      parentRelation: 'Guardian',
      parentPhone: '555-3333',
      parentEmail: 'rita@example.com',
      prevSchool: null,
      prevGpa: null,
      prevYear: null,
    });

    request.flush({ registrationId: 'REG-1', status: 'success' });
    expect(component.studentSuccess()).toBe(true);
    expect(component.studentSubmitting()).toBe(false);
  });

  it('handles registration errors with an API error response', () => {
    localStorage.setItem('authToken', 'registration-token');
    component.studentName.set('Sam Lee');
    component.parentName.set('Rita Lee');
    component.parentEmail.set('rita@example.com');

    component.onStudentSubmit(new Event('submit'));

    const request = httpTesting.expectOne('/api/admissions/register');
    request.flush(
      { detail: 'Email already registered' },
      { status: 409, statusText: 'Conflict' },
    );

    expect(component.studentError()).toBe('Email already registered');
    expect(component.studentSubmitting()).toBe(false);
  });

  it('handles registration errors without a detail field', () => {
    localStorage.setItem('authToken', 'registration-token');
    component.studentName.set('Sam Lee');
    component.parentName.set('Rita Lee');
    component.parentEmail.set('rita@example.com');

    component.onStudentSubmit(new Event('submit'));

    const request = httpTesting.expectOne('/api/admissions/register');
    request.error(new ProgressEvent('error'), { status: 500, statusText: 'Server Error' });

    expect(component.studentError()).toBe('Registration could not be completed.');
    expect(component.studentSubmitting()).toBe(false);
  });

  it('fills in default values for optional fields when not provided', () => {
    localStorage.setItem('authToken', 'registration-token');
    component.studentName.set('Alex Johnson');
    component.parentName.set('Jane Johnson');
    component.parentEmail.set('jane@example.com');

    component.onStudentSubmit(new Event('submit'));

    const request = httpTesting.expectOne('/api/admissions/register');
    expect(request.request.body.studentGender).toBe('Unknown');
    expect(request.request.body.studentGrade).toBe('Unknown');
    expect(request.request.body.parentRelation).toBe('Guardian');
    expect(request.request.body.parentPhone).toBe('');
    expect(request.request.body.prevSchool).toBeNull();
    expect(request.request.body.prevGpa).toBeNull();
    expect(request.request.body.prevYear).toBeNull();

    request.flush({ registrationId: 'REG-2' });
  });

  it('converts prevGpa to a number when provided', () => {
    localStorage.setItem('authToken', 'registration-token');
    component.studentName.set('Test Student');
    component.parentName.set('Test Parent');
    component.parentEmail.set('test@example.com');
    component.prevGpa.set('3.75');

    component.onStudentSubmit(new Event('submit'));

    const request = httpTesting.expectOne('/api/admissions/register');
    expect(request.request.body.prevGpa).toBe(3.75);

    request.flush({ registrationId: 'REG-3' });
  });

  it('resets the entire form when resetStudentForm is called', () => {
    component.studentName.set('Student');
    component.parentName.set('Parent');
    component.parentEmail.set('parent@example.com');
    component.studentDob.set('2010-01-15');
    component.studentGender.set('Male');
    component.studentGrade.set('Grade 5');
    component.parentRelation.set('Mother');
    component.parentPhone.set('555-1234');
    component.prevSchool.set('Old School');
    component.prevGpa.set('3.5');
    component.prevYear.set('2023');
    component.studentSuccess.set(true);
    component.studentError.set('Some error');

    component.resetStudentForm();

    expect(component.studentName()).toBe('');
    expect(component.parentName()).toBe('');
    expect(component.parentEmail()).toBe('');
    expect(component.studentDob()).toBe('');
    expect(component.studentGender()).toBe('');
    expect(component.studentGrade()).toBe('');
    expect(component.parentRelation()).toBe('');
    expect(component.parentPhone()).toBe('');
    expect(component.prevSchool()).toBe('');
    expect(component.prevGpa()).toBe('');
    expect(component.prevYear()).toBe('');
    expect(component.studentSuccess()).toBe(false);
    expect(component.studentError()).toBe('');
  });

  it('logs out and redirects to login', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    localStorage.setItem('authToken', 'token');
    localStorage.setItem('authUser', 'user-data');

    component.logout();

    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('authUser')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('sets submitting flag when form submission starts', () => {
    localStorage.setItem('authToken', 'registration-token');
    component.studentName.set('Test Student');
    component.parentName.set('Test Parent');
    component.parentEmail.set('test@example.com');

    component.onStudentSubmit(new Event('submit'));

    expect(component.studentSubmitting()).toBe(true);

    const request = httpTesting.expectOne('/api/admissions/register');
    request.flush({ registrationId: 'REG-4' });
  });
});
