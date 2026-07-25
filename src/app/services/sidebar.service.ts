import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SidebarService {
  public isSidebarOpen = signal(false);
  public isMobile = signal(false);
  private mediaQuery: MediaQueryList | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.mediaQuery = window.matchMedia('(max-width: 767px)');
      
      const handleMatch = (mql: MediaQueryList | MediaQueryListEvent) => {
        const mobile = mql.matches;
        this.isMobile.set(mobile);
        this.isSidebarOpen.set(!mobile);
      };
      
      handleMatch(this.mediaQuery);
      this.mediaQuery.addEventListener('change', handleMatch);
    }
  }

  public toggle(): void {
    this.isSidebarOpen.update(val => !val);
  }

  public close(): void {
    this.isSidebarOpen.set(false);
  }
}
