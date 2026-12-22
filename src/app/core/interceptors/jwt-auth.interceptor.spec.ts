import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { LoginResponse, StoredAuthSession, UserProfileDto } from '../models/auth.models';
import { AUTH_STORAGE_KEY, AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { jwtAuthInterceptor } from './jwt-auth.interceptor';

describe('jwtAuthInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let notificationService: NotificationService;
  let router: Router;

  const sampleUser: UserProfileDto = {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Aarav Mehta',
    email: 'admin@protectyou.insure',
    role: 'ADMIN',
    roleDisplayName: 'Admin',
    avatarUrl: null,
  };

  beforeEach(() => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        accessToken: 'valid-jwt-token',
        expiresAtEpochMs: Date.now() + 60_000,
        user: sampleUser,
      } satisfies StoredAuthSession),
    );

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([jwtAuthInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    notificationService = TestBed.inject(NotificationService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('attaches Bearer token to protected /api calls but skips /api/auth/login and external URLs', () => {
    http.get('/api/claims').subscribe();
    const claimsReq = httpMock.expectOne('/api/claims');
    expect(claimsReq.request.headers.get('Authorization')).toBe('Bearer valid-jwt-token');
    claimsReq.flush({});

    http
      .post<LoginResponse>('/api/auth/login', {
        email: 'admin@protectyou.insure',
        password: 'Admin@123',
      })
      .subscribe();
    const loginReq = httpMock.expectOne('/api/auth/login');
    expect(loginReq.request.headers.has('Authorization')).toBe(false);
    loginReq.flush({});

    http.get('https://example.com/public.json').subscribe();
    const externalReq = httpMock.expectOne('https://example.com/public.json');
    expect(externalReq.request.headers.has('Authorization')).toBe(false);
    externalReq.flush({});
  });

  it('logs out and notifies on 401 for protected endpoints without intercepting login 401s', () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    http.post('/api/auth/login', { email: 'a@b.com', password: 'bad' }).subscribe({
      error: () => {
        // handled by login component
      },
    });
    httpMock.expectOne('/api/auth/login').flush(
      {
        timestamp: '2026-12-22T12:00:00Z',
        status: 401,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED',
        message: 'Invalid email or password',
        path: '/api/auth/login',
        fieldErrors: [],
      },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(authService.isAuthenticated()).toBe(true);
    expect(notificationService.notifications()).toHaveLength(0);
    expect(navigateSpy).not.toHaveBeenCalled();

    http.get('/api/auth/me').subscribe({
      error: () => {
        // expected
      },
    });
    httpMock.expectOne('/api/auth/me').flush(
      {
        timestamp: '2026-12-22T12:00:00Z',
        status: 401,
        error: 'Unauthorized',
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired authentication token',
        path: '/api/auth/me',
        fieldErrors: [],
      },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(authService.isAuthenticated()).toBe(false);
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
    expect(notificationService.notifications()).toHaveLength(1);
    expect(notificationService.notifications()[0].kind).toBe('error');
  });

  it('publishes error/warning notifications on 403, 409, and 412 API responses', () => {
    http.put('/api/claims/123', {}).subscribe({ error: () => {} });
    httpMock.expectOne('/api/claims/123').flush(
      {
        timestamp: '2026-12-22T12:00:00Z',
        status: 403,
        error: 'Forbidden',
        code: 'FORBIDDEN',
        message: 'Contributor can only edit claims in SUBMITTED status',
        path: '/api/claims/123',
        fieldErrors: [],
      },
      { status: 403, statusText: 'Forbidden' },
    );

    http.put('/api/claims/456', {}).subscribe({ error: () => {} });
    httpMock.expectOne('/api/claims/456').flush(
      {
        timestamp: '2026-12-22T12:00:00Z',
        status: 409,
        error: 'Conflict',
        code: 'CONFLICT',
        message: 'Claim version mismatch',
        path: '/api/claims/456',
        fieldErrors: [],
      },
      { status: 409, statusText: 'Conflict' },
    );

    http.put('/api/claims/789', {}).subscribe({ error: () => {} });
    httpMock.expectOne('/api/claims/789').flush(
      {
        timestamp: '2026-12-22T12:00:00Z',
        status: 412,
        error: 'Precondition Failed',
        code: 'PRECONDITION_FAILED',
        message: 'ETag precondition failed',
        path: '/api/claims/789',
        fieldErrors: [],
      },
      { status: 412, statusText: 'Precondition Failed' },
    );

    const notices = notificationService.notifications();
    expect(notices).toHaveLength(3);
    expect(notices[0].kind).toBe('error');
    expect(notices[0].message).toContain('SUBMITTED');
    expect(notices[1].kind).toBe('warning');
    expect(notices[1].message).toContain('version mismatch');
    expect(notices[2].kind).toBe('warning');
    expect(notices[2].title).toContain('412');
    expect(notices[2].message).toContain('precondition failed');
  });
});
