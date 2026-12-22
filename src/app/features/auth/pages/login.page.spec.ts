import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';

import { AUTH_STORAGE_KEY } from '../../../core/auth/auth.service';
import { LoginResponse } from '../../../core/models/auth.models';
import { LoginPage } from './login.page';

describe('LoginPage', () => {
  let fixture: ComponentFixture<LoginPage>;
  let component: LoginPage;
  let httpMock: HttpTestingController;
  let router: Router;

  function setup(queryParams: Record<string, string> = {}) {
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(queryParams),
            },
          },
        },
      ],
    });

    fixture = TestBed.createComponent(LoginPage);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  }

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('validates email and password before sending login request', () => {
    setup();
    const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    formEl.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(component.form.invalid).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Email address is required.');
    expect(fixture.nativeElement.textContent).toContain('Password is required.');
    httpMock.expectNone('/api/auth/login');
  });

  it('quick-fills seeded Admin and Contributor accounts and navigates on successful login', async () => {
    setup({ redirect: '/claims/new' });
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    const contributorBtn = fixture.nativeElement.querySelector(
      '[data-testid="quick-fill-contributor"]',
    ) as HTMLButtonElement;
    contributorBtn.click();
    fixture.detectChanges();

    expect(component.form.getRawValue()).toEqual({
      email: 'contributor@protectyou.insure',
      password: 'Contributor@123',
    });

    const adminBtn = fixture.nativeElement.querySelector(
      '[data-testid="quick-fill-admin"]',
    ) as HTMLButtonElement;
    adminBtn.click();
    fixture.detectChanges();

    expect(component.form.getRawValue()).toEqual({
      email: 'admin@protectyou.insure',
      password: 'Admin@123',
    });

    component.onSubmit();
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/auth/login');
    req.flush({
      accessToken: 'jwt-admin',
      tokenType: 'Bearer',
      expiresInSeconds: 3600,
      user: {
        id: '11111111-1111-1111-1111-111111111111',
        name: 'Aarav Mehta',
        email: 'admin@protectyou.insure',
        role: 'ADMIN',
        roleDisplayName: 'Admin',
        avatarUrl: null,
      },
    } satisfies LoginResponse);

    await fixture.whenStable();
    expect(navigateSpy).toHaveBeenCalledWith('/claims/new');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toContain('jwt-admin');
  });

  it('shows inline ApiError banner when login returns 401', () => {
    setup();
    component.form.setValue({
      email: 'admin@protectyou.insure',
      password: 'WrongPassword',
    });
    component.onSubmit();
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/auth/login');
    req.flush(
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
    fixture.detectChanges();

    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement | null;
    expect(alert?.textContent).toContain('Invalid email or password');
    expect(component.submitting()).toBe(false);
  });
});
