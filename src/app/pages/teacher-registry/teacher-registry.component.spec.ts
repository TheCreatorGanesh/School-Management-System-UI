import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { TeacherRegistryComponent } from './teacher-registry.component';

describe('TeacherRegistryComponent', () => {
  let component: TeacherRegistryComponent;
  let fixture: ComponentFixture<TeacherRegistryComponent>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TeacherRegistryComponent, HttpClientTestingModule, RouterTestingModule],
    }).compileComponents();

    fixture = TestBed.createComponent(TeacherRegistryComponent);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should generate page numbers based on the total number of pages', () => {
    component.totalPages.set(3);
    component.currentPage.set(1);

    expect(component.pageNumbers()).toEqual([1, 2, 3]);
  });

  it('should correctly strip titles to generate initials', () => {
    const initials = (component as any).initials('Dr. Jane Smith');
    expect(initials).toBe('JS');
    expect((component as any).initials('  ')).toBe('');
  });

  it('loads teachers and maps the API payload to display records', () => {
    localStorage.setItem('authToken', 'token-456');
    fixture.detectChanges();

    const request = httpTesting.expectOne((req) => {
      return (
        req.url === '/api/v1/faculty' &&
        req.params.get('page') === '1' &&
        req.params.get('limit') === '8' &&
        req.headers.get('Authorization') === 'Bearer token-456'
      );
    });

    request.flush({
      teachers: [
        {
          employeeId: 'T-1',
          name: 'Prof. Jane Smith',
          email: 'jane@example.com',
          contact: '222-2222',
          qualification: 'MBA',
          department: 'Math',
          status: 'Active',
          photoUrl: null,
          username: 'jane',
        },
      ],
      totalTeachers: 1,
      page: 1,
      pageSize: 8,
      totalPages: 1,
    });

    expect(component.teachers().length).toBe(1);
    expect(component.teachers()[0].initials).toBe('JS');
    expect(component.statusClass('Onboarding')).toContain('f57f17');
    expect(component.visibleRangeStart()).toBe(1);
    expect(component.visibleRangeEnd()).toBe(1);
  });

  it('shows an auth error when the user is not logged in', () => {
    fixture.detectChanges();

    expect(component.error()).toBe('Please log in to view the registry.');
  });

  it('updates the search query and resets the page', () => {
    localStorage.setItem('authToken', 'token-456');
    const event = { target: { value: 'jane' } } as unknown as Event;

    component.onSearch(event);

    const request = httpTesting.expectOne((req) => {
      return req.url === '/api/v1/faculty' && req.params.get('search') === 'jane';
    });
    request.flush({
      teachers: [],
      totalTeachers: 0,
      page: 1,
      pageSize: 8,
      totalPages: 1,
    });

    expect(component.searchQuery()).toBe('jane');
    expect(component.currentPage()).toBe(1);
  });

  it('handles department and status filters and page boundaries', () => {
    localStorage.setItem('authToken', 'token-456');
    component.totalPages.set(4);
    component.setPage(2);
    const pageRequest = httpTesting.expectOne(
      (req) => req.url === '/api/v1/faculty' && req.params.get('page') === '2',
    );
    pageRequest.flush({ teachers: [], totalTeachers: 0, page: 2, pageSize: 8, totalPages: 4 });
    expect(component.currentPage()).toBe(2);

    component.activeStatus.set('On Leave');
    const statusEvent = { target: { value: 'On Leave' } } as unknown as Event;
    component.setStatus(statusEvent);
    const statusRequest = httpTesting.expectOne(
      (req) => req.url === '/api/v1/faculty' && req.params.get('status') === 'On Leave',
    );
    statusRequest.flush({ teachers: [], totalTeachers: 0, page: 1, pageSize: 8, totalPages: 1 });

    const departmentEvent = { target: { value: 'Math' } } as unknown as Event;
    component.setDepartment(departmentEvent);
    const deptRequest = httpTesting.expectOne(
      (req) => req.url === '/api/v1/faculty' && req.params.get('department') === 'Math',
    );
    deptRequest.flush({ teachers: [], totalTeachers: 0, page: 1, pageSize: 8, totalPages: 1 });

    expect(component.statusClass('On Leave')).toContain('slate');
    expect(component.statusClass('Unknown' as any)).toContain('slate');
  });

  it('surfaced API errors for failed teacher loads', () => {
    localStorage.setItem('authToken', 'token-456');
    fixture.detectChanges();
    const request = httpTesting.expectOne((req) => {
      return (
        req.url === '/api/v1/faculty' &&
        req.params.get('page') === '1' &&
        req.params.get('limit') === '8'
      );
    });
    request.flush(
      { detail: 'Faculty unavailable' },
      { status: 503, statusText: 'Service Unavailable' },
    );

    expect(component.error()).toBe('Faculty unavailable');
    expect(component.isLoading()).toBe(false);
  });
});
