import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { StoredAuthSession } from '../../core/models/auth.models';
import { DashboardSummaryResponse } from '../../core/models/claim.models';
import { AUTH_STORAGE_KEY } from '../../core/services/auth.service';
import { DashboardPage } from './dashboard.page';

describe('DashboardPage', () => {
  let fixture: ComponentFixture<DashboardPage>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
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

    await TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(DashboardPage);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('loads metadata options and dashboard summary on init and refreshes on click', () => {
    fixture.detectChanges();

    httpMock.expectOne('/api/meta/options').flush({
      markets: [],
      insuranceTiers: [],
      claimingAssets: [],
      incidentTypes: [],
      inspectionAuthorities: [],
      settlementTypes: [],
      claimStatuses: [],
    });

    const summary: DashboardSummaryResponse = {
      totalClaims: 2,
      openClaimsCount: 2,
      deniedClaimsCount: 0,
      completedClaimsCount: 0,
      openEstimatedRepairCosts: 1500,
      openTotalInsuredSum: 20000,
      marketExposures: [
        {
          market: 'UK',
          marketName: 'United Kingdom',
          currency: 'GBP',
          openClaimCount: 2,
          estimatedRepairCosts: 1500,
          totalInsuredSum: 20000,
        },
      ],
    };
    httpMock.expectOne('/api/claims/summary').flush(summary);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="kpi-total-claims"]')?.textContent?.trim(),
    ).toBe('2');
    expect(
      fixture.nativeElement.querySelector('[data-testid="kpi-open-repair"]')?.textContent,
    ).toContain('£1,500.00');

    const refreshBtn = fixture.nativeElement.querySelector(
      '[data-testid="refresh-summary-btn"]',
    ) as HTMLButtonElement;
    refreshBtn.click();
    fixture.detectChanges();

    httpMock.expectOne('/api/claims/summary').flush({ ...summary, totalClaims: 3 });
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="kpi-total-claims"]')?.textContent?.trim(),
    ).toBe('3');
  });
});
