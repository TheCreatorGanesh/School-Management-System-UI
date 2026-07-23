import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './header.component.html',
})
export class HeaderComponent implements OnInit {
  public userName = signal('Dr. Aris Thorne');
  public userRole = signal('Senior Registrar');
  public userInitials = signal('AT');

  public ngOnInit(): void {
    const raw = localStorage.getItem('authUser');
    if (raw) {
      try {
        const user = JSON.parse(raw);
        const name = user.adminName || user.name || user.username;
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
        if (user.adminRole || user.role) {
          this.userRole.set(user.adminRole || user.role);
        }
      } catch {
        // Fallback defaults
      }
    }
  }
}
