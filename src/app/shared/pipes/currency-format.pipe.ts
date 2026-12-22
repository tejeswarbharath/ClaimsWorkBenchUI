import { Pipe, PipeTransform } from '@angular/core';

import { formatCurrencyAmount } from '../utils/currency.util';

@Pipe({
  name: 'currencyFormat',
})
export class CurrencyFormatPipe implements PipeTransform {
  transform(amount: number | null | undefined, currencyCode?: string | null): string {
    return formatCurrencyAmount(amount ?? 0, currencyCode);
  }
}
