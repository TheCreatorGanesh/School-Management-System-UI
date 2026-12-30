import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { StudentDetailsComponent } from './student-details.component';

describe('StudentDetailsComponent', () => {
  let component: StudentDetailsComponent;
  let fixture: ComponentFixture<StudentDetailsComponent>;
  let httpTesting: HttpTestingController;
  let router: Router;
  let route: ActivatedRoute;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [StudentDetailsComponent, HttpClientTestingModule],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => 'ST-001' } } },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentDetailsComponent);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    route = TestBed.inject(ActivatedRoute);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('loads student details when a valid student id is present', () => {
    localStorage.setItem('authToken', 'token-123');
    component.ngOnInit();

    const request = httpTesting.expectOne('/api/v1/students/ST-001');
    request.flush({
      studentId: 'ST-001',
      name: 'Aisha Noor',
      status: 'ENROLLED',
      grade: 'Grade 9',
      subjectPerformance: [
        { subject: 'Math', percentage: 96 },
        { subject: 'Science', percentage: 84 },
      ],
    });

    expect(component.studentId()).toBe('ST-001');
    expect(component.student()?.name).toBe('Aisha Noor');
    expect(component.isLoading()).toBe(false);
  });

  it('sets an error and skips the request when there is no student id', () => {
    route.snapshot.paramMap.get = () => null;

    component.ngOnInit();

    expect(component.error()).toBe('No Student ID provided.');
    httpTesting.expectNone('/api/v1/students');
  });

  it('shows a login error when the auth token is missing', () => {
    localStorage.removeItem('authToken');
    route.snapshot.paramMap.get = () => 'ST-001';

    component.ngOnInit();

    expect(component.error()).toBe('Please log in to view the student details.');
    httpTesting.expectNone('/api/v1/students/ST-001');
  });

  it('handles failed student detail requests', () => {
    localStorage.setItem('authToken', 'token-123');
    component.ngOnInit();

    const request = httpTesting.expectOne('/api/v1/students/ST-001');
    request.flush({ detail: 'Student not found' }, { status: 404, statusText: 'Not Found' });

    expect(component.error()).toBe('Student not found');
    expect(component.isLoading()).toBe(false);
  });

  it('handles failed student detail requests without a detail field', () => {
    localStorage.setItem('authToken', 'token-123');
    component.ngOnInit();

    const request = httpTesting.expectOne('/api/v1/students/ST-001');
    request.error(new ProgressEvent('error'), { status: 500, statusText: 'Server Error' });

    expect(component.error()).toBe('Unable to load student details right now.');
    expect(component.isLoading()).toBe(false);
  });

  it('returns proper status labels for all status values', () => {
    expect(component.getStatusClass('ENROLLED')).toBe('bg-green-100 text-green-800');
    expect(component.getStatusClass('PENDING')).toBe('bg-orange-100 text-orange-800');
    expect(component.getStatusClass('ON_LEAVE')).toBe('bg-blue-100 text-blue-800');
    expect(component.getStatusClass('GRADUATED')).toBe('bg-slate-100 text-slate-800');
    expect(component.getStatusClass('UNKNOWN' as any)).toBe('bg-slate-100 text-slate-800');
  });

  it('returns proper status text for all status values', () => {
    expect(component.getStatusText('ENROLLED')).toBe('Enrolled');
    expect(component.getStatusText('PENDING')).toBe('Pending');
    expect(component.getStatusText('ON_LEAVE')).toBe('On Leave');
    expect(component.getStatusText('GRADUATED')).toBe('Graduated');
    expect(component.getStatusText('UNKNOWN' as any)).toBe('UNKNOWN');
  });

  it('returns correct letter grades for various percentages', () => {
    expect(component.getLetterGrade(98)).toBe('A+');
    expect(component.getLetterGrade(95)).toBe('A+');
    expect(component.getLetterGrade(92)).toBe('A');
    expect(component.getLetterGrade(85)).toBe('B+');
    expect(component.getLetterGrade(80)).toBe('B');
    expect(component.getLetterGrade(75)).toBe('C+');
    expect(component.getLetterGrade(72)).toBe('C');
    expect(component.getLetterGrade(65)).toBe('D');
    expect(component.getLetterGrade(59)).toBe('F');
  });

  it('calculates GPA correctly for various subject combinations', () => {
    const subjects1 = [
      { subject: 'Math', percentage: 95 },
      { subject: 'English', percentage: 89 },
    ];
    expect(component.calculateGPA(subjects1)).toBe('3.65');

    const subjects2 = [
      { subject: 'Math', percentage: 98 },
      { subject: 'Science', percentage: 94 },
      { subject: 'History', percentage: 87 },
    ];
    expect(component.calculateGPA(subjects2)).toBe('3.67');

    expect(component.calculateGPA([])).toBe('0.00');
    expect(component.calculateGPA(null as any)).toBe('0.00');
  });

  it('calculates GPA with edge case percentages', () => {
    const subjects = [
      { subject: 'Low', percentage: 55 },
      { subject: 'High', percentage: 98 },
    ];
    const gpa = component.calculateGPA(subjects);
    expect(gpa).toBe('2.00');
  });

  it('returns correct initials from names with various formats', () => {
    expect(component.getInitials('Aisha Noor')).toBe('AN');
    expect(component.getInitials('John')).toBe('J');
    expect(component.getInitials('Alice Marie Thompson')).toBe('AM');
    expect(component.getInitials('   ')).toBe('');
    expect(component.getInitials('')).toBe('');
  });

  it('logs out and clears auth data', () => {
    const navigateSpy = vi.spyOn(router, 'navigate');
    localStorage.setItem('authToken', 'token');
    localStorage.setItem('authUser', JSON.stringify({ name: 'Aisha' }));

    component.logout();

    expect(localStorage.getItem('authToken')).toBeNull();
    expect(localStorage.getItem('authUser')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
