import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { MetaService } from '../../../core/http/meta.service';
import { PagedResponse } from '../../../core/models/api.models';
import { ClaimFormOptionsResponse } from '../../../core/models/meta.models';
import { ClaimsApiService } from '../../claims/data-access/claims-api.service';
import {
  ClaimListQuery,
  ClaimSummaryItemDto,
  DashboardSummaryResponse,
} from '../../claims/models/claim.models';

@Injectable({ providedIn: 'root' })
export class DashboardFacade {
  private readonly claimsApi = inject(ClaimsApiService);
  private readonly metaService = inject(MetaService);

  get formOptions() {
    return this.metaService.options;
  }

  loadFormOptions(forceRefresh = false): Observable<ClaimFormOptionsResponse> {
    return this.metaService.getFormOptions(forceRefresh);
  }

  loadSummary(): Observable<DashboardSummaryResponse> {
    return this.claimsApi.getSummary();
  }

  loadClaims(query: ClaimListQuery = {}): Observable<PagedResponse<ClaimSummaryItemDto>> {
    return this.claimsApi.listClaims(query);
  }
}
