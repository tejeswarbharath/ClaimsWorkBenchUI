import { ClaimFormOptionsResponse } from '../../../core/models/meta.models';

export const DEFAULT_CLAIM_FORM_OPTIONS: ClaimFormOptionsResponse = {
  markets: [
    { code: 'US', name: 'United States', region: 'North America', currencyCode: 'USD' },
    { code: 'UK', name: 'United Kingdom', region: 'Europe', currencyCode: 'GBP' },
    { code: 'EU', name: 'European Union', region: 'Europe', currencyCode: 'EUR' },
    { code: 'IN', name: 'India', region: 'Asia Pacific', currencyCode: 'INR' },
    { code: 'SG', name: 'Singapore', region: 'Asia Pacific', currencyCode: 'SGD' },
    { code: 'AU', name: 'Australia', region: 'Asia Pacific', currencyCode: 'AUD' },
  ],
  insuranceTiers: [
    { code: 'GOLD_TIER', displayName: 'Gold Tier' },
    { code: 'PLATINUM_TIER', displayName: 'Platinum Tier' },
    { code: 'TITANIUM_TIER', displayName: 'Titanium Tier' },
  ],
  claimingAssets: [
    { code: 'CARS', displayName: 'Cars' },
    { code: 'BIKES', displayName: 'Bikes' },
    { code: 'COMMERCIAL_VEHICLES', displayName: 'Commercial Vehicles' },
    { code: 'HOMES', displayName: 'Homes' },
    { code: 'OFFICES', displayName: 'Offices' },
    { code: 'FACTORIES', displayName: 'Factories' },
  ],
  incidentTypes: [
    { code: 'ROAD_ACCIDENT', displayName: 'Road Accident' },
    { code: 'VEHICLE_THEFT', displayName: 'Vehicle Theft' },
    { code: 'FLOOD_DAMAGE', displayName: 'Flood Damage' },
    { code: 'FIRE', displayName: 'Fire' },
    { code: 'NATURAL_DISASTER', displayName: 'Natural Disaster' },
    { code: 'BURGLARY', displayName: 'Burglary' },
    { code: 'BURST_PIPES', displayName: 'Burst Pipes' },
  ],
  inspectionAuthorities: [
    { code: 'POLICE', displayName: 'Police' },
    { code: 'FIRE_SAFETY', displayName: 'Fire Safety' },
    { code: 'LICENSED_MOTOR_SURVEYOR', displayName: 'Licensed Motor Surveyor' },
    { code: 'OTHER_OFFICIALS', displayName: 'Other Officials' },
  ],
  settlementTypes: [
    { code: 'CASHLESS_GARAGE_REPAIR', displayName: 'Cashless Garage Repair' },
    { code: 'BILL_REIMBURSEMENT', displayName: 'Bill Reimbursement' },
    { code: 'REPAIR_COSTS', displayName: 'Repair Costs' },
    { code: 'REPLACEMENT_VALUE_OF_LOST_ITEMS', displayName: 'Replacement Value of Lost Items' },
  ],
  claimStatuses: [
    { code: 'SUBMITTED', displayName: 'Submitted' },
    { code: 'PENDING_DIRECTOR_APPROVAL', displayName: 'Pending Director Approval' },
    { code: 'PENDING_FINANCE_APPROVAL', displayName: 'Pending Finance Approval' },
    { code: 'DENIED', displayName: 'Denied' },
    { code: 'CUSTOMER_CLAIM_PENDING', displayName: 'Customer Claim Pending' },
    { code: 'CUSTOMER_CLAIM_SUCCESSFUL', displayName: 'Customer Claim Successful' },
  ],
};
