import { SidebarService } from './sidebar.service';

describe('SidebarService', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('tracks collapsed/hovered states correctly in desktop mode', () => {
    window.matchMedia = vi.fn().mockImplementation(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as typeof window.matchMedia;

    const service = new SidebarService();

    expect(service.isSidebarOpen()).toBe(false);

    service.toggle();
    expect(service.isPinned()).toBe(true);
    expect(service.isSidebarOpen()).toBe(true);

    service.setHovered(true);
    expect(service.isHovered()).toBe(true);
    expect(service.isSidebarOpen()).toBe(true);

    service.setHovered(false);
    expect(service.isHovered()).toBe(false);

    service.setHovered(true);
    service.close();
    expect(service.isPinned()).toBe(false);
    expect(service.isHovered()).toBe(false);
    expect(service.isSidebarOpen()).toBe(false);

    service.toggle();
    service.setHovered(true);
    service.reset();
    expect(service.isPinned()).toBe(false);
    expect(service.isHovered()).toBe(false);
    expect(service.isSidebarOpen()).toBe(false);
  });

  it('collapses pinned state when mobile mode is active', () => {
    window.matchMedia = vi.fn().mockImplementation(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) as typeof window.matchMedia;

    const service = new SidebarService();

    service.isPinned.set(true);
    service.isHovered.set(true);

    expect(service.isSidebarOpen()).toBe(true);

    service.setHovered(true);
    expect(service.isHovered()).toBe(true);
    expect(service.isSidebarOpen()).toBe(true);

    service.close();
    expect(service.isPinned()).toBe(false);
    expect(service.isSidebarOpen()).toBe(false);
  });
});
