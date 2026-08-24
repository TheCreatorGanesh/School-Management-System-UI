import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SidebarService } from '../../services/sidebar.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './header.component.html',
})
export class HeaderComponent implements OnInit {
  private sidebarService = inject(SidebarService);

  public userName = signal('Dr. Aris Thorne');
  public userRole = signal('Senior Registrar');
  public userInitials = signal('AT');

  public toggleSidebar(): void {
    this.sidebarService.toggle();
  }

  public ngOnInit(): void {
    const raw = localStorage.getItem('authUser');
    if (raw) {
      try {
        const user = JSON.parse(raw);
        const name = user.name || user.adminName || user.username;
        if (name) {
          this.userName.set(name);
          const initials = name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part: string) => part[0]?.toUpperCase() ?? '')
            .join('');
          if (initials) {
            this.userInitials.set(initials);
          }
        }
        if (user.role || user.adminRole) {
          this.userRole.set(user.role || user.adminRole);
        }
      } catch {
        // Fallback defaults
      }
    }
  }
}
