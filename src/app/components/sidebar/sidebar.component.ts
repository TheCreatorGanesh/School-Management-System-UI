import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  constructor(private auth: AuthService, private router: Router) { }

  public logout(): void {
    this.auth.logout();
    localStorage.removeItem('authUser');
    this.router.navigate(['/login']);
  }
}
