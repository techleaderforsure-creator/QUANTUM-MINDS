import { ArrowLeft, ArrowRight, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { APPLIANCE_PRESETS, STATE_TARIFFS } from '../engine/tariffs';
import type {
  ApplianceItem,
  CalculatorInput,
  FullAnalysisResult,
  ValidationIssue,
} from '../engine/types';
import { formatInr, formatKwh, formatKw } from '../utils/formatters';

interface StepWizardProps {
  step: number; // 1..5 for input steps (6 & 7 rendered by LoadAnalysisView / SolarResultsView)
  input: CalculatorInput;
  analysis: FullAnalysisResult;
  onUpdateInput: (updater: (prev: CalculatorInput) => CalculatorInput) => void;
  onGoToStep: (nextStep: number) => void;
  onResetDefaults: () => void;
}

export function StepWizard({
  step,
  input,
  analysis,
  onUpdateInput,
  onGoToStep,
  onResetDefaults,
}: StepWizardProps) {
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<ApplianceItem['category']>('Other');
  const [customWatts, setCustomWatts] = useState('1000');
  const [customQty, setCustomQty] = useState('1');
  const [customHours, setCustomHours] = useState('2');
  const [showStepErrors, setShowStepErrors] = useState(false);

  const stepIssues = (targetStep: number): ValidationIssue[] =>
    analysis.issues.filter((i) => i.step === targetStep);

  const hasStepErrors = (targetStep: number): boolean =>
    stepIssues(targetStep).some((i) => i.severity === 'error');

  const handleNext = () => {
    if (hasStepErrors(step)) {
      setShowStepErrors(true);
      return;
    }
    setShowStepErrors(false);
    onGoToStep(step + 1);
  };

  const handleCalculateLoad = () => {
    const anyErrors = analysis.issues.some((i) => i.severity === 'error');
    if (anyErrors) {
      setShowStepErrors(true);
      const firstErr = analysis.issues.find((i) => i.severity === 'error');
      if (firstErr && firstErr.step < 5) {
        onGoToStep(firstErr.step);
      }
      return;
    }
    setShowStepErrors(false);
    onGoToStep(6);
  };

  const updateAppliance = (id: string, patch: Partial<ApplianceItem>) => {
    onUpdateInput((prev) => ({
      ...prev,
      appliances: prev.appliances.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const removeAppliance = (id: string) => {
    onUpdateInput((prev) => ({
      ...prev,
      appliances: prev.appliances.filter((item) => item.id !== id),
    }));
  };

  const addPresetAppliance = (preset: Omit<ApplianceItem, 'id' | 'quantity'>) => {
    const existing = input.appliances.find(
      (a) => a.name.toLowerCase() === preset.name.toLowerCase()
    );
    if (existing) {
      updateAppliance(existing.id, { quantity: existing.quantity + 1 });
      return;
    }
    onUpdateInput((prev) => ({
      ...prev,
      appliances: [
        ...prev.appliances,
        {
          ...preset,
          id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          quantity: 1,
        },
      ],
    }));
  };

  const handleAddCustomAppliance = () => {
    const trimmed = customName.trim();
    const watts = Number(customWatts);
    const qty = Number(customQty);
    const hrs = Number(customHours);
    if (!trimmed || !Number.isFinite(watts) || watts <= 0 || !Number.isFinite(qty) || qty <= 0) {
      return;
    }
    onUpdateInput((prev) => ({
      ...prev,
      appliances: [
        ...prev.appliances,
        {
          id: `custom_${Date.now()}`,
          name: trimmed,
          category: customCategory,
          quantity: Math.round(qty),
          wattageW: Math.round(watts),
          dailyHours: Number.isFinite(hrs) ? Math.min(24, Math.max(0, hrs)) : 2,
        },
      ],
    }));
    setCustomName('');
  };

  const defaultStateTariff =
    input.consumerCategory === 'Domestic'
      ? analysis.stateConfig.domesticTariffInr
      : analysis.stateConfig.commercialTariffInr;

  const currentIssues = stepIssues(step);
  const allErrors = analysis.issues.filter((i) => i.severity === 'error');

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Main Form Column */}
      <div className="lg:col-span-8">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          {/* Step 1: Monthly Electricity Bill & State */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium text-amber-700">Step 1 of 7 · Billing Baseline</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance">
                  Enter your monthly electricity bill and location
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  Your electricity bill and state distribution category establish the baseline for
                  converting ₹ spend into kWh energy units and solar savings.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="monthly-bill-input"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Monthly electricity bill amount (₹)
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 font-mono text-sm text-slate-500">
                      ₹
                    </span>
                    <input
                      id="monthly-bill-input"
                      type="number"
                      min={0}
                      step={50}
                      value={Number.isNaN(input.monthlyBillInr) ? '' : input.monthlyBillInr}
                      onChange={(e) => {
                        const val = e.target.value === '' ? NaN : Number(e.target.value);
                        onUpdateInput((prev) => ({ ...prev, monthlyBillInr: val }));
                      }}
                      className="font-mono-tabular block w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-8 pr-4 text-base text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                      placeholder="e.g. 4500"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="state-select" className="block text-sm font-medium text-slate-800">
                    State / DISCOM region
                  </label>
                  <select
                    id="state-select"
                    value={input.stateCode}
                    onChange={(e) =>
                      onUpdateInput((prev) => ({ ...prev, stateCode: e.target.value }))
                    }
                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  >
                    {STATE_TARIFFS.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-500">{analysis.stateConfig.discomNote}</p>
                </div>

                <div>
                  <span className="block text-sm font-medium text-slate-800">
                    Electricity distribution category
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
                    {(['Domestic', 'Commercial'] as const).map((cat) => {
                      const active = input.consumerCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() =>
                            onUpdateInput((prev) => ({ ...prev, consumerCategory: cat }))
                          }
                          aria-pressed={active}
                          className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                            active
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Indicative effective rate: ₹{defaultStateTariff.toFixed(2)}/kWh
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Known Units (Option A) vs Bill-Only Estimation (Option B) */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium text-amber-700">
                  Step 2 of 7 · Consumption Units (kWh)
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance">
                  Do you know your monthly electricity units?
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  Entering billed kWh units gives the most accurate load and solar sizing. If your
                  bill is unavailable, we estimate units from your state tariff.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => onUpdateInput((prev) => ({ ...prev, unitsMode: 'known' }))}
                  aria-pressed={input.unitsMode === 'known'}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    input.unitsMode === 'known'
                      ? 'border-amber-600 bg-amber-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-900">
                    Option A: I know my units
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    Enter kWh shown on your utility bill to compute your exact cost per unit.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateInput((prev) => ({ ...prev, unitsMode: 'estimated' }))}
                  aria-pressed={input.unitsMode === 'estimated'}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    input.unitsMode === 'estimated'
                      ? 'border-amber-600 bg-amber-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="text-sm font-semibold text-slate-900">
                    Option B: I don&apos;t know my units
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    Estimate monthly kWh automatically from your ₹{input.monthlyBillInr || 0} bill.
                  </div>
                </button>
              </div>

              {input.unitsMode === 'known' ? (
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <div>
                    <label
                      htmlFor="known-units-input"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Monthly electricity consumption (kWh / Units)
                    </label>
                    <input
                      id="known-units-input"
                      type="number"
                      min={1}
                      step={10}
                      value={
                        input.knownUnitsKwh === null || Number.isNaN(input.knownUnitsKwh)
                          ? ''
                          : input.knownUnitsKwh
                      }
                      onChange={(e) => {
                        const val = e.target.value === '' ? null : Number(e.target.value);
                        onUpdateInput((prev) => ({ ...prev, knownUnitsKwh: val }));
                      }}
                      className="font-mono-tabular mt-1.5 block w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                      placeholder="e.g. 580"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
                    <div>
                      <div className="text-xs text-slate-500">Avg cost per unit</div>
                      <div className="font-mono-tabular mt-0.5 text-base font-bold text-slate-900">
                        ₹{analysis.billUnits.effectiveTariffInrPerKwh.toFixed(2)}/kWh
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Monthly consumption</div>
                      <div className="font-mono-tabular mt-0.5 text-base font-bold text-slate-900">
                        {formatKwh(analysis.billUnits.monthlyConsumptionKwh)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Daily average</div>
                      <div className="font-mono-tabular mt-0.5 text-base font-bold text-slate-900">
                        {analysis.billUnits.dailyConsumptionKwh.toFixed(1)} kWh/d
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Avg continuous load</div>
                      <div className="font-mono-tabular mt-0.5 text-base font-bold text-slate-900">
                        {formatKw(analysis.electricalLoad.averageLoadKw)}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <label
                        htmlFor="assumed-tariff-input"
                        className="block text-sm font-medium text-slate-800"
                      >
                        Assumed effective tariff (₹/kWh) —{' '}
                        <span className="font-normal text-amber-700">Estimated rate</span>
                      </label>
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          id="assumed-tariff-input"
                          type="number"
                          min={0.5}
                          max={35}
                          step={0.1}
                          value={
                            input.customTariffInrPerKwh !== null
                              ? input.customTariffInrPerKwh
                              : defaultStateTariff
                          }
                          onChange={(e) => {
                            const val = e.target.value === '' ? null : Number(e.target.value);
                            onUpdateInput((prev) => ({ ...prev, customTariffInrPerKwh: val }));
                          }}
                          className="font-mono-tabular w-32 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                        />
                        {input.customTariffInrPerKwh !== null && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateInput((prev) => ({ ...prev, customTariffInrPerKwh: null }))
                            }
                            className="text-xs font-medium text-slate-600 underline hover:text-slate-900"
                          >
                            Use {analysis.stateConfig.name} default (₹{defaultStateTariff.toFixed(2)})
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs text-slate-500">
                        Estimated monthly consumption (Estimated)
                      </div>
                      <div className="font-mono-tabular text-2xl font-bold text-slate-900">
                        ~{formatKwh(analysis.billUnits.monthlyConsumptionKwh)}
                      </div>
                    </div>
                  </div>

                  <p className="rounded-lg bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
                    <strong className="font-semibold text-slate-800">Tariff Note:</strong>{' '}
                    Estimated units = Monthly Bill ({formatInr(analysis.billUnits.monthlyBillInr)}) ÷
                    Effective Tariff (₹{analysis.billUnits.effectiveTariffInrPerKwh.toFixed(2)}/kWh).
                    Utility bills also include fixed meter charges (~₹
                    {analysis.stateConfig.fixedChargeDomesticInr}/mo), telescopic slab jumps,
                    electricity duty, and fuel surcharge adjustments that shift the true blended
                    rate.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Step 3: House Area & Occupancy */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium text-amber-700">
                  Step 3 of 7 · Building &amp; Roof Footprint
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance">
                  Enter your house area and occupancy details
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  We use building size to compute an area-based load benchmark and to determine how
                  much usable rooftop space is available for solar panels.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="house-area-input" className="block text-sm font-medium text-slate-800">
                    Total house area (sq ft)
                  </label>
                  <input
                    id="house-area-input"
                    type="number"
                    min={100}
                    step={50}
                    value={Number.isNaN(input.houseAreaSqFt) ? '' : input.houseAreaSqFt}
                    onChange={(e) => {
                      const val = e.target.value === '' ? NaN : Number(e.target.value);
                      onUpdateInput((prev) => ({ ...prev, houseAreaSqFt: val }));
                    }}
                    className="font-mono-tabular mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  />
                </div>

                <div>
                  <label htmlFor="floors-input" className="block text-sm font-medium text-slate-800">
                    Number of floors
                  </label>
                  <input
                    id="floors-input"
                    type="number"
                    min={1}
                    max={25}
                    value={Number.isNaN(input.floors) ? '' : input.floors}
                    onChange={(e) => {
                      const val = e.target.value === '' ? NaN : Number(e.target.value);
                      onUpdateInput((prev) => ({ ...prev, floors: val }));
                    }}
                    className="font-mono-tabular mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  />
                </div>

                <div>
                  <label htmlFor="bedrooms-input" className="block text-sm font-medium text-slate-800">
                    Number of bedrooms / rooms
                  </label>
                  <input
                    id="bedrooms-input"
                    type="number"
                    min={0}
                    max={30}
                    value={Number.isNaN(input.bedrooms) ? '' : input.bedrooms}
                    onChange={(e) => {
                      const val = e.target.value === '' ? NaN : Number(e.target.value);
                      onUpdateInput((prev) => ({ ...prev, bedrooms: val }));
                    }}
                    className="font-mono-tabular mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  />
                </div>

                <div>
                  <label htmlFor="occupants-input" className="block text-sm font-medium text-slate-800">
                    Number of occupants
                  </label>
                  <input
                    id="occupants-input"
                    type="number"
                    min={1}
                    max={200}
                    value={Number.isNaN(input.occupants) ? '' : input.occupants}
                    onChange={(e) => {
                      const val = e.target.value === '' ? NaN : Number(e.target.value);
                      onUpdateInput((prev) => ({ ...prev, occupants: val }));
                    }}
                    className="font-mono-tabular mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-600/20"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                <strong className="font-semibold text-slate-800">
                  Method A Preview &amp; Engineering Caution:
                </strong>{' '}
                Area-based estimate for {input.houseAreaSqFt || 0} sq ft is{' '}
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {formatKw(analysis.areaAndAppliances.areaEstimatedDemandKw)}
                </span>{' '}
                (roof footprint ~{analysis.solar.singleFloorFootprintSqFt} sq ft, max rooftop fit ~
                {analysis.solar.maxRooftopCapacityKw.toFixed(1)} kWp). House area alone is never a
                reliable measure of electrical load—appliance inventory in Step 4 refines this.
              </div>
            </div>
          )}

          {/* Step 4: Electrical Appliances */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-amber-700">
                    Step 4 of 7 · Connected Appliances
                  </p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance">
                    Configure your electrical appliances
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Adjust quantity, rated wattage (W), and daily runtime hours. All connected load
                    (kW) and demand estimates update instantly.
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Connected / Est. Demand</div>
                  <div className="font-mono-tabular text-base font-bold text-slate-900">
                    {formatKw(analysis.areaAndAppliances.connectedLoadKw)} /{' '}
                    {formatKw(analysis.areaAndAppliances.applianceEstimatedDemandKw)}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border-y border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2.5 pr-3 font-medium">Appliance</th>
                      <th className="px-2 py-2.5 font-medium">Qty</th>
                      <th className="px-2 py-2.5 font-medium">Watts (W)</th>
                      <th className="px-2 py-2.5 font-medium">Hrs/Day</th>
                      <th className="px-2 py-2.5 text-right font-medium">Total kW</th>
                      <th className="py-2.5 pl-2 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {input.appliances.map((item) => {
                      const totalKw = (Math.max(0, item.quantity) * Math.max(0, item.wattageW)) / 1000;
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-3">
                            <div className="font-medium text-slate-900">{item.name}</div>
                            <div className="text-[11px] text-slate-500">{item.category}</div>
                          </td>
                          <td className="px-2 py-2.5">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              aria-label={`Quantity for ${item.name}`}
                              value={Number.isNaN(item.quantity) ? '' : item.quantity}
                              onChange={(e) =>
                                updateAppliance(item.id, {
                                  quantity: e.target.value === '' ? 0 : Number(e.target.value),
                                })
                              }
                              className="font-mono-tabular w-16 rounded border border-slate-300 px-2 py-1 text-sm text-slate-900"
                            />
                          </td>
                          <td className="px-2 py-2.5">
                            <input
                              type="number"
                              min={0}
                              max={50000}
                              step={5}
                              aria-label={`Wattage in watts for ${item.name}`}
                              value={Number.isNaN(item.wattageW) ? '' : item.wattageW}
                              onChange={(e) =>
                                updateAppliance(item.id, {
                                  wattageW: e.target.value === '' ? 0 : Number(e.target.value),
                                })
                              }
                              className="font-mono-tabular w-20 rounded border border-slate-300 px-2 py-1 text-sm text-slate-900"
                            />
                          </td>
                          <td className="px-2 py-2.5">
                            <input
                              type="number"
                              min={0}
                              max={24}
                              step={0.5}
                              aria-label={`Daily hours for ${item.name}`}
                              value={Number.isNaN(item.dailyHours) ? '' : item.dailyHours}
                              onChange={(e) =>
                                updateAppliance(item.id, {
                                  dailyHours: e.target.value === '' ? 0 : Number(e.target.value),
                                })
                              }
                              className="font-mono-tabular w-16 rounded border border-slate-300 px-2 py-1 text-sm text-slate-900"
                            />
                          </td>
                          <td className="font-mono-tabular px-2 py-2.5 text-right font-semibold text-slate-900">
                            {totalKw.toFixed(2)}
                          </td>
                          <td className="py-2.5 pl-2 text-right">
                            <button
                              type="button"
                              onClick={() => removeAppliance(item.id)}
                              aria-label={`Remove ${item.name}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Quick Add Presets */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-700">Quick-add common appliances</div>
                <div className="flex flex-wrap gap-2">
                  {APPLIANCE_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => addPresetAppliance(preset)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-amber-500 hover:bg-amber-50/60 hover:text-slate-900"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {preset.name} ({preset.wattageW} W)
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom Appliance Row */}
              <div className="rounded-lg bg-slate-50 p-4">
                <div className="mb-2.5 text-xs font-semibold text-slate-800">
                  Add other electrical appliance
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
                  <input
                    type="text"
                    placeholder="Appliance name"
                    aria-label="Custom appliance name"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  />
                  <select
                    aria-label="Custom appliance category"
                    value={customCategory}
                    onChange={(e) =>
                      setCustomCategory(e.target.value as ApplianceItem['category'])
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-xs text-slate-900"
                  >
                    <option value="Cooling">Cooling</option>
                    <option value="Kitchen">Kitchen</option>
                    <option value="Lighting & Fans">Lighting &amp; Fans</option>
                    <option value="Water & Laundry">Water &amp; Laundry</option>
                    <option value="Other">Other</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    placeholder="Watts"
                    aria-label="Custom appliance watts"
                    value={customWatts}
                    onChange={(e) => setCustomWatts(e.target.value)}
                    className="font-mono-tabular rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Qty"
                    aria-label="Custom appliance quantity"
                    value={customQty}
                    onChange={(e) => setCustomQty(e.target.value)}
                    className="font-mono-tabular rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomAppliance}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Review & Calculate My Electrical Load */}
          {step === 5 && (
            <div className="space-y-6">
              <div>
                <p className="text-xs font-medium text-amber-700">
                  Step 5 of 7 · Engineering Pre-Check
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance">
                  Review your inputs before running full load analysis
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  Verify your bill, unit mode, house footprint, and appliance count below, then click
                  Calculate My Electrical Load.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">Electricity Bill &amp; Units</div>
                  <div className="font-mono-tabular mt-1 text-lg font-bold text-slate-900">
                    {formatInr(analysis.billUnits.monthlyBillInr)} / month
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    {analysis.stateConfig.name} · {input.consumerCategory} ·{' '}
                    {analysis.billUnits.isTariffEstimated
                      ? `Est. ${formatKwh(analysis.billUnits.monthlyConsumptionKwh)}`
                      : `Known ${formatKwh(analysis.billUnits.monthlyConsumptionKwh)}`}
                  </div>
                  <button
                    type="button"
                    onClick={() => onGoToStep(1)}
                    className="mt-2 text-xs font-medium text-amber-700 underline hover:text-amber-800"
                  >
                    Edit bill or units
                  </button>
                </div>

                <div className="rounded-lg border border-slate-200 p-4">
                  <div className="text-xs text-slate-500">Building &amp; Appliances</div>
                  <div className="font-mono-tabular mt-1 text-lg font-bold text-slate-900">
                    {input.houseAreaSqFt.toLocaleString('en-IN')} sq ft ·{' '}
                    {input.appliances.reduce((s, a) => s + Math.max(0, a.quantity), 0)} appliances
                  </div>
                  <div className="mt-1 text-xs text-slate-600">
                    {input.floors} floors · {input.bedrooms} bedrooms · {input.occupants} occupants
                  </div>
                  <button
                    type="button"
                    onClick={() => onGoToStep(3)}
                    className="mt-2 text-xs font-medium text-amber-700 underline hover:text-amber-800"
                  >
                    Edit house area or appliances
                  </button>
                </div>
              </div>

              {allErrors.length > 0 && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                  <div className="font-semibold">Fix these input errors before calculating:</div>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    {allErrors.map((err, i) => (
                      <li key={i}>{err.message}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Inline Validation Alerts for Current Step */}
          {(showStepErrors || currentIssues.some((i) => i.severity === 'warning')) &&
            currentIssues.length > 0 && (
              <div className="mt-5 space-y-2">
                {currentIssues.map((issue, idx) => (
                  <div
                    key={`${issue.field}-${idx}`}
                    role={issue.severity === 'error' ? 'alert' : 'status'}
                    className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                      issue.severity === 'error'
                        ? 'border-red-200 bg-red-50 text-red-800'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <span className="font-semibold">
                      {issue.severity === 'error' ? 'Invalid Input: ' : 'Estimate Notice: '}
                    </span>
                    {issue.message}
                  </div>
                ))}
              </div>
            )}

          {/* Wizard Navigation Footer */}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
            <div className="flex items-center gap-3">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowStepErrors(false);
                    onGoToStep(step - 1);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
              )}
              <button
                type="button"
                onClick={onResetDefaults}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset sample values</span>
              </button>
            </div>

            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
              >
                <span>Continue to Step {step + 1}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCalculateLoad}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-700"
              >
                <span>Calculate My Electrical Load</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Live Engineering Telemetry Sidebar */}
      <aside className="lg:col-span-4">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold text-slate-900">Live Calculation Snapshot</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Updates dynamically as you configure your bill, house area, and appliances
          </p>

          <dl className="mt-5 divide-y divide-slate-100 text-sm">
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Monthly consumption</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {formatKwh(analysis.billUnits.monthlyConsumptionKwh)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Daily average</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {analysis.billUnits.dailyConsumptionKwh.toFixed(1)} kWh/d
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Average load (24h)</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {formatKw(analysis.electricalLoad.averageLoadKw)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Est. peak load</dt>
              <dd className="font-mono-tabular font-semibold text-amber-700">
                {formatKw(analysis.electricalLoad.estimatedPeakLoadKw)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Connected appliances</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {formatKw(analysis.areaAndAppliances.connectedLoadKw)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Appliance est. demand</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {formatKw(analysis.areaAndAppliances.applianceEstimatedDemandKw)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between py-2.5">
              <dt className="text-slate-600">Area-only demand</dt>
              <dd className="font-mono-tabular font-semibold text-slate-900">
                {formatKw(analysis.areaAndAppliances.areaEstimatedDemandKw)}
              </dd>
            </div>
          </dl>

          <div className="mt-5 rounded-lg bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
            <span className="font-semibold text-slate-800">kW vs kWh Rule:</span> Energy consumed
            over time is measured in <span className="font-mono font-medium">kWh</span> (units),
            while instantaneous power demand is measured in{' '}
            <span className="font-mono font-medium">kW</span>.
          </div>
        </div>
      </aside>
    </div>
  );
}
