import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, shareReplay, tap, throwError } from 'rxjs';

import { API_BASE_URL, apiEndpoints } from '../config/api.config';
import {
  ClaimFormOptionsResponse,
  MARKET_CURRENCY_MAP,
  MarketCode,
  MarketOptionDto,
} from '../models/meta.models';

@Injectable({ providedIn: 'root' })
export class MetaService {
  private readonly http = inject(HttpClient);
  private readonly endpoints = apiEndpoints(inject(API_BASE_URL));

  private cachedOptions$: Observable<ClaimFormOptionsResponse> | null = null;

  readonly options = signal<ClaimFormOptionsResponse | null>(null);

  getFormOptions(forceRefresh = false): Observable<ClaimFormOptionsResponse> {
    if (forceRefresh || !this.cachedOptions$) {
      this.cachedOptions$ = this.http
        .get<ClaimFormOptionsResponse>(this.endpoints.meta.options)
        .pipe(
          tap((response) => this.options.set(response)),
          catchError((error) => {
            this.cachedOptions$ = null;
            return throwError(() => error);
          }),
          shareReplay(1),
        );
    }
    return this.cachedOptions$;
  }

  getMarketByCode(code: string): Observable<MarketOptionDto> {
    return this.http.get<MarketOptionDto>(this.endpoints.meta.marketByCode(code));
  }

  resolveCurrencyForMarket(marketCode: MarketCode): string {
    const loadedMarket = this.options()?.markets.find((market) => market.code === marketCode);
    return loadedMarket?.currencyCode ?? MARKET_CURRENCY_MAP[marketCode];
  }
}
