import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClaimEventResponse } from '../../core/models/workflow.models';
import { ClaimAuditTimelineComponent } from './claim-audit-timeline.component';

describe('ClaimAuditTimelineComponent', () => {
  let fixture: ComponentFixture<ClaimAuditTimelineComponent>;
  let component: ClaimAuditTimelineComponent;
  let httpMock: HttpTestingController;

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

  function setup(events: ClaimEventResponse[] = [initialEvent]): void {
    TestBed.configureTestingModule({
      imports: [ClaimAuditTimelineComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ClaimAuditTimelineComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('claimId', 'claim-101');
    fixture.detectChanges();

    httpMock.expectOne('/api/claims/claim-101/events').flush(events);
    fixture.detectChanges();
  }

  afterEach(() => {
    httpMock.verify();
  });

  it('loads and renders chronological ClaimEvent entries', () => {
    setup();

    expect(
      fixture.nativeElement.querySelector('[data-testid="events-count-badge"]')?.textContent?.trim(),
    ).toBe('1');
    expect(
      fixture.nativeElement.querySelector('[data-testid="audit-event-evt-0"]')?.textContent,
    ).toContain('Maya Lin');
  });

  it('appends new event cleanly and reloads when refreshTrigger increments', () => {
    setup();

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
      comment: 'Verified estimates',
      createdAt: '2026-12-22T10:05:00Z',
    };

    fixture.componentRef.setInput('latestEvent', nextEvent);
    fixture.detectChanges();
    expect(component.events()).toHaveLength(2);
    expect(
      fixture.nativeElement.querySelector('[data-testid="audit-event-evt-1"]')?.textContent,
    ).toContain('Submitted → Pending Director Approval');

    // Triggering refreshTrigger (e.g. after 409 reload recovery) re-fetches from API
    fixture.componentRef.setInput('refreshTrigger', 1);
    fixture.detectChanges();

    httpMock.expectOne('/api/claims/claim-101/events').flush([initialEvent, nextEvent]);
    fixture.detectChanges();
    expect(component.events()).toHaveLength(2);
  });
});
