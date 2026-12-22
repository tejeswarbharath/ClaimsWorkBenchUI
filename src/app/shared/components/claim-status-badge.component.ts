import { Component, computed, input } from '@angular/core';

import { ClaimStatus } from '../../core/models/meta.models';

@Component({
  selector: 'app-claim-status-badge',
  template: `
    <span
      class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1"
      [class]="badgeClasses()"
    >
      {{ label() }}
    </span>
  `,
})
export class ClaimStatusBadgeComponent {
  readonly status = input.required<ClaimStatus>();
  readonly displayName = input<string | null>(null);

  readonly label = computed(() => this.displayName() || this.status());

  readonly badgeClasses = computed(() => {
    switch (this.status()) {
      case 'DENIED':
        return 'bg-rose-50 text-rose-800 ring-rose-200';
      case 'CUSTOMER_CLAIM_SUCCESSFUL':
        return 'bg-emerald-50 text-emerald-800 ring-emerald-200';
      case 'CUSTOMER_CLAIM_PENDING':
        return 'bg-amber-50 text-amber-800 ring-amber-200';
      case 'PENDING_DIRECTOR_APPROVAL':
      case 'PENDING_FINANCE_APPROVAL':
        return 'bg-indigo-50 text-indigo-800 ring-indigo-200';
      default:
        return 'bg-slate-100 text-slate-800 ring-slate-200';
    }
  });
}
