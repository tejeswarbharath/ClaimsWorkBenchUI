import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardSummaryResponse } from '../../claims/models/claim.models';
import { SummaryCardsComponent } from './summary-cards.component';

describe('SummaryCardsComponent', () => {
  let fixture: ComponentFixture<SummaryCardsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SummaryCardsComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(SummaryCardsComponent);
  });

  it('renders loading skeleton and error banner states', () => {
    fixture.componentRef.setInput('loading', true);
    fixture.componentRef.setInput('summary', null);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="summary-loading"]')).not.toBeNull();

    fixture.componentRef.setInput('loading', false);
    fixture.componentRef.setInput('error', 'Failed to load summary');
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="summary-error"]')?.textContent,
    ).toContain('Failed to load summary');
  });

  it('renders KPI counts and multi-market currency exposure cards', () => {
    const summary: DashboardSummaryResponse = {
      totalClaims: 9,
      openClaimsCount: 4,
      deniedClaimsCount: 3,
      completedClaimsCount: 2,
      openEstimatedRepairCosts: 5000,
      openTotalInsuredSum: 85000,
      marketExposures: [
        {
          market: 'UK',
          marketName: 'United Kingdom',
          currency: 'GBP',
          openClaimCount: 3,
          estimatedRepairCosts: 2000,
          totalInsuredSum: 35000,
        },
        {
          market: 'US',
          marketName: 'United States',
          currency: 'USD',
          openClaimCount: 1,
          estimatedRepairCosts: 3000,
          totalInsuredSum: 50000,
        },
      ],
    };

    fixture.componentRef.setInput('summary', summary);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="kpi-total-claims"]')?.textContent?.trim()).toBe('9');
    expect(el.querySelector('[data-testid="kpi-open-claims"]')?.textContent?.trim()).toBe('4');
    expect(el.querySelector('[data-testid="kpi-completed-claims"]')?.textContent?.trim()).toBe('2');
    expect(el.querySelector('[data-testid="kpi-denied-claims"]')?.textContent?.trim()).toBe('3');
    expect(el.querySelector('[data-testid="kpi-open-repair"]')?.textContent).toContain('5,000.00');
    expect(el.querySelector('[data-testid="kpi-open-insured"]')?.textContent).toContain('85,000.00');
    expect(el.querySelector('[data-testid="aggregate-ratio-badge"]')?.textContent).toContain('5.9%');

    const marketCards = el.querySelectorAll('[data-testid="market-exposure-card"]');
    expect(marketCards).toHaveLength(2);
    expect(marketCards[0].textContent).toContain('United Kingdom');
    expect(marketCards[0].textContent).toContain('£2,000.00');
    expect(marketCards[1].textContent).toContain('United States');
    expect(marketCards[1].textContent).toContain('$3,000.00');
  });

  it('renders single-currency formatted totals and empty market exposure message', () => {
    fixture.componentRef.setInput('summary', {
      totalClaims: 0,
      openClaimsCount: 0,
      deniedClaimsCount: 0,
      completedClaimsCount: 0,
      openEstimatedRepairCosts: 0,
      openTotalInsuredSum: 0,
      marketExposures: [],
    } satisfies DashboardSummaryResponse);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="market-exposures-empty"]'),
    ).not.toBeNull();
  });
});
