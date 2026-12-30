import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { SidebarService } from '../../services/sidebar.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  private sidebarService = inject(SidebarService);
  private auth = inject(AuthService);
  private router = inject(Router);

  public isOpen = this.sidebarService.isSidebarOpen;
  public isPinned = this.sidebarService.isPinned;
  public isMobile = this.sidebarService.isMobile;

  public onMouseEnter(): void {
    this.sidebarService.setHovered(true);
  }

  public onMouseLeave(): void {
    this.sidebarService.setHovered(false);
  }

  constructor() {
    this.sidebarService.setHovered(false);
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => {
        this.sidebarService.setHovered(false);
        if (this.sidebarService.isMobile()) {
          this.sidebarService.close();
        }
      });
  }

  public logout(): void {
    this.router.navigate(['/logout']);
  }
}
