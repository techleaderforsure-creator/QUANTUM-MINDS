import { getStateConfig } from './tariffs';
import type {
  AreaAndApplianceResult,
  BillSlabPoint,
  BillUnitsResult,
  CalculatorInput,
  ComparisonMetric,
  DailyConsumptionPoint,
  ElectricalLoadResult,
  EmiPlanOption,
  FullAnalysisResult,
  LongTermSavingsMilestone,
  SeasonalSolarPoint,
  SolarRecommendationResult,
  StateTariffConfig,
  ValidationIssue,
  YearlyCashflowPoint,
} from './types';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function validateInputs(input: CalculatorInput): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!Number.isFinite(input.monthlyBillInr) || input.monthlyBillInr <= 0) {
    issues.push({
      field: 'monthlyBillInr',
      step: 1,
      severity: 'error',
      message: 'Please enter a positive monthly electricity bill amount in ₹.',
    });
  } else if (
    (input.consumerCategory === 'Domestic' && input.monthlyBillInr > 250000) ||
    (input.consumerCategory === 'Commercial' && input.monthlyBillInr > 2000000)
  ) {
    issues.push({
      field: 'monthlyBillInr',
      step: 1,
      severity: 'warning',
      message:
        'This monthly bill is unusually high for a single rooftop meter; verify whether HT/three-phase transformer metering applies.',
    });
  }

  if (input.customTariffInrPerKwh !== null) {
    if (!Number.isFinite(input.customTariffInrPerKwh) || input.customTariffInrPerKwh <= 0) {
      issues.push({
        field: 'customTariffInrPerKwh',
        step: 2,
        severity: 'error',
        message: 'Assumed effective tariff must be greater than ₹0/kWh.',
      });
    } else if (input.customTariffInrPerKwh > 35) {
      issues.push({
        field: 'customTariffInrPerKwh',
        step: 2,
        severity: 'warning',
        message: 'Effective tariff above ₹35/kWh is unusually high for Indian grid tariffs.',
      });
    }
  }

  if (input.unitsMode === 'known') {
    if (
      input.knownUnitsKwh === null ||
      !Number.isFinite(input.knownUnitsKwh) ||
      input.knownUnitsKwh <= 0
    ) {
      issues.push({
        field: 'knownUnitsKwh',
        step: 2,
        severity: 'error',
        message: 'Please enter your monthly consumption in kWh (units) greater than 0.',
      });
    } else if (input.monthlyBillInr > 0) {
      const impliedRate = input.monthlyBillInr / input.knownUnitsKwh;
      if (impliedRate < 1.5 || impliedRate > 30) {
        issues.push({
          field: 'knownUnitsKwh',
          step: 2,
          severity: 'warning',
          message: `Bill ÷ Units gives ₹${impliedRate.toFixed(2)}/kWh, which falls outside typical grid rates. Double-check billing cycle (1 vs 2 months) or fixed charges.`,
        });
      }
    }
  }

  if (!Number.isFinite(input.houseAreaSqFt) || input.houseAreaSqFt < 100) {
    issues.push({
      field: 'houseAreaSqFt',
      step: 3,
      severity: 'error',
      message: 'House area must be at least 100 sq ft.',
    });
  } else if (input.houseAreaSqFt > 100000) {
    issues.push({
      field: 'houseAreaSqFt',
      step: 3,
      severity: 'error',
      message: 'House area exceeds 100,000 sq ft; enter single-building area.',
    });
  }

  if (!Number.isFinite(input.floors) || input.floors < 1 || input.floors > 25) {
    issues.push({
      field: 'floors',
      step: 3,
      severity: 'error',
      message: 'Number of floors must be between 1 and 25.',
    });
  }

  if (!Number.isFinite(input.bedrooms) || input.bedrooms < 0 || input.bedrooms > 30) {
    issues.push({
      field: 'bedrooms',
      step: 3,
      severity: 'error',
      message: 'Number of bedrooms must be between 0 and 30.',
    });
  }

  if (!Number.isFinite(input.occupants) || input.occupants < 1 || input.occupants > 200) {
    issues.push({
      field: 'occupants',
      step: 3,
      severity: 'error',
      message: 'Number of occupants must be at least 1.',
    });
  }

  for (const item of input.appliances) {
    if (!Number.isFinite(item.quantity) || item.quantity < 0) {
      issues.push({
        field: `appliance_${item.id}`,
        step: 4,
        severity: 'error',
        message: `Quantity for "${item.name}" cannot be negative.`,
      });
    }
    if (!Number.isFinite(item.wattageW) || item.wattageW < 0 || item.wattageW > 50000) {
      issues.push({
        field: `appliance_${item.id}`,
        step: 4,
        severity: 'error',
        message: `Wattage for "${item.name}" must be between 0 W and 50,000 W.`,
      });
    }
    if (!Number.isFinite(item.dailyHours) || item.dailyHours < 0 || item.dailyHours > 24) {
      issues.push({
        field: `appliance_${item.id}`,
        step: 4,
        severity: 'error',
        message: `Daily usage hours for "${item.name}" must be between 0 and 24 hours.`,
      });
    }
  }

  if (input.assumptions.loadFactor < 0.15 || input.assumptions.loadFactor > 0.95) {
    issues.push({
      field: 'loadFactor',
      step: 6,
      severity: 'error',
      message: 'Load factor must be between 0.15 and 0.95.',
    });
  }

  if (input.assumptions.demandFactor < 0.15 || input.assumptions.demandFactor > 1.0) {
    issues.push({
      field: 'demandFactor',
      step: 6,
      severity: 'error',
      message: 'Demand factor must be between 0.15 and 1.00.',
    });
  }

  if (
    !Number.isFinite(input.assumptions.emiInterestRateAnnualPercent) ||
    input.assumptions.emiInterestRateAnnualPercent < 0 ||
    input.assumptions.emiInterestRateAnnualPercent > 25
  ) {
    issues.push({
      field: 'emiInterestRateAnnualPercent',
      step: 7,
      severity: 'error',
      message: 'EMI interest rate must be between 0% and 25% p.a.',
    });
  }

  return issues;
}

export function calculateBillAndUnits(
  input: CalculatorInput,
  stateConfig: StateTariffConfig
): BillUnitsResult {
  const safeBill = Math.max(0, Number.isFinite(input.monthlyBillInr) ? input.monthlyBillInr : 0);
  const stateDefaultTariff =
    input.consumerCategory === 'Domestic'
      ? stateConfig.domesticTariffInr
      : stateConfig.commercialTariffInr;

  const isCustomTariffOverride =
    input.customTariffInrPerKwh !== null &&
    Number.isFinite(input.customTariffInrPerKwh) &&
    input.customTariffInrPerKwh > 0;

  const assumedTariff = isCustomTariffOverride
    ? (input.customTariffInrPerKwh as number)
    : stateDefaultTariff;

  const billImpliedUnitsKwh = assumedTariff > 0 ? safeBill / assumedTariff : 0;

  const hasValidKnownUnits =
    input.unitsMode === 'known' &&
    input.knownUnitsKwh !== null &&
    Number.isFinite(input.knownUnitsKwh) &&
    input.knownUnitsKwh > 0;

  const monthlyConsumptionKwh = hasValidKnownUnits
    ? (input.knownUnitsKwh as number)
    : billImpliedUnitsKwh;

  const effectiveTariffInrPerKwh = hasValidKnownUnits
    ? safeBill / (input.knownUnitsKwh as number)
    : assumedTariff;

  return {
    unitsMode: input.unitsMode,
    monthlyBillInr: round2(safeBill),
    effectiveTariffInrPerKwh: round2(effectiveTariffInrPerKwh),
    isTariffEstimated: !hasValidKnownUnits,
    isCustomTariffOverride,
    monthlyConsumptionKwh: round1(monthlyConsumptionKwh),
    dailyConsumptionKwh: round2(monthlyConsumptionKwh / 30),
    yearlyConsumptionKwh: Math.round(monthlyConsumptionKwh * 12),
    billImpliedUnitsKwh: round1(billImpliedUnitsKwh),
  };
}

export function calculateElectricalLoad(
  billUnits: BillUnitsResult,
  input: CalculatorInput
): ElectricalLoadResult {
  const loadFactor = Math.min(0.95, Math.max(0.15, input.assumptions.loadFactor));
  // Formula: Average load (kW) = Monthly consumption (kWh) / (30 * 24)
  const averageLoadKw = billUnits.monthlyConsumptionKwh / (30 * 24);
  // Formula: Estimated peak load (kW) = Average load (kW) / Load factor
  const estimatedPeakLoadKw = averageLoadKw / loadFactor;

  const billAvgKw = billUnits.billImpliedUnitsKwh / (30 * 24);
  const billBasedEstimatedDemandKw = billAvgKw / loadFactor;

  return {
    averageLoadKw: round2(averageLoadKw),
    estimatedPeakLoadKw: round2(estimatedPeakLoadKw),
    billBasedEstimatedDemandKw: round2(billBasedEstimatedDemandKw),
    loadFactorUsed: loadFactor,
    dailyConsumptionKwh: billUnits.dailyConsumptionKwh,
    monthlyConsumptionKwh: billUnits.monthlyConsumptionKwh,
    yearlyConsumptionKwh: billUnits.yearlyConsumptionKwh,
  };
}

export function calculateAreaAndApplianceLoad(input: CalculatorInput): AreaAndApplianceResult {
  const safeArea = Math.max(0, input.houseAreaSqFt);
  const safeFloors = Math.max(1, input.floors);
  const safeOccupants = Math.max(1, input.occupants);

  // Method A: Area-based estimation
  const baseWattsPerSqFt =
    input.consumerCategory === 'Domestic'
      ? input.assumptions.areaWattsPerSqFtDomestic
      : input.assumptions.areaWattsPerSqFtCommercial;

  const occupancyAddonKw =
    Math.max(0, safeOccupants - 2) * 0.25 + Math.max(0, safeFloors - 1) * 0.35;
  const areaEstimatedDemandKw = (safeArea * baseWattsPerSqFt) / 1000 + occupancyAddonKw;

  // Method B: Appliance-based estimation
  const demandFactor = Math.min(1, Math.max(0.15, input.assumptions.demandFactor));
  let totalConnectedWatts = 0;
  let totalEstimatedMonthlyKwh = 0;

  const rawRows = input.appliances.map((item) => {
    const qty = Math.max(0, item.quantity);
    const watts = Math.max(0, item.wattageW);
    const hrs = Math.min(24, Math.max(0, item.dailyHours));
    const itemWatts = qty * watts;
    const itemMonthlyKwh = (itemWatts * hrs * 30) / 1000;
    totalConnectedWatts += itemWatts;
    totalEstimatedMonthlyKwh += itemMonthlyKwh;
    return {
      id: item.id,
      name: item.name,
      category: item.category,
      quantity: qty,
      unitWattageW: watts,
      totalKw: itemWatts / 1000,
      monthlyKwh: itemMonthlyKwh,
    };
  });

  const connectedLoadKw = totalConnectedWatts / 1000;
  const applianceEstimatedDemandKw = connectedLoadKw * demandFactor;

  const applianceBreakdown = rawRows
    .map((r) => ({
      ...r,
      totalKw: round2(r.totalKw),
      sharePercent: connectedLoadKw > 0 ? round1((r.totalKw / connectedLoadKw) * 100) : 0,
      monthlyKwh: round1(r.monthlyKwh),
    }))
    .sort((a, b) => b.totalKw - a.totalKw);

  return {
    areaEstimatedDemandKw: round2(areaEstimatedDemandKw),
    areaDemandRangeKw: {
      low: round2(areaEstimatedDemandKw * 0.78),
      high: round2(areaEstimatedDemandKw * 1.25),
    },
    connectedLoadKw: round2(connectedLoadKw),
    applianceEstimatedDemandKw: round2(applianceEstimatedDemandKw),
    demandFactorUsed: demandFactor,
    applianceEstimatedMonthlyKwh: round1(totalEstimatedMonthlyKwh),
    applianceBreakdown,
  };
}

export function calculateComparison(
  electricalLoad: ElectricalLoadResult,
  areaAndAppliances: AreaAndApplianceResult,
  billUnits: BillUnitsResult
): { comparisons: ComparisonMetric[]; narrative: string[] } {
  const comparisons: ComparisonMetric[] = [
    {
      id: 'bill_demand',
      label: 'Bill-based estimated demand',
      valueKw: electricalLoad.billBasedEstimatedDemandKw,
      basis: `₹${billUnits.monthlyBillInr.toLocaleString('en-IN')}/mo ÷ ₹${billUnits.effectiveTariffInrPerKwh}/kWh ÷ 720h ÷ ${electricalLoad.loadFactorUsed} LF`,
      explanation:
        'Peak demand inferred solely from monthly bill expenditure and assumed effective tariff.',
    },
    {
      id: 'consumption_avg',
      label: 'Consumption-based average load',
      valueKw: electricalLoad.averageLoadKw,
      basis: `${billUnits.monthlyConsumptionKwh} kWh ÷ (30 × 24 hours)`,
      explanation:
        'Continuous 24-hour mean electrical power draw—never the same as peak or connected load.',
    },
    {
      id: 'area_demand',
      label: 'House-area-based demand',
      valueKw: areaAndAppliances.areaEstimatedDemandKw,
      basis: 'Floor area, floors & occupancy benchmark',
      explanation:
        'Statistical rule-of-thumb estimate. Does not reflect actual heavy appliances or inverter efficiency.',
    },
    {
      id: 'appliance_connected',
      label: 'Appliance connected load',
      valueKw: areaAndAppliances.connectedLoadKw,
      basis: 'Sum of all appliance nameplates (W) ÷ 1,000',
      explanation:
        'Theoretical maximum if every single appliance ran simultaneously at 100% rated power.',
    },
    {
      id: 'appliance_demand',
      label: 'Appliance estimated demand',
      valueKw: areaAndAppliances.applianceEstimatedDemandKw,
      basis: `Connected load × ${areaAndAppliances.demandFactorUsed} demand factor`,
      explanation:
        'Realistic simultaneous peak load accounting for diversity (not all loads peak together).',
    },
  ];

  const narrative: string[] = [
    `Consumption-based average load (${electricalLoad.averageLoadKw} kW) represents energy spread evenly across all 720 hours in a month, whereas realistic peak demand (${electricalLoad.estimatedPeakLoadKw} kW at ${electricalLoad.loadFactorUsed} load factor) captures evening and cooling spikes.`,
  ];

  if (areaAndAppliances.connectedLoadKw > areaAndAppliances.applianceEstimatedDemandKw) {
    narrative.push(
      `Your total connected load (${areaAndAppliances.connectedLoadKw} kW) is higher than diversified appliance demand (${areaAndAppliances.applianceEstimatedDemandKw} kW) because water heaters, pumps, and air conditioners rarely operate at 100% simultaneously.`
    );
  }

  const diffAreaVsAppliance = Math.abs(
    areaAndAppliances.areaEstimatedDemandKw - areaAndAppliances.applianceEstimatedDemandKw
  );
  if (diffAreaVsAppliance > 0.8) {
    const higher =
      areaAndAppliances.applianceEstimatedDemandKw > areaAndAppliances.areaEstimatedDemandKw
        ? 'higher'
        : 'lower';
    narrative.push(
      `Your appliance-based demand (${areaAndAppliances.applianceEstimatedDemandKw} kW) is ${higher} than the area-only estimate (${areaAndAppliances.areaEstimatedDemandKw} kW), showing why house square footage alone cannot reliably determine electrical load.`
    );
  }

  return { comparisons, narrative };
}

export function calculateSolarRecommendation(
  billUnits: BillUnitsResult,
  input: CalculatorInput,
  stateConfig: StateTariffConfig
): SolarRecommendationResult {
  const { assumptions, houseAreaSqFt, floors, consumerCategory } = input;
  const effectiveMonthlyYieldPerKw =
    stateConfig.solarYieldKwhPerKwMonth * Math.min(1, Math.max(0.7, assumptions.systemLossFactor));

  // Primary sizing uses actual monthly kWh consumption (NOT house area)
  const rawRequiredKw =
    effectiveMonthlyYieldPerKw > 0
      ? (billUnits.monthlyConsumptionKwh * assumptions.targetSolarOffset) /
        effectiveMonthlyYieldPerKw
      : 0;

  const desiredSolarKw =
    rawRequiredKw <= 0 ? 0 : Math.max(0.5, Math.round(rawRequiredKw * 2) / 2);

  // House area acts strictly as rooftop spatial constraint
  const singleFloorFootprintSqFt = Math.max(0, houseAreaSqFt / Math.max(1, floors));
  const usableRoofAreaSqFt = singleFloorFootprintSqFt * assumptions.usableRoofFraction;
  const maxRooftopCapacityKw = Math.max(
    0,
    Math.floor((usableRoofAreaSqFt / assumptions.sqFtPerKw) * 2) / 2
  );

  const recommendedSolarKw =
    maxRooftopCapacityKw <= 0 ? 0 : Math.min(desiredSolarKw, maxRooftopCapacityKw);
  const isRoofConstrained = desiredSolarKw > maxRooftopCapacityKw;

  let rooftopSuitabilityLabel: SolarRecommendationResult['rooftopSuitabilityLabel'] =
    'Optimal Fit';
  if (isRoofConstrained) {
    rooftopSuitabilityLabel = 'Roof-Space Constrained';
  } else if (recommendedSolarKw >= maxRooftopCapacityKw * 0.8) {
    rooftopSuitabilityLabel = 'Moderate Fit';
  }

  const panelWattageWp = Math.max(250, assumptions.panelWattageWp);
  const requiredPanelCount =
    recommendedSolarKw > 0 ? Math.ceil((recommendedSolarKw * 1000) / panelWattageWp) : 0;
  const actualInstalledDcKw = round2((requiredPanelCount * panelWattageWp) / 1000);
  const requiredRoofAreaSqFt = Math.round(recommendedSolarKw * assumptions.sqFtPerKw);
  const panelPhysicalAreaSqFt = Math.round(requiredPanelCount * 24.5);
  const recommendedRowSpacingFt = 3.5;

  const estimatedMonthlyGenerationKwh = round1(recommendedSolarKw * effectiveMonthlyYieldPerKw);
  const estimatedDailyGenerationKwh = round2(estimatedMonthlyGenerationKwh / 30);
  const estimatedYearlyGenerationKwh = Math.round(estimatedMonthlyGenerationKwh * 12);
  const solarOffsetAchievedPercent =
    billUnits.monthlyConsumptionKwh > 0
      ? Math.min(
          150,
          round1((estimatedMonthlyGenerationKwh / billUnits.monthlyConsumptionKwh) * 100)
        )
      : 0;

  // Benchmark turnkey rooftop EPC cost in India
  let costPerKwInr = 54000;
  if (recommendedSolarKw <= 3) {
    costPerKwInr = 62000;
  } else if (recommendedSolarKw > 10) {
    costPerKwInr = 48000;
  }
  const grossInstallationCostInr = Math.round(recommendedSolarKw * costPerKwInr);

  // PM Surya Ghar Muft Bijli Yojana subsidy for grid-tied Domestic consumers
  let eligibleSubsidyMaxInr = 0;
  if (consumerCategory === 'Domestic' && recommendedSolarKw > 0) {
    if (recommendedSolarKw <= 2) {
      eligibleSubsidyMaxInr = Math.round(recommendedSolarKw * 30000);
    } else if (recommendedSolarKw < 3) {
      eligibleSubsidyMaxInr = Math.round(60000 + (recommendedSolarKw - 2) * 18000);
    } else {
      eligibleSubsidyMaxInr = 78000;
    }
  }

  const subsidyEligibilityStatus =
    consumerCategory === 'Commercial'
      ? 'Not Applicable (Commercial)'
      : assumptions.applyDomesticSubsidy
        ? 'Eligible (Domestic Grid-Tied)'
        : 'Disabled by User';

  const subsidyAmountInr =
    consumerCategory === 'Domestic' && assumptions.applyDomesticSubsidy
      ? eligibleSubsidyMaxInr
      : 0;

  const subsidySchemeName = 'PM Surya Ghar: Muft Bijli Yojana';
  const subsidySlabNote =
    consumerCategory === 'Domestic'
      ? '₹30,000/kW up to 2 kW + ₹18,000 for 3rd kW (capped at ₹78,000 for ≥3 kW)'
      : 'Central residential subsidy applies only to Domestic grid-tied connections';

  const netInstallationCostInr = Math.max(0, grossInstallationCostInr - subsidyAmountInr);

  const selfConsumedKwh = Math.min(estimatedMonthlyGenerationKwh, billUnits.monthlyConsumptionKwh);
  const surplusExportKwh = Math.max(
    0,
    estimatedMonthlyGenerationKwh - billUnits.monthlyConsumptionKwh
  );

  const estimatedMonthlySavingsInr = Math.round(
    selfConsumedKwh * billUnits.effectiveTariffInrPerKwh +
      surplusExportKwh * stateConfig.netMeteringFeedInInr
  );
  const estimatedYearlySavingsInr = estimatedMonthlySavingsInr * 12;

  const estimatedPaybackMonths =
    estimatedMonthlySavingsInr > 0
      ? Math.ceil(netInstallationCostInr / estimatedMonthlySavingsInr)
      : 0;
  const estimatedPaybackYears =
    estimatedYearlySavingsInr > 0
      ? round1(netInstallationCostInr / estimatedYearlySavingsInr)
      : 0;

  // EMI Options (8 months and 12 months)
  const annualRate = Math.max(0, Math.min(25, assumptions.emiInterestRateAnnualPercent ?? 8.5));
  const emiOptions: EmiPlanOption[] = ([8, 12] as const).map((tenureMonths) => {
    const principalInr = netInstallationCostInr;
    if (principalInr <= 0) {
      return {
        tenureMonths,
        principalInr: 0,
        annualInterestRatePercent: annualRate,
        monthlyEmiInr: 0,
        totalPaymentInr: 0,
        totalInterestInr: 0,
        netMonthlyOutflowAfterSavingsInr: -estimatedMonthlySavingsInr,
      };
    }
    if (annualRate === 0) {
      const monthlyEmiInr = Math.round(principalInr / tenureMonths);
      return {
        tenureMonths,
        principalInr,
        annualInterestRatePercent: 0,
        monthlyEmiInr,
        totalPaymentInr: principalInr,
        totalInterestInr: 0,
        netMonthlyOutflowAfterSavingsInr: monthlyEmiInr - estimatedMonthlySavingsInr,
      };
    }
    const monthlyRate = annualRate / 12 / 100;
    const factor = Math.pow(1 + monthlyRate, tenureMonths);
    const exactEmi = (principalInr * monthlyRate * factor) / (factor - 1);
    const monthlyEmiInr = Math.round(exactEmi);
    const totalPaymentInr = Math.round(exactEmi * tenureMonths);
    const totalInterestInr = Math.max(0, totalPaymentInr - principalInr);
    return {
      tenureMonths,
      principalInr,
      annualInterestRatePercent: annualRate,
      monthlyEmiInr,
      totalPaymentInr,
      totalInterestInr,
      netMonthlyOutflowAfterSavingsInr: monthlyEmiInr - estimatedMonthlySavingsInr,
    };
  });

  // 25-year cashflow & 10/15/20/25-year savings milestones (0.5%/yr linear PV degradation)
  const yearlyCashflow: YearlyCashflowPoint[] = [];
  const longTermMilestones: LongTermSavingsMilestone[] = [];
  let cumulativeGrossSavingsInr = 0;
  let cumulativeGenerationKwh = 0;

  for (let year = 1; year <= 25; year++) {
    const degradationFactor = 1 - 0.005 * (year - 1);
    const yearGen = Math.round(estimatedYearlyGenerationKwh * degradationFactor);
    const annualSavingsInr = Math.round(estimatedYearlySavingsInr * degradationFactor);
    cumulativeGrossSavingsInr += annualSavingsInr;
    cumulativeGenerationKwh += yearGen;
    const cumulativeNetSavingsInr = cumulativeGrossSavingsInr - netInstallationCostInr;

    yearlyCashflow.push({
      year,
      annualSavingsInr,
      cumulativeGrossSavingsInr,
      cumulativeNetSavingsInr,
      panelEfficiencyPercent: round1(degradationFactor * 100),
    });

    if (year === 10 || year === 15 || year === 20 || year === 25) {
      longTermMilestones.push({
        years: year,
        cumulativeGrossSavingsInr,
        netAdditionalSavingsInr: cumulativeNetSavingsInr,
        cumulativeGenerationKwh,
      });
    }
  }

  const twentyFiveYearNetSavingsInr =
    longTermMilestones.find((m) => m.years === 25)?.netAdditionalSavingsInr ?? 0;

  const co2OffsetKgPerYear = Math.round(estimatedYearlyGenerationKwh * 0.82);

  return {
    consumptionBasedRequiredKw: round2(rawRequiredKw),
    usableRoofAreaSqFt: Math.round(usableRoofAreaSqFt),
    singleFloorFootprintSqFt: Math.round(singleFloorFootprintSqFt),
    maxRooftopCapacityKw: round1(maxRooftopCapacityKw),
    recommendedSolarKw: round1(recommendedSolarKw),
    isRoofConstrained,
    rooftopSuitabilityLabel,
    panelWattageWp,
    requiredPanelCount,
    actualInstalledDcKw,
    requiredRoofAreaSqFt,
    panelPhysicalAreaSqFt,
    recommendedRowSpacingFt,
    estimatedDailyGenerationKwh,
    estimatedMonthlyGenerationKwh,
    estimatedYearlyGenerationKwh,
    solarOffsetAchievedPercent,
    grossInstallationCostInr,
    subsidyEligibilityStatus,
    subsidySchemeName,
    subsidySlabNote,
    eligibleSubsidyMaxInr,
    subsidyAmountInr,
    netInstallationCostInr,
    emiOptions,
    estimatedMonthlySavingsInr,
    estimatedYearlySavingsInr,
    estimatedPaybackMonths,
    estimatedPaybackYears,
    longTermMilestones,
    yearlyCashflow,
    panelExpectedLifespanYears: '25–30 Years',
    panelEfficientUseYears: 25,
    year25EfficiencyPercent: 88,
    twentyFiveYearNetSavingsInr,
    co2OffsetKgPerYear,
  };
}

export function buildMonthlyProfile(
  monthlyConsumptionKwh: number,
  areaAndAppliances: AreaAndApplianceResult
): DailyConsumptionPoint[] {
  const dailyAvg = monthlyConsumptionKwh / 30;
  // Estimate cooling + intermittent share from appliance breakdown
  const coolingKwh = areaAndAppliances.applianceBreakdown
    .filter((a) => a.category === 'Cooling' || a.category === 'Water & Laundry')
    .reduce((sum, a) => sum + a.monthlyKwh, 0);
  const totalAppKwh = areaAndAppliances.applianceEstimatedMonthlyKwh;
  const coolingRatio =
    totalAppKwh > 0 ? Math.min(0.75, Math.max(0.2, coolingKwh / totalAppKwh)) : 0.42;

  const points: DailyConsumptionPoint[] = [];
  let cumulative = 0;

  for (let day = 1; day <= 30; day++) {
    // Deterministic weekend & warm-afternoon oscillation that averages out to ~1.00 across 30 days
    const isWeekend = day % 7 === 6 || day % 7 === 0;
    const weekendFactor = isWeekend ? 1.12 : 0.95;
    const cycleWave = 1 + 0.08 * Math.sin((day / 30) * Math.PI * 4);
    const totalDay = dailyAvg * weekendFactor * cycleWave;
    const baseKwh = totalDay * (1 - coolingRatio);
    const coolingAndPeakKwh = totalDay * coolingRatio;
    cumulative += totalDay;
    points.push({
      day,
      label: `Day ${day}`,
      baseKwh: round2(baseKwh),
      coolingAndPeakKwh: round2(coolingAndPeakKwh),
      totalKwh: round2(totalDay),
      cumulativeKwh: round1(cumulative),
    });
  }

  // Normalize so cumulative day 30 equals monthlyConsumptionKwh cleanly
  if (cumulative > 0 && monthlyConsumptionKwh > 0) {
    const scale = monthlyConsumptionKwh / cumulative;
    let running = 0;
    for (const p of points) {
      p.baseKwh = round2(p.baseKwh * scale);
      p.coolingAndPeakKwh = round2(p.coolingAndPeakKwh * scale);
      p.totalKwh = round2(p.baseKwh + p.coolingAndPeakKwh);
      running += p.totalKwh;
      p.cumulativeKwh = round1(running);
    }
  }

  return points;
}

export function buildSeasonalSolarProfile(
  monthlyConsumptionKwh: number,
  monthlySolarGenKwh: number
): SeasonalSolarPoint[] {
  const months = [
    { name: 'Jan', loadMul: 0.86, solarMul: 0.94 },
    { name: 'Feb', loadMul: 0.88, solarMul: 1.02 },
    { name: 'Mar', loadMul: 0.98, solarMul: 1.14 },
    { name: 'Apr', loadMul: 1.12, solarMul: 1.18 },
    { name: 'May', loadMul: 1.24, solarMul: 1.2 },
    { name: 'Jun', loadMul: 1.18, solarMul: 0.95 },
    { name: 'Jul', loadMul: 1.02, solarMul: 0.78 },
    { name: 'Aug', loadMul: 0.98, solarMul: 0.82 },
    { name: 'Sep', loadMul: 0.98, solarMul: 0.94 },
    { name: 'Oct', loadMul: 0.96, solarMul: 1.05 },
    { name: 'Nov', loadMul: 0.9, solarMul: 1.0 },
    { name: 'Dec', loadMul: 0.9, solarMul: 0.98 },
  ];

  return months.map((m) => {
    const consumption = round1(monthlyConsumptionKwh * m.loadMul);
    const generation = round1(monthlySolarGenKwh * m.solarMul);
    return {
      month: m.name,
      consumptionKwh: consumption,
      solarGenerationKwh: generation,
      netGridImportKwh: round1(Math.max(0, consumption - generation)),
    };
  });
}

export function buildUnitsVsBillCurve(
  effectiveTariffInrPerKwh: number,
  fixedChargeInr: number,
  userUnitsKwh: number,
  userBillInr: number
): BillSlabPoint[] {
  const maxUnits = Math.max(1000, Math.ceil((userUnitsKwh * 1.4) / 200) * 200);
  const step = Math.max(100, Math.round(maxUnits / 8 / 50) * 50);
  const points: BillSlabPoint[] = [];

  for (let u = 100; u <= maxUnits; u += step) {
    // Tiered illustrative curve around user's effective tariff + fixed charge
    const slabMultiplier = u <= 200 ? 0.82 : u <= 500 ? 0.95 : 1.04;
    const estBill = Math.round(fixedChargeInr + u * effectiveTariffInrPerKwh * slabMultiplier);
    points.push({ unitsKwh: u, estimatedBillInr: estBill });
  }

  if (userUnitsKwh > 0 && userBillInr > 0) {
    points.push({
      unitsKwh: round1(userUnitsKwh),
      estimatedBillInr: Math.round(userBillInr),
      isUserPoint: true,
    });
    points.sort((a, b) => a.unitsKwh - b.unitsKwh);
  }

  return points;
}

export function runFullAnalysis(input: CalculatorInput): FullAnalysisResult {
  const stateConfig = getStateConfig(input.stateCode);
  const issues = validateInputs(input);
  const isValid = !issues.some((i) => i.severity === 'error');

  const billUnits = calculateBillAndUnits(input, stateConfig);
  const electricalLoad = calculateElectricalLoad(billUnits, input);
  const areaAndAppliances = calculateAreaAndApplianceLoad(input);
  const { comparisons, narrative } = calculateComparison(
    electricalLoad,
    areaAndAppliances,
    billUnits
  );
  const solar = calculateSolarRecommendation(billUnits, input, stateConfig);

  const monthlyConsumptionProfile = buildMonthlyProfile(
    billUnits.monthlyConsumptionKwh,
    areaAndAppliances
  );
  const seasonalSolarVsConsumption = buildSeasonalSolarProfile(
    billUnits.monthlyConsumptionKwh,
    solar.estimatedMonthlyGenerationKwh
  );
  const unitsVsBillCurve = buildUnitsVsBillCurve(
    billUnits.effectiveTariffInrPerKwh,
    stateConfig.fixedChargeDomesticInr,
    billUnits.monthlyConsumptionKwh,
    billUnits.monthlyBillInr
  );

  return {
    isValid,
    issues,
    stateConfig,
    billUnits,
    electricalLoad,
    areaAndAppliances,
    comparisons,
    comparisonNarrative: narrative,
    solar,
    charts: {
      monthlyConsumptionProfile,
      seasonalSolarVsConsumption,
      unitsVsBillCurve,
    },
  };
}
