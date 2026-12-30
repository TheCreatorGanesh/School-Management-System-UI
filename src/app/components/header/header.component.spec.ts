import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { HeaderComponent } from './header.component';
import { SidebarService } from '../../services/sidebar.service';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let component: HeaderComponent;
  let sidebarService: SidebarService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HeaderComponent, RouterTestingModule],
      providers: [SidebarService],
    }).compileComponents();

    fixture = TestBed.createComponent(HeaderComponent);
    component = fixture.componentInstance;
    sidebarService = TestBed.inject(SidebarService);
    fixture.detectChanges();
  });

  it('uses default values when no authUser is stored', () => {
    expect(component.userName()).toBe('Dr. Aris Thorne');
    expect(component.userRole()).toBe('Senior Registrar');
    expect(component.userInitials()).toBe('AT');
  });

  it('reads the profile from localStorage and updates the header', () => {
    localStorage.setItem(
      'authUser',
      JSON.stringify({ name: 'Jane Doe', role: 'Academic Director', username: 'jane' }),
    );

    component.ngOnInit();

    expect(component.userName()).toBe('Jane Doe');
    expect(component.userRole()).toBe('Academic Director');
    expect(component.userInitials()).toBe('JD');
  });

  it('toggles the sidebar state', () => {
    const toggleSpy = vi.spyOn(sidebarService, 'toggle');

    component.toggleSidebar();

    expect(toggleSpy).toHaveBeenCalled();
  });
});
