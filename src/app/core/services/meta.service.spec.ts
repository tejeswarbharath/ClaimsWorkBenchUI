import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ClaimFormOptionsResponse, MarketOptionDto } from '../models/meta.models';
import { MetaService } from './meta.service';

describe('MetaService', () => {
  let metaService: MetaService;
  let httpMock: HttpTestingController;

  const sampleOptions: ClaimFormOptionsResponse = {
    markets: [
      { code: 'UK', name: 'United Kingdom', region: 'Europe', currencyCode: 'GBP' },
      { code: 'US', name: 'United States', region: 'North America', currencyCode: 'USD' },
    ],
    insuranceTiers: [{ code: 'GOLD_TIER', displayName: 'Gold Tier' }],
    claimingAssets: [{ code: 'CARS', displayName: 'Cars' }],
    incidentTypes: [{ code: 'ROAD_ACCIDENT', displayName: 'Road Accident' }],
    inspectionAuthorities: [{ code: 'POLICE', displayName: 'Police' }],
    settlementTypes: [{ code: 'CASHLESS_GARAGE_REPAIR', displayName: 'Cashless Garage Repair' }],
    claimStatuses: [{ code: 'SUBMITTED', displayName: 'Submitted' }],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    metaService = TestBed.inject(MetaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('caches form options across calls and supports force refresh', () => {
    let firstResult: ClaimFormOptionsResponse | undefined;
    let secondResult: ClaimFormOptionsResponse | undefined;

    metaService.getFormOptions().subscribe((res) => (firstResult = res));
    const req = httpMock.expectOne('/api/meta/options');
    expect(req.request.method).toBe('GET');
    req.flush(sampleOptions);

    metaService.getFormOptions().subscribe((res) => (secondResult = res));
    httpMock.expectNone('/api/meta/options');

    expect(firstResult).toEqual(sampleOptions);
    expect(secondResult).toEqual(sampleOptions);
    expect(metaService.options()).toEqual(sampleOptions);
    expect(metaService.resolveCurrencyForMarket('UK')).toBe('GBP');
    expect(metaService.resolveCurrencyForMarket('SG')).toBe('SGD');

    metaService.getFormOptions(true).subscribe();
    httpMock.expectOne('/api/meta/options').flush(sampleOptions);
  });

  it('clears cache on HTTP error so subsequent calls retry cleanly', () => {
    let errorCaptured = false;
    metaService.getFormOptions().subscribe({
      error: () => {
        errorCaptured = true;
      },
    });
    httpMock
      .expectOne('/api/meta/options')
      .flush({ message: 'Server error' }, { status: 500, statusText: 'Internal Server Error' });

    expect(errorCaptured).toBe(true);

    let recovered: ClaimFormOptionsResponse | undefined;
    metaService.getFormOptions().subscribe((res) => (recovered = res));
    httpMock.expectOne('/api/meta/options').flush(sampleOptions);
    expect(recovered).toEqual(sampleOptions);
  });

  it('fetches market details by code', () => {
    const uk: MarketOptionDto = {
      code: 'UK',
      name: 'United Kingdom',
      region: 'Europe',
      currencyCode: 'GBP',
    };
    let actual: MarketOptionDto | undefined;
    metaService.getMarketByCode('UK').subscribe((res) => (actual = res));

    const req = httpMock.expectOne('/api/meta/markets/UK');
    expect(req.request.method).toBe('GET');
    req.flush(uk);
    expect(actual).toEqual(uk);
  });
});
