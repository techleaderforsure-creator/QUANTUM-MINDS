import { jsPDF } from 'jspdf';
import type { CalculatorInput, FullAnalysisResult } from '../engine/types';

function inrAscii(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-IN')}`;
}

export function downloadEngineeringPdfReport(
  input: CalculatorInput,
  analysis: FullAnalysisResult
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const drawSectionHeader = (title: string) => {
    ensureSpace(14);
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, contentWidth, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin + 3, y + 5.5);
    y += 12;
  };

  const drawKeyValueRow = (label: string, value: string, note?: string) => {
    ensureSpace(7);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin + 2, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(value, margin + 88, y);
    if (note) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(note, margin + 128, y);
    }
    y += 6;
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text('SolarSmart AI - Electrical Load & Solar Capacity Report', margin, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `State: ${analysis.stateConfig.name} (${input.consumerCategory})  |  Generated: ${new Date().toLocaleDateString('en-IN')}`,
    margin,
    20
  );
  y = 36;

  // Section 1: Bill & Consumption Summary
  drawSectionHeader('1. Electricity Bill & Energy Consumption (kWh)');
  drawKeyValueRow('Monthly Electricity Bill', inrAscii(analysis.billUnits.monthlyBillInr));
  drawKeyValueRow(
    'Effective Tariff Rate',
    `Rs. ${analysis.billUnits.effectiveTariffInrPerKwh.toFixed(2)} / kWh`,
    analysis.billUnits.isTariffEstimated ? '(Estimated)' : '(From Bill Units)'
  );
  drawKeyValueRow(
    'Monthly / Daily / Yearly Units',
    `${analysis.billUnits.monthlyConsumptionKwh} kWh/mo`,
    `${analysis.billUnits.dailyConsumptionKwh.toFixed(1)} kWh/d · ${analysis.billUnits.yearlyConsumptionKwh} kWh/yr`
  );
  y += 2;

  // Section 2: Electrical Load Analysis
  drawSectionHeader('2. Electrical Power & Load Comparison (kW)');
  drawKeyValueRow(
    'Average Electrical Load',
    `${analysis.electricalLoad.averageLoadKw.toFixed(2)} kW`,
    'Monthly kWh / 720 hrs'
  );
  drawKeyValueRow(
    'Estimated Peak Load',
    `${analysis.electricalLoad.estimatedPeakLoadKw.toFixed(2)} kW`,
    `Load Factor: ${analysis.electricalLoad.loadFactorUsed}`
  );
  drawKeyValueRow(
    'Connected Appliance Load',
    `${analysis.areaAndAppliances.connectedLoadKw.toFixed(2)} kW`,
    'Sum of Wattages / 1000'
  );
  drawKeyValueRow(
    'Appliance / House Area Demand',
    `${analysis.areaAndAppliances.applianceEstimatedDemandKw.toFixed(2)} kW`,
    `Area bench: ${analysis.areaAndAppliances.areaEstimatedDemandKw.toFixed(2)} kW`
  );
  y += 2;

  // Section 3: Rooftop Solar Sizing, Generation & Installation Requirements
  drawSectionHeader('3. Solar Sizing, Generation & Rooftop Requirements');
  drawKeyValueRow(
    'Recommended Solar Capacity',
    `${analysis.solar.recommendedSolarKw.toFixed(1)} kWp`,
    analysis.solar.rooftopSuitabilityLabel
  );
  drawKeyValueRow(
    'Panels & Required Roof Area',
    `${analysis.solar.requiredPanelCount} x ${analysis.solar.panelWattageWp} Wp`,
    `~${analysis.solar.requiredRoofAreaSqFt} sq ft · ~${analysis.solar.recommendedRowSpacingFt} ft spacing`
  );
  drawKeyValueRow(
    'Daily / Monthly / Yearly Output',
    `${analysis.solar.estimatedMonthlyGenerationKwh} kWh/mo`,
    `${analysis.solar.estimatedDailyGenerationKwh.toFixed(1)} kWh/d · ${analysis.solar.estimatedYearlyGenerationKwh} kWh/yr`
  );
  drawKeyValueRow(
    'Panel Lifespan & Warranty',
    analysis.solar.panelExpectedLifespanYears,
    `${analysis.solar.panelEfficientUseYears} yrs efficient (${analysis.solar.year25EfficiencyPercent}% at Yr 25)`
  );
  y += 2;

  // Section 4: Cost, Subsidy, EMI Options & Long-Term Savings
  drawSectionHeader('4. Cost, Govt. Subsidy, EMI & Long-Term Savings');
  drawKeyValueRow('Total Installation Price', inrAscii(analysis.solar.grossInstallationCostInr));
  drawKeyValueRow(
    'Government Subsidy',
    `- ${inrAscii(analysis.solar.subsidyAmountInr)}`,
    analysis.solar.subsidyEligibilityStatus
  );
  drawKeyValueRow('Final Cost After Subsidy', inrAscii(analysis.solar.netInstallationCostInr));
  for (const plan of analysis.solar.emiOptions) {
    drawKeyValueRow(
      `${plan.tenureMonths}-Month EMI (${plan.annualInterestRatePercent}% p.a.)`,
      `${inrAscii(plan.monthlyEmiInr)} / month`,
      `Total: ${inrAscii(plan.totalPaymentInr)} (Int: ${inrAscii(plan.totalInterestInr)})`
    );
  }
  drawKeyValueRow(
    'Investment Recovery Period',
    `${analysis.solar.estimatedPaybackYears} yrs (~${analysis.solar.estimatedPaybackMonths} mos)`,
    `Savings: ${inrAscii(analysis.solar.estimatedMonthlySavingsInr)}/mo`
  );
  for (const m of analysis.solar.longTermMilestones) {
    drawKeyValueRow(
      `${m.years}-Year Net Additional Savings`,
      inrAscii(m.netAdditionalSavingsInr),
      `Gross: ${inrAscii(m.cumulativeGrossSavingsInr)}`
    );
  }
  y += 3;

  // Section 5: Engineering Notes & Disclaimer
  ensureSpace(32);
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, y, contentWidth, 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Engineering Notes & Reliability Disclaimer', margin + 3, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const disclaimer =
    '1. Energy consumption (kWh) and electrical power (kW) are distinct quantities. Average load is NOT maximum demand. ' +
    '2. Government subsidy eligibility follows PM Surya Ghar norms; EMI plans depend on lender approval. ' +
    '3. Final sanctioned load, earthing, cable sizing, and structural rooftop solar approval require assessment by a qualified electrical professional.';
  const lines = doc.splitTextToSize(disclaimer, contentWidth - 6);
  doc.text(lines, margin + 3, y + 10.5);

  doc.save(`SolarSmart_AI_Report_${analysis.stateConfig.code}_${analysis.solar.recommendedSolarKw}kW.pdf`);
}
