import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../components/sidebar/sidebar.component';
import { HeaderComponent } from '../components/header/header.component';
import { SidebarService } from '../services/sidebar.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, HeaderComponent],
  template: `
    <app-sidebar></app-sidebar>
    <div
      [class.md:ml-64]="isPinned()"
      [class.md:ml-20]="!isPinned()"
      class="sidebar-transition flex flex-col min-h-screen bg-background"
    >
      <app-header></app-header>
      <router-outlet></router-outlet>
    </div>

    <!-- Mobile Backdrop -->
    @if (isMobile() && isSidebarOpen()) {
      <div
        (click)="closeSidebar()"
        class="fixed inset-0 bg-black/40 z-30 md:hidden"
      ></div>
    }
  `,
})
export class MainLayoutComponent {
  private sidebarService = inject(SidebarService);

  public isSidebarOpen = this.sidebarService.isSidebarOpen;
  public isPinned = this.sidebarService.isPinned;
  public isMobile = this.sidebarService.isMobile;

  public closeSidebar(): void {
    this.sidebarService.close();
  }
}
