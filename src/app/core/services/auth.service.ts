import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map, tap } from 'rxjs';

import { API_BASE_URL, apiEndpoints } from '../config/api.config';
import {
  LoginRequest,
  LoginResponse,
  StoredAuthSession,
  UserProfileDto,
} from '../models/auth.models';

export const AUTH_STORAGE_KEY = 'claims_workbench_auth_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly endpoints = apiEndpoints(inject(API_BASE_URL));

  private readonly sessionState = signal<StoredAuthSession | null>(this.readStoredSession());

  readonly currentUser = computed<UserProfileDto | null>(() => {
    const session = this.sessionState();
    if (!session || this.isExpired(session)) {
      return null;
    }
    return session.user;
  });

  readonly isAuthenticated = computed<boolean>(() => this.currentUser() !== null);
  readonly isAdmin = computed<boolean>(() => this.currentUser()?.role === 'ADMIN');
  readonly isContributor = computed<boolean>(() => this.currentUser()?.role === 'CONTRIBUTOR');

  login(credentials: LoginRequest): Observable<UserProfileDto> {
    return this.http.post<LoginResponse>(this.endpoints.auth.login, credentials).pipe(
      tap((response) => {
        const session: StoredAuthSession = {
          accessToken: response.accessToken,
          expiresAtEpochMs: Date.now() + response.expiresInSeconds * 1000,
          user: response.user,
        };
        this.persistSession(session);
      }),
      map((response) => response.user),
    );
  }

  loadCurrentUser(): Observable<UserProfileDto> {
    return this.http.get<UserProfileDto>(this.endpoints.auth.me).pipe(
      tap((user) => {
        const existing = this.sessionState();
        if (existing && !this.isExpired(existing)) {
          this.persistSession({ ...existing, user });
        }
      }),
    );
  }

  logout(redirectToLogin = false): void {
    this.sessionState.set(null);
    this.removeStoredSession();
    if (redirectToLogin) {
      void this.router.navigate(['/login']);
    }
  }

  getValidAccessToken(): string | null {
    const session = this.sessionState();
    if (!session) {
      return null;
    }
    if (this.isExpired(session)) {
      this.logout(false);
      return null;
    }
    return session.accessToken;
  }

  private isExpired(session: StoredAuthSession): boolean {
    return !Number.isFinite(session.expiresAtEpochMs) || session.expiresAtEpochMs <= Date.now();
  }

  private persistSession(session: StoredAuthSession): void {
    this.sessionState.set(session);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
      } catch {
        // Ignore storage quota or private browsing errors while keeping in-memory session active
      }
    }
  }

  private removeStoredSession(): void {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }

  private readStoredSession(): StoredAuthSession | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
      if (
        typeof parsed.accessToken !== 'string' ||
        parsed.accessToken.trim().length === 0 ||
        typeof parsed.expiresAtEpochMs !== 'number' ||
        !this.isValidUserProfile(parsed.user) ||
        parsed.expiresAtEpochMs <= Date.now()
      ) {
        this.removeStoredSession();
        return null;
      }
      return {
        accessToken: parsed.accessToken,
        expiresAtEpochMs: parsed.expiresAtEpochMs,
        user: parsed.user,
      };
    } catch {
      this.removeStoredSession();
      return null;
    }
  }

  private isValidUserProfile(user: unknown): user is UserProfileDto {
    if (!user || typeof user !== 'object') {
      return false;
    }
    const candidate = user as Partial<UserProfileDto>;
    return (
      typeof candidate.id === 'string' &&
      typeof candidate.name === 'string' &&
      typeof candidate.email === 'string' &&
      (candidate.role === 'ADMIN' || candidate.role === 'CONTRIBUTOR')
    );
  }
}
