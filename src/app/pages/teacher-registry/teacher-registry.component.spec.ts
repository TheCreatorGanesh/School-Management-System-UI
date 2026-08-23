import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { TeacherRegistryComponent } from './teacher-registry.component';

describe('TeacherRegistryComponent', () => {
  let component: TeacherRegistryComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TeacherRegistryComponent, HttpClientTestingModule, RouterTestingModule],
    });

    component = TestBed.createComponent(TeacherRegistryComponent).componentInstance;
  });

  it('should generate page numbers based on the total number of pages', () => {
    component.totalPages.set(3);
    component.currentPage.set(1);

    expect(component.pageNumbers()).toEqual([1, 2, 3]);
  });

  it('should correctly strip titles to generate initials', () => {
    // Call the private initials method using bracket notation
    const initials = (component as any).initials('Dr. Jane Smith');
    expect(initials).toBe('JS');
  });
});
