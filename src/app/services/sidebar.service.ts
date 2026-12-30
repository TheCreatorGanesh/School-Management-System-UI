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
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.mediaQuery = window.matchMedia('(max-width: 767px)');

      const handleMatch = (mql: MediaQueryList | MediaQueryListEvent) => {
        const mobile = mql.matches;
        this.isMobile.set(mobile);
        this.isPinned.set(false);
        this.isHovered.set(false);
      };

      handleMatch(this.mediaQuery);
      if (typeof this.mediaQuery.addEventListener === 'function') {
        this.mediaQuery.addEventListener('change', handleMatch);
      } else if (
        typeof (
          this.mediaQuery as MediaQueryList & {
            addListener?: (listener: (ev: MediaQueryListEvent) => void) => void;
          }
        ).addListener === 'function'
      ) {
        (
          this.mediaQuery as MediaQueryList & {
            addListener?: (listener: (ev: MediaQueryListEvent) => void) => void;
          }
        ).addListener?.(handleMatch as (ev: MediaQueryListEvent) => void);
      }
    }
  }

  public toggle(): void {
    this.isPinned.update((val) => !val);
  }

  public close(): void {
    this.isPinned.set(false);
    this.isHovered.set(false);
  }

  public reset(): void {
    this.close();
  }

  public setHovered(hovered: boolean): void {
    if (!this.isMobile()) {
      this.isHovered.set(hovered);
    }
  }
}
