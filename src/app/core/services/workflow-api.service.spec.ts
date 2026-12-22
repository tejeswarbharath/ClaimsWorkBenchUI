import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ClaimDetailResponse } from '../models/claim.models';
import { ClaimEventResponse, ClaimWorkflowActionResponse } from '../models/workflow.models';
import { WorkflowApiService } from './workflow-api.service';

describe('WorkflowApiService', () => {
  let service: WorkflowApiService;
  let httpMock: HttpTestingController;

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
    comment: 'Docs ready',
    createdAt: '2026-12-22T12:10:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(WorkflowApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('lists chronological audit events for a claim', () => {
    let events: ClaimEventResponse[] | undefined;
    service.listEvents('claim-101').subscribe((res) => (events = res));

    const req = httpMock.expectOne('/api/claims/claim-101/events');
    expect(req.request.method).toBe('GET');
    req.flush([sampleEvent]);

    expect(events).toEqual([sampleEvent]);
  });

  it('executes workflow action with If-Match header and extracts updated ETag', () => {
    let result: { response: ClaimWorkflowActionResponse; etag: string | null } | undefined;
    service
      .executeAction(
        'claim-101',
        { action: 'SUBMIT_TO_DIRECTOR', comment: 'Docs ready', version: 0 },
        '"0"',
      )
      .subscribe((res) => (result = res));

    const req = httpMock.expectOne('/api/claims/claim-101/workflow/actions');
    expect(req.request.method).toBe('POST');
    expect(req.request.headers.get('If-Match')).toBe('"0"');
    expect(req.request.body).toEqual({
      action: 'SUBMIT_TO_DIRECTOR',
      comment: 'Docs ready',
      version: 0,
    });

    req.flush(
      {
        claim: { id: 'claim-101', status: 'PENDING_DIRECTOR_APPROVAL', version: 1 } as ClaimDetailResponse,
        event: sampleEvent,
        availableActions: ['DIRECTOR_APPROVE', 'DIRECTOR_REJECT'],
      },
      { headers: { ETag: '"1"' } },
    );

    expect(result?.etag).toBe('"1"');
    expect(result?.response.claim.status).toBe('PENDING_DIRECTOR_APPROVAL');
    expect(result?.response.event.id).toBe('evt-1');
  });
});
