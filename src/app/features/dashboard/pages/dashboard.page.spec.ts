import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { AUTH_STORAGE_KEY } from '../../../core/auth/auth.service';
import { PagedResponse } from '../../../core/models/api.models';
import { StoredAuthSession } from '../../../core/models/auth.models';
import { ClaimSummaryItemDto, DashboardSummaryResponse } from '../../claims/models/claim.models';
import { DashboardPage } from './dashboard.page';

describe('DashboardPage', () => {
  let fixture: ComponentFixture<DashboardPage>;
  let httpMock: HttpTestingController;
  let router: Router;

  const summaryPayload: DashboardSummaryResponse = {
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

  const pagePayload: PagedResponse<ClaimSummaryItemDto> = {
    content: [
      {
        id: 'claim-1',
        claimantName: 'Alice Carter',
        claimantEmail: 'alice@example.com',
        insuranceName: 'ProtectYou Motor Shield',
        insuranceType: 'PLATINUM_TIER',
        market: 'UK',
        currency: 'GBP',
        claimingAsset: 'CARS',
        incidentType: 'ROAD_ACCIDENT',
        claimAdjusterName: 'Samir Patel',
        claimAdjusterEmail: 'samir@protectyou.insure',
        estimatedTotalRepairCosts: 1500,
        totalInsuredSum: 20000,
        status: 'SUBMITTED',
        statusDisplayName: 'Submitted',
        version: 0,
        createdAt: '2026-12-22T10:00:00Z',
        updatedAt: '2026-12-22T10:00:00Z',
      },
    ],
    page: 0,
    size: 20,
    totalElements: 25,
    totalPages: 2,
    first: true,
    last: false,
  };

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
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(DashboardPage);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  function flushInitialRequests(): void {
    httpMock.expectOne('/api/meta/options').flush({
      markets: [{ code: 'UK', name: 'United Kingdom', region: 'Europe', currencyCode: 'GBP' }],
      insuranceTiers: [],
      claimingAssets: [{ code: 'CARS', displayName: 'Cars' }],
      incidentTypes: [{ code: 'ROAD_ACCIDENT', displayName: 'Road Accident' }],
      inspectionAuthorities: [],
      settlementTypes: [],
      claimStatuses: [{ code: 'SUBMITTED', displayName: 'Submitted' }],
    });
    httpMock.expectOne('/api/claims/summary').flush(summaryPayload);
    httpMock.expectOne((r) => r.url === '/api/claims').flush(pagePayload);
  }

  it('loads metadata, summary, and claims table on init and refreshes both', () => {
    fixture.detectChanges();
    flushInitialRequests();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="kpi-total-claims"]')?.textContent?.trim(),
    ).toBe('2');
    expect(fixture.nativeElement.querySelectorAll('[data-testid="claim-row"]')).toHaveLength(1);

    const refreshBtn = fixture.nativeElement.querySelector(
      '[data-testid="refresh-summary-btn"]',
    ) as HTMLButtonElement;
    refreshBtn.click();
    fixture.detectChanges();

    httpMock.expectOne('/api/claims/summary').flush({ ...summaryPayload, totalClaims: 3 });
    httpMock.expectOne((r) => r.url === '/api/claims').flush(pagePayload);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="kpi-total-claims"]')?.textContent?.trim(),
    ).toBe('3');
  });

  it('applies filters, paginates, and navigates to /claims/:id on row selection', () => {
    fixture.detectChanges();
    flushInitialRequests();
    fixture.detectChanges();

    const statusSelect = fixture.nativeElement.querySelector(
      '[data-testid="filter-status"]',
    ) as HTMLSelectElement;
    statusSelect.value = 'SUBMITTED';
    statusSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const filteredReq = httpMock.expectOne(
      (r) =>
        r.url === '/api/claims' &&
        r.params.get('status') === 'SUBMITTED' &&
        r.params.get('page') === '0',
    );
    filteredReq.flush(pagePayload);
    fixture.detectChanges();

    const nextBtn = fixture.nativeElement.querySelector(
      '[data-testid="pagination-next"]',
    ) as HTMLButtonElement;
    nextBtn.click();
    fixture.detectChanges();

    const page1Req = httpMock.expectOne(
      (r) => r.url === '/api/claims' && r.params.get('page') === '1',
    );
    page1Req.flush({ ...pagePayload, page: 1, first: false, last: true });
    fixture.detectChanges();

    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const row = fixture.nativeElement.querySelector('[data-testid="claim-row"]') as HTMLElement;
    row.click();
    expect(navigateSpy).toHaveBeenCalledWith(['/claims', 'claim-1']);
  });
});
