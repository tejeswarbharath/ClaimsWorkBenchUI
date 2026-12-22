import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import { extractApiError } from '../../core/models/api.models';
import { ClaimDetailResponse } from '../../core/models/claim.models';
import { ClaimStatus } from '../../core/models/meta.models';
import { WorkflowActionType } from '../../core/models/workflow.models';
import {
  ClaimTransitionResult,
  ClaimWorkflowApiService,
} from '../../core/services/claim-workflow-api.service';
import { NotificationService } from '../../core/services/notification.service';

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

@Component({
  selector: 'app-claim-workflow-panel',
  imports: [FormsModule],
  templateUrl: './claim-workflow-panel.component.html',
})
export class ClaimWorkflowPanelComponent {
  private readonly workflowApi = inject(ClaimWorkflowApiService);
  private readonly notificationService = inject(NotificationService);

  readonly claim = input.required<ClaimDetailResponse>();
  readonly etag = input<string | null>(null);
  readonly highlightedReviewMode = input<string | null>(null);
  readonly readOnly = input<boolean>(false);
  readonly documentCount = input<number | null>(null);

  readonly workflowUpdated = output<ClaimTransitionResult>();
  readonly conflictDetected = output<409 | 412>();
  readonly reloadRequested = output<void>();

  readonly submittingAction = signal<WorkflowActionType | null>(null);
  readonly actionComment = signal('');
  readonly actionError = signal<string | null>(null);
  readonly staleConflictStatus = signal<409 | 412 | null>(null);

  readonly requiresSupportingDocument = computed(
    () => this.claim().status === 'SUBMITTED' && this.documentCount() === 0,
  );

  constructor() {
    effect(() => {
      // Clear stale conflict/error state whenever parent refreshes claim version or status
      this.claim();
      this.etag();
      this.staleConflictStatus.set(null);
      this.actionError.set(null);
    });
  }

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

  onCommentChange(value: string): void {
    this.actionComment.set(value);
    if (this.actionError()) {
      this.actionError.set(null);
    }
  }

  submitAction(action: WorkflowActionType): void {
    if (this.readOnly() || this.submittingAction()) {
      return;
    }

    if (action === 'SUBMIT_TO_DIRECTOR' && this.requiresSupportingDocument()) {
      this.actionError.set(
        'Please upload at least one supporting document before submitting the claim to the Director.',
      );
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
      .transitionClaim(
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
          this.staleConflictStatus.set(null);
          this.actionError.set(null);
          this.workflowUpdated.emit(result);
          this.notificationService.showSuccess(
            ACTION_SUCCESS_MESSAGES[action],
            'Workflow Updated',
          );
        },
        error: (err: unknown) => {
          const apiError = extractApiError(err);
          const statusCode = apiError?.status ?? (err instanceof HttpErrorResponse ? err.status : null);
          const message = apiError?.message ?? 'Failed to execute workflow action.';
          this.actionError.set(message);

          if (statusCode === 409 || statusCode === 412) {
            this.staleConflictStatus.set(statusCode);
            this.conflictDetected.emit(statusCode);
            this.notificationService.showWarning(
              message,
              statusCode === 412 ? 'Precondition Failed (412)' : 'Version Conflict (409)',
            );
            return;
          }

          this.notificationService.showError(message, 'Workflow Action Failed');
        },
      });
  }

  requestReload(): void {
    this.reloadRequested.emit();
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
}
