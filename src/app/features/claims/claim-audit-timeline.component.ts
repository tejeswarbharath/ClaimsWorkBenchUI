import { DatePipe } from '@angular/common';
import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { finalize } from 'rxjs';

import { extractApiError } from '../../core/models/api.models';
import { ClaimEventResponse, WorkflowRole } from '../../core/models/workflow.models';
import { ClaimWorkflowApiService } from '../../core/services/claim-workflow-api.service';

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
  selector: 'app-claim-audit-timeline',
  imports: [DatePipe],
  templateUrl: './claim-audit-timeline.component.html',
})
export class ClaimAuditTimelineComponent {
  private readonly workflowApi = inject(ClaimWorkflowApiService);

  readonly claimId = input.required<string>();
  readonly refreshTrigger = input<number>(0);
  readonly latestEvent = input<ClaimEventResponse | null>(null);

  readonly events = signal<ClaimEventResponse[]>([]);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private lastLoadKey: string | null = null;

  constructor() {
    effect(() => {
      const id = this.claimId();
      const seq = this.refreshTrigger();
      if (!id) {
        return;
      }
      const key = `${id}:${seq}`;
      if (key === this.lastLoadKey) {
        return;
      }
      this.lastLoadKey = key;
      untracked(() => this.loadEvents(id));
    });

    effect(() => {
      const evt = this.latestEvent();
      const id = untracked(() => this.claimId());
      if (!evt || evt.claimId !== id) {
        return;
      }
      untracked(() => {
        this.events.update((existing) =>
          existing.some((item) => item.id === evt.id) ? existing : [...existing, evt],
        );
      });
    });
  }

  refresh(): void {
    const id = this.claimId();
    if (id) {
      this.loadEvents(id);
    }
  }

  roleDisplayName(role: WorkflowRole): string {
    return ROLE_LABELS[role] ?? role;
  }

  private loadEvents(claimId: string): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.workflowApi
      .getEvents(claimId)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (items) => this.events.set(items),
        error: (err: unknown) => {
          const apiError = extractApiError(err);
          this.errorMessage.set(apiError?.message ?? 'Unable to load workflow audit timeline.');
        },
      });
  }
}
