export type ConsumerCategory = 'Domestic' | 'Commercial';

export type UnitsInputMode = 'known' | 'estimated';

export interface StateTariffConfig {
  code: string;
  name: string;
  discomNote: string;
  domesticTariffInr: number; // Effective average ₹/kWh estimate
  commercialTariffInr: number; // Effective average ₹/kWh estimate
  solarYieldKwhPerKwMonth: number; // Average monthly kWh generated per 1 kWp
  netMeteringFeedInInr: number; // Approximate surplus export rate ₹/kWh
  fixedChargeDomesticInr: number; // Typical monthly fixed charge note
}

export interface ApplianceItem {
  id: string;
  name: string;
  category: 'Cooling' | 'Kitchen' | 'Lighting & Fans' | 'Water & Laundry' | 'Other';
  quantity: number;
  wattageW: number;
  dailyHours: number;
  isDefault?: boolean;
}

export interface EngineeringAssumptions {
  loadFactor: number; // Average load / Peak load (0.15 - 0.95)
  demandFactor: number; // Estimated demand / Connected load (0.15 - 1.0)
  areaWattsPerSqFtDomestic: number; // W/sq ft baseline for area-based estimate
  areaWattsPerSqFtCommercial: number;
  usableRoofFraction: number; // 0.30 - 0.85 of single-floor footprint
  sqFtPerKw: number; // ~95 sq ft per kWp including tilt & walkway spacing
  panelWattageWp: number; // e.g., 545 Wp
  targetSolarOffset: number; // 0.50 - 1.00
  applyDomesticSubsidy: boolean; // PM Surya Ghar subsidy toggle
  systemLossFactor: number; // 0.85 - 1.00 shading/inverter derating
  emiInterestRateAnnualPercent: number; // 0% - 18% annual EMI interest rate
}

export interface CalculatorInput {
  monthlyBillInr: number;
  unitsMode: UnitsInputMode;
  knownUnitsKwh: number | null;
  stateCode: string;
  consumerCategory: ConsumerCategory;
  customTariffInrPerKwh: number | null; // User override for assumed tariff
  houseAreaSqFt: number;
  floors: number;
  bedrooms: number;
  occupants: number;
  appliances: ApplianceItem[];
  assumptions: EngineeringAssumptions;
}

export interface ValidationIssue {
  field: string;
  step: number;
  severity: 'error' | 'warning';
  message: string;
}

export interface BillUnitsResult {
  unitsMode: UnitsInputMode;
  monthlyBillInr: number;
  effectiveTariffInrPerKwh: number;
  isTariffEstimated: boolean;
  isCustomTariffOverride: boolean;
  monthlyConsumptionKwh: number;
  dailyConsumptionKwh: number;
  yearlyConsumptionKwh: number;
  billImpliedUnitsKwh: number;
}

export interface ElectricalLoadResult {
  averageLoadKw: number;
  estimatedPeakLoadKw: number;
  billBasedEstimatedDemandKw: number;
  loadFactorUsed: number;
  dailyConsumptionKwh: number;
  monthlyConsumptionKwh: number;
  yearlyConsumptionKwh: number;
}

export interface AreaAndApplianceResult {
  areaEstimatedDemandKw: number;
  areaDemandRangeKw: { low: number; high: number };
  connectedLoadKw: number;
  applianceEstimatedDemandKw: number;
  demandFactorUsed: number;
  applianceEstimatedMonthlyKwh: number;
  applianceBreakdown: Array<{
    id: string;
    name: string;
    category: ApplianceItem['category'];
    quantity: number;
    unitWattageW: number;
    totalKw: number;
    sharePercent: number;
    monthlyKwh: number;
  }>;
}

export interface ComparisonMetric {
  id:
    | 'bill_demand'
    | 'consumption_avg'
    | 'area_demand'
    | 'appliance_connected'
    | 'appliance_demand';
  label: string;
  valueKw: number;
  basis: string;
  explanation: string;
}

export interface EmiPlanOption {
  tenureMonths: 8 | 12;
  principalInr: number;
  annualInterestRatePercent: number;
  monthlyEmiInr: number;
  totalPaymentInr: number;
  totalInterestInr: number;
  netMonthlyOutflowAfterSavingsInr: number;
}

export interface LongTermSavingsMilestone {
  years: 10 | 15 | 20 | 25;
  cumulativeGrossSavingsInr: number;
  netAdditionalSavingsInr: number;
  cumulativeGenerationKwh: number;
}

export interface YearlyCashflowPoint {
  year: number;
  annualSavingsInr: number;
  cumulativeGrossSavingsInr: number;
  cumulativeNetSavingsInr: number;
  panelEfficiencyPercent: number;
}

export interface SolarRecommendationResult {
  consumptionBasedRequiredKw: number;
  usableRoofAreaSqFt: number;
  singleFloorFootprintSqFt: number;
  maxRooftopCapacityKw: number;
  recommendedSolarKw: number;
  isRoofConstrained: boolean;
  rooftopSuitabilityLabel: 'Optimal Fit' | 'Moderate Fit' | 'Roof-Space Constrained';
  panelWattageWp: number;
  requiredPanelCount: number;
  actualInstalledDcKw: number;
  requiredRoofAreaSqFt: number;
  panelPhysicalAreaSqFt: number;
  recommendedRowSpacingFt: number;
  estimatedDailyGenerationKwh: number;
  estimatedMonthlyGenerationKwh: number;
  estimatedYearlyGenerationKwh: number;
  solarOffsetAchievedPercent: number;
  grossInstallationCostInr: number;
  subsidyEligibilityStatus:
    | 'Eligible (Domestic Grid-Tied)'
    | 'Not Applicable (Commercial)'
    | 'Disabled by User';
  subsidySchemeName: string;
  subsidySlabNote: string;
  eligibleSubsidyMaxInr: number;
  subsidyAmountInr: number;
  netInstallationCostInr: number;
  emiOptions: EmiPlanOption[];
  estimatedMonthlySavingsInr: number;
  estimatedYearlySavingsInr: number;
  estimatedPaybackMonths: number;
  estimatedPaybackYears: number;
  longTermMilestones: LongTermSavingsMilestone[];
  yearlyCashflow: YearlyCashflowPoint[];
  panelExpectedLifespanYears: string;
  panelEfficientUseYears: number;
  year25EfficiencyPercent: number;
  twentyFiveYearNetSavingsInr: number;
  co2OffsetKgPerYear: number;
}

export interface DailyConsumptionPoint {
  day: number;
  label: string;
  baseKwh: number;
  coolingAndPeakKwh: number;
  totalKwh: number;
  cumulativeKwh: number;
}

export interface SeasonalSolarPoint {
  month: string;
  consumptionKwh: number;
  solarGenerationKwh: number;
  netGridImportKwh: number;
}

export interface BillSlabPoint {
  unitsKwh: number;
  estimatedBillInr: number;
  isUserPoint?: boolean;
}

export interface FullAnalysisResult {
  isValid: boolean;
  issues: ValidationIssue[];
  stateConfig: StateTariffConfig;
  billUnits: BillUnitsResult;
  electricalLoad: ElectricalLoadResult;
  areaAndAppliances: AreaAndApplianceResult;
  comparisons: ComparisonMetric[];
  comparisonNarrative: string[];
  solar: SolarRecommendationResult;
  charts: {
    monthlyConsumptionProfile: DailyConsumptionPoint[];
    seasonalSolarVsConsumption: SeasonalSolarPoint[];
    unitsVsBillCurve: BillSlabPoint[];
  };
}
