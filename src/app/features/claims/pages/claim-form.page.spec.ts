import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';

import { AUTH_STORAGE_KEY } from '../../../core/auth/auth.service';
import { StoredAuthSession, UserRole } from '../../../core/models/auth.models';
import { ClaimStatus, MarketCode } from '../../../core/models/meta.models';
import { ClaimDetailResponse } from '../models/claim.models';
import { DEFAULT_CLAIM_FORM_OPTIONS } from '../models/default-claim-options';
import { ClaimFormPage } from './claim-form.page';

describe('ClaimFormPage', () => {
  let fixture: ComponentFixture<ClaimFormPage>;
  let component: ClaimFormPage;
  let httpMock: HttpTestingController;
  let router: Router;
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;

  const sampleClaim: ClaimDetailResponse = {
    id: 'claim-101',
    ownerUserId: 'user-1',
    name: 'Alice Carter',
    email: 'alice@example.com',
    contactNumber: '+447700900123',
    addressLine1: '10 Fleet Street',
    addressLine2: 'Suite 4',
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
    status: 'SUBMITTED',
    statusDisplayName: 'Submitted',
    denialReason: null,
    rejectionComment: null,
    editableByCurrentUser: true,
    version: 0,
    createdAt: '2026-12-22T10:00:00Z',
    updatedAt: '2026-12-22T10:00:00Z',
  };

  function setup(role: UserRole, claimId: string | null = null): void {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        accessToken: 'jwt-token',
        expiresAtEpochMs: Date.now() + 60_000,
        user: {
          id: 'user-1',
          name: role === 'ADMIN' ? 'Aarav Mehta' : 'Maya Lin',
          email:
            role === 'ADMIN' ? 'admin@protectyou.insure' : 'contributor@protectyou.insure',
          role,
          roleDisplayName: role === 'ADMIN' ? 'Admin' : 'Contributor',
          avatarUrl: null,
        },
      } satisfies StoredAuthSession),
    );

    paramMap$ = new BehaviorSubject(convertToParamMap(claimId ? { id: claimId } : {}));

    TestBed.configureTestingModule({
      imports: [ClaimFormPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$.asObservable(),
            queryParamMap: of(convertToParamMap({})),
          },
        },
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ClaimFormPage);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne('/api/meta/options').flush(DEFAULT_CLAIM_FORM_OPTIONS);
  }

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  function fillValid25Fields(market: MarketCode = 'UK'): void {
    component.form.patchValue({
      name: 'Alice Carter',
      email: 'alice@example.com',
      contactNumber: '+447700900123',
      addressLine1: '10 Fleet Street',
      addressLine2: '   ',
      city: 'London',
      pinCode: 'EC4Y 1AA',
      insuranceName: 'ProtectYou Motor Shield',
      insuranceType: 'PLATINUM_TIER',
      market,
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
    });
  }

  it('validates all required fields, requires at least one supporting document, syncs currency across all 6 markets, and creates a claim', () => {
    setup('CONTRIBUTOR', null);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    component.onSubmit();
    fixture.detectChanges();

    expect(component.form.invalid).toBe(true);
    expect(component.pendingDocumentsError()).toContain('supporting document');
    expect(
      fixture.nativeElement.querySelector('[data-testid="claim-submit-error"]')?.textContent,
    ).toContain('validation errors');
    httpMock.expectNone('/api/claims');

    const expectedCurrencies: Record<MarketCode, string> = {
      US: 'USD',
      UK: 'GBP',
      EU: 'EUR',
      IN: 'INR',
      SG: 'SGD',
      AU: 'AUD',
    };
    for (const [market, expectedCurrency] of Object.entries(expectedCurrencies) as [
      MarketCode,
      string,
    ][]) {
      component.form.controls.market.setValue(market);
      expect(component.form.controls.currency.value).toBe(expectedCurrency);
    }

    fillValid25Fields('UK');
    fixture.detectChanges();

    // Still blocks submit when 25 fields are valid but no supporting document is attached
    component.onSubmit();
    fixture.detectChanges();
    expect(component.pendingDocumentsError()).toContain('supporting document');
    httpMock.expectNone('/api/claims');

    const docFile = new File(['%PDF-1.4'], 'police-report.pdf', { type: 'application/pdf' });
    component.addPendingDocuments([docFile]);
    fixture.detectChanges();
    expect(component.pendingDocuments()).toHaveLength(1);
    expect(component.pendingDocumentsError()).toBeNull();

    component.onSubmit();
    const postReq = httpMock.expectOne('/api/claims');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body).toMatchObject({
      name: 'Alice Carter',
      addressLine2: null,
      market: 'UK',
      currency: 'GBP',
      estimatedTotalRepairCosts: 3200,
      totalInsuredSum: 45000,
    });
    postReq.flush(sampleClaim, { headers: { ETag: '"0"' } });

    const uploadReq = httpMock.expectOne('/api/claims/claim-101/documents');
    expect(uploadReq.request.method).toBe('POST');
    uploadReq.flush({
      id: 'doc-1',
      claimId: 'claim-101',
      fileName: 'police-report.pdf',
      contentType: 'application/pdf',
      sizeBytes: 8,
      storageUri: 'gs://bucket/claims/claim-101/doc-1-police-report.pdf',
      consoleUrl: 'https://console.cloud.google.com/storage/browser/_details/bucket/doc-1',
      uploadedByUserId: 'user-1',
      uploadedByName: 'Maya Lin',
      uploadedAt: '2026-12-22T10:00:00Z',
    });
    fixture.detectChanges();

    expect(navigateSpy).toHaveBeenCalledWith(['/claims', 'claim-101']);
  });

  it('maps backend 400 fieldErrors onto form controls', () => {
    setup('CONTRIBUTOR', null);
    fillValid25Fields('UK');
    component.addPendingDocuments([
      new File(['evidence'], 'evidence.pdf', { type: 'application/pdf' }),
    ]);

    component.onSubmit();
    const postReq = httpMock.expectOne('/api/claims');
    postReq.flush(
      {
        timestamp: '2026-12-22T12:00:00Z',
        status: 400,
        error: 'Bad Request',
        code: 'VALIDATION_ERROR',
        message: 'Validation failed for one or more fields',
        path: '/api/claims',
        fieldErrors: [{ field: 'email', message: 'Valid email is required' }],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    fixture.detectChanges();

    expect(component.fieldError('email')).toBe('Valid email is required');
    expect(
      fixture.nativeElement.querySelector('[data-testid="claim-submit-error"]')?.textContent,
    ).toContain('email: Valid email is required');
  });

  it('loads claim ETag, sends If-Match on PUT, and displays reload prompt on 409 conflict', () => {
    setup('CONTRIBUTOR', 'claim-101');
    httpMock.expectOne('/api/claims/claim-101').flush(sampleClaim, { headers: { ETag: '"0"' } });
    fixture.detectChanges();
    httpMock.expectOne('/api/claims/claim-101/events').flush([]);
    httpMock.expectOne('/api/claims/claim-101/documents').flush([]);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="claim-workflow-panel"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="claim-audit-timeline"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="claim-documents-panel"]'),
    ).not.toBeNull();

    expect(component.currentEtag()).toBe('"0"');
    expect(component.form.enabled).toBe(true);

    component.form.controls.incidentLocation.setValue('Updated M25 Junction');
    component.onSubmit();

    const putReq = httpMock.expectOne('/api/claims/claim-101');
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.headers.get('If-Match')).toBe('"0"');
    putReq.flush(
      {
        timestamp: '2026-12-22T12:00:00Z',
        status: 409,
        error: 'Conflict',
        code: 'CONFLICT',
        message: 'Claim version mismatch',
        path: '/api/claims/claim-101',
        fieldErrors: [],
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(component.conflictDetected()).toBe(true);
    const conflictBanner = fixture.nativeElement.querySelector(
      '[data-testid="conflict-banner"]',
    ) as HTMLElement | null;
    expect(conflictBanner).not.toBeNull();

    const reloadBtn = fixture.nativeElement.querySelector(
      '[data-testid="reload-claim-btn"]',
    ) as HTMLButtonElement;
    reloadBtn.click();

    httpMock
      .expectOne('/api/claims/claim-101')
      .flush({ ...sampleClaim, version: 1, incidentLocation: 'Fresh Location' }, { headers: { ETag: '"1"' } });
    fixture.detectChanges();
    httpMock.expectOne('/api/claims/claim-101/events').flush([]);
    fixture.detectChanges();

    expect(component.currentEtag()).toBe('"1"');
    expect(component.conflictDetected()).toBe(false);
    expect(component.form.controls.incidentLocation.value).toBe('Fresh Location');
  });

  it('displays 412 Precondition Failed reload prompt from workflow panel and refreshes claim + timeline', () => {
    setup('CONTRIBUTOR', 'claim-101');
    httpMock.expectOne('/api/claims/claim-101').flush(sampleClaim, { headers: { ETag: '"0"' } });
    fixture.detectChanges();
    httpMock.expectOne('/api/claims/claim-101/events').flush([]);
    httpMock.expectOne('/api/claims/claim-101/documents').flush([
      {
        id: 'doc-1',
        claimId: 'claim-101',
        fileName: 'police-report.pdf',
        contentType: 'application/pdf',
        sizeBytes: 512,
        storageUri: 'gs://bucket/claims/claim-101/police-report.pdf',
        consoleUrl: 'https://console.cloud.google.com/storage/browser/_details/bucket/police-report.pdf',
        uploadedByUserId: 'user-1',
        uploadedByName: 'Maya Lin',
        uploadedAt: '2026-12-22T10:00:00Z',
      },
    ]);
    fixture.detectChanges();

    const submitWorkflowBtn = fixture.nativeElement.querySelector(
      '[data-testid="submit-to-director-btn"]',
    ) as HTMLButtonElement;
    submitWorkflowBtn.click();

    httpMock.expectOne('/api/claims/claim-101/workflow/actions').flush(
      {
        timestamp: '2026-12-22T12:00:00Z',
        status: 412,
        error: 'Precondition Failed',
        code: 'PRECONDITION_FAILED',
        message: 'If-Match header failed precondition',
        path: '/api/claims/claim-101/workflow/actions',
        fieldErrors: [],
      },
      { status: 412, statusText: 'Precondition Failed' },
    );
    fixture.detectChanges();

    expect(component.conflictStatus()).toBe(412);
    expect(
      fixture.nativeElement.querySelector('[data-testid="conflict-banner"]')?.textContent,
    ).toContain('Precondition Failed (412)');

    const wfReloadBtn = fixture.nativeElement.querySelector(
      '[data-testid="workflow-reload-claim-btn"]',
    ) as HTMLButtonElement;
    wfReloadBtn.click();

    httpMock.expectOne('/api/claims/claim-101').flush(
      {
        ...sampleClaim,
        status: 'PENDING_DIRECTOR_APPROVAL',
        statusDisplayName: 'Pending Director Approval',
        editableByCurrentUser: false,
        version: 1,
      },
      { headers: { ETag: '"1"' } },
    );
    fixture.detectChanges();
    httpMock.expectOne('/api/claims/claim-101/events').flush([]);
    fixture.detectChanges();

    expect(component.conflictDetected()).toBe(false);
    expect(component.currentEtag()).toBe('"1"');
    expect(component.isReadOnly()).toBe(true);
  });

  it('locks all form controls for Contributor outside Submitted status while allowing Admin edits', () => {
    setup('CONTRIBUTOR', 'claim-101');
    const nonSubmitted: ClaimDetailResponse = {
      ...sampleClaim,
      status: 'PENDING_DIRECTOR_APPROVAL',
      statusDisplayName: 'Pending Director Approval',
      editableByCurrentUser: false,
    };
    httpMock.expectOne('/api/claims/claim-101').flush(nonSubmitted, { headers: { ETag: '"0"' } });
    fixture.detectChanges();
    httpMock.expectOne('/api/claims/claim-101/events').flush([]);
    httpMock.expectOne('/api/claims/claim-101/documents').flush([]);
    fixture.detectChanges();

    expect(component.isReadOnly()).toBe(true);
    expect(component.form.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-testid="readonly-banner"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="submit-claim-btn"]')).toBeNull();

    TestBed.resetTestingModule();
    setup('ADMIN', 'claim-101');
    const adminStatus: ClaimStatus = 'PENDING_FINANCE_APPROVAL';
    httpMock.expectOne('/api/claims/claim-101').flush(
      {
        ...sampleClaim,
        status: adminStatus,
        statusDisplayName: 'Pending Finance Approval',
        editableByCurrentUser: true,
      } satisfies ClaimDetailResponse,
      { headers: { ETag: '"2"' } },
    );
    fixture.detectChanges();
    httpMock.expectOne('/api/claims/claim-101/events').flush([]);
    httpMock.expectOne('/api/claims/claim-101/documents').flush([]);
    fixture.detectChanges();

    expect(component.isReadOnly()).toBe(false);
    expect(component.form.controls.name.enabled).toBe(true);
    expect(component.form.controls.currency.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-testid="readonly-banner"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="submit-claim-btn"]')).not.toBeNull();
  });

  it('locks Contributor form and shows denial banner immediately after workflow transition', () => {
    setup('CONTRIBUTOR', 'claim-101');
    httpMock.expectOne('/api/claims/claim-101').flush(sampleClaim, { headers: { ETag: '"0"' } });
    fixture.detectChanges();
    httpMock.expectOne('/api/claims/claim-101/events').flush([]);
    httpMock.expectOne('/api/claims/claim-101/documents').flush([]);
    fixture.detectChanges();

    expect(component.form.enabled).toBe(true);

    const deniedClaim: ClaimDetailResponse = {
      ...sampleClaim,
      status: 'DENIED',
      statusDisplayName: 'Denied',
      denialReason: 'Director rejected the claim: Unverified receipt',
      rejectionComment: 'Unverified receipt',
      editableByCurrentUser: false,
      version: 2,
    };
    component.onWorkflowUpdated({
      claim: deniedClaim,
      event: {
        id: 'evt-denied',
        claimId: 'claim-101',
        fromStatus: 'PENDING_DIRECTOR_APPROVAL',
        fromStatusDisplayName: 'Pending Director Approval',
        toStatus: 'DENIED',
        toStatusDisplayName: 'Denied',
        actorUserId: 'user-1',
        actorName: 'Maya Lin',
        workflowRoleActed: 'DIRECTOR',
        action: 'DIRECTOR_REJECTED',
        comment: 'Unverified receipt',
        createdAt: '2026-12-22T10:15:00Z',
      },
      availableActions: [],
      etag: '"2"',
    });
    fixture.detectChanges();

    expect(component.currentEtag()).toBe('"2"');
    expect(component.isReadOnly()).toBe(true);
    expect(component.form.disabled).toBe(true);
    expect(
      fixture.nativeElement.querySelector('[data-testid="claim-denial-banner"]')?.textContent,
    ).toContain('Director rejected the claim: Unverified receipt');
    expect(
      fixture.nativeElement.querySelector('[data-testid="audit-event-evt-denied"]')?.textContent,
    ).toContain('Unverified receipt');
  });

  it('keeps Admin claims read-only for Contributor while letting Admin edit and act on Contributor claims', () => {
    setup('CONTRIBUTOR', 'claim-admin-1');
    httpMock.expectOne('/api/claims/claim-admin-1').flush(
      {
        ...sampleClaim,
        id: 'claim-admin-1',
        ownerUserId: 'admin-999',
        status: 'SUBMITTED',
        statusDisplayName: 'Submitted',
        editableByCurrentUser: false,
      } satisfies ClaimDetailResponse,
      { headers: { ETag: '"0"' } },
    );
    fixture.detectChanges();
    httpMock.expectOne('/api/claims/claim-admin-1/events').flush([]);
    httpMock.expectOne('/api/claims/claim-admin-1/documents').flush([]);
    fixture.detectChanges();

    expect(component.isReadOnly()).toBe(true);
    expect(component.canManageDocuments()).toBe(false);
    expect(component.canExecuteWorkflow()).toBe(false);
    expect(fixture.nativeElement.querySelector('[data-testid="readonly-banner"]')?.textContent).toContain(
      'view-only access',
    );
    expect(
      fixture.nativeElement.querySelector('[data-testid="workflow-readonly-banner"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="documents-readonly-notice"]'),
    ).not.toBeNull();

    TestBed.resetTestingModule();
    setup('ADMIN', 'claim-contrib-1');
    httpMock.expectOne('/api/claims/claim-contrib-1').flush(
      {
        ...sampleClaim,
        id: 'claim-contrib-1',
        ownerUserId: 'contrib-222',
        status: 'PENDING_DIRECTOR_APPROVAL',
        statusDisplayName: 'Pending Director Approval',
        editableByCurrentUser: true,
      } satisfies ClaimDetailResponse,
      { headers: { ETag: '"1"' } },
    );
    fixture.detectChanges();
    httpMock.expectOne('/api/claims/claim-contrib-1/events').flush([]);
    httpMock.expectOne('/api/claims/claim-contrib-1/documents').flush([]);
    fixture.detectChanges();

    expect(component.isReadOnly()).toBe(false);
    expect(component.canManageDocuments()).toBe(true);
    expect(component.canExecuteWorkflow()).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-testid="director-approve-btn"]')).not.toBeNull();
  });
});
