import { RotateCcw } from 'lucide-react';
import { STATE_TARIFFS } from '../engine/tariffs';
import type { CalculatorInput } from '../engine/types';

interface AssumptionsViewProps {
  input: CalculatorInput;
  onUpdateInput: (updater: (prev: CalculatorInput) => CalculatorInput) => void;
  onResetDefaults: () => void;
}

export function AssumptionsView({
  input,
  onUpdateInput,
  onResetDefaults,
}: AssumptionsViewProps) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-amber-700">
            Engineering &amp; State DISCOM Reference
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 text-balance">
            State Tariffs &amp; Calculation Assumptions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            All unit estimates, load diversity factors, and solar yields are transparent and
            editable.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Restore Engineering Defaults</span>
        </button>
      </div>

      {/* Editable Core Factors */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">Editable Model Parameters</h2>
        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="edit-load-factor" className="block text-xs font-medium text-slate-700">
              Load Factor (0.15 – 0.95)
            </label>
            <input
              id="edit-load-factor"
              type="number"
              min={0.15}
              max={0.95}
              step={0.05}
              value={input.assumptions.loadFactor}
              onChange={(e) =>
                onUpdateInput((prev) => ({
                  ...prev,
                  assumptions: { ...prev.assumptions, loadFactor: Number(e.target.value) || 0.35 },
                }))
              }
              className="font-mono-tabular mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="edit-demand-factor" className="block text-xs font-medium text-slate-700">
              Appliance Demand Factor (0.15 – 1.0)
            </label>
            <input
              id="edit-demand-factor"
              type="number"
              min={0.15}
              max={1.0}
              step={0.05}
              value={input.assumptions.demandFactor}
              onChange={(e) =>
                onUpdateInput((prev) => ({
                  ...prev,
                  assumptions: {
                    ...prev.assumptions,
                    demandFactor: Number(e.target.value) || 0.55,
                  },
                }))
              }
              className="font-mono-tabular mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="edit-area-watts" className="block text-xs font-medium text-slate-700">
              {input.consumerCategory} Area Benchmark (W/sq ft)
            </label>
            <input
              id="edit-area-watts"
              type="number"
              min={0.5}
              max={15}
              step={0.1}
              value={
                input.consumerCategory === 'Domestic'
                  ? input.assumptions.areaWattsPerSqFtDomestic
                  : input.assumptions.areaWattsPerSqFtCommercial
              }
              onChange={(e) => {
                const val = Number(e.target.value) || (input.consumerCategory === 'Domestic' ? 1.85 : 3.4);
                onUpdateInput((prev) => ({
                  ...prev,
                  assumptions: {
                    ...prev.assumptions,
                    ...(input.consumerCategory === 'Domestic'
                      ? { areaWattsPerSqFtDomestic: val }
                      : { areaWattsPerSqFtCommercial: val }),
                  },
                }));
              }}
              className="font-mono-tabular mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label htmlFor="edit-sqft-kw" className="block text-xs font-medium text-slate-700">
              Roof Area per kWp (sq ft/kWp)
            </label>
            <input
              id="edit-sqft-kw"
              type="number"
              min={60}
              max={160}
              step={5}
              value={input.assumptions.sqFtPerKw}
              onChange={(e) =>
                onUpdateInput((prev) => ({
                  ...prev,
                  assumptions: { ...prev.assumptions, sqFtPerKw: Number(e.target.value) || 95 },
                }))
              }
              className="font-mono-tabular mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>
        </div>
      </section>

      {/* State Tariff Directory */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">
            Indicative State Electricity Tariffs &amp; Solar Yields
          </h2>
          <p className="text-xs text-slate-500">
            Click any state row to set it as your active calculation state. Rates are blended
            estimates excluding telescopic slab variations and fixed charges.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2.5 pr-4 font-medium">State / Region</th>
                <th className="px-3 py-2.5 text-right font-medium">Domestic (₹/kWh)</th>
                <th className="px-3 py-2.5 text-right font-medium">Commercial (₹/kWh)</th>
                <th className="px-3 py-2.5 text-right font-medium">Solar Yield (kWh/kWp/mo)</th>
                <th className="py-2.5 pl-3 font-medium">DISCOM Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {STATE_TARIFFS.map((s) => {
                const selected = input.stateCode === s.code;
                return (
                  <tr
                    key={s.code}
                    className={selected ? 'bg-amber-50/60' : 'hover:bg-slate-50'}
                  >
                    <td className="py-2.5 pr-4">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateInput((prev) => ({
                            ...prev,
                            stateCode: s.code,
                            customTariffInrPerKwh: null,
                          }))
                        }
                        className="font-medium text-slate-900 hover:text-amber-700 hover:underline text-left"
                      >
                        {s.name} {selected ? '(Active)' : ''}
                      </button>
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-slate-800">
                      ₹{s.domesticTariffInr.toFixed(2)}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-slate-800">
                      ₹{s.commercialTariffInr.toFixed(2)}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-slate-800">
                      {s.solarYieldKwhPerKwMonth} kWh
                    </td>
                    <td className="py-2.5 pl-3 text-xs text-slate-500">{s.discomNote}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
