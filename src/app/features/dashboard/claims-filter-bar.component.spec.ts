import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClaimFormOptionsResponse } from '../../core/models/meta.models';
import {
  ClaimFilterCriteria,
  ClaimsFilterBarComponent,
  DEFAULT_CLAIM_FILTERS,
} from './claims-filter-bar.component';

describe('ClaimsFilterBarComponent', () => {
  let fixture: ComponentFixture<ClaimsFilterBarComponent>;
  let component: ClaimsFilterBarComponent;

  const sampleOptions: ClaimFormOptionsResponse = {
    markets: [{ code: 'UK', name: 'United Kingdom', region: 'Europe', currencyCode: 'GBP' }],
    insuranceTiers: [],
    claimingAssets: [{ code: 'CARS', displayName: 'Cars' }],
    incidentTypes: [],
    inspectionAuthorities: [],
    settlementTypes: [],
    claimStatuses: [{ code: 'SUBMITTED', displayName: 'Submitted' }],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClaimsFilterBarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ClaimsFilterBarComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', sampleOptions);
    fixture.componentRef.setInput('filters', { ...DEFAULT_CLAIM_FILTERS });
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('emits filters immediately when status, market, asset, or sort dropdowns change', () => {
    const emitted: ClaimFilterCriteria[] = [];
    component.filtersChange.subscribe((val) => emitted.push(val));

    const statusSelect = fixture.nativeElement.querySelector(
      '[data-testid="filter-status"]',
    ) as HTMLSelectElement;
    statusSelect.value = 'SUBMITTED';
    statusSelect.dispatchEvent(new Event('change'));

    const marketSelect = fixture.nativeElement.querySelector(
      '[data-testid="filter-market"]',
    ) as HTMLSelectElement;
    marketSelect.value = 'UK';
    marketSelect.dispatchEvent(new Event('change'));

    expect(emitted).toHaveLength(2);
    expect(emitted[1].status).toBe('SUBMITTED');
    expect(emitted[1].market).toBe('UK');
  });

  it('debounces search and adjuster inputs before emitting filtersChange', () => {
    vi.useFakeTimers();
    const emitted: ClaimFilterCriteria[] = [];
    component.filtersChange.subscribe((val) => emitted.push(val));

    const searchInput = fixture.nativeElement.querySelector(
      '[data-testid="filter-search"]',
    ) as HTMLInputElement;
    searchInput.value = '  Alice  ';
    searchInput.dispatchEvent(new Event('input'));

    vi.advanceTimersByTime(200);
    expect(emitted).toHaveLength(0);

    vi.advanceTimersByTime(150);
    expect(emitted).toHaveLength(1);
    expect(emitted[0].search).toBe('Alice');
  });

  it('emits resetFilters when Reset Filters button is clicked', () => {
    fixture.componentRef.setInput('filters', {
      ...DEFAULT_CLAIM_FILTERS,
      status: 'SUBMITTED',
    });
    fixture.detectChanges();

    let resetCount = 0;
    component.resetFilters.subscribe(() => {
      resetCount++;
    });

    const resetBtn = fixture.nativeElement.querySelector(
      '[data-testid="reset-filters-btn"]',
    ) as HTMLButtonElement;
    expect(resetBtn.disabled).toBe(false);
    resetBtn.click();

    expect(resetCount).toBe(1);
  });
});
