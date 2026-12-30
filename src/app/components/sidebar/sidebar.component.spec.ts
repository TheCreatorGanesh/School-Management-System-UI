import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { SidebarComponent } from './sidebar.component';
import { SidebarService } from '../../services/sidebar.service';

describe('SidebarComponent', () => {
  let fixture: ComponentFixture<SidebarComponent>;
  let component: SidebarComponent;
  let sidebarService: SidebarService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SidebarComponent, RouterTestingModule],
      providers: [SidebarService],
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
    sidebarService = TestBed.inject(SidebarService);
    fixture.detectChanges();
  });

  it('updates hover state on mouse enter and mouse leave', () => {
    component.onMouseEnter();
    expect(sidebarService.isHovered()).toBe(true);

    component.onMouseLeave();
    expect(sidebarService.isHovered()).toBe(false);
  });

  it('navigates to logout route', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate');

    component.logout();

    expect(navigateSpy).toHaveBeenCalledWith(['/logout']);
  });

  it('resets hover state on navigation end', async () => {
    const router = TestBed.inject(Router);
    sidebarService.setHovered(true);
    expect(sidebarService.isHovered()).toBe(true);

    await router.navigateByUrl('/');
    fixture.detectChanges();

    expect(sidebarService.isHovered()).toBe(false);
  });
});
