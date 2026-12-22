import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAreaAndApplianceLoad,
  calculateBillAndUnits,
  calculateElectricalLoad,
  calculateSolarRecommendation,
  runFullAnalysis,
  validateInputs,
} from './calculator';
import { DEFAULT_INPUT, getStateConfig } from './tariffs';
import type { CalculatorInput } from './types';

function makeInput(overrides: Partial<CalculatorInput> = {}): CalculatorInput {
  return {
    ...DEFAULT_INPUT,
    ...overrides,
    assumptions: {
      ...DEFAULT_INPUT.assumptions,
      ...(overrides.assumptions ?? {}),
    },
    appliances: overrides.appliances ?? DEFAULT_INPUT.appliances.map((a) => ({ ...a })),
  };
}

test('Option B (bill-only) estimates monthly units using state tariff or custom override', () => {
  const input = makeInput({
    monthlyBillInr: 7800,
    unitsMode: 'estimated',
    stateCode: 'MH',
    consumerCategory: 'Domestic',
    customTariffInrPerKwh: null,
  });
  const state = getStateConfig('MH');
  const res = calculateBillAndUnits(input, state);
  assert.equal(res.isTariffEstimated, true);
  assert.equal(res.effectiveTariffInrPerKwh, 7.8);
  assert.equal(res.monthlyConsumptionKwh, 1000);
  assert.equal(res.yearlyConsumptionKwh, 12000);

  // With custom tariff override of ₹10/kWh
  const overrideRes = calculateBillAndUnits(makeInput({ monthlyBillInr: 5000, customTariffInrPerKwh: 10 }), state);
  assert.equal(overrideRes.isCustomTariffOverride, true);
  assert.equal(overrideRes.monthlyConsumptionKwh, 500);
});

test('Option A (known units) calculates exact effective cost per unit and never overwrites units', () => {
  const input = makeInput({
    monthlyBillInr: 6200,
    unitsMode: 'known',
    knownUnitsKwh: 720,
    stateCode: 'KA',
  });
  const state = getStateConfig('KA');
  const res = calculateBillAndUnits(input, state);
  assert.equal(res.isTariffEstimated, false);
  assert.equal(res.monthlyConsumptionKwh, 720);
  assert.equal(res.dailyConsumptionKwh, 24);
  assert.equal(res.effectiveTariffInrPerKwh, 8.61);

  const load = calculateElectricalLoad(res, input);
  // 720 kWh / (30 * 24) = 1.00 kW
  assert.equal(load.averageLoadKw, 1);
  // Peak load at 0.35 load factor = 1 / 0.35 = 2.86 kW
  assert.equal(load.estimatedPeakLoadKw, 2.86);
});

test('Appliance-based connected load and demand load follow Sum(W)/1000 and demand factor', () => {
  const input = makeInput({
    appliances: [
      { id: 'a1', name: 'AC', category: 'Cooling', quantity: 2, wattageW: 1500, dailyHours: 6 },
      { id: 'a2', name: 'Heater', category: 'Water & Laundry', quantity: 1, wattageW: 2000, dailyHours: 1 },
    ],
    assumptions: {
      ...DEFAULT_INPUT.assumptions,
      demandFactor: 0.6,
    },
  });
  const res = calculateAreaAndApplianceLoad(input);
  // (2*1500 + 1*2000) / 1000 = 5.00 kW
  assert.equal(res.connectedLoadKw, 5);
  // 5.00 * 0.6 = 3.00 kW
  assert.equal(res.applianceEstimatedDemandKw, 3);
});

test('Solar recommendation sizes by consumption first and constrains by rooftop footprint', () => {
  const state = getStateConfig('MH'); // yield = 125 kWh/kWp/month
  const smallRoofInput = makeInput({
    monthlyBillInr: 10000,
    unitsMode: 'known',
    knownUnitsKwh: 1200, // needs ~10 kW
    houseAreaSqFt: 600,
    floors: 2, // single floor roof footprint = 300 sq ft -> usable = 195 sq ft -> max ~2.0 kW
    assumptions: {
      ...DEFAULT_INPUT.assumptions,
      usableRoofFraction: 0.65,
      sqFtPerKw: 95,
      systemLossFactor: 1.0,
      targetSolarOffset: 1.0,
      panelWattageWp: 500,
      applyDomesticSubsidy: true,
    },
  });
  const billUnits = calculateBillAndUnits(smallRoofInput, state);
  const solar = calculateSolarRecommendation(billUnits, smallRoofInput, state);
  assert.equal(solar.isRoofConstrained, true);
  assert.equal(solar.rooftopSuitabilityLabel, 'Roof-Space Constrained');
  assert.equal(solar.recommendedSolarKw, 2);
  assert.equal(solar.requiredPanelCount, 4); // 2000W / 500Wp = 4 panels
  assert.equal(solar.subsidyAmountInr, 60000); // 2 kW * 30,000
});

test('Validation catches negative bill, invalid area, and negative appliance values', () => {
  const bad = makeInput({
    monthlyBillInr: -500,
    houseAreaSqFt: 20,
    unitsMode: 'known',
    knownUnitsKwh: 0,
    appliances: [
      { id: 'x', name: 'Bad Fan', category: 'Lighting & Fans', quantity: -2, wattageW: 75, dailyHours: 25 },
    ],
  });
  const issues = validateInputs(bad);
  const errors = issues.filter((i) => i.severity === 'error');
  assert.ok(errors.length >= 4);
  const full = runFullAnalysis(bad);
  assert.equal(full.isValid, false);
});

test('EMI options compute exact 8-month and 12-month payments for both 0% and interest-bearing plans', () => {
  const state = getStateConfig('MH');
  const zeroInterestInput = makeInput({
    monthlyBillInr: 4500,
    assumptions: { ...DEFAULT_INPUT.assumptions, emiInterestRateAnnualPercent: 0 },
  });
  const billZero = calculateBillAndUnits(zeroInterestInput, state);
  const solarZero = calculateSolarRecommendation(billZero, zeroInterestInput, state);
  assert.equal(solarZero.emiOptions.length, 2);
  assert.equal(solarZero.emiOptions[0].tenureMonths, 8);
  assert.equal(solarZero.emiOptions[0].totalInterestInr, 0);
  assert.equal(solarZero.emiOptions[0].totalPaymentInr, solarZero.netInstallationCostInr);
  assert.equal(solarZero.emiOptions[1].tenureMonths, 12);
  assert.equal(solarZero.emiOptions[1].totalInterestInr, 0);

  const interestInput = makeInput({
    monthlyBillInr: 4500,
    assumptions: { ...DEFAULT_INPUT.assumptions, emiInterestRateAnnualPercent: 12 },
  });
  const solarInt = calculateSolarRecommendation(
    calculateBillAndUnits(interestInput, state),
    interestInput,
    state
  );
  assert.ok(solarInt.emiOptions[0].totalInterestInr > 0);
  assert.ok(solarInt.emiOptions[1].totalInterestInr > solarInt.emiOptions[0].totalInterestInr);
  assert.ok(solarInt.emiOptions[0].monthlyEmiInr > solarInt.emiOptions[1].monthlyEmiInr);
});

test('Subsidy eligibility, generation breakdown, payback months, 10/15/20/25-year milestones, and roof area match specs', () => {
  const state = getStateConfig('MH');
  const domestic = makeInput({ consumerCategory: 'Domestic', monthlyBillInr: 4500 });
  const domSolar = calculateSolarRecommendation(
    calculateBillAndUnits(domestic, state),
    domestic,
    state
  );
  assert.equal(domSolar.subsidyEligibilityStatus, 'Eligible (Domestic Grid-Tied)');
  assert.equal(domSolar.subsidyAmountInr, 78000);
  assert.equal(domSolar.netInstallationCostInr, domSolar.grossInstallationCostInr - 78000);
  assert.equal(
    domSolar.estimatedDailyGenerationKwh,
    Math.round((domSolar.estimatedMonthlyGenerationKwh / 30) * 100) / 100
  );
  assert.ok(domSolar.estimatedPaybackMonths > 0);
  assert.deepEqual(
    domSolar.longTermMilestones.map((m) => m.years),
    [10, 15, 20, 25]
  );
  assert.ok(
    domSolar.longTermMilestones[3].netAdditionalSavingsInr >
      domSolar.longTermMilestones[0].netAdditionalSavingsInr
  );
  assert.equal(domSolar.panelEfficientUseYears, 25);
  assert.equal(domSolar.requiredRoofAreaSqFt, Math.round(domSolar.recommendedSolarKw * 95));

  const commercial = makeInput({ consumerCategory: 'Commercial', monthlyBillInr: 8000 });
  const comSolar = calculateSolarRecommendation(
    calculateBillAndUnits(commercial, state),
    commercial,
    state
  );
  assert.equal(comSolar.subsidyEligibilityStatus, 'Not Applicable (Commercial)');
  assert.equal(comSolar.subsidyAmountInr, 0);
});
