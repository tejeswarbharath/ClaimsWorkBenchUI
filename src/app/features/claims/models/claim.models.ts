import {
  ClaimingAsset,
  ClaimStatus,
  IncidentType,
  InspectionAuthority,
  InsuranceTier,
  MarketCode,
  SettlementType,
} from '../../../core/models/meta.models';

export interface ClaimUpsertRequest {
  name: string;
  email: string;
  contactNumber: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  pinCode: string;

  insuranceName: string;
  insuranceType: InsuranceTier;
  market: MarketCode;
  currency?: string | null;

  claimingAsset: ClaimingAsset;
  incidentType: IncidentType;
  incidentInspectionAuthority: InspectionAuthority;
  incidentLocation: string;
  settlementType: SettlementType;

  directorName: string;
  directorEmail: string;
  claimAdjusterName: string;
  claimAdjusterEmail: string;

  estimatedTotalRepairCosts: number;
  totalInsuredSum: number;

  partnerRepairCompany: string;
  repairContactName: string;
  repairContactNumber: string;
  repairContactEmail: string;
  repairCompanyFullAddress: string;

  version?: number | null;
}

export interface ClaimDetailResponse {
  id: string;
  ownerUserId: string;

  name: string;
  email: string;
  contactNumber: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  pinCode: string;

  insuranceName: string;
  insuranceType: InsuranceTier;
  market: MarketCode;
  currency: string;

  claimingAsset: ClaimingAsset;
  incidentType: IncidentType;
  incidentInspectionAuthority: InspectionAuthority;
  incidentLocation: string;
  settlementType: SettlementType;

  directorName: string;
  directorEmail: string;
  claimAdjusterName: string;
  claimAdjusterEmail: string;

  estimatedTotalRepairCosts: number;
  totalInsuredSum: number;

  partnerRepairCompany: string;
  repairContactName: string;
  repairContactNumber: string;
  repairContactEmail: string;
  repairCompanyFullAddress: string;

  status: ClaimStatus;
  statusDisplayName: string;
  denialReason: string | null;
  rejectionComment: string | null;
  editableByCurrentUser: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ClaimSummaryItemDto {
  id: string;
  claimantName: string;
  claimantEmail: string;
  insuranceName: string;
  insuranceType: InsuranceTier;
  market: MarketCode;
  currency: string;
  claimingAsset: ClaimingAsset;
  incidentType: IncidentType;
  claimAdjusterName: string;
  claimAdjusterEmail: string;
  estimatedTotalRepairCosts: number;
  totalInsuredSum: number;
  status: ClaimStatus;
  statusDisplayName: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface MarketExposureDto {
  market: MarketCode;
  marketName: string;
  currency: string;
  openClaimCount: number;
  estimatedRepairCosts: number;
  totalInsuredSum: number;
}

export interface DashboardSummaryResponse {
  totalClaims: number;
  openClaimsCount: number;
  deniedClaimsCount: number;
  completedClaimsCount: number;
  openEstimatedRepairCosts: number;
  openTotalInsuredSum: number;
  marketExposures: MarketExposureDto[];
}

export interface ClaimListQuery {
  search?: string;
  status?: ClaimStatus | '';
  market?: MarketCode | '';
  asset?: ClaimingAsset | '';
  adjuster?: string;
  page?: number;
  size?: number;
  sort?: string;
}
