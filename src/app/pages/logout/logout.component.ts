import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-logout',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center p-4"
    >
      <div
        class="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl p-8 max-w-md w-full text-center flex flex-col items-center space-y-4"
      >
        <div
          class="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center animate-pulse"
        >
          <span class="material-symbols-outlined text-3xl">logout</span>
        </div>
        <div>
          <h2 class="text-xl font-bold text-slate-800 dark:text-white">Signing Out</h2>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Securing your session and redirecting to login...
          </p>
        </div>
        <div
          class="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mt-2"
        ></div>
      </div>
    </div>
  `,
})
export class LogoutComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  public ngOnInit(): void {
    this.auth.logout();
    setTimeout(() => {
      this.router.navigate(['/login']);
    }, 600);
  }
}
