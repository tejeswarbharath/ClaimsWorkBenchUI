import { ClaimStatus } from '../../../core/models/meta.models';
import { ClaimDetailResponse } from './claim.models';

export type WorkflowRole =
  | 'SUBMITTER'
  | 'ADJUSTER'
  | 'DIRECTOR'
  | 'FINANCE'
  | 'PARTNER_REPAIRER'
  | 'ADMIN_OVERRIDE'
  | 'SYSTEM';

export type WorkflowActionType =
  | 'SUBMIT_TO_DIRECTOR'
  | 'DIRECTOR_APPROVE'
  | 'DIRECTOR_REJECT'
  | 'FINANCE_APPROVE'
  | 'FINANCE_REJECT'
  | 'MARK_COMPLETE';

export interface ClaimWorkflowActionRequest {
  action: WorkflowActionType;
  comment?: string | null;
  version?: number | null;
}

export interface ClaimEventResponse {
  id: string;
  claimId: string;
  fromStatus: ClaimStatus | null;
  fromStatusDisplayName: string | null;
  toStatus: ClaimStatus;
  toStatusDisplayName: string;
  actorUserId: string;
  actorName: string;
  workflowRoleActed: WorkflowRole;
  action: string;
  comment: string | null;
  createdAt: string;
}

export interface ClaimWorkflowActionResponse {
  claim: ClaimDetailResponse;
  event: ClaimEventResponse;
  availableActions: WorkflowActionType[];
}
