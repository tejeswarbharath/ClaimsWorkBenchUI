import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';

import { extractApiError } from '../../core/models/api.models';
import { DashboardSummaryResponse } from '../../core/models/claim.models';
import { AuthService } from '../../core/services/auth.service';
import { ClaimsApiService } from '../../core/services/claims-api.service';
import { MetaService } from '../../core/services/meta.service';
import { SummaryCardsComponent } from './summary-cards.component';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, SummaryCardsComponent],
  templateUrl: './dashboard.page.html',
})
export class DashboardPage implements OnInit {
  protected readonly authService = inject(AuthService);
  private readonly claimsApi = inject(ClaimsApiService);
  private readonly metaService = inject(MetaService);

  readonly summary = signal<DashboardSummaryResponse | null>(null);
  readonly summaryLoading = signal(false);
  readonly summaryError = signal<string | null>(null);

  ngOnInit(): void {
    this.metaService.getFormOptions().subscribe({
      error: () => {
        // Metadata errors will be surfaced cleanly when filter options are requested
      },
    });
    this.loadSummary();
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
}
