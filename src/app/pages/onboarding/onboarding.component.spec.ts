import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { OnboardingComponent } from './onboarding.component';

describe('OnboardingComponent', () => {
  let component: OnboardingComponent;
  let fixture: ComponentFixture<OnboardingComponent>;
  let httpTesting: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [OnboardingComponent, HttpClientTestingModule],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(OnboardingComponent);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('requires the essential teacher onboarding fields', () => {
    component.teacherName.set('');
    component.teacherEmail.set('');
    component.teacherQualification.set('');
    component.teacherDept.set('');

    component.onTeacherSubmit(new Event('submit'));

    expect(component.teacherError()).toContain('Please fill in all required fields');
  });

  it('prevents submission when auth token is missing', () => {
    component.teacherName.set('Jordan Lee');
    component.teacherEmail.set('jordan@example.com');
    component.teacherQualification.set('M.Ed');
    component.teacherDept.set('Mathematics');

    component.onTeacherSubmit(new Event('submit'));

    expect(component.teacherError()).toBe('You must log in before onboarding a teacher.');
    httpTesting.expectNone('/api/v1/faculty/onboard');
  });

  it('submits onboarding data when authenticated with all optional fields', () => {
    localStorage.setItem('authToken', 'teacher-token');
    component.teacherName.set('Jordan Lee');
    component.teacherEmail.set('jordan@example.com');
    component.teacherQualification.set('M.Ed');
    component.teacherDept.set('Mathematics');
    component.teacherContact.set('555-0101');
    component.teacherBio.set('Math teacher');
    component.teacherPhotoUrl.set('data:image/png;base64,abc123');

    component.onTeacherSubmit(new Event('submit'));

    const request = httpTesting.expectOne('/api/v1/faculty/onboard');
    expect(request.request.body).toEqual({
      teacherName: 'Jordan Lee',
      teacherRole: 'M.Ed',
      teacherDept: 'Mathematics',
      teacherEmail: 'jordan@example.com',
      contactNumber: '555-0101',
      professionalBio: 'Math teacher',
      photoUrl: 'data:image/png;base64,abc123',
    });

    request.flush({});
    expect(component.teacherSuccess()).toBe(true);
  });

  it('submits onboarding data with minimal required fields', () => {
    localStorage.setItem('authToken', 'teacher-token');
    component.teacherName.set('Jordan Lee');
    component.teacherEmail.set('jordan@example.com');
    component.teacherQualification.set('M.Ed');
    component.teacherDept.set('Mathematics');

    component.onTeacherSubmit(new Event('submit'));

    const request = httpTesting.expectOne('/api/v1/faculty/onboard');
    expect(request.request.body).toEqual({
      teacherName: 'Jordan Lee',
      teacherRole: 'M.Ed',
      teacherDept: 'Mathematics',
      teacherEmail: 'jordan@example.com',
      contactNumber: null,
      professionalBio: null,
      photoUrl: null,
    });

    request.flush({});
    expect(component.teacherSuccess()).toBe(true);
    expect(component.teacherSubmitting()).toBe(false);
  });

  it('handles onboarding API errors with detail field', () => {
    localStorage.setItem('authToken', 'teacher-token');
    component.teacherName.set('Jordan Lee');
    component.teacherEmail.set('jordan@example.com');
    component.teacherQualification.set('M.Ed');
    component.teacherDept.set('Mathematics');

    component.onTeacherSubmit(new Event('submit'));

    const request = httpTesting.expectOne('/api/v1/faculty/onboard');
    request.flush(
      { detail: 'Email already registered' },
      { status: 409, statusText: 'Conflict' },
    );

    expect(component.teacherError()).toBe('Email already registered');
    expect(component.teacherSubmitting()).toBe(false);
  });

  it('handles onboarding API errors without detail field', () => {
    localStorage.setItem('authToken', 'teacher-token');
    component.teacherName.set('Jordan Lee');
    component.teacherEmail.set('jordan@example.com');
    component.teacherQualification.set('M.Ed');
    component.teacherDept.set('Mathematics');

    component.onTeacherSubmit(new Event('submit'));

    const request = httpTesting.expectOne('/api/v1/faculty/onboard');
    request.error(new ProgressEvent('error'), { status: 500, statusText: 'Server Error' });

    expect(component.teacherError()).toBe('Teacher onboarding could not be completed.');
    expect(component.teacherSubmitting()).toBe(false);
  });

  it('handles photo selection and converts it to base64', () => {
    const mockFile = new File(['photo'], 'photo.jpg', { type: 'image/jpeg' });
    const event = { target: { files: [mockFile] } } as unknown as Event;

    component.onPhotoSelected(event);

    expect(component.teacherPhoto()).toBe(mockFile);
    expect(component.teacherPhotoName()).toBe('photo.jpg');
  });

  it('removes the selected photo', () => {
    component.teacherPhoto.set(new File(['photo'], 'photo.jpg'));
    component.teacherPhotoUrl.set('data:image/jpeg;base64,abc123');
    component.teacherPhotoName.set('photo.jpg');

    component.removePhoto();

    expect(component.teacherPhoto()).toBeNull();
    expect(component.teacherPhotoUrl()).toBeNull();
    expect(component.teacherPhotoName()).toBe('');
  });

  it('adds and removes uploaded documents', () => {
    const file = new File(['hello'], 'doc.txt', { type: 'text/plain' });
    const input = { files: [file], value: 'doc.txt' } as unknown as HTMLInputElement;

    component.docDescription.set('Transcript');
    component.onDocSelected({ target: input } as unknown as Event);
    expect(component.uploadedDocs().length).toBe(2);
    expect(component.uploadedDocs()[1].description).toBe('Transcript');
    expect(component.uploadedDocs()[1].fileName).toBe('doc.txt');

    const id = component.uploadedDocs()[1].id;
    component.removeDoc(id);
    expect(component.uploadedDocs().length).toBe(1);
  });

  it('uses default description when no description provided for document', () => {
    const file = new File(['hello'], 'doc.txt', { type: 'text/plain' });
    const input = { files: [file], value: 'doc.txt' } as unknown as HTMLInputElement;

    component.docDescription.set('');
    component.onDocSelected({ target: input } as unknown as Event);

    const addedDoc = component.uploadedDocs()[component.uploadedDocs().length - 1];
    expect(addedDoc.description).toBe('Supporting Document');
  });

  it('toggles edit mode for a document', () => {
    const docId = component.uploadedDocs()[0].id;

    component.toggleEditDoc(docId);
    expect(component.uploadedDocs()[0].isEditing).toBe(true);

    component.toggleEditDoc(docId);
    expect(component.uploadedDocs()[0].isEditing).toBe(false);
  });

  it('updates document description and exits edit mode', () => {
    const docId = component.uploadedDocs()[0].id;

    component.updateDocDescription(docId, 'New Description');

    const updatedDoc = component.uploadedDocs()[0];
    expect(updatedDoc.description).toBe('New Description');
    expect(updatedDoc.isEditing).toBe(false);
  });

  it('uses default description when updating with empty string', () => {
    const docId = component.uploadedDocs()[0].id;

    component.updateDocDescription(docId, '');

    expect(component.uploadedDocs()[0].description).toBe('Supporting Document');
  });

  it('resets the entire onboarding form', () => {
    component.teacherName.set('Jordan Lee');
    component.teacherEmail.set('jordan@example.com');
    component.teacherContact.set('555-0101');
    component.teacherQualification.set('M.Ed');
    component.teacherDept.set('Mathematics');
    component.teacherBio.set('Math teacher');
    component.docDescription.set('Transcript');
    component.teacherSuccess.set(true);
    component.teacherError.set('Some error');
    component.teacherPhoto.set(new File(['photo'], 'photo.jpg'));
    component.teacherPhotoUrl.set('data:image/jpeg;base64,abc123');
    component.teacherPhotoName.set('photo.jpg');

    component.resetTeacherForm();

    expect(component.teacherName()).toBe('');
    expect(component.teacherEmail()).toBe('');
    expect(component.teacherContact()).toBe('');
    expect(component.teacherQualification()).toBe('');
    expect(component.teacherDept()).toBe('');
    expect(component.teacherBio()).toBe('');
    expect(component.docDescription()).toBe('');
    expect(component.teacherSuccess()).toBe(false);
    expect(component.teacherError()).toBe('');
    expect(component.teacherPhoto()).toBeNull();
    expect(component.teacherPhotoUrl()).toBeNull();
    expect(component.teacherPhotoName()).toBe('');
    expect(component.uploadedDocs().length).toBe(1);
    expect(component.uploadedDocs()[0].fileName).toBe('transcript_sterling.pdf');
  });

  it('navigates to home when cancel onboarding is called', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    component.cancelOnboarding();
    expect(navigateSpy).toHaveBeenCalledWith(['/']);
  });

  it('logs out and clears auth data', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    localStorage.setItem('authToken', 'token');
    localStorage.setItem('authUser', 'user-data');

    component.logout();

    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('authUser')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
