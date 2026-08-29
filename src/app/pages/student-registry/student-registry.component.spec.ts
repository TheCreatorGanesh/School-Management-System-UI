import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { StudentRegistryComponent } from './student-registry.component';

describe('StudentRegistryComponent', () => {
  let component: StudentRegistryComponent;
  let fixture: ComponentFixture<StudentRegistryComponent>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [StudentRegistryComponent, HttpClientTestingModule, RouterTestingModule],
    }).compileComponents();

    fixture = TestBed.createComponent(StudentRegistryComponent);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should generate page numbers based on the total number of pages', () => {
    component.totalPages.set(2);
    expect(component.pageNumbers()).toEqual([1, 2]);
    component.currentPage.set(5);
    component.totalPages.set(7);
    expect(component.pageNumbers()).toEqual([5, 6, 7]);
  });

  it('loads students and maps the response into display data', () => {
    localStorage.setItem('authToken', 'token-123');
    fixture.detectChanges();

    const request = httpTesting.expectOne((req) => {
      return (
        req.url === '/api/v1/students' &&
        req.params.get('page') === '1' &&
        req.params.get('limit') === '8' &&
        req.headers.get('Authorization') === 'Bearer token-123'
      );
    });

    request.flush({
      students: [
        {
          name: 'Alice Johnson',
          studentId: 'ST-001',
          gradeClass: 'Grade 10',
          enrollmentDate: '2024-01-01',
          status: 'Active',
        },
      ],
      totalStudents: 1,
      page: 1,
      pageSize: 8,
      totalPages: 1,
    });

    expect(component.students().length).toBe(1);
    expect(component.students()[0].initials).toBe('AJ');
    expect(component.statusClass('Pending')).toContain('orange');
    expect(component.visibleRangeStart()).toBe(1);
    expect(component.visibleRangeEnd()).toBe(1);
  });

  it('shows an error when no auth token exists', () => {
    fixture.detectChanges();

    expect(component.error()).toBe('Please log in to view the registry.');
  });

  it('updates the active filter and resets to page one', () => {
    localStorage.setItem('authToken', 'token-123');
    component.setFilter('Active');

    const request = httpTesting.expectOne((req) => {
      return req.url === '/api/v1/students' && req.params.get('status') === 'Active';
    });
    request.flush({
      students: [],
      totalStudents: 0,
      page: 1,
      pageSize: 8,
      totalPages: 1,
    });

    expect(component.activeFilter()).toBe('Active');
    expect(component.currentPage()).toBe(1);
  });

  it('respects the page setter and status class fallback', () => {
    localStorage.setItem('authToken', 'token-123');
    component.totalPages.set(3);
    component.setPage(2);

    const request = httpTesting.expectOne(
      (req) => req.url === '/api/v1/students' && req.params.get('page') === '2',
    );
    request.flush({ students: [], totalStudents: 0, page: 2, pageSize: 8, totalPages: 3 });

    expect(component.currentPage()).toBe(2);
    expect(component.statusClass('On Leave')).toContain('blue');
    expect(component.statusClass('Unknown' as any)).toContain('slate');
  });

  it('handles an API error when loading students fails', () => {
    localStorage.setItem('authToken', 'token-123');
    fixture.detectChanges();

    const request = httpTesting.expectOne((req) => {
      return (
        req.url === '/api/v1/students' &&
        req.params.get('page') === '1' &&
        req.params.get('limit') === '8'
      );
    });
    request.flush({ detail: 'Server issue' }, { status: 500, statusText: 'Internal Server Error' });

    expect(component.error()).toBe('Server issue');
    expect(component.isLoading()).toBe(false);
  });
});
