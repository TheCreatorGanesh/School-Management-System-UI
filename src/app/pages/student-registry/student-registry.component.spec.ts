import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { StudentRegistryComponent } from './student-registry.component';

describe('StudentRegistryComponent', () => {
  let component: StudentRegistryComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [StudentRegistryComponent, HttpClientTestingModule, RouterTestingModule],
    });

    component = TestBed.createComponent(StudentRegistryComponent).componentInstance;
  });

  it('should generate page numbers based on the total number of pages', () => {
    component.totalPages.set(2);

    expect(component.pageNumbers()).toEqual([1, 2]);
  });
});
