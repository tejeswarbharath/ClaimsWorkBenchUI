import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { StoredAuthSession, UserProfileDto } from '../core/models/auth.models';
import { AUTH_STORAGE_KEY, AuthService } from '../core/services/auth.service';
import { NotificationService } from '../core/services/notification.service';
import { AppShellComponent } from './app-shell.component';

describe('AppShellComponent', () => {
  let fixture: ComponentFixture<AppShellComponent>;
  let authService: AuthService;
  let notificationService: NotificationService;
  let router: Router;

  const contributorUser: UserProfileDto = {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Maya Lin',
    email: 'contributor@protectyou.insure',
    role: 'CONTRIBUTOR',
    roleDisplayName: 'Contributor',
    avatarUrl: 'https://api.dicebear.com/9.x/initials/svg?seed=ML',
  };

  beforeEach(async () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        accessToken: 'jwt-contributor',
        expiresAtEpochMs: Date.now() + 60_000,
        user: contributorUser,
      } satisfies StoredAuthSession),
    );

    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AppShellComponent);
    authService = TestBed.inject(AuthService);
    notificationService = TestBed.inject(NotificationService);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders ProtectYou branding, primary navigation links, user info, and footer copyright', () => {
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('ProtectYou Insurance');
    expect(el.textContent).toContain('Claims Workbench');
    expect(el.querySelector('[data-testid="nav-dashboard"]')?.getAttribute('href')).toBe(
      '/dashboard',
    );
    expect(el.querySelector('[data-testid="nav-new-claim"]')?.getAttribute('href')).toBe(
      '/claims/new',
    );
    expect(el.textContent).toContain('Maya Lin');
    expect(el.textContent).toContain('Contributor');
    expect(el.querySelector('footer')?.textContent).toContain('ProtectYou Insurance');
  });

  it('opens and closes the user dropdown via click, hover, and Escape, and handles logout', () => {
    const el = fixture.nativeElement as HTMLElement;
    const trigger = el.querySelector('[data-testid="user-menu-trigger"]') as HTMLButtonElement;
    const menuWrapper = el.querySelector('[data-testid="user-menu"]') as HTMLElement;

    expect(el.querySelector('[data-testid="user-menu-dropdown"]')).toBeNull();

    trigger.click();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="user-menu-dropdown"]')).not.toBeNull();
    expect(el.querySelector('[data-testid="menu-user-profile"]')?.getAttribute('href')).toBe(
      '/profile',
    );

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="user-menu-dropdown"]')).toBeNull();

    menuWrapper.dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="user-menu-dropdown"]')).not.toBeNull();

    // Clicking trigger while opened by hover pins the menu open instead of immediately closing it
    trigger.click();
    fixture.detectChanges();
    expect(el.querySelector('[data-testid="user-menu-dropdown"]')).not.toBeNull();

    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const logoutBtn = el.querySelector('[data-testid="menu-logout"]') as HTMLButtonElement;
    logoutBtn.click();
    fixture.detectChanges();

    expect(authService.isAuthenticated()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
    expect(el.querySelector('[data-testid="user-menu-dropdown"]')).toBeNull();
  });

  it('renders and dismisses global notification banners', () => {
    notificationService.showError('Forbidden action', 'Access Denied', 0);
    fixture.detectChanges();

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alert?.textContent).toContain('Forbidden action');

    const dismissBtn = alert?.querySelector('button') as HTMLButtonElement;
    dismissBtn.click();
    fixture.detectChanges();

    expect(notificationService.notifications()).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });
});
