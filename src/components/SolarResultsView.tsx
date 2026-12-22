import { ArrowLeft, Download, SlidersHorizontal } from 'lucide-react';
import type { CalculatorInput, FullAnalysisResult } from '../engine/types';
import { formatInr, formatKwh, formatKw } from '../utils/formatters';
import {
  ConsumptionVsSolarChart,
  CostSubsidyWaterfallChart,
  HouseAreaCapacityIllustration,
  InvestmentRecoveryAndSavingsChart,
  PanelLifespanEfficiencyChart,
  SolarPanelRooftopIllustration,
} from './VisualDiagrams';

interface SolarResultsViewProps {
  input: CalculatorInput;
  analysis: FullAnalysisResult;
  onUpdateInput: (updater: (prev: CalculatorInput) => CalculatorInput) => void;
  onBackToLoadAnalysis: () => void;
  onDownloadPdf: () => void;
}

export function SolarResultsView({
  input,
  analysis,
  onUpdateInput,
  onBackToLoadAnalysis,
  onDownloadPdf,
}: SolarResultsViewProps) {
  const { billUnits, electricalLoad, areaAndAppliances, solar, stateConfig } = analysis;

  const suitabilityColor =
    solar.rooftopSuitabilityLabel === 'Optimal Fit'
      ? 'text-green-700'
      : solar.rooftopSuitabilityLabel === 'Moderate Fit'
        ? 'text-amber-700'
        : 'text-red-700';

  const setEmiRate = (rate: number) => {
    onUpdateInput((prev) => ({
      ...prev,
      assumptions: {
        ...prev.assumptions,
        emiInterestRateAnnualPercent: rate,
      },
    }));
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-amber-700">
            Steps 7 &amp; 8 · SolarSmart AI Rooftop Capacity, Subsidy, EMI &amp; ROI
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Recommended {solar.recommendedSolarKw.toFixed(1)} kWp Rooftop Solar System
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sized primarily from your {formatKwh(billUnits.monthlyConsumptionKwh)} monthly demand ·{' '}
            {stateConfig.name} solar yield ({stateConfig.solarYieldKwhPerKwMonth} kWh/kWp/mo)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToLoadAnalysis}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Load Analysis</span>
          </button>
          <button
            type="button"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download PDF Report</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <section aria-label="Final load and solar capacity results">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-amber-400 bg-amber-50/50 p-4">
            <div className="text-xs font-medium text-amber-900">Recommended System</div>
            <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
              {solar.recommendedSolarKw.toFixed(1)} kWp
            </div>
            <div className="mt-1 text-xs text-slate-600">
              {solar.requiredPanelCount} panels · ~{solar.requiredRoofAreaSqFt} sq ft
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Government Subsidy</div>
            <div className="font-mono-tabular mt-1 text-2xl font-bold text-green-700">
              {formatInr(solar.subsidyAmountInr)}
            </div>
            <div className="mt-1 text-xs text-slate-600">{solar.subsidyEligibilityStatus}</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Final Net Cost</div>
            <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
              {formatInr(solar.netInstallationCostInr)}
            </div>
            <div className="font-mono-tabular mt-1 text-xs text-slate-500">
              Total price {formatInr(solar.grossInstallationCostInr)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Solar Power Generation</div>
            <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
              {formatKwh(solar.estimatedMonthlyGenerationKwh)}/mo
            </div>
            <div className="font-mono-tabular mt-1 text-xs text-slate-600">
              {solar.estimatedDailyGenerationKwh.toFixed(1)} kWh/d ·{' '}
              {formatKwh(solar.estimatedYearlyGenerationKwh)}/yr
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Investment Recovery</div>
            <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
              {solar.estimatedPaybackYears} yrs
            </div>
            <div className="font-mono-tabular mt-1 text-xs text-slate-600">
              ~{solar.estimatedPaybackMonths} months · Life {solar.panelExpectedLifespanYears}
            </div>
          </div>
        </div>
      </section>

      {/* Roof-space Constraint Banner (when applicable) */}
      {solar.isRoofConstrained && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950"
        >
          <span className="font-semibold">Rooftop Space Constraint Detected:</span> Your monthly
          electricity usage ({formatKwh(billUnits.monthlyConsumptionKwh)}) calls for{' '}
          <span className="font-mono font-semibold">
            {solar.consumptionBasedRequiredKw.toFixed(1)} kWp
          </span>
          , but your usable roof area ({solar.usableRoofAreaSqFt} sq ft) fits up to{' '}
          <span className="font-mono font-semibold">{solar.maxRooftopCapacityKw.toFixed(1)} kWp</span>
          . Using higher-efficiency panels (580 Wp) or elevated mounting structures can increase roof
          capacity.
        </div>
      )}

      {/* Features 1 & 2: Government Subsidy Details + Total Cost Breakdown */}
      <section aria-label="Government subsidy and total installation cost" className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">
            Government Subsidy &amp; Net Cost Summary
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {solar.subsidySchemeName} ({input.consumerCategory} connection)
          </p>

          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Subsidy eligibility</dt>
              <dd className="font-semibold text-slate-900">{solar.subsidyEligibilityStatus}</dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Total solar installation price</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {formatInr(solar.grossInstallationCostInr)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Eligible subsidy amount</dt>
              <dd className="font-mono-tabular font-semibold text-green-700">
                - {formatInr(solar.subsidyAmountInr)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-3">
              <dt className="font-semibold text-slate-900">Final cost after subsidy</dt>
              <dd className="font-mono-tabular text-lg font-bold text-slate-900">
                {formatInr(solar.netInstallationCostInr)}
              </dd>
            </div>
          </dl>

          <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
            {solar.subsidySlabNote}.
            {input.consumerCategory === 'Domestic' && !input.assumptions.applyDomesticSubsidy
              ? ` You qualify for up to ${formatInr(solar.eligibleSubsidyMaxInr)} when central subsidy is enabled.`
              : ''}
          </p>
        </div>

        <div className="lg:col-span-7">
          <CostSubsidyWaterfallChart solar={solar} />
        </div>
      </section>

      {/* Feature 3: EMI Calculator (8 Months & 12 Months) */}
      <section aria-label="EMI financing options" className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Solar EMI Calculator (8-Month &amp; 12-Month Plans)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Financed on final net cost of {formatInr(solar.netInstallationCostInr)} after subsidy
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {[
                { label: '0% No-Cost', rate: 0 },
                { label: '8.5% Solar Loan', rate: 8.5 },
                { label: '11.5% Standard', rate: 11.5 },
              ].map((preset) => {
                const active = Math.abs(input.assumptions.emiInterestRateAnnualPercent - preset.rate) < 0.05;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setEmiRate(preset.rate)}
                    aria-pressed={active}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="emi-rate-input" className="text-xs font-medium text-slate-700">
                Rate (% p.a.)
              </label>
              <input
                id="emi-rate-input"
                type="number"
                min={0}
                max={25}
                step={0.5}
                value={input.assumptions.emiInterestRateAnnualPercent}
                onChange={(e) => {
                  const val = e.target.value === '' ? 0 : Math.min(25, Math.max(0, Number(e.target.value)));
                  setEmiRate(val);
                }}
                className="font-mono-tabular w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
              />
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
          {solar.emiOptions.map((plan) => (
            <div
              key={plan.tenureMonths}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-5"
            >
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  {plan.tenureMonths}-Month EMI Plan
                </h3>
                <span className="font-mono-tabular text-xs font-medium text-slate-600">
                  {plan.annualInterestRatePercent === 0
                    ? '0% Interest'
                    : `${plan.annualInterestRatePercent.toFixed(1)}% p.a.`}
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-mono-tabular text-2xl font-bold text-slate-900">
                  {formatInr(plan.monthlyEmiInr)}
                </span>
                <span className="text-xs text-slate-500">/ month for {plan.tenureMonths} months</span>
              </div>

              <dl className="mt-4 divide-y divide-slate-200/70 text-xs">
                <div className="flex justify-between py-2">
                  <dt className="text-slate-600">Loan principal (net cost)</dt>
                  <dd className="font-mono-tabular font-medium text-slate-900">
                    {formatInr(plan.principalInr)}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-slate-600">Applicable interest</dt>
                  <dd className="font-mono-tabular font-medium text-slate-900">
                    {formatInr(plan.totalInterestInr)}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="font-semibold text-slate-800">Total payment</dt>
                  <dd className="font-mono-tabular font-bold text-slate-900">
                    {formatInr(plan.totalPaymentInr)}
                  </dd>
                </div>
                <div className="flex justify-between pt-2">
                  <dt className="text-slate-600">Net monthly spend after bill savings</dt>
                  <dd className="font-mono-tabular font-semibold text-amber-800">
                    {formatInr(Math.max(0, plan.netMonthlyOutflowAfterSavingsInr))}/mo net
                  </dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </section>

      {/* Features 4, 5, 6 & 7: Generation, Recovery Period, 10/15/20/25-Year Savings & Lifespan */}
      <section aria-label="Long-term savings and investment recovery" className="space-y-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Long-Term Savings Over 10, 15, 20 &amp; 25 Years
              </h2>
              <p className="text-xs text-slate-500">
                Additional net savings after recovering initial cost in{' '}
                <span className="font-mono font-semibold text-slate-800">
                  {solar.estimatedPaybackYears} years (~{solar.estimatedPaybackMonths} months)
                </span>
              </p>
            </div>
            <span className="font-mono-tabular text-xs font-medium text-slate-600">
              Expected panel lifespan: {solar.panelExpectedLifespanYears} ({solar.panelEfficientUseYears} yrs efficient)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {solar.longTermMilestones.map((m) => (
              <div
                key={m.years}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="text-xs font-semibold text-slate-700">{m.years}-Year Milestone</div>
                <div
                  className={`font-mono-tabular mt-1 text-xl font-bold ${
                    m.netAdditionalSavingsInr >= 0 ? 'text-green-700' : 'text-amber-700'
                  }`}
                >
                  {m.netAdditionalSavingsInr >= 0 ? '+' : ''}
                  {formatInr(m.netAdditionalSavingsInr)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Net additional profit after payback
                </div>
                <div className="font-mono-tabular mt-2 border-t border-slate-200/80 pt-2 text-[11px] text-slate-600">
                  Gross: {formatInr(m.cumulativeGrossSavingsInr)} · {formatKwh(m.cumulativeGenerationKwh)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <InvestmentRecoveryAndSavingsChart solar={solar} />
          </div>
          <div className="lg:col-span-5">
            <PanelLifespanEfficiencyChart solar={solar} />
          </div>
        </div>
      </section>

      {/* Consolidated Load, Generation & Interactive Rooftop Solar Controls */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">
            Complete Energy, Load, Roof &amp; Financial Summary
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-x-8 divide-y divide-slate-100 text-sm sm:grid-cols-2 sm:divide-y-0">
            <div className="flex items-baseline justify-between border-b border-slate-100 py-2.5">
              <dt className="text-slate-600">Monthly electricity units</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {formatKwh(billUnits.monthlyConsumptionKwh)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-b border-slate-100 py-2.5">
              <dt className="text-slate-600">Daily solar generation</dt>
              <dd className="font-mono-tabular font-semibold text-green-700">
                {solar.estimatedDailyGenerationKwh.toFixed(1)} kWh/d
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-b border-slate-100 py-2.5">
              <dt className="text-slate-600">Monthly solar generation</dt>
              <dd className="font-mono-tabular font-semibold text-green-700">
                {formatKwh(solar.estimatedMonthlyGenerationKwh)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-b border-slate-100 py-2.5">
              <dt className="text-slate-600">Yearly solar generation</dt>
              <dd className="font-mono-tabular font-semibold text-green-700">
                {formatKwh(solar.estimatedYearlyGenerationKwh)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-b border-slate-100 py-2.5">
              <dt className="text-slate-600">Average electrical load</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {formatKw(electricalLoad.averageLoadKw)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-b border-slate-100 py-2.5">
              <dt className="text-slate-600">Estimated peak load</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {formatKw(electricalLoad.estimatedPeakLoadKw)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-b border-slate-100 py-2.5">
              <dt className="text-slate-600">Connected appliance load</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {formatKw(areaAndAppliances.connectedLoadKw)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-b border-slate-100 py-2.5">
              <dt className="text-slate-600">Rooftop suitability</dt>
              <dd className={`font-semibold ${suitabilityColor}`}>
                {solar.rooftopSuitabilityLabel}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 py-2.5 sm:border-b-0">
              <dt className="text-slate-600">Roof area &amp; gap</dt>
              <dd className="font-mono-tabular whitespace-nowrap font-semibold text-slate-900">
                ~{solar.requiredRoofAreaSqFt} sq ft ({solar.recommendedRowSpacingFt} ft)
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Annual CO₂ offset</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {solar.co2OffsetKgPerYear.toLocaleString('en-IN')} kg/yr
              </dd>
            </div>
          </dl>
        </div>

        {/* Interactive Rooftop Solar Configurator */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <SlidersHorizontal className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <span>Rooftop Solar Parameters</span>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="panel-wattage-select" className="block text-xs font-medium text-slate-700">
                Solar panel wattage (Wp)
              </label>
              <select
                id="panel-wattage-select"
                value={input.assumptions.panelWattageWp}
                onChange={(e) =>
                  onUpdateInput((prev) => ({
                    ...prev,
                    assumptions: { ...prev.assumptions, panelWattageWp: Number(e.target.value) },
                  }))
                }
                className="font-mono-tabular mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value={400}>400 Wp Poly / Mono</option>
                <option value={450}>450 Wp Mono-PERC</option>
                <option value={545}>545 Wp Mono-PERC Half-Cut</option>
                <option value={580}>580 Wp N-Type TOPCon</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="usable-roof-slider" className="font-medium text-slate-700">
                  Shadow-free usable roof ratio
                </label>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {Math.round(input.assumptions.usableRoofFraction * 100)}%
                </span>
              </div>
              <input
                id="usable-roof-slider"
                type="range"
                min={0.3}
                max={0.85}
                step={0.05}
                value={input.assumptions.usableRoofFraction}
                onChange={(e) =>
                  onUpdateInput((prev) => ({
                    ...prev,
                    assumptions: {
                      ...prev.assumptions,
                      usableRoofFraction: Number(e.target.value),
                    },
                  }))
                }
                className="mt-1.5 w-full accent-amber-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="target-offset-slider" className="font-medium text-slate-700">
                  Target bill offset
                </label>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {Math.round(input.assumptions.targetSolarOffset * 100)}%
                </span>
              </div>
              <input
                id="target-offset-slider"
                type="range"
                min={0.5}
                max={1.0}
                step={0.1}
                value={input.assumptions.targetSolarOffset}
                onChange={(e) =>
                  onUpdateInput((prev) => ({
                    ...prev,
                    assumptions: {
                      ...prev.assumptions,
                      targetSolarOffset: Number(e.target.value),
                    },
                  }))
                }
                className="mt-1.5 w-full accent-amber-600"
              />
            </div>

            {input.consumerCategory === 'Domestic' && (
              <label className="flex items-center gap-2.5 pt-1 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={input.assumptions.applyDomesticSubsidy}
                  onChange={(e) =>
                    onUpdateInput((prev) => ({
                      ...prev,
                      assumptions: {
                        ...prev.assumptions,
                        applyDomesticSubsidy: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300 accent-amber-600"
                />
                <span>Include PM Surya Ghar central subsidy (up to ₹78,000)</span>
              </label>
            )}
          </div>
        </div>
      </div>

      {/* Visuals C & D (Rooftop Area & Distance Requirements) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <HouseAreaCapacityIllustration
          houseAreaSqFt={input.houseAreaSqFt}
          floors={input.floors}
          solar={solar}
        />
        <SolarPanelRooftopIllustration solar={solar} />
      </div>

      {/* Chart 5: Consumption vs Solar Generation */}
      <ConsumptionVsSolarChart points={analysis.charts.seasonalSolarVsConsumption} />

      {/* Professional Engineering Disclaimer */}
      <footer className="rounded-xl border border-slate-200 bg-white p-5 text-xs leading-relaxed text-slate-600">
        <div className="font-semibold text-slate-900">
          Engineering Verification &amp; Reliability Notice
        </div>
        <p className="mt-1">
          Electricity consumption (<span className="font-mono">kWh</span>) and electrical demand (
          <span className="font-mono">kW</span>) are calculated independently; monthly energy bills
          and house floor area provide indicative estimates only. Government subsidy eligibility is
          subject to PM Surya Ghar portal norms, and EMI offers depend on lender approval. Final
          sanctioned load enhancement, net-metering approval, earthing, and structural rooftop solar
          sizing require on-site assessment by a qualified electrical professional and your state
          DISCOM.
        </p>
      </footer>
    </div>
  );
}
