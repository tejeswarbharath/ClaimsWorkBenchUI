import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClaimDetailResponse } from '../../core/models/claim.models';
import { ClaimEventResponse } from '../../core/models/workflow.models';
import { ClaimTransitionResult } from '../../core/services/claim-workflow-api.service';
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

  const sampleEvent: ClaimEventResponse = {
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

  function setup(
    claimOverrides: Partial<ClaimDetailResponse> = {},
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
  }

  afterEach(() => {
    httpMock.verify();
  });

  it('submits claim to Director with If-Match header and emits ClaimTransitionResult', () => {
    setup();
    const results: ClaimTransitionResult[] = [];
    component.workflowUpdated.subscribe((res) => results.push(res));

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

    req.flush(
      {
        claim: updatedClaim,
        event: sampleEvent,
        availableActions: ['DIRECTOR_APPROVE', 'DIRECTOR_REJECT'],
      },
      { headers: { ETag: '"1"' } },
    );
    fixture.detectChanges();

    expect(results).toHaveLength(1);
    expect(results[0].etag).toBe('"1"');
    expect(results[0].claim.status).toBe('PENDING_DIRECTOR_APPROVAL');
    expect(results[0].event.id).toBe('evt-1');
    expect(component.actionComment()).toBe('');
  });

  it('blocks Submit to Director when documentCount is 0 and hides action buttons when readOnly', () => {
    setup();
    fixture.componentRef.setInput('documentCount', 0);
    fixture.detectChanges();

    const submitBtn = fixture.nativeElement.querySelector(
      '[data-testid="submit-to-director-btn"]',
    ) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
    expect(
      fixture.nativeElement.querySelector('[data-testid="workflow-document-required-notice"]'),
    ).not.toBeNull();

    component.submitAction('SUBMIT_TO_DIRECTOR');
    fixture.detectChanges();
    expect(component.actionError()).toContain('supporting document');
    httpMock.expectNone('/api/claims/claim-101/workflow/actions');

    fixture.componentRef.setInput('readOnly', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="submit-to-director-btn"]')).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="workflow-readonly-banner"]'),
    ).not.toBeNull();
  });

  it('requires comment for Director/Finance rejection and renders Denied reason banner', () => {
    setup(
      {
        status: 'PENDING_DIRECTOR_APPROVAL',
        statusDisplayName: 'Pending Director Approval',
        version: 1,
      },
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
        ...sampleEvent,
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

  it('renders Finance stage deep-link, validates Finance rejection comment, and executes Finance Approve and Reject', () => {
    setup(
      {
        status: 'PENDING_FINANCE_APPROVAL',
        statusDisplayName: 'Pending Finance Approval',
        version: 2,
      },
      'finance-review',
    );

    expect(
      fixture.nativeElement.querySelector('[data-testid="review-deeplink-banner"]'),
    ).not.toBeNull();
    const financeSection = fixture.nativeElement.querySelector(
      '[data-testid="workflow-stage-finance"]',
    ) as HTMLElement;
    expect(financeSection.textContent).toContain('Apex Motors');
    expect(financeSection.textContent).toContain('samir@protectyou.insure');

    const financeRejectBtn = fixture.nativeElement.querySelector(
      '[data-testid="finance-reject-btn"]',
    ) as HTMLButtonElement;
    financeRejectBtn.click();
    fixture.detectChanges();

    expect(component.actionError()).toContain('rejection comment');
    httpMock.expectNone('/api/claims/claim-101/workflow/actions');

    const results: ClaimTransitionResult[] = [];
    component.workflowUpdated.subscribe((res) => results.push(res));

    component.onCommentChange('Budget approved');
    const financeApproveBtn = fixture.nativeElement.querySelector(
      '[data-testid="finance-approve-btn"]',
    ) as HTMLButtonElement;
    financeApproveBtn.click();

    const approveReq = httpMock.expectOne('/api/claims/claim-101/workflow/actions');
    expect(approveReq.request.headers.get('If-Match')).toBe('"2"');
    expect(approveReq.request.body).toEqual({
      action: 'FINANCE_APPROVE',
      comment: 'Budget approved',
      version: 2,
    });
    const pendingClaim: ClaimDetailResponse = {
      ...baseClaim,
      status: 'CUSTOMER_CLAIM_PENDING',
      statusDisplayName: 'Customer Claim Pending',
      version: 3,
    };
    approveReq.flush(
      {
        claim: pendingClaim,
        event: {
          ...sampleEvent,
          id: 'evt-fin-approve',
          fromStatus: 'PENDING_FINANCE_APPROVAL',
          fromStatusDisplayName: 'Pending Finance Approval',
          toStatus: 'CUSTOMER_CLAIM_PENDING',
          toStatusDisplayName: 'Customer Claim Pending',
          workflowRoleActed: 'FINANCE',
          action: 'FINANCE_APPROVE',
          comment: 'Budget approved',
        },
        availableActions: ['MARK_COMPLETE'],
      },
      { headers: { ETag: '"3"' } },
    );
    fixture.detectChanges();

    expect(results).toHaveLength(1);
    expect(results[0].claim.status).toBe('CUSTOMER_CLAIM_PENDING');
    expect(results[0].etag).toBe('"3"');

    // Verify Finance Reject flow renders Denied banner
    fixture.componentRef.setInput('claim', {
      ...baseClaim,
      status: 'PENDING_FINANCE_APPROVAL',
      statusDisplayName: 'Pending Finance Approval',
      version: 2,
    });
    fixture.componentRef.setInput('etag', '"2"');
    fixture.detectChanges();

    component.onCommentChange('Exceeds policy coverage');
    (
      fixture.nativeElement.querySelector('[data-testid="finance-reject-btn"]') as HTMLButtonElement
    ).click();

    const rejectReq = httpMock.expectOne('/api/claims/claim-101/workflow/actions');
    expect(rejectReq.request.body).toEqual({
      action: 'FINANCE_REJECT',
      comment: 'Exceeds policy coverage',
      version: 2,
    });
    const deniedClaim: ClaimDetailResponse = {
      ...baseClaim,
      status: 'DENIED',
      statusDisplayName: 'Denied',
      denialReason: 'Finance rejected the claim: Exceeds policy coverage',
      rejectionComment: 'Exceeds policy coverage',
      version: 3,
    };
    rejectReq.flush({
      claim: deniedClaim,
      event: {
        ...sampleEvent,
        id: 'evt-fin-reject',
        fromStatus: 'PENDING_FINANCE_APPROVAL',
        fromStatusDisplayName: 'Pending Finance Approval',
        toStatus: 'DENIED',
        toStatusDisplayName: 'Denied',
        workflowRoleActed: 'FINANCE',
        action: 'FINANCE_REJECT',
        comment: 'Exceeds policy coverage',
      },
      availableActions: [],
    });
    fixture.componentRef.setInput('claim', deniedClaim);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="workflow-denial-reason"]')?.textContent,
    ).toContain('Finance rejected the claim: Exceeds policy coverage');
  });

  it('shows repair partner details, completes claim, shows completion summary, and handles 409/412 reload', () => {
    setup({
      status: 'CUSTOMER_CLAIM_PENDING',
      statusDisplayName: 'Customer Claim Pending',
      version: 3,
    });

    const conflicts: number[] = [];
    let reloadCount = 0;
    component.conflictDetected.subscribe((code) => conflicts.push(code));
    component.reloadRequested.subscribe(() => {
      reloadCount++;
    });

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

    expect(conflicts).toEqual([409]);
    expect(component.actionError()).toContain('Claim version mismatch');
    expect(
      fixture.nativeElement.querySelector('[data-testid="workflow-conflict-banner"]')?.textContent,
    ).toContain('Version Conflict (409)');

    completeBtn.click();
    const preconditionReq = httpMock.expectOne('/api/claims/claim-101/workflow/actions');
    preconditionReq.flush(
      {
        timestamp: '2026-12-22T12:00:01Z',
        status: 412,
        error: 'Precondition Failed',
        code: 'PRECONDITION_FAILED',
        message: 'If-Match ETag failed precondition',
        path: '/api/claims/claim-101/workflow/actions',
        fieldErrors: [],
      },
      { status: 412, statusText: 'Precondition Failed' },
    );
    fixture.detectChanges();

    expect(conflicts).toEqual([409, 412]);
    const banner = fixture.nativeElement.querySelector(
      '[data-testid="workflow-conflict-banner"]',
    ) as HTMLElement;
    expect(banner.textContent).toContain('Precondition Failed (412)');

    const reloadBtn = fixture.nativeElement.querySelector(
      '[data-testid="workflow-reload-claim-btn"]',
    ) as HTMLButtonElement;
    reloadBtn.click();
    expect(reloadCount).toBe(1);

    fixture.componentRef.setInput('claim', {
      ...baseClaim,
      status: 'CUSTOMER_CLAIM_SUCCESSFUL',
      statusDisplayName: 'Customer Claim Successful',
      version: 4,
    });
    fixture.componentRef.setInput('etag', '"4"');
    fixture.detectChanges();

    expect(component.staleConflictStatus()).toBeNull();
    expect(component.actionError()).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="workflow-stage-completed"]')?.textContent,
    ).toContain('Customer Claim Successful');
  });
});
