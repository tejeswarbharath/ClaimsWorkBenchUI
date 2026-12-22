import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import {
  ClaimDetailResponse,
  ClaimUpsertRequest,
  DashboardSummaryResponse,
} from '../models/claim.models';
import { ClaimDetailResult, ClaimsApiService } from './claims-api.service';

describe('ClaimsApiService', () => {
  let service: ClaimsApiService;
  let httpMock: HttpTestingController;

  const sampleRequest: ClaimUpsertRequest = {
    name: 'Alice Carter',
    email: 'alice@example.com',
    contactNumber: '+447700900123',
    addressLine1: '10 Fleet Street',
    addressLine2: null,
    city: 'London',
    pinCode: 'EC4Y 1AA',
    insuranceName: 'ProtectYou Motor Shield',
    insuranceType: 'PLATINUM_TIER',
    market: 'UK',
    currency: 'GBP',
    claimingAsset: 'CARS',
    incidentType: 'ROAD_ACCIDENT',
    incidentInspectionAuthority: 'POLICE',
    incidentLocation: 'London A40',
    settlementType: 'CASHLESS_GARAGE_REPAIR',
    directorName: 'Elena Vance',
    directorEmail: 'elena@protectyou.insure',
    claimAdjusterName: 'Samir Patel',
    claimAdjusterEmail: 'samir@protectyou.insure',
    estimatedTotalRepairCosts: 3200,
    totalInsuredSum: 45000,
    partnerRepairCompany: 'Apex Motors',
    repairContactName: 'Tom Reed',
    repairContactNumber: '+447700900456',
    repairContactEmail: 'tom@apexmotors.co.uk',
    repairCompanyFullAddress: '22 Garage Lane, London',
  };

  const sampleDetail: ClaimDetailResponse = {
    id: 'claim-1',
    ownerUserId: 'user-1',
    ...sampleRequest,
    currency: 'GBP',
    status: 'SUBMITTED',
    statusDisplayName: 'Submitted',
    denialReason: null,
    rejectionComment: null,
    editableByCurrentUser: true,
    version: 0,
    createdAt: '2026-12-22T10:00:00Z',
    updatedAt: '2026-12-22T10:00:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ClaimsApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('lists claims with only populated filter, pagination, and sort parameters', () => {
    service
      .listClaims({
        search: '  Alice ',
        status: 'SUBMITTED',
        market: 'UK',
        asset: '',
        adjuster: '  Samir ',
        page: 1,
        size: 10,
        sort: 'createdAt,desc',
      })
      .subscribe();

    const req = httpMock.expectOne((r) => r.url === '/api/claims');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('search')).toBe('Alice');
    expect(req.request.params.get('status')).toBe('SUBMITTED');
    expect(req.request.params.get('market')).toBe('UK');
    expect(req.request.params.has('asset')).toBe(false);
    expect(req.request.params.get('adjuster')).toBe('Samir');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('size')).toBe('10');
    expect(req.request.params.get('sort')).toBe('createdAt,desc');
    req.flush({
      content: [],
      page: 1,
      size: 10,
      totalElements: 0,
      totalPages: 0,
      first: false,
      last: true,
    });
  });

  it('fetches dashboard summary metrics', () => {
    const summary: DashboardSummaryResponse = {
      totalClaims: 5,
      openClaimsCount: 3,
      deniedClaimsCount: 1,
      completedClaimsCount: 1,
      openEstimatedRepairCosts: 7000,
      openTotalInsuredSum: 100000,
      marketExposures: [],
    };
    let actual: DashboardSummaryResponse | undefined;
    service.getSummary().subscribe((res) => (actual = res));

    const req = httpMock.expectOne('/api/claims/summary');
    expect(req.request.method).toBe('GET');
    req.flush(summary);
    expect(actual).toEqual(summary);
  });

  it('extracts ETag on create/get and sends If-Match on update', () => {
    let created: ClaimDetailResult | undefined;
    service.createClaim(sampleRequest).subscribe((res) => (created = res));
    const createReq = httpMock.expectOne('/api/claims');
    expect(createReq.request.method).toBe('POST');
    createReq.flush(sampleDetail, { headers: { ETag: '"0"' } });
    expect(created?.etag).toBe('"0"');

    let fetched: ClaimDetailResult | undefined;
    service.getClaim('claim-1').subscribe((res) => (fetched = res));
    const getReq = httpMock.expectOne('/api/claims/claim-1');
    expect(getReq.request.method).toBe('GET');
    getReq.flush(sampleDetail, { headers: { ETag: '"0"' } });
    expect(fetched?.etag).toBe('"0"');

    let updated: ClaimDetailResult | undefined;
    service.updateClaim('claim-1', sampleRequest, '"0"').subscribe((res) => (updated = res));
    const updateReq = httpMock.expectOne('/api/claims/claim-1');
    expect(updateReq.request.method).toBe('PUT');
    expect(updateReq.request.headers.get('If-Match')).toBe('"0"');
    updateReq.flush({ ...sampleDetail, version: 1 }, { headers: { ETag: '"1"' } });
    expect(updated?.claim.version).toBe(1);
    expect(updated?.etag).toBe('"1"');
  });
});
