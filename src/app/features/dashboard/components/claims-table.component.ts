import { DatePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { PagedResponse } from '../../../core/models/api.models';
import { ClaimFormOptionsResponse, ClaimStatus } from '../../../core/models/meta.models';
import { formatCurrencyAmount } from '../../../shared/utils/currency.util';
import { ClaimSummaryItemDto } from '../../claims/models/claim.models';

@Component({
  selector: 'app-claims-table',
  imports: [DatePipe, RouterLink],
  templateUrl: './claims-table.component.html',
})
export class ClaimsTableComponent {
  readonly pageData = input<PagedResponse<ClaimSummaryItemDto> | null>(null);
  readonly loading = input(false);
  readonly error = input<string | null>(null);
  readonly options = input<ClaimFormOptionsResponse | null>(null);

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();
  readonly claimSelected = output<string>();

  readonly pageSizeOptions = [10, 20, 50] as const;

  readonly rangeSummary = computed(() => {
    const data = this.pageData();
    if (!data || data.totalElements === 0) {
      return '0 claims';
    }
    const start = data.page * data.size + 1;
    const end = start + data.content.length - 1;
    return `Showing ${start}-${end} of ${data.totalElements} claims`;
  });

  formatAmount(amount: number, currency: string): string {
    return formatCurrencyAmount(amount, currency);
  }

  assetDisplayName(code: string): string {
    const match = this.options()?.claimingAssets.find((item) => item.code === code);
    return match?.displayName ?? this.humanizeCode(code);
  }

  incidentDisplayName(code: string): string {
    const match = this.options()?.incidentTypes.find((item) => item.code === code);
    return match?.displayName ?? this.humanizeCode(code);
  }

  statusBadgeClasses(status: ClaimStatus): string {
    switch (status) {
      case 'SUBMITTED':
        return 'bg-sky-50 text-sky-800 ring-sky-200';
      case 'PENDING_DIRECTOR_APPROVAL':
      case 'PENDING_FINANCE_APPROVAL':
        return 'bg-amber-50 text-amber-800 ring-amber-200';
      case 'CUSTOMER_CLAIM_PENDING':
        return 'bg-indigo-50 text-indigo-800 ring-indigo-200';
      case 'CUSTOMER_CLAIM_SUCCESSFUL':
        return 'bg-emerald-50 text-emerald-800 ring-emerald-200';
      case 'DENIED':
        return 'bg-rose-50 text-rose-800 ring-rose-200';
    }
  }

  onRowClick(id: string): void {
    this.claimSelected.emit(id);
  }

  onPageSizeSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const parsed = Number(target.value);
    if (Number.isFinite(parsed) && parsed > 0) {
      this.pageSizeChange.emit(parsed);
    }
  }

  goToPreviousPage(): void {
    const data = this.pageData();
    if (data && !data.first) {
      this.pageChange.emit(data.page - 1);
    }
  }

  goToNextPage(): void {
    const data = this.pageData();
    if (data && !data.last) {
      this.pageChange.emit(data.page + 1);
    }
  }

  private humanizeCode(code: string): string {
    return code
      .toLowerCase()
      .split('_')
      .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
      .join(' ');
  }
}
