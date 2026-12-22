import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';

import { StoredAuthSession } from '../models/auth.models';
import { AUTH_STORAGE_KEY } from '../services/auth.service';
import { authGuard, guestOnlyGuard } from './auth.guards';

describe('authGuard and guestOnlyGuard', () => {
  const dummyRoute = {} as ActivatedRouteSnapshot;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('redirects unauthenticated requests to /login with redirect param and allows authenticated access', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const router = TestBed.inject(Router);
    const state = { url: '/claims/new' } as RouterStateSnapshot;

    const unauthResult = TestBed.runInInjectionContext(() => authGuard(dummyRoute, state));
    expect(unauthResult).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(unauthResult as UrlTree)).toBe('/login?redirect=%2Fclaims%2Fnew');

    TestBed.resetTestingModule();
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        accessToken: 'jwt-token',
        expiresAtEpochMs: Date.now() + 60_000,
        user: {
          id: '1',
          name: 'Aarav Mehta',
          email: 'admin@protectyou.insure',
          role: 'ADMIN',
          roleDisplayName: 'Admin',
          avatarUrl: null,
        },
      } satisfies StoredAuthSession),
    );
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    const authResult = TestBed.runInInjectionContext(() => authGuard(dummyRoute, state));
    expect(authResult).toBe(true);
  });

  it('allows guests on /login and redirects authenticated users to /dashboard', () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const guestState = { url: '/login' } as RouterStateSnapshot;

    const guestResult = TestBed.runInInjectionContext(() => guestOnlyGuard(dummyRoute, guestState));
    expect(guestResult).toBe(true);

    TestBed.resetTestingModule();
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        accessToken: 'jwt-token',
        expiresAtEpochMs: Date.now() + 60_000,
        user: {
          id: '2',
          name: 'Maya Lin',
          email: 'contributor@protectyou.insure',
          role: 'CONTRIBUTOR',
          roleDisplayName: 'Contributor',
          avatarUrl: null,
        },
      } satisfies StoredAuthSession),
    );
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const router = TestBed.inject(Router);

    const signedInResult = TestBed.runInInjectionContext(() =>
      guestOnlyGuard(dummyRoute, guestState),
    );
    expect(signedInResult).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(signedInResult as UrlTree)).toBe('/dashboard');
  });
});
