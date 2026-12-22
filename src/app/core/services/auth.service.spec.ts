import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { LoginResponse, StoredAuthSession, UserProfileDto } from '../models/auth.models';
import { AUTH_STORAGE_KEY, AuthService } from './auth.service';

describe('AuthService', () => {
  let httpMock: HttpTestingController;
  let router: Router;

  const adminUser: UserProfileDto = {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Aarav Mehta',
    email: 'admin@protectyou.insure',
    role: 'ADMIN',
    roleDisplayName: 'Admin',
    avatarUrl: 'https://api.dicebear.com/9.x/initials/svg?seed=AM',
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('logs in, persists session to localStorage, and updates signals', () => {
    const authService = TestBed.inject(AuthService);
    const loginResponse: LoginResponse = {
      accessToken: 'jwt-token-123',
      tokenType: 'Bearer',
      expiresInSeconds: 3600,
      user: adminUser,
    };

    let actualUser: UserProfileDto | undefined;
    authService
      .login({ email: 'admin@protectyou.insure', password: 'Admin@123' })
      .subscribe((user) => {
        actualUser = user;
      });

    const req = httpMock.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      email: 'admin@protectyou.insure',
      password: 'Admin@123',
    });
    req.flush(loginResponse);

    expect(actualUser).toEqual(adminUser);
    expect(authService.isAuthenticated()).toBe(true);
    expect(authService.isAdmin()).toBe(true);
    expect(authService.isContributor()).toBe(false);
    expect(authService.currentUser()).toEqual(adminUser);
    expect(authService.getValidAccessToken()).toBe('jwt-token-123');

    const stored = JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY) ?? '{}') as StoredAuthSession;
    expect(stored.accessToken).toBe('jwt-token-123');
    expect(stored.user.email).toBe('admin@protectyou.insure');
  });

  it('reloads current user profile and clears session on logout', () => {
    const authService = TestBed.inject(AuthService);
    authService
      .login({ email: 'admin@protectyou.insure', password: 'Admin@123' })
      .subscribe();
    httpMock.expectOne('/api/auth/login').flush({
      accessToken: 'jwt-token-123',
      tokenType: 'Bearer',
      expiresInSeconds: 3600,
      user: adminUser,
    } satisfies LoginResponse);

    const updatedUser: UserProfileDto = { ...adminUser, name: 'Aarav M.' };
    let reloaded: UserProfileDto | undefined;
    authService.loadCurrentUser().subscribe((user) => {
      reloaded = user;
    });

    const meReq = httpMock.expectOne('/api/auth/me');
    expect(meReq.request.method).toBe('GET');
    meReq.flush(updatedUser);

    expect(reloaded?.name).toBe('Aarav M.');
    expect(authService.currentUser()?.name).toBe('Aarav M.');

    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    authService.logout(true);

    expect(authService.isAuthenticated()).toBe(false);
    expect(authService.currentUser()).toBeNull();
    expect(authService.getValidAccessToken()).toBeNull();
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('hydrates valid stored session and discards corrupted or expired sessions', () => {
    const validStored: StoredAuthSession = {
      accessToken: 'persisted-token',
      expiresAtEpochMs: Date.now() + 60_000,
      user: {
        ...adminUser,
        role: 'CONTRIBUTOR',
        roleDisplayName: 'Contributor',
      },
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(validStored));

    const hydrated = TestBed.inject(AuthService);
    expect(hydrated.isAuthenticated()).toBe(true);
    expect(hydrated.isContributor()).toBe(true);
    expect(hydrated.getValidAccessToken()).toBe('persisted-token');

    TestBed.resetTestingModule();
    localStorage.setItem(AUTH_STORAGE_KEY, '{not-valid-json');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const corrupted = TestBed.inject(AuthService);
    expect(corrupted.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();

    TestBed.resetTestingModule();
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        accessToken: 'expired-token',
        expiresAtEpochMs: Date.now() - 1000,
        user: adminUser,
      } satisfies StoredAuthSession),
    );
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const expired = TestBed.inject(AuthService);
    expect(expired.isAuthenticated()).toBe(false);
    expect(expired.getValidAccessToken()).toBeNull();
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });
});
