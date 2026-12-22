import { HttpClient, HttpHeaders, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API_BASE_URL, apiEndpoints } from '../config/api.config';
import {
  ClaimEventResponse,
  ClaimWorkflowActionRequest,
  ClaimWorkflowActionResponse,
} from '../models/workflow.models';

export interface WorkflowActionResult {
  response: ClaimWorkflowActionResponse;
  etag: string | null;
}

@Injectable({ providedIn: 'root' })
export class WorkflowApiService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = apiEndpoints(inject(API_BASE_URL));

  listEvents(claimId: string): Observable<ClaimEventResponse[]> {
    return this.http.get<ClaimEventResponse[]>(this.endpoints.claims.events(claimId));
  }

  executeAction(
    claimId: string,
    payload: ClaimWorkflowActionRequest,
    ifMatch?: string | null,
  ): Observable<WorkflowActionResult> {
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
      .pipe(map((response) => this.toActionResult(response)));
  }

  private toActionResult(response: HttpResponse<ClaimWorkflowActionResponse>): WorkflowActionResult {
    const body = response.body;
    if (!body) {
      throw new Error('Workflow action response body was empty');
    }
    const headerEtag = response.headers.get('ETag');
    return {
      response: body,
      etag: headerEtag ?? `"${body.claim.version}"`,
    };
  }
}
