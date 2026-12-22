import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PagedResponse } from '../../../core/models/api.models';
import { ClaimFormOptionsResponse } from '../../../core/models/meta.models';
import { ClaimSummaryItemDto } from '../../claims/models/claim.models';
import { ClaimsTableComponent } from './claims-table.component';

describe('ClaimsTableComponent', () => {
  let fixture: ComponentFixture<ClaimsTableComponent>;
  let component: ClaimsTableComponent;

  const sampleOptions: ClaimFormOptionsResponse = {
    markets: [{ code: 'UK', name: 'United Kingdom', region: 'Europe', currencyCode: 'GBP' }],
    insuranceTiers: [],
    claimingAssets: [{ code: 'CARS', displayName: 'Cars' }],
    incidentTypes: [{ code: 'ROAD_ACCIDENT', displayName: 'Road Accident' }],
    inspectionAuthorities: [],
    settlementTypes: [],
    claimStatuses: [{ code: 'SUBMITTED', displayName: 'Submitted' }],
  };

  const samplePage: PagedResponse<ClaimSummaryItemDto> = {
    content: [
      {
        id: 'claim-100',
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
        estimatedTotalRepairCosts: 3200,
        totalInsuredSum: 45000,
        status: 'SUBMITTED',
        statusDisplayName: 'Submitted',
        version: 0,
        createdAt: '2026-12-22T10:00:00Z',
        updatedAt: '2026-12-22T11:00:00Z',
      },
    ],
    page: 0,
    size: 10,
    totalElements: 15,
    totalPages: 2,
    first: true,
    last: false,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClaimsTableComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ClaimsTableComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', sampleOptions);
  });

  it('renders loading, error, and empty states cleanly', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.componentRef.setInput('pageData', null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="claims-table-loading"]')).not.toBeNull();

    fixture.componentRef.setInput('loading', false);
    fixture.componentRef.setInput('error', 'Unable to load claims');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="claims-table-error"]')?.textContent).toContain(
      'Unable to load claims',
    );

    fixture.componentRef.setInput('error', null);
    fixture.componentRef.setInput('pageData', {
      content: [],
      page: 0,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      first: true,
      last: true,
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="claims-table-empty"]')).not.toBeNull();
  });

  it('renders claim rows, currency formatting, pagination controls, and selection events', () => {
    fixture.componentRef.setInput('pageData', samplePage);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const rows = el.querySelectorAll('[data-testid="claim-row"]');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('Alice Carter');
    expect(rows[0].textContent).toContain('£3,200.00');
    expect(rows[0].textContent).toContain('Cars');
    expect(rows[0].textContent).toContain('Road Accident');
    expect(el.querySelector('[data-testid="claim-status-badge"]')?.textContent?.trim()).toBe(
      'Submitted',
    );
    expect(el.querySelector('[data-testid="pagination-summary"]')?.textContent).toContain(
      'Showing 1-1 of 15 claims',
    );

    let selectedId: string | undefined;
    let requestedPage: number | undefined;
    let requestedSize: number | undefined;
    component.claimSelected.subscribe((id) => (selectedId = id));
    component.pageChange.subscribe((page) => (requestedPage = page));
    component.pageSizeChange.subscribe((size) => (requestedSize = size));

    (rows[0] as HTMLTableRowElement).click();
    expect(selectedId).toBe('claim-100');

    const prevBtn = el.querySelector('[data-testid="pagination-prev"]') as HTMLButtonElement;
    const nextBtn = el.querySelector('[data-testid="pagination-next"]') as HTMLButtonElement;
    expect(prevBtn.disabled).toBe(true);
    expect(nextBtn.disabled).toBe(false);
    nextBtn.click();
    expect(requestedPage).toBe(1);

    const sizeSelect = el.querySelector('[data-testid="page-size-select"]') as HTMLSelectElement;
    sizeSelect.value = '50';
    sizeSelect.dispatchEvent(new Event('change'));
    expect(requestedSize).toBe(50);
  });
});
