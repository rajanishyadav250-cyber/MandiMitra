/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type WeightUnit = 'kg' | 'quintal' | 'ton' | 'bag';
export type QualityGrade = 'grade_a' | 'grade_b' | 'grade_c';
export type SupportedLanguage = 'en' | 'hi' | 'pa' | 'mr' | 'te' | 'gu' | 'bn' | 'ta' | 'kn' | 'ml' | 'or';
export type ActiveScreen = 'markets' | 'history' | 'khata' | 'settings' | 'home' | 'nearby' | 'transfer' | 'ledger';
export type FarmerGender = 'male' | 'female' | 'other';
export type IdVerificationStatus = 'unverified' | 'pending' | 'verified';

export interface IdVerificationDetails {
  idType: 'aadhaar' | 'pm_kisan' | 'kcc' | 'voter_id' | 'mandi_pass';
  idNumber: string; // masked (e.g. "XXXX-XXXX-9842")
  holderFullName: string;
  status: IdVerificationStatus;
  verifiedAt?: string;
  certificateRef?: string;
  documentPhotoUrl?: string;
  otpVerified?: boolean;
}

export interface BuyerProfile {
  id: string;
  name: string;
  type: 'wholesaler' | 'processor' | 'retail_chain' | 'exporter' | 'commission_agent';
  typeLabelEn: string;
  typeLabelHi: string;
  apmcLicenseNo: string;
  rating: number; // e.g. 4.8
  paymentSpeed: 'instant_upi' | 'within_24h' | 'enam_escrow';
  paymentSpeedLabelEn: string;
  paymentSpeedLabelHi: string;
  procurementDemandTonsPerWeek: number;
  contactPerson: string;
  contactPhone: string;
  activeStatus: 'actively_buying' | 'high_demand' | 'quota_full';
  procurementCounter: string; // e.g. "Gate 2, Platform B"
}

export interface CropPriceRange {
  minPrice: number;
  modalPrice: number;
  maxPrice: number;
  priceTrend: 'rising' | 'stable' | 'falling';
  trendDiff: number; // e.g. +1.50 or -0.80
  dailyArrivalQuintals: number;
  priceHistory7d?: number[];
}

export interface Crop {
  id: string;
  nameEn: string;
  nameHi: string;
  category: 'vegetable' | 'grain' | 'spice' | 'pulse' | 'cash';
  standardBagWeightKg: number; // e.g. 50kg for grains, 25kg for tomato crate
  mspPerQuintal?: number; // Government Minimum Support Price (₹/quintal)
  perishabilityRisk: 'high' | 'medium' | 'low';
  defaultPrices: Record<string, number>; // marketId -> price in INR per kg
  priceRanges?: Record<string, CropPriceRange>;
}

export interface Mandi {
  id: string;
  name: string;
  nameHi?: string;
  distanceKm: number;
  transportCost: number; // in INR
  isAutoCalculatedTransport: boolean;
  vehicleType?: string;
  hamaliPerKg: number; // loading / unloading per kg, standard 0.15
  apmcCessPercent: number; // 0 to 2%
  ruralDevCessPercent?: number; // 0.5%
  pricePerKg: number; // active modal price in INR/kg
  minPricePerKg?: number;
  modalPricePerKg?: number;
  maxPricePerKg?: number;
  todayArrivalQuintals?: number;
  priceHistory7d?: number[];
  priceTrend?: 'rising' | 'stable' | 'falling';
  trendDiff?: number;
  mandiTier?: string;
  buyers: BuyerProfile[];
  // Nearby finder & GPS attributes
  lat?: number;
  lng?: number;
  operatingHours?: string;
  auctionTime?: string;
  gateQueueMins?: number;
  currentStatus?: 'open' | 'closed' | 'closing_soon';
  roadQuality?: 'national_highway' | 'state_highway' | 'rural_pakka';
  contactOfficerPhone?: string;
  amenities?: string[];
}

export type PackagingType = 'plastic_crates' | 'gunny_bags' | 'loose' | 'corrugated_boxes' | 'loose_bulk';

export interface ConsignmentDetails {
  lotNumber: string;
  qualityGrade: QualityGrade;
  packagingType: PackagingType;
  estimatedMoisturePercent?: number;
  paymentPreference: 'upi_instant' | 'dbt_bank' | 'cash';
}

export interface MarketCalculation {
  mandiId: string;
  mandiName: string;
  distanceKm: number;
  originalQuantityKg: number;
  transitLossKg: number;
  deliverableQuantityKg: number;
  pricePerKg: number;
  effectiveSellingPricePerKg: number;
  pricePerQuintal: number;
  minPricePerKg: number;
  modalPricePerKg: number;
  maxPricePerKg: number;
  grossRevenue: number;
  // Seller Deductions
  transportCost: number;
  loadingFarmCost: number;
  mandiHamaliCost: number;
  otherDeductions: number;
  totalSellerCost: number;
  totalCost: number;
  netReturn: number;
  effectiveRatePerKg: number;
  profitDifferenceVsBest: number;
  isBest: boolean;
  reachesTargetPrice?: boolean;
  targetPriceDiff?: number;
  // Buyer Procurement Side
  buyerApmcCessCost: number;
  buyerCommissionCost: number;
  buyerTotalLandedCost: number;
  buyerLandedRatePerKg: number;
  // Market Dynamics
  todayArrivalQuintals: number;
  priceTrend: 'rising' | 'stable' | 'falling';
  trendDiff: number;
  buyers: BuyerProfile[];
}

export interface LocationPreferences {
  village: string;
  tehsil: string;
  district: string;
  state: string;
  pincode: string;
  maxDistanceKm: number;
  roadType: 'all' | 'highway' | 'rural';
  preferredMandiType: 'all' | 'apmc_terminal' | 'local_haat';
}

export interface BankAccount {
  id: string;
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  branchName: string;
  accountType: 'savings' | 'current' | 'kcc';
  isPrimary: boolean;
  upiId?: string;
}

export interface MoneyTransfer {
  id: string;
  date: string;
  amount: number;
  type: 'payout' | 'buyer_deposit' | 'upi_transfer' | 'direct_bank';
  status: 'completed' | 'processing' | 'failed';
  utrNumber: string;
  beneficiaryAccount: string;
  beneficiaryName: string;
  cropLotRef?: string;
  mandiName?: string;
  paymentMode: 'upi' | 'imps' | 'rtgs' | 'dbt';
  remarks?: string;
}

export interface FarmerProfile {
  id: string;
  name: string;
  gender?: FarmerGender;
  phone: string;
  email?: string;
  photoUrl?: string;
  village: string;
  district: string;
  state: string;
  landSizeAcres: number;
  kisanId: string;
  primaryCrops: string[];
  hasTractor: boolean;
  preferredMandi?: string;
  locationPreferences?: LocationPreferences;
  bankAccounts?: BankAccount[];
  availableBalance?: number;
  idVerification?: IdVerificationDetails;
  termsAccepted?: boolean;
  termsAcceptedDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DispatchRecord {
  id: string;
  userId: string;
  mandiId?: string;
  mandiName: string;
  cropId: string;
  cropName: string;
  quantityKg?: number;
  quantityQtl?: number;
  pricePerQtl?: number;
  grossTotal: number;
  totalDeductions?: number;
  netPayout: number;
  bestMandi?: string;
  bestNetReturn?: number;
  bestRatePerKg?: number;
  transportCost?: number;
  distanceKm?: number;
  date?: string;
  dispatchDate?: string;
  buyerName?: string;
  notes?: string;
  createdAt: string;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  defaultWeightUnit: WeightUnit;
  includeTransitLoss: boolean;
  enableTransitShrinkage?: boolean;
  includeApmcCess: boolean;
  enableApmcCessDeductions?: boolean;
  soundEffects: boolean;
  hapticFeedback?: boolean;
  priceAlertNotifications?: boolean;
  dispatchSmsAlerts?: boolean;
  autoDetectLocation?: boolean;
  currencyFormat?: 'INR_SYMBOL' | 'RS';
}

export type PermissionStatusType = 'granted' | 'prompt' | 'denied' | 'unsupported';

export interface AppPermissionsState {
  camera: PermissionStatusType;
  microphone: PermissionStatusType;
  location: PermissionStatusType;
  notifications: PermissionStatusType;
}

export interface PriceAlert {
  id: string;
  userId: string;
  cropId: string;
  cropName: string;
  mandiId?: string; // specific mandi or 'all'
  mandiName?: string;
  condition: 'above' | 'below' | 'price_drop_warning';
  targetPricePerKg: number;
  currentPricePerKg: number;
  enabled: boolean;
  pushEnabled: boolean;
  lastTriggeredAt?: string;
  createdAt: string;
  notes?: string;
}

export interface PreBookingContract {
  id: string; // e.g. "LOCK-2026-8492"
  userId: string;
  farmerName: string;
  farmerPhone: string;
  cropId: string;
  cropName: string;
  mandiId: string;
  mandiName: string;
  quantityKg: number;
  quantityQuintals: number;
  lockedPricePerKg: number;
  lockedPricePerQuintal: number;
  guaranteedGrossTotal: number;
  buyerName: string;
  buyerLicenseNo: string;
  buyerCounter: string;
  deliverySlotDate: string;
  deliverySlotTime: string;
  status: 'active' | 'redeemed' | 'expired' | 'cancelled';
  downsideProtectionPercent: number; // e.g. 100% price protection against market drop
  createdAt: string;
  expiresAt: string;
  contractTokenHash: string;
  redeemedAt?: string;
  spotPriceAtArrival?: number;
  savedMoneyInr?: number;
}

export interface ComparisonEnteredMandi {
  mandiId: string;
  mandiName: string;
  distanceKm: number;
  pricePerKg: number;
  transportCost: number;
}

export interface ComparisonResultItem {
  rank: number;
  mandiId: string;
  mandiName: string;
  distanceKm: number;
  pricePerKg: number;
  grossRevenue: number;
  transportCost: number;
  totalDeductions: number;
  netReturn: number;
  effectiveRatePerKg: number;
  profitDifferenceVsBest: number;
  isBest: boolean;
  reachesTargetPrice: boolean;
}

export interface MarketComparisonRecord {
  id: string;
  userId: string;
  // Details Entered (Inputs)
  cropId: string;
  cropName: string;
  quantityValue: number;
  weightUnit: WeightUnit;
  totalWeightKg: number;
  isDetailedMode: boolean;
  qualityGrade: QualityGrade;
  packagingType: PackagingType;
  paymentPreference: 'upi_instant' | 'dbt_bank' | 'cash';
  lotNumber: string;
  minPriceThreshold: number;
  enteredMarkets: ComparisonEnteredMandi[];
  // Results Obtained (Outputs)
  bestMandiId: string;
  bestMandiName: string;
  bestNetReturn: number;
  bestGrossRevenue: number;
  bestTransportCost: number;
  bestEffectiveRatePerKg: number;
  profitAdvantageInr: number;
  targetPriceMetCount: number;
  rankedResults: ComparisonResultItem[];
  notes?: string;
  createdAt: string;
}
