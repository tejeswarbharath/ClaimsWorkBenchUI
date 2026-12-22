import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { extractApiError } from '../../core/models/api.models';
import { ClaimDetailResponse } from '../../core/models/claim.models';
import { ClaimStatus } from '../../core/models/meta.models';
import {
  ClaimEventResponse,
  WorkflowActionType,
  WorkflowRole,
} from '../../core/models/workflow.models';
import { ClaimDetailResult } from '../../core/services/claims-api.service';
import { NotificationService } from '../../core/services/notification.service';
import { WorkflowApiService } from '../../core/services/workflow-api.service';

interface WorkflowStageMeta {
  status: ClaimStatus;
  label: string;
}

const PROGRESS_STAGES: readonly WorkflowStageMeta[] = [
  { status: 'SUBMITTED', label: 'Submitted' },
  { status: 'PENDING_DIRECTOR_APPROVAL', label: 'Director Review' },
  { status: 'PENDING_FINANCE_APPROVAL', label: 'Finance Review' },
  { status: 'CUSTOMER_CLAIM_PENDING', label: 'Repair Pending' },
  { status: 'CUSTOMER_CLAIM_SUCCESSFUL', label: 'Completed' },
];

const ACTION_SUCCESS_MESSAGES: Record<WorkflowActionType, string> = {
  SUBMIT_TO_DIRECTOR: 'Claim sent to Director for approval and notification queued.',
  DIRECTOR_APPROVE: 'Director approval recorded and Finance notification queued.',
  DIRECTOR_REJECT: 'Claim denied by Director and customer notification queued.',
  FINANCE_APPROVE:
    'Finance approved claim; partner repairer & customer (CC adjuster) notifications queued.',
  FINANCE_REJECT: 'Claim denied by Finance and customer notification queued.',
  MARK_COMPLETE: 'Claim marked Customer Claim Successful and completion email queued.',
};

const ROLE_LABELS: Record<WorkflowRole, string> = {
  SUBMITTER: 'Submitter',
  ADJUSTER: 'Adjuster',
  DIRECTOR: 'Director',
  FINANCE: 'Finance',
  PARTNER_REPAIRER: 'Partner Repairer',
  ADMIN_OVERRIDE: 'Admin Override',
  SYSTEM: 'System',
};

@Component({
  selector: 'app-claim-workflow-panel',
  imports: [FormsModule, DatePipe],
  templateUrl: './claim-workflow-panel.component.html',
})
export class ClaimWorkflowPanelComponent {
  private readonly workflowApi = inject(WorkflowApiService);
  private readonly notificationService = inject(NotificationService);

  readonly claim = input.required<ClaimDetailResponse>();
  readonly etag = input<string | null>(null);
  readonly highlightedReviewMode = input<string | null>(null);

  readonly workflowUpdated = output<ClaimDetailResult>();
  readonly conflictDetected = output<void>();

  readonly events = signal<ClaimEventResponse[]>([]);
  readonly loadingEvents = signal(false);
  readonly submittingAction = signal<WorkflowActionType | null>(null);
  readonly actionComment = signal('');
  readonly actionError = signal<string | null>(null);
  readonly eventsError = signal<string | null>(null);

  readonly stages = PROGRESS_STAGES;

  readonly currentStageIndex = computed(() => {
    const status = this.claim().status;
    return PROGRESS_STAGES.findIndex((stage) => stage.status === status);
  });

  readonly isReviewDeepLinkHighlighted = computed(() => {
    const mode = this.highlightedReviewMode();
    const status = this.claim().status;
    return (
      (mode === 'director-review' && status === 'PENDING_DIRECTOR_APPROVAL') ||
      (mode === 'finance-review' && status === 'PENDING_FINANCE_APPROVAL')
    );
  });

  private lastLoadedClaimId: string | null = null;

  constructor() {
    effect(() => {
      const claimId = this.claim().id;
      if (!claimId || claimId === this.lastLoadedClaimId) {
        return;
      }
      this.lastLoadedClaimId = claimId;
      untracked(() => {
        this.actionComment.set('');
        this.actionError.set(null);
        this.loadEvents(claimId);
      });
    });
  }

  refreshEvents(): void {
    const claimId = this.claim().id;
    if (claimId) {
      this.loadEvents(claimId);
    }
  }

  onCommentChange(value: string): void {
    this.actionComment.set(value);
    if (this.actionError()) {
      this.actionError.set(null);
    }
  }

  submitAction(action: WorkflowActionType): void {
    if (this.submittingAction()) {
      return;
    }

    const trimmedComment = this.actionComment().trim();
    if (
      (action === 'DIRECTOR_REJECT' || action === 'FINANCE_REJECT') &&
      trimmedComment.length === 0
    ) {
      this.actionError.set('Please enter a rejection comment before rejecting the claim.');
      return;
    }

    const currentClaim = this.claim();
    this.submittingAction.set(action);
    this.actionError.set(null);

    this.workflowApi
      .executeAction(
        currentClaim.id,
        {
          action,
          comment: trimmedComment.length > 0 ? trimmedComment : null,
          version: currentClaim.version,
        },
        this.etag(),
      )
      .pipe(finalize(() => this.submittingAction.set(null)))
      .subscribe({
        next: (result) => {
          this.actionComment.set('');
          this.events.update((existing) => [...existing, result.response.event]);
          this.workflowUpdated.emit({
            claim: result.response.claim,
            etag: result.etag,
          });
          this.notificationService.showSuccess(
            ACTION_SUCCESS_MESSAGES[action],
            'Workflow Updated',
          );
        },
        error: (err: unknown) => {
          const apiError = extractApiError(err);
          const message = apiError?.message ?? 'Failed to execute workflow action.';
          this.actionError.set(message);
          this.notificationService.showError(message, 'Workflow Action Failed');

          if (apiError?.status === 409) {
            this.conflictDetected.emit();
          }
        },
      });
  }

  stageState(stageIndex: number): 'completed' | 'current' | 'upcoming' {
    const status = this.claim().status;
    if (status === 'DENIED') {
      return 'upcoming';
    }
    const activeIndex = this.currentStageIndex();
    if (stageIndex < activeIndex || status === 'CUSTOMER_CLAIM_SUCCESSFUL') {
      return 'completed';
    }
    if (stageIndex === activeIndex) {
      return 'current';
    }
    return 'upcoming';
  }

  roleDisplayName(role: WorkflowRole): string {
    return ROLE_LABELS[role] ?? role;
  }

  private loadEvents(claimId: string): void {
    this.loadingEvents.set(true);
    this.eventsError.set(null);

    this.workflowApi
      .listEvents(claimId)
      .pipe(finalize(() => this.loadingEvents.set(false)))
      .subscribe({
        next: (items) => this.events.set(items),
        error: (err: unknown) => {
          const apiError = extractApiError(err);
          this.eventsError.set(apiError?.message ?? 'Unable to load workflow audit timeline.');
        },
      });
  }
}
