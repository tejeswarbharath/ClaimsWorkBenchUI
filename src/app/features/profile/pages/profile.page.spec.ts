import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AUTH_STORAGE_KEY } from '../../../core/auth/auth.service';
import { StoredAuthSession, UserProfileDto } from '../../../core/models/auth.models';
import { ProfilePage } from './profile.page';

describe('ProfilePage', () => {
  let httpMock: HttpTestingController;

  function setupForUser(user: UserProfileDto): ComponentFixture<ProfilePage> {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        accessToken: 'jwt-token',
        expiresAtEpochMs: Date.now() + 60_000,
        user,
      } satisfies StoredAuthSession),
    );

    TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });

    httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ProfilePage);
    fixture.detectChanges();
    return fixture;
  }

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('displays Contributor account details and Submitted-only edit policy', () => {
    const fixture = setupForUser({
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Maya Lin',
      email: 'contributor@protectyou.insure',
      role: 'CONTRIBUTOR',
      roleDisplayName: 'Contributor',
      avatarUrl: null,
    });

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Maya Lin');
    expect(el.textContent).toContain('contributor@protectyou.insure');
    expect(el.querySelector('[data-testid="profile-role-badge"]')?.textContent?.trim()).toBe(
      'Contributor',
    );
    expect(el.querySelector('[data-testid="profile-edit-policy"]')?.textContent?.trim()).toBe(
      'Submitted Status Only',
    );
  });

  it('displays Admin policy and refreshes profile via /api/auth/me', () => {
    const admin: UserProfileDto = {
      id: '11111111-1111-1111-1111-111111111111',
      name: 'Aarav Mehta',
      email: 'admin@protectyou.insure',
      role: 'ADMIN',
      roleDisplayName: 'Admin',
      avatarUrl: null,
    };
    const fixture = setupForUser(admin);
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('[data-testid="profile-edit-policy"]')?.textContent?.trim()).toBe(
      'Any Workflow Status',
    );

    const refreshBtn = el.querySelector('[data-testid="refresh-profile-btn"]') as HTMLButtonElement;
    refreshBtn.click();
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/auth/me');
    expect(req.request.method).toBe('GET');
    req.flush({ ...admin, name: 'Aarav Mehta (Updated)' });
    fixture.detectChanges();

    expect(el.textContent).toContain('Aarav Mehta (Updated)');
  });
});
