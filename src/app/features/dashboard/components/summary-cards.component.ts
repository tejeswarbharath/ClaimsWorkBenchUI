import { Component, computed, input } from '@angular/core';

import {
  computeRatioPercent,
  formatCurrencyAmount,
  formatDecimal,
} from '../../../shared/utils/currency.util';
import { DashboardSummaryResponse, MarketExposureDto } from '../../claims/models/claim.models';

@Component({
  selector: 'app-summary-cards',
  templateUrl: './summary-cards.component.html',
})
export class SummaryCardsComponent {
  readonly summary = input<DashboardSummaryResponse | null>(null);
  readonly loading = input(false);
  readonly error = input<string | null>(null);

  readonly aggregateCurrency = computed<string | null>(() => {
    const exposures = this.summary()?.marketExposures ?? [];
    const distinctCurrencies = new Set(exposures.map((item) => item.currency));
    return distinctCurrencies.size === 1 ? (exposures[0]?.currency ?? null) : null;
  });

  readonly hasMixedCurrencies = computed<boolean>(() => {
    const exposures = this.summary()?.marketExposures ?? [];
    return new Set(exposures.map((item) => item.currency)).size > 1;
  });

  readonly aggregateRepairRatio = computed<number>(() => {
    const data = this.summary();
    if (!data) {
      return 0;
    }
    return computeRatioPercent(data.openEstimatedRepairCosts, data.openTotalInsuredSum);
  });

  formatAggregateAmount(amount: number): string {
    const singleCurrency = this.aggregateCurrency();
    return singleCurrency ? formatCurrencyAmount(amount, singleCurrency) : formatDecimal(amount);
  }

  formatExposureAmount(amount: number, currency: string): string {
    return formatCurrencyAmount(amount, currency);
  }

  exposureRatio(exposure: MarketExposureDto): number {
    return computeRatioPercent(exposure.estimatedRepairCosts, exposure.totalInsuredSum);
  }
}
