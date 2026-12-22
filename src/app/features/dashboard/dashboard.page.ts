import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { PagedResponse, extractApiError } from '../../core/models/api.models';
import { ClaimSummaryItemDto, DashboardSummaryResponse } from '../../core/models/claim.models';
import { AuthService } from '../../core/services/auth.service';
import { ClaimsApiService } from '../../core/services/claims-api.service';
import { MetaService } from '../../core/services/meta.service';
import {
  ClaimFilterCriteria,
  ClaimsFilterBarComponent,
  DEFAULT_CLAIM_FILTERS,
} from './claims-filter-bar.component';
import { ClaimsTableComponent } from './claims-table.component';
import { SummaryCardsComponent } from './summary-cards.component';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, SummaryCardsComponent, ClaimsFilterBarComponent, ClaimsTableComponent],
  templateUrl: './dashboard.page.html',
})
export class DashboardPage implements OnInit {
  protected readonly authService = inject(AuthService);
  protected readonly metaService = inject(MetaService);
  private readonly claimsApi = inject(ClaimsApiService);
  private readonly router = inject(Router);

  readonly summary = signal<DashboardSummaryResponse | null>(null);
  readonly summaryLoading = signal(false);
  readonly summaryError = signal<string | null>(null);

  readonly filters = signal<ClaimFilterCriteria>({ ...DEFAULT_CLAIM_FILTERS });
  readonly pageIndex = signal(0);
  readonly pageSize = signal(20);

  readonly claimsPage = signal<PagedResponse<ClaimSummaryItemDto> | null>(null);
  readonly claimsLoading = signal(false);
  readonly claimsError = signal<string | null>(null);

  ngOnInit(): void {
    this.metaService.getFormOptions().subscribe({
      error: () => {
        // Metadata errors do not block claims loading; table falls back to humanized enum codes
      },
    });
    this.refreshDashboard();
  }

  refreshDashboard(): void {
    this.loadSummary();
    this.loadClaims();
  }

  loadSummary(): void {
    this.summaryLoading.set(true);
    this.summaryError.set(null);

    this.claimsApi
      .getSummary()
      .pipe(finalize(() => this.summaryLoading.set(false)))
      .subscribe({
        next: (data) => this.summary.set(data),
        error: (err: unknown) => {
          const apiError = extractApiError(err);
          this.summaryError.set(apiError?.message ?? 'Failed to load dashboard summary metrics.');
        },
      });
  }

  loadClaims(): void {
    this.claimsLoading.set(true);
    this.claimsError.set(null);

    const activeFilters = this.filters();
    this.claimsApi
      .listClaims({
        ...activeFilters,
        page: this.pageIndex(),
        size: this.pageSize(),
      })
      .pipe(finalize(() => this.claimsLoading.set(false)))
      .subscribe({
        next: (page) => this.claimsPage.set(page),
        error: (err: unknown) => {
          const apiError = extractApiError(err);
          this.claimsError.set(apiError?.message ?? 'Failed to load claims list.');
        },
      });
  }

  onFiltersChange(nextFilters: ClaimFilterCriteria): void {
    this.filters.set(nextFilters);
    this.pageIndex.set(0);
    this.loadClaims();
  }

  onResetFilters(): void {
    this.filters.set({ ...DEFAULT_CLAIM_FILTERS });
    this.pageIndex.set(0);
    this.loadClaims();
  }

  onPageChange(nextPage: number): void {
    this.pageIndex.set(nextPage);
    this.loadClaims();
  }

  onPageSizeChange(nextSize: number): void {
    this.pageSize.set(nextSize);
    this.pageIndex.set(0);
    this.loadClaims();
  }

  onSelectClaim(claimId: string): void {
    void this.router.navigate(['/claims', claimId]);
  }
}
