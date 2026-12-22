import { HttpClient, HttpHeaders, HttpParams, HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { API_BASE_URL, apiEndpoints } from '../../../core/http/api.config';
import { PagedResponse } from '../../../core/models/api.models';
import {
  ClaimDetailResponse,
  ClaimListQuery,
  ClaimSummaryItemDto,
  ClaimUpsertRequest,
  DashboardSummaryResponse,
} from '../models/claim.models';

export interface ClaimDetailResult {
  claim: ClaimDetailResponse;
  etag: string | null;
}

@Injectable({ providedIn: 'root' })
export class ClaimsApiService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = apiEndpoints(inject(API_BASE_URL));

  listClaims(query: ClaimListQuery = {}): Observable<PagedResponse<ClaimSummaryItemDto>> {
    let params = new HttpParams();

    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query.status) {
      params = params.set('status', query.status);
    }
    if (query.market) {
      params = params.set('market', query.market);
    }
    if (query.asset) {
      params = params.set('asset', query.asset);
    }
    if (query.adjuster?.trim()) {
      params = params.set('adjuster', query.adjuster.trim());
    }
    if (query.page !== undefined) {
      params = params.set('page', String(query.page));
    }
    if (query.size !== undefined) {
      params = params.set('size', String(query.size));
    }
    if (query.sort?.trim()) {
      params = params.set('sort', query.sort.trim());
    }

    return this.http.get<PagedResponse<ClaimSummaryItemDto>>(this.endpoints.claims.base, {
      params,
    });
  }

  getSummary(): Observable<DashboardSummaryResponse> {
    return this.http.get<DashboardSummaryResponse>(this.endpoints.claims.summary);
  }

  getClaim(id: string): Observable<ClaimDetailResult> {
    return this.http
      .get<ClaimDetailResponse>(this.endpoints.claims.byId(id), { observe: 'response' })
      .pipe(map((response) => this.toDetailResult(response)));
  }

  createClaim(payload: ClaimUpsertRequest): Observable<ClaimDetailResult> {
    return this.http
      .post<ClaimDetailResponse>(this.endpoints.claims.base, payload, { observe: 'response' })
      .pipe(map((response) => this.toDetailResult(response)));
  }

  updateClaim(
    id: string,
    payload: ClaimUpsertRequest,
    ifMatch?: string | null,
  ): Observable<ClaimDetailResult> {
    const effectiveIfMatch =
      ifMatch?.trim() || (payload.version != null ? `"${payload.version}"` : null);

    let headers = new HttpHeaders();
    if (effectiveIfMatch) {
      headers = headers.set('If-Match', effectiveIfMatch);
    }

    return this.http
      .put<ClaimDetailResponse>(this.endpoints.claims.byId(id), payload, {
        headers,
        observe: 'response',
      })
      .pipe(map((response) => this.toDetailResult(response)));
  }

  private toDetailResult(response: HttpResponse<ClaimDetailResponse>): ClaimDetailResult {
    const claim = response.body;
    if (!claim) {
      throw new Error('Claim response body was empty');
    }
    const headerEtag = response.headers.get('ETag');
    const etag = headerEtag ?? `"${claim.version}"`;
    return { claim, etag };
  }
}
