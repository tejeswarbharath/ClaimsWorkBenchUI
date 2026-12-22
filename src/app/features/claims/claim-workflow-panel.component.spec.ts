import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClaimDetailResponse } from '../../core/models/claim.models';
import { ClaimEventResponse } from '../../core/models/workflow.models';
import { ClaimDetailResult } from '../../core/services/claims-api.service';
import { ClaimWorkflowPanelComponent } from './claim-workflow-panel.component';

describe('ClaimWorkflowPanelComponent', () => {
  let fixture: ComponentFixture<ClaimWorkflowPanelComponent>;
  let component: ClaimWorkflowPanelComponent;
  let httpMock: HttpTestingController;

  const baseClaim: ClaimDetailResponse = {
    id: 'claim-101',
    ownerUserId: 'user-1',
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
    status: 'SUBMITTED',
    statusDisplayName: 'Submitted',
    denialReason: null,
    rejectionComment: null,
    editableByCurrentUser: true,
    version: 0,
    createdAt: '2026-12-22T10:00:00Z',
    updatedAt: '2026-12-22T10:00:00Z',
  };

  const initialEvent: ClaimEventResponse = {
    id: 'evt-0',
    claimId: 'claim-101',
    fromStatus: null,
    fromStatusDisplayName: null,
    toStatus: 'SUBMITTED',
    toStatusDisplayName: 'Submitted',
    actorUserId: 'user-1',
    actorName: 'Maya Lin',
    workflowRoleActed: 'SUBMITTER',
    action: 'CLAIM_SUBMITTED',
    comment: 'Claim submitted',
    createdAt: '2026-12-22T10:00:00Z',
  };

  function setup(
    claimOverrides: Partial<ClaimDetailResponse> = {},
    events: ClaimEventResponse[] = [initialEvent],
    highlightedMode: string | null = null,
  ): void {
    TestBed.configureTestingModule({
      imports: [ClaimWorkflowPanelComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ClaimWorkflowPanelComponent);
    component = fixture.componentInstance;

    const claim = { ...baseClaim, ...claimOverrides };
    fixture.componentRef.setInput('claim', claim);
    fixture.componentRef.setInput('etag', `"${claim.version}"`);
    fixture.componentRef.setInput('highlightedReviewMode', highlightedMode);
    fixture.detectChanges();

    httpMock.expectOne('/api/claims/claim-101/events').flush(events);
    fixture.detectChanges();
  }

  afterEach(() => {
    httpMock.verify();
  });

  it('loads audit timeline and submits claim to Director with If-Match header', () => {
    setup();
    const updatedResults: ClaimDetailResult[] = [];
    component.workflowUpdated.subscribe((res) => updatedResults.push(res));

    expect(
      fixture.nativeElement.querySelector('[data-testid="audit-event-evt-0"]')?.textContent,
    ).toContain('Maya Lin');

    component.actionComment.set('Verified estimate');
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="submit-to-director-btn"]',
    ) as HTMLButtonElement;
    submitBtn.click();

    const req = httpMock.expectOne('/api/claims/claim-101/workflow/actions');
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('If-Match')).toBe('"0"');
    expect(req.request.body).toEqual({
      action: 'SUBMIT_TO_DIRECTOR',
      comment: 'Verified estimate',
      version: 0,
    });

    const updatedClaim: ClaimDetailResponse = {
      ...baseClaim,
      status: 'PENDING_DIRECTOR_APPROVAL',
      statusDisplayName: 'Pending Director Approval',
      editableByCurrentUser: false,
      version: 1,
    };
    const nextEvent: ClaimEventResponse = {
      id: 'evt-1',
      claimId: 'claim-101',
      fromStatus: 'SUBMITTED',
      fromStatusDisplayName: 'Submitted',
      toStatus: 'PENDING_DIRECTOR_APPROVAL',
      toStatusDisplayName: 'Pending Director Approval',
      actorUserId: 'user-1',
      actorName: 'Maya Lin',
      workflowRoleActed: 'ADJUSTER',
      action: 'SUBMIT_TO_DIRECTOR',
      comment: 'Verified estimate',
      createdAt: '2026-12-22T10:05:00Z',
    };

    req.flush(
      {
        claim: updatedClaim,
        event: nextEvent,
        availableActions: ['DIRECTOR_APPROVE', 'DIRECTOR_REJECT'],
      },
      { headers: { ETag: '"1"' } },
    );
    fixture.detectChanges();

    expect(updatedResults).toHaveLength(1);
    expect(updatedResults[0].etag).toBe('"1"');
    expect(component.events()).toHaveLength(2);
    expect(component.actionComment()).toBe('');
  });

  it('requires comment for Director/Finance rejection and renders Denied reason banner', () => {
    setup(
      {
        status: 'PENDING_DIRECTOR_APPROVAL',
        statusDisplayName: 'Pending Director Approval',
        version: 1,
      },
      [initialEvent],
      'director-review',
    );

    expect(fixture.nativeElement.querySelector('[data-testid="review-deeplink-banner"]')).not.toBeNull();

    const rejectBtn = fixture.nativeElement.querySelector(
      '[data-testid="director-reject-btn"]',
    ) as HTMLButtonElement;
    rejectBtn.click();
    fixture.detectChanges();

    expect(component.actionError()).toContain('rejection comment');
    httpMock.expectNone('/api/claims/claim-101/workflow/actions');

    component.onCommentChange('Missing police FIR');
    rejectBtn.click();

    const req = httpMock.expectOne('/api/claims/claim-101/workflow/actions');
    expect(req.request.body).toEqual({
      action: 'DIRECTOR_REJECT',
      comment: 'Missing police FIR',
      version: 1,
    });
    const deniedClaim: ClaimDetailResponse = {
      ...baseClaim,
      status: 'DENIED',
      statusDisplayName: 'Denied',
      denialReason: 'Director rejected the claim: Missing police FIR',
      rejectionComment: 'Missing police FIR',
      version: 2,
    };
    req.flush({
      claim: deniedClaim,
      event: {
        ...initialEvent,
        id: 'evt-2',
        fromStatus: 'PENDING_DIRECTOR_APPROVAL',
        fromStatusDisplayName: 'Pending Director Approval',
        toStatus: 'DENIED',
        toStatusDisplayName: 'Denied',
        workflowRoleActed: 'DIRECTOR',
        action: 'DIRECTOR_REJECTED',
        comment: 'Missing police FIR',
      },
      availableActions: [],
    });

    fixture.componentRef.setInput('claim', deniedClaim);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="workflow-denial-reason"]')?.textContent,
    ).toContain('Director rejected the claim: Missing police FIR');
    expect(
      fixture.nativeElement.querySelector('[data-testid="workflow-rejection-comment"]')?.textContent,
    ).toContain('Missing police FIR');
  });

  it('shows repair partner details in pending stage, completes claim, and emits 409 conflicts', () => {
    setup({
      status: 'CUSTOMER_CLAIM_PENDING',
      statusDisplayName: 'Customer Claim Pending',
      version: 3,
    });

    const conflicts: number[] = [];
    component.conflictDetected.subscribe(() => conflicts.push(1));

    expect(
      fixture.nativeElement.querySelector('[data-testid="workflow-stage-repair-pending"]')?.textContent,
    ).toContain('Apex Motors');

    const completeBtn = fixture.nativeElement.querySelector(
      '[data-testid="mark-complete-btn"]',
    ) as HTMLButtonElement;
    completeBtn.click();

    const conflictReq = httpMock.expectOne('/api/claims/claim-101/workflow/actions');
    conflictReq.flush(
      {
        timestamp: '2026-12-22T12:00:00Z',
        status: 409,
        error: 'Conflict',
        code: 'CONFLICT',
        message: 'Claim version mismatch',
        path: '/api/claims/claim-101/workflow/actions',
        fieldErrors: [],
      },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();

    expect(conflicts).toHaveLength(1);
    expect(component.actionError()).toContain('Claim version mismatch');
  });
});
