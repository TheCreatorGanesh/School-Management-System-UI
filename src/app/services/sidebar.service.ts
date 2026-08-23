import { Injectable, signal, computed } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class SidebarService {
  public isPinned = signal(false);
  public isHovered = signal(false);
  public isMobile = signal(false);
  private mediaQuery: MediaQueryList | null = null;

  public isSidebarOpen = computed(() => {
    if (this.isMobile()) {
      return this.isPinned();
    }
    return this.isPinned() || this.isHovered();
  });

  constructor() {
    if (typeof window !== 'undefined') {
      this.mediaQuery = window.matchMedia('(max-width: 767px)');
      
      const handleMatch = (mql: MediaQueryList | MediaQueryListEvent) => {
        const mobile = mql.matches;
        this.isMobile.set(mobile);
        this.isPinned.set(false);
        this.isHovered.set(false);
      };
      
      handleMatch(this.mediaQuery);
      this.mediaQuery.addEventListener('change', handleMatch);
    }
  }

  public toggle(): void {
    this.isPinned.update(val => !val);
  }

  public close(): void {
    this.isPinned.set(false);
  }

  public setHovered(hovered: boolean): void {
    if (!this.isMobile()) {
      this.isHovered.set(hovered);
    }
  }
}
