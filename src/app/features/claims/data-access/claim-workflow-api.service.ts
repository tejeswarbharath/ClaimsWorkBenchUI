import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API_BASE_URL, apiEndpoints } from '../../../core/http/api.config';
import { ClaimDetailResponse } from '../models/claim.models';
import {
  ClaimEventResponse,
  ClaimWorkflowActionRequest,
  ClaimWorkflowActionResponse,
  WorkflowActionType,
} from '../models/workflow.models';

export interface ClaimTransitionResult {
  claim: ClaimDetailResponse;
  event: ClaimEventResponse;
  availableActions: WorkflowActionType[];
  etag: string | null;
}

@Injectable({ providedIn: 'root' })
export class ClaimWorkflowApiService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = apiEndpoints(inject(API_BASE_URL));

  getEvents(claimId: string): Observable<ClaimEventResponse[]> {
    return this.http.get<ClaimEventResponse[]>(this.endpoints.claims.events(claimId));
  }

  transitionClaim(
    claimId: string,
    payload: ClaimWorkflowActionRequest,
    ifMatch?: string | null,
  ): Observable<ClaimTransitionResult> {
    const effectiveIfMatch =
      ifMatch?.trim() || (payload.version != null ? `"${payload.version}"` : null);

    let headers = new HttpHeaders();
    if (effectiveIfMatch) {
      headers = headers.set('If-Match', effectiveIfMatch);
    }

    return this.http
      .post<ClaimWorkflowActionResponse>(this.endpoints.claims.workflowActions(claimId), payload, {
        headers,
        observe: 'response',
      })
      .pipe(map((response) => this.toTransitionResult(response)));
  }

  private toTransitionResult(
    response: HttpResponse<ClaimWorkflowActionResponse>,
  ): ClaimTransitionResult {
    const body = response.body;
    if (!body) {
      throw new Error('Workflow action response body was empty');
    }
    const headerEtag = response.headers.get('ETag');
    return {
      claim: body.claim,
      event: body.event,
      availableActions: body.availableActions ?? [],
      etag: headerEtag ?? `"${body.claim.version}"`,
    };
  }
}
