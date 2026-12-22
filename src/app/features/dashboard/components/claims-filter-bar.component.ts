import { Component, DestroyRef, computed, effect, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';

import {
  ClaimFormOptionsResponse,
  ClaimStatus,
  ClaimingAsset,
  MarketCode,
} from '../../../core/models/meta.models';

export interface ClaimFilterCriteria {
  search: string;
  status: ClaimStatus | '';
  market: MarketCode | '';
  asset: ClaimingAsset | '';
  adjuster: string;
  sort: string;
}

export const DEFAULT_CLAIM_FILTERS: ClaimFilterCriteria = {
  search: '',
  status: '',
  market: '',
  asset: '',
  adjuster: '',
  sort: 'createdAt,desc',
};

export interface SortOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-claims-filter-bar',
  imports: [ReactiveFormsModule],
  templateUrl: './claims-filter-bar.component.html',
})
export class ClaimsFilterBarComponent {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  readonly options = input<ClaimFormOptionsResponse | null>(null);
  readonly filters = input<ClaimFilterCriteria>(DEFAULT_CLAIM_FILTERS);

  readonly filtersChange = output<ClaimFilterCriteria>();
  readonly resetFilters = output<void>();

  readonly sortOptions: readonly SortOption[] = [
    { value: 'createdAt,desc', label: 'Newest Created' },
    { value: 'createdAt,asc', label: 'Oldest Created' },
    { value: 'updatedAt,desc', label: 'Recently Updated' },
    { value: 'estimatedTotalRepairCosts,desc', label: 'Repair Cost (High to Low)' },
    { value: 'estimatedTotalRepairCosts,asc', label: 'Repair Cost (Low to High)' },
    { value: 'market,asc', label: 'Market (A-Z)' },
    { value: 'claimantName,asc', label: 'Claimant Name (A-Z)' },
  ];

  readonly form = this.fb.group({
    search: [''],
    status: ['' as ClaimStatus | ''],
    market: ['' as MarketCode | ''],
    asset: ['' as ClaimingAsset | ''],
    adjuster: [''],
    sort: ['createdAt,desc'],
  });

  readonly hasActiveFilters = computed(() => {
    const f = this.filters();
    return (
      f.search.trim().length > 0 ||
      f.status !== '' ||
      f.market !== '' ||
      f.asset !== '' ||
      f.adjuster.trim().length > 0 ||
      f.sort !== DEFAULT_CLAIM_FILTERS.sort
    );
  });

  constructor() {
    effect(() => {
      const current = this.filters();
      this.form.patchValue(current, { emitEvent: false });
    });

    this.form.controls.search.valueChanges
      .pipe(
        map((value) => value.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.emitFilters());

    this.form.controls.adjuster.valueChanges
      .pipe(
        map((value) => value.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.emitFilters());
  }

  onImmediateFilterChange(): void {
    this.emitFilters();
  }

  onReset(): void {
    this.form.setValue(DEFAULT_CLAIM_FILTERS, { emitEvent: false });
    this.resetFilters.emit();
  }

  private emitFilters(): void {
    const raw = this.form.getRawValue();
    this.filtersChange.emit({
      search: raw.search.trim(),
      status: raw.status,
      market: raw.market,
      asset: raw.asset,
      adjuster: raw.adjuster.trim(),
      sort: raw.sort || DEFAULT_CLAIM_FILTERS.sort,
    });
  }
}
