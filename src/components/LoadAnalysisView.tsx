import { ArrowLeft, ArrowRight, SlidersHorizontal } from 'lucide-react';
import type { CalculatorInput, FullAnalysisResult } from '../engine/types';
import { formatInr, formatKwh, formatKw } from '../utils/formatters';
import {
  ApplianceLoadDiagram,
  AreaVsDemandChart,
  AvgVsPeakLoadChart,
  ConnectedVsDemandChart,
  MonthlyConsumptionDiagram,
  UnitsVsBillChart,
} from './VisualDiagrams';

interface LoadAnalysisViewProps {
  input: CalculatorInput;
  analysis: FullAnalysisResult;
  onUpdateInput: (updater: (prev: CalculatorInput) => CalculatorInput) => void;
  onBackToInputs: () => void;
  onFindSolarCapacity: () => void;
}

export function LoadAnalysisView({
  input,
  analysis,
  onUpdateInput,
  onBackToInputs,
  onFindSolarCapacity,
}: LoadAnalysisViewProps) {
  const { billUnits, electricalLoad, areaAndAppliances, comparisons, comparisonNarrative } =
    analysis;

  return (
    <div className="space-y-8">
      {/* Top Summary Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-amber-700">
            Step 6 of 7 · Complete Electrical Load Analysis
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Electrical Load &amp; Multi-Method Demand Comparison
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {analysis.stateConfig.name} ({input.consumerCategory}) ·{' '}
            {billUnits.isTariffEstimated
              ? `Estimated units from ${formatInr(billUnits.monthlyBillInr)} bill`
              : `Measured ${formatKwh(billUnits.monthlyConsumptionKwh)} from bill`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToInputs}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Edit Inputs</span>
          </button>
          <button
            type="button"
            onClick={onFindSolarCapacity}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
          >
            <span>Find My Solar Capacity</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Energy (kWh) vs Power (kW) KPI Grid */}
      <section aria-label="Energy and electrical power summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Daily Consumption</div>
            <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
              {electricalLoad.dailyConsumptionKwh.toFixed(1)} kWh
            </div>
            <div className="mt-1 text-xs text-slate-500">Energy per 24h day</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">
              Monthly Consumption {billUnits.isTariffEstimated ? '(Est.)' : ''}
            </div>
            <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
              {formatKwh(electricalLoad.monthlyConsumptionKwh)}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Eff. ₹{billUnits.effectiveTariffInrPerKwh.toFixed(2)}/kWh
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Yearly Consumption</div>
            <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
              {formatKwh(electricalLoad.yearlyConsumptionKwh)}
            </div>
            <div className="mt-1 text-xs text-slate-500">12-month energy projection</div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-xs text-slate-500">Average Load (Power)</div>
            <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
              {formatKw(electricalLoad.averageLoadKw)}
            </div>
            <div className="mt-1 text-xs text-slate-500">Monthly kWh ÷ 720 hrs</div>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50/40 p-4">
            <div className="text-xs font-medium text-amber-800">Estimated Peak Load</div>
            <div className="font-mono-tabular mt-1 text-2xl font-bold text-slate-900">
              {formatKw(electricalLoad.estimatedPeakLoadKw)}
            </div>
            <div className="mt-1 text-xs text-slate-600">
              Avg ÷ Load Factor ({electricalLoad.loadFactorUsed})
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Load Factor & Demand Factor Controls + kW vs kWh Explanation */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <SlidersHorizontal className="h-4 w-4 text-amber-600" aria-hidden="true" />
            <span>Adjust Diversity &amp; Load Assumptions</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Fine-tune engineering factors to test how simultaneous appliance usage impacts peak kW.
          </p>

          <div className="mt-5 space-y-5">
            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="load-factor-slider" className="font-medium text-slate-800">
                  Load Factor (Average Load ÷ Peak Load)
                </label>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {input.assumptions.loadFactor.toFixed(2)}
                </span>
              </div>
              <input
                id="load-factor-slider"
                type="range"
                min={0.15}
                max={0.95}
                step={0.05}
                value={input.assumptions.loadFactor}
                onChange={(e) =>
                  onUpdateInput((prev) => ({
                    ...prev,
                    assumptions: { ...prev.assumptions, loadFactor: Number(e.target.value) },
                  }))
                }
                className="mt-2 w-full accent-amber-600"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                <span>0.15 (Spiky residential)</span>
                <span>0.95 (Flat 24/7)</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="demand-factor-slider" className="font-medium text-slate-800">
                  Appliance Demand Factor (Diversity)
                </label>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {input.assumptions.demandFactor.toFixed(2)}
                </span>
              </div>
              <input
                id="demand-factor-slider"
                type="range"
                min={0.2}
                max={1.0}
                step={0.05}
                value={input.assumptions.demandFactor}
                onChange={(e) =>
                  onUpdateInput((prev) => ({
                    ...prev,
                    assumptions: { ...prev.assumptions, demandFactor: Number(e.target.value) },
                  }))
                }
                className="mt-2 w-full accent-amber-600"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-500">
                <span>0.20 (Staggered use)</span>
                <span>1.00 (All on at once)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="text-sm font-semibold text-slate-900">
            Distinguishing Average Load, Peak Load, Connected Load &amp; Sanctioned Load
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="font-semibold text-slate-900">
                Average Load ({formatKw(electricalLoad.averageLoadKw)})
              </dt>
              <dd className="mt-1 leading-relaxed text-slate-600">
                Energy spread flat across 720 hours/month. Never treat average load as the actual
                maximum electrical demand on your wiring or meter.
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="font-semibold text-slate-900">
                Estimated Peak Load ({formatKw(electricalLoad.estimatedPeakLoadKw)})
              </dt>
              <dd className="mt-1 leading-relaxed text-slate-600">
                Short-term peak derived via Load Factor. Monthly kWh alone cannot measure true
                instantaneous spikes without smart-meter interval data.
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="font-semibold text-slate-900">
                Connected Load ({formatKw(areaAndAppliances.connectedLoadKw)})
              </dt>
              <dd className="mt-1 leading-relaxed text-slate-600">
                100% nameplate sum of all plugged-in appliances. Used for wiring capacity and DISCOM
                connected-load declarations.
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="font-semibold text-slate-900">Sanctioned Load (Utility Contract)</dt>
              <dd className="mt-1 leading-relaxed text-slate-600">
                Official utility demand limit on your electricity bill. Final sanctioned load sizing
                requires inspection by a qualified electrical professional.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 5-Method Intelligent Comparison Dashboard */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-900">
            5-Method Electrical Demand Comparison Dashboard
          </h2>
          <p className="text-xs text-slate-500">
            Side-by-side comparison of bill, consumption, house area, and appliance estimation
            methods
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Estimation Method</th>
                <th className="px-4 py-2.5 text-right font-medium">Calculated Power</th>
                <th className="px-4 py-2.5 font-medium">Formula / Basis</th>
                <th className="py-2.5 pl-4 font-medium">Engineering Meaning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparisons.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-medium text-slate-900">{row.label}</td>
                  <td className="font-mono-tabular px-4 py-3 text-right font-bold text-slate-900 whitespace-nowrap">
                    {row.valueKw.toFixed(2)} kW
                  </td>
                  <td className="font-mono-tabular px-4 py-3 text-xs text-slate-600">{row.basis}</td>
                  <td className="py-3 pl-4 text-xs text-slate-600">{row.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 space-y-2 rounded-lg bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
          <div className="font-semibold text-slate-900">
            Why these five methods produce different numbers
          </div>
          {comparisonNarrative.map((line, idx) => (
            <p key={idx}>{line}</p>
          ))}
        </div>
      </section>

      {/* Visuals A & B */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MonthlyConsumptionDiagram
          profile={analysis.charts.monthlyConsumptionProfile}
          monthlyTotalKwh={billUnits.monthlyConsumptionKwh}
        />
        <ApplianceLoadDiagram areaAndAppliances={areaAndAppliances} />
      </div>

      {/* Comparison Charts 1 to 4 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <UnitsVsBillChart points={analysis.charts.unitsVsBillCurve} />
        <AvgVsPeakLoadChart load={electricalLoad} />
        <AreaVsDemandChart
          houseAreaSqFt={input.houseAreaSqFt}
          areaWattsPerSqFt={
            input.consumerCategory === 'Domestic'
              ? input.assumptions.areaWattsPerSqFtDomestic
              : input.assumptions.areaWattsPerSqFtCommercial
          }
          areaDemandKw={areaAndAppliances.areaEstimatedDemandKw}
          applianceDemandKw={areaAndAppliances.applianceEstimatedDemandKw}
        />
        <ConnectedVsDemandChart areaAndAppliances={areaAndAppliances} />
      </div>

      {/* Bottom CTA Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Ready to size your rooftop solar system?
          </h3>
          <p className="text-xs text-slate-600">
            Uses your {formatKwh(billUnits.monthlyConsumptionKwh)} monthly demand as primary sizing
            and {analysis.solar.usableRoofAreaSqFt} sq ft usable roof footprint as spatial limit.
          </p>
        </div>
        <button
          type="button"
          onClick={onFindSolarCapacity}
          className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
        >
          <span>Find My Solar Capacity</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
