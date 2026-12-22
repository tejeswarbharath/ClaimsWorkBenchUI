export type MarketCode = 'US' | 'UK' | 'EU' | 'IN' | 'SG' | 'AU';

export type InsuranceTier = 'GOLD_TIER' | 'PLATINUM_TIER' | 'TITANIUM_TIER';

export type ClaimingAsset =
  | 'CARS'
  | 'BIKES'
  | 'COMMERCIAL_VEHICLES'
  | 'HOMES'
  | 'OFFICES'
  | 'FACTORIES';

export type IncidentType =
  | 'ROAD_ACCIDENT'
  | 'VEHICLE_THEFT'
  | 'FLOOD_DAMAGE'
  | 'FIRE'
  | 'NATURAL_DISASTER'
  | 'BURGLARY'
  | 'BURST_PIPES';

export type InspectionAuthority =
  | 'POLICE'
  | 'FIRE_SAFETY'
  | 'LICENSED_MOTOR_SURVEYOR'
  | 'OTHER_OFFICIALS';

export type SettlementType =
  | 'CASHLESS_GARAGE_REPAIR'
  | 'BILL_REIMBURSEMENT'
  | 'REPAIR_COSTS'
  | 'REPLACEMENT_VALUE_OF_LOST_ITEMS';

export type ClaimStatus =
  | 'SUBMITTED'
  | 'PENDING_DIRECTOR_APPROVAL'
  | 'PENDING_FINANCE_APPROVAL'
  | 'DENIED'
  | 'CUSTOMER_CLAIM_PENDING'
  | 'CUSTOMER_CLAIM_SUCCESSFUL';

export interface MarketOptionDto {
  code: MarketCode;
  name: string;
  region: string;
  currencyCode: string;
}

export interface OptionItemDto<T extends string = string> {
  code: T;
  displayName: string;
}

export interface ClaimFormOptionsResponse {
  markets: MarketOptionDto[];
  insuranceTiers: OptionItemDto<InsuranceTier>[];
  claimingAssets: OptionItemDto<ClaimingAsset>[];
  incidentTypes: OptionItemDto<IncidentType>[];
  inspectionAuthorities: OptionItemDto<InspectionAuthority>[];
  settlementTypes: OptionItemDto<SettlementType>[];
  claimStatuses: OptionItemDto<ClaimStatus>[];
}

export const MARKET_CURRENCY_MAP: Readonly<Record<MarketCode, string>> = {
  US: 'USD',
  UK: 'GBP',
  EU: 'EUR',
  IN: 'INR',
  SG: 'SGD',
  AU: 'AUD',
};
