import { useState } from 'react';
import type {
  AreaAndApplianceResult,
  BillSlabPoint,
  DailyConsumptionPoint,
  ElectricalLoadResult,
  SeasonalSolarPoint,
  SolarRecommendationResult,
} from '../engine/types';
import { formatInr, formatKwh, formatKw } from '../utils/formatters';

/* -------------------------------------------------------------------------- */
/* Visual A: 30-Day Electricity Consumption Diagram                           */
/* -------------------------------------------------------------------------- */
export function MonthlyConsumptionDiagram({
  profile,
  monthlyTotalKwh,
}: {
  profile: DailyConsumptionPoint[];
  monthlyTotalKwh: number;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxDay = Math.max(1, ...profile.map((p) => p.totalKwh));
  const width = 680;
  const height = 220;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const barStep = plotW / profile.length;
  const barW = Math.max(8, barStep * 0.68);

  const activePoint = hoveredIdx !== null ? profile[hoveredIdx] : profile[profile.length - 1];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Monthly Electricity Consumption Profile (30 Days)
          </h3>
          <p className="text-xs text-slate-500">
            Estimated daily kWh split between continuous base loads and cooling/peak usage
          </p>
        </div>
        {activePoint && (
          <div className="font-mono-tabular text-xs text-slate-700">
            <span className="font-semibold text-slate-900">{activePoint.label}:</span>{' '}
            <span>{activePoint.totalKwh.toFixed(1)} kWh</span>
            <span className="mx-1.5 text-slate-300">·</span>
            <span className="text-slate-500">
              Cumulative {activePoint.cumulativeKwh.toFixed(0)} / {monthlyTotalKwh.toFixed(0)} kWh
            </span>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-52 w-full min-w-[460px]"
          role="img"
          aria-label="30-day daily electricity consumption bar diagram in kilowatt-hours"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + plotH * (1 - t);
            const val = (maxDay * t).toFixed(0);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray={t === 0 ? undefined : '3 3'}
                />
                <text
                  x={padL - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {profile.map((d, idx) => {
            const x = padL + idx * barStep + (barStep - barW) / 2;
            const totalH = (d.totalKwh / maxDay) * plotH;
            const baseH = (d.baseKwh / maxDay) * plotH;
            const peakH = Math.max(0, totalH - baseH);
            const yBase = padT + plotH - baseH;
            const yPeak = yBase - peakH;
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={d.day}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={yPeak}
                  width={barW}
                  height={peakH}
                  rx={2}
                  fill={isHovered ? '#b45309' : '#f59e0b'}
                />
                <rect
                  x={x}
                  y={yBase}
                  width={barW}
                  height={baseH}
                  fill={isHovered ? '#0f172a' : '#334155'}
                />
                {(d.day === 1 || d.day % 5 === 0) && (
                  <text
                    x={x + barW / 2}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[10px]"
                  >
                    D{d.day}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-700" />
          Base & lighting load (kWh)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-amber-500" />
          Cooling, heating & intermittent load (kWh)
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Visual B: Electrical Load Diagram (Appliances & Power Requirements)        */
/* -------------------------------------------------------------------------- */
export function ApplianceLoadDiagram({
  areaAndAppliances,
}: {
  areaAndAppliances: AreaAndApplianceResult;
}) {
  const active = areaAndAppliances.applianceBreakdown.filter((a) => a.quantity > 0 && a.totalKw > 0);
  const maxKw = Math.max(0.5, ...active.map((a) => a.totalKw));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Appliance Electrical Load Breakdown
          </h3>
          <p className="text-xs text-slate-500">
            Connected power (kW) per appliance group vs diversified demand factor (
            {areaAndAppliances.demandFactorUsed})
          </p>
        </div>
        <div className="font-mono-tabular text-xs font-semibold text-slate-900">
          Connected: {formatKw(areaAndAppliances.connectedLoadKw)} · Est. Demand:{' '}
          {formatKw(areaAndAppliances.applianceEstimatedDemandKw)}
        </div>
      </div>

      {active.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          No active appliances configured. Add appliances in Step 4 to visualize load share.
        </p>
      ) : (
        <div className="space-y-3">
          {active.map((item) => {
            const widthPct = Math.max(4, (item.totalKw / maxKw) * 100);
            const demandPct = widthPct * areaAndAppliances.demandFactorUsed;
            return (
              <div key={item.id} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800 truncate">
                    {item.name} <span className="text-slate-400">×{item.quantity}</span>
                  </span>
                  <span className="font-mono-tabular shrink-0 text-slate-700">
                    {item.totalKw.toFixed(2)} kW{' '}
                    <span className="text-slate-400">({item.sharePercent}%)</span>
                  </span>
                </div>
                <div className="relative h-4 w-full overflow-hidden rounded bg-slate-100">
                  <div
                    className="absolute inset-y-0 left-0 rounded bg-slate-300"
                    style={{ width: `${widthPct}%` }}
                    title={`Connected: ${item.totalKw.toFixed(2)} kW`}
                  />
                  <div
                    className="absolute inset-y-0 left-0 rounded bg-amber-600"
                    style={{ width: `${demandPct}%` }}
                    title={`Diversified demand: ${(item.totalKw * areaAndAppliances.demandFactorUsed).toFixed(2)} kW`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-amber-600" />
          Diversified demand contribution (kW)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-300" />
          Full connected nameplate rating (kW)
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Visual C: House Area vs Rooftop Capacity Illustration                      */
/* -------------------------------------------------------------------------- */
export function HouseAreaCapacityIllustration({
  houseAreaSqFt,
  floors,
  solar,
}: {
  houseAreaSqFt: number;
  floors: number;
  solar: SolarRecommendationResult;
}) {
  const benchmarks = [
    { label: 'Compact Home', roofSqFt: 450, maxKw: 3 },
    { label: 'Mid-Size Home', roofSqFt: 850, maxKw: 6 },
    { label: 'Large Villa', roofSqFt: 1400, maxKw: 10 },
    {
      label: 'Your Roof Footprint',
      roofSqFt: solar.singleFloorFootprintSqFt,
      maxKw: solar.maxRooftopCapacityKw,
      isUser: true,
    },
  ];

  const maxSqFt = Math.max(1600, ...benchmarks.map((b) => b.roofSqFt));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-slate-900">
          House Area &amp; Rooftop Solar Space Comparison
        </h3>
        <p className="text-xs text-slate-500">
          Total area {houseAreaSqFt.toLocaleString('en-IN')} sq ft across {floors}{' '}
          {floors === 1 ? 'floor' : 'floors'} gives ~{solar.singleFloorFootprintSqFt} sq ft roof
          footprint ({solar.usableRoofAreaSqFt} sq ft shadow-free usable)
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {benchmarks.map((b) => {
          const scale = Math.max(0.32, Math.sqrt(b.roofSqFt / maxSqFt));
          const boxSize = Math.round(scale * 92);
          return (
            <div
              key={b.label}
              className={`flex flex-col items-center justify-between rounded-lg border p-3 text-center ${
                b.isUser ? 'border-amber-500 bg-amber-50/40' : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <span className="text-xs font-semibold text-slate-800">{b.label}</span>
              <div className="my-3 flex h-24 w-full items-center justify-center">
                <svg
                  width={boxSize}
                  height={Math.round(boxSize * 0.78)}
                  viewBox="0 0 100 78"
                  aria-hidden="true"
                >
                  <rect
                    x="4"
                    y="4"
                    width="92"
                    height="70"
                    rx="4"
                    fill={b.isUser ? '#fef3c7' : '#e2e8f0'}
                    stroke={b.isUser ? '#d97706' : '#64748b'}
                    strokeWidth="3"
                  />
                  <rect
                    x="14"
                    y="14"
                    width="58"
                    height="46"
                    rx="2"
                    fill={b.isUser ? '#0f172a' : '#475569'}
                  />
                  <circle cx="82" cy="22" r="6" fill="#94a3b8" />
                </svg>
              </div>
              <div className="font-mono-tabular text-xs">
                <div className="font-bold text-slate-900">Up to {b.maxKw.toFixed(1)} kWp</div>
                <div className="text-slate-500">{b.roofSqFt.toLocaleString('en-IN')} sq ft roof</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Visual D: Dynamic Solar Panel Rooftop Array Illustration                   */
/* -------------------------------------------------------------------------- */
export function SolarPanelRooftopIllustration({ solar }: { solar: SolarRecommendationResult }) {
  const count = Math.min(48, Math.max(0, solar.requiredPanelCount));
  const cols = count <= 4 ? 2 : count <= 9 ? 3 : count <= 16 ? 4 : count <= 25 ? 5 : 6;
  const rows = Math.max(1, Math.ceil(count / cols));

  const svgW = 460;
  const svgH = Math.max(210, 68 + rows * 36);
  const roofPadX = 36;
  const roofPadY = 24;
  const roofW = svgW - roofPadX * 2;
  const roofH = svgH - roofPadY * 2;

  const usableX = roofPadX + 20;
  const usableY = roofPadY + 20;
  const usableW = roofW - 96; // Reserve space for overhead water tank & stairwell
  const usableH = roofH - 40;

  const gap = 6;
  const panelW = Math.min(54, Math.max(24, (usableW - gap * (cols - 1)) / cols));
  const panelH = Math.min(30, Math.max(18, (usableH - gap * (rows - 1)) / rows));

  const panels = Array.from({ length: count }, (_, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    return {
      idx: i + 1,
      x: usableX + c * (panelW + gap),
      y: usableY + r * (panelH + gap),
    };
  });

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Rooftop Solar Array Layout ({solar.requiredPanelCount} Panels)
          </h3>
          <p className="text-xs text-slate-500">
            {solar.panelWattageWp} Wp monocrystalline modules · {solar.actualInstalledDcKw.toFixed(2)}{' '}
            kWp DC array on {solar.usableRoofAreaSqFt} sq ft shadow-free zone
          </p>
        </div>
        <span className="font-mono-tabular text-xs font-semibold text-amber-700">
          {solar.rooftopSuitabilityLabel}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full rounded-lg border border-slate-100 bg-slate-50"
        role="img"
        aria-label={`Rooftop layout showing ${solar.requiredPanelCount} solar panels`}
      >
        {/* Outer Roof Parapet */}
        <rect
          x={roofPadX}
          y={roofPadY}
          width={roofW}
          height={roofH}
          rx={6}
          fill="#e2e8f0"
          stroke="#64748b"
          strokeWidth={2}
        />
        {/* Shadow-free active solar zone */}
        <rect
          x={usableX - 8}
          y={usableY - 8}
          width={usableW + 16}
          height={usableH + 16}
          rx={4}
          fill="#f8fafc"
          stroke="#cbd5e1"
          strokeDasharray="4 3"
        />

        {/* Overhead water tank & stairwell exclusion zone */}
        <g>
          <rect
            x={roofPadX + roofW - 62}
            y={roofPadY + 18}
            width={44}
            height={36}
            rx={3}
            fill="#cbd5e1"
            stroke="#94a3b8"
          />
          <text
            x={roofPadX + roofW - 40}
            y={roofPadY + 39}
            textAnchor="middle"
            className="fill-slate-600 text-[8px] font-medium"
          >
            Stair
          </text>
          <circle
            cx={roofPadX + roofW - 40}
            cy={roofPadY + 80}
            r={16}
            fill="#cbd5e1"
            stroke="#94a3b8"
          />
          <text
            x={roofPadX + roofW - 40}
            y={roofPadY + 83}
            textAnchor="middle"
            className="fill-slate-600 text-[8px] font-medium"
          >
            Tank
          </text>
        </g>

        {/* PV Modules */}
        {panels.map((p) => (
          <g key={p.idx}>
            <rect
              x={p.x}
              y={p.y}
              width={panelW}
              height={panelH}
              rx={2}
              fill="#0f172a"
              stroke="#38bdf8"
              strokeWidth={1}
            />
            <line
              x1={p.x + panelW / 2}
              y1={p.y + 1}
              x2={p.x + panelW / 2}
              y2={p.y + panelH - 1}
              stroke="#1e293b"
              strokeWidth={0.8}
            />
            <line
              x1={p.x + 1}
              y1={p.y + panelH / 2}
              x2={p.x + panelW - 1}
              y2={p.y + panelH / 2}
              stroke="#1e293b"
              strokeWidth={0.8}
            />
          </g>
        ))}

        {solar.requiredPanelCount > 48 && (
          <text
            x={usableX + usableW / 2}
            y={svgH - 8}
            textAnchor="middle"
            className="fill-slate-700 font-mono text-[10px] font-semibold"
          >
            Showing 48 of {solar.requiredPanelCount} total panels
          </text>
        )}
      </svg>

      {/* Distance & Installation Space Requirements */}
      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-3 text-xs">
        <div>
          <dt className="text-slate-500">Required Roof Area</dt>
          <dd className="font-mono-tabular mt-0.5 font-semibold text-slate-900">
            ~{solar.requiredRoofAreaSqFt.toLocaleString('en-IN')} sq ft
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Panels Needed</dt>
          <dd className="font-mono-tabular mt-0.5 font-semibold text-slate-900">
            {solar.requiredPanelCount} ({solar.panelPhysicalAreaSqFt} sq ft glass)
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Row Tilt Clearance</dt>
          <dd className="font-mono-tabular mt-0.5 font-semibold text-slate-900">
            ~{solar.recommendedRowSpacingFt.toFixed(1)} ft spacing
          </dd>
        </div>
      </dl>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Comparison Chart 1: Monthly Units vs Monthly Bill                          */
/* -------------------------------------------------------------------------- */
export function UnitsVsBillChart({ points }: { points: BillSlabPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = 210;
  const padL = 54;
  const padR = 20;
  const padT = 18;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxU = Math.max(100, ...points.map((p) => p.unitsKwh));
  const maxB = Math.max(500, ...points.map((p) => p.estimatedBillInr));

  const coords = points.map((p) => ({
    ...p,
    x: padL + (p.unitsKwh / maxU) * plotW,
    y: padT + plotH - (p.estimatedBillInr / maxB) * plotH,
  }));

  const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const userCoord = coords.find((c) => c.isUserPoint);
  const active = hoverIdx !== null ? coords[hoverIdx] : userCoord ?? coords[coords.length - 1];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">1. Monthly Units vs Monthly Bill</h3>
        {active && (
          <span className="font-mono-tabular text-xs text-slate-700">
            {formatKwh(active.unitsKwh)} → {formatInr(active.estimatedBillInr)}
          </span>
        )}
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-48 w-full"
        role="img"
        aria-label="Chart comparing monthly electricity units in kWh against monthly bill in rupees"
      >
        {[0, 0.5, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-500 font-mono text-[10px]">
                ₹{Math.round(maxB * t).toLocaleString('en-IN')}
              </text>
            </g>
          );
        })}
        <path d={pathD} fill="none" stroke="#334155" strokeWidth={2.5} />
        {coords.map((c, idx) => {
          const nearUser =
            userCoord && !c.isUserPoint && Math.abs(c.x - userCoord.x) < 46;
          const showTick = (idx === 0 || idx === coords.length - 1 || c.isUserPoint) && !nearUser;
          return (
            <g
              key={`${c.unitsKwh}-${idx}`}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <circle
                cx={c.x}
                cy={c.y}
                r={c.isUserPoint ? 6 : 4}
                fill={c.isUserPoint ? '#d97706' : '#0f172a'}
                stroke="#ffffff"
                strokeWidth={1.5}
              />
              {showTick && (
                <text
                  x={c.x}
                  y={h - 10}
                  textAnchor="middle"
                  className={`font-mono text-[10px] ${c.isUserPoint ? 'fill-amber-700 font-bold' : 'fill-slate-500'}`}
                >
                  {Math.round(c.unitsKwh)} kWh
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Comparison Chart 2: Average Load vs Estimated Peak Load                    */
/* -------------------------------------------------------------------------- */
export function AvgVsPeakLoadChart({ load }: { load: ElectricalLoadResult }) {
  const maxVal = Math.max(1, load.estimatedPeakLoadKw * 1.15);
  const rows = [
    {
      label: 'Average Electrical Load (24h mean)',
      value: load.averageLoadKw,
      color: 'bg-slate-700',
      sub: 'Monthly kWh ÷ 720 hours',
    },
    {
      label: `Estimated Peak Load (LF ${load.loadFactorUsed})`,
      value: load.estimatedPeakLoadKw,
      color: 'bg-amber-600',
      sub: 'Average Load ÷ Load Factor',
    },
    {
      label: 'Bill-Implied Peak Demand',
      value: load.billBasedEstimatedDemandKw,
      color: 'bg-slate-400',
      sub: 'From Bill ÷ State Tariff ÷ Load Factor',
    },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">
          2. Average Load vs Estimated Peak Load
        </h3>
        <span className="font-mono-tabular text-xs text-slate-500">
          Ratio {(load.estimatedPeakLoadKw / Math.max(0.01, load.averageLoadKw)).toFixed(2)}×
        </span>
      </div>
      <div className="space-y-4 pt-1">
        {rows.map((r) => (
          <div key={r.label} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium text-slate-800">{r.label}</span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {r.value.toFixed(2)} kW
              </span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded bg-slate-100">
              <div
                className={`h-full rounded ${r.color}`}
                style={{ width: `${Math.min(100, Math.max(4, (r.value / maxVal) * 100))}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-500">{r.sub}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Comparison Chart 3: House Area vs Estimated Electrical Demand              */
/* -------------------------------------------------------------------------- */
export function AreaVsDemandChart({
  houseAreaSqFt,
  areaWattsPerSqFt,
  areaDemandKw,
  applianceDemandKw,
}: {
  houseAreaSqFt: number;
  areaWattsPerSqFt: number;
  areaDemandKw: number;
  applianceDemandKw: number;
}) {
  const w = 520;
  const h = 210;
  const padL = 44;
  const padR = 20;
  const padT = 18;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxArea = Math.max(3600, Math.ceil((houseAreaSqFt * 1.25) / 500) * 500);
  const samples = [400, 800, 1200, 1600, 2000, 2500, 3000, maxArea]
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .sort((a, b) => a - b);
  const maxKw = Math.max(
    areaDemandKw * 1.3,
    applianceDemandKw * 1.3,
    (maxArea * areaWattsPerSqFt) / 1000 + 1.5,
    4
  );

  const toX = (sqFt: number) => padL + (sqFt / maxArea) * plotW;
  const toY = (kw: number) => padT + plotH - (kw / maxKw) * plotH;

  const lineD = samples
    .map((sq, i) => `${i === 0 ? 'M' : 'L'} ${toX(sq)} ${toY((sq * areaWattsPerSqFt) / 1000 + 0.5)}`)
    .join(' ');

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">
          3. House Area vs Estimated Electrical Demand
        </h3>
        <span className="font-mono-tabular text-xs text-slate-600">
          Area Est: {areaDemandKw.toFixed(2)} kW · Appliance Est: {applianceDemandKw.toFixed(2)} kW
        </span>
      </div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-48 w-full"
        role="img"
        aria-label="Chart showing house area in square feet versus electrical demand in kilowatts"
      >
        {[0, 0.5, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-500 font-mono text-[10px]">
                {(maxKw * t).toFixed(1)} kW
              </text>
            </g>
          );
        })}
        <path d={lineD} fill="none" stroke="#64748b" strokeWidth={2} strokeDasharray="4 3" />

        {/* User Area Point */}
        <circle
          cx={toX(houseAreaSqFt)}
          cy={toY(areaDemandKw)}
          r={5.5}
          fill="#0f172a"
          stroke="#ffffff"
          strokeWidth={1.5}
        />
        {/* User Appliance Demand Point at same area */}
        <circle
          cx={toX(houseAreaSqFt)}
          cy={toY(applianceDemandKw)}
          r={6}
          fill="#d97706"
          stroke="#ffffff"
          strokeWidth={1.5}
        />
        <line
          x1={toX(houseAreaSqFt)}
          y1={toY(areaDemandKw)}
          x2={toX(houseAreaSqFt)}
          y2={toY(applianceDemandKw)}
          stroke="#d97706"
          strokeWidth={1.5}
        />
        <text
          x={toX(houseAreaSqFt)}
          y={h - 10}
          textAnchor="middle"
          className="fill-slate-700 font-mono text-[9px] font-semibold"
        >
          {houseAreaSqFt.toLocaleString('en-IN')} sq ft
        </text>
      </svg>
      <div className="mt-1 flex flex-wrap gap-4 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-900" />
          Area benchmark demand
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-600" />
          Your appliance demand (actual)
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Comparison Chart 4: Appliance Connected Load vs Estimated Demand           */
/* -------------------------------------------------------------------------- */
export function ConnectedVsDemandChart({
  areaAndAppliances,
}: {
  areaAndAppliances: AreaAndApplianceResult;
}) {
  const maxVal = Math.max(1, areaAndAppliances.connectedLoadKw * 1.15);
  const bars = [
    {
      label: 'Appliance Connected Load (100% simultaneous)',
      kw: areaAndAppliances.connectedLoadKw,
      color: 'bg-slate-800',
    },
    {
      label: `Appliance Estimated Demand (${Math.round(areaAndAppliances.demandFactorUsed * 100)}% diversity)`,
      kw: areaAndAppliances.applianceEstimatedDemandKw,
      color: 'bg-amber-600',
    },
    {
      label: 'House Area Benchmark Demand',
      kw: areaAndAppliances.areaEstimatedDemandKw,
      color: 'bg-slate-400',
    },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">
          4. Connected Load vs Estimated Demand
        </h3>
        <span className="font-mono-tabular text-xs text-slate-500">
          Diversity savings: {(areaAndAppliances.connectedLoadKw - areaAndAppliances.applianceEstimatedDemandKw).toFixed(2)} kW
        </span>
      </div>
      <div className="space-y-4 pt-1">
        {bars.map((b) => (
          <div key={b.label} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium text-slate-800">{b.label}</span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {b.kw.toFixed(2)} kW
              </span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded bg-slate-100">
              <div
                className={`h-full rounded ${b.color}`}
                style={{ width: `${Math.min(100, Math.max(4, (b.kw / maxVal) * 100))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Comparison Chart 5: Electricity Consumption vs Solar Generation (12 Mo)    */
/* -------------------------------------------------------------------------- */
export function ConsumptionVsSolarChart({ points }: { points: SeasonalSolarPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const w = 680;
  const h = 230;
  const padL = 48;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const groupW = plotW / points.length;
  const barW = Math.max(10, groupW * 0.34);

  const maxKwh = Math.max(
    100,
    ...points.map((p) => Math.max(p.consumptionKwh, p.solarGenerationKwh))
  );
  const active = hoveredIdx !== null ? points[hoveredIdx] : points[4]; // May default

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            5. Electricity Consumption vs Solar Generation (12-Month Projection)
          </h3>
          <p className="text-xs text-slate-500">
            Seasonal kWh demand compared against projected rooftop photovoltaic output
          </p>
        </div>
        {active && (
          <div className="font-mono-tabular text-xs text-slate-700">
            <span className="font-semibold text-slate-900">{active.month}:</span> Use{' '}
            {formatKwh(active.consumptionKwh)} · Solar {formatKwh(active.solarGenerationKwh)}
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-56 w-full min-w-[460px]"
          role="img"
          aria-label="12-month comparison chart of electricity consumption versus rooftop solar generation"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + plotH * (1 - t);
            return (
              <g key={t}>
                <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                <text x={padL - 6} y={y + 3} textAnchor="end" className="fill-slate-500 font-mono text-[10px]">
                  {Math.round(maxKwh * t)}
                </text>
              </g>
            );
          })}

          {points.map((p, idx) => {
            const cx = padL + idx * groupW + groupW / 2;
            const cH = (p.consumptionKwh / maxKwh) * plotH;
            const sH = (p.solarGenerationKwh / maxKwh) * plotH;
            const isHovered = hoveredIdx === idx;
            return (
              <g
                key={p.month}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={cx - barW - 1.5}
                  y={padT + plotH - cH}
                  width={barW}
                  height={cH}
                  rx={2}
                  fill={isHovered ? '#0f172a' : '#334155'}
                />
                <rect
                  x={cx + 1.5}
                  y={padT + plotH - sH}
                  width={barW}
                  height={sH}
                  rx={2}
                  fill={isHovered ? '#15803d' : '#16a34a'}
                />
                <text
                  x={cx}
                  y={h - 10}
                  textAnchor="middle"
                  className="fill-slate-600 font-mono text-[10px]"
                >
                  {p.month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-700" />
          Monthly electricity consumption (kWh)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-green-600" />
          Estimated solar generation (kWh)
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Visual E: Total Cost, Government Subsidy & Final Net Cost Waterfall        */
/* -------------------------------------------------------------------------- */
export function CostSubsidyWaterfallChart({ solar }: { solar: SolarRecommendationResult }) {
  const gross = Math.max(1, solar.grossInstallationCostInr);
  const subsidyPct = Math.min(100, (solar.subsidyAmountInr / gross) * 100);
  const netPct = Math.max(0, 100 - subsidyPct);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Installation Cost &amp; Government Subsidy Breakdown
          </h3>
          <p className="text-xs text-slate-500">
            {solar.subsidySchemeName} · {solar.subsidyEligibilityStatus}
          </p>
        </div>
        <span className="font-mono-tabular text-xs font-semibold text-green-700">
          {solar.subsidyAmountInr > 0
            ? `Saves ${subsidyPct.toFixed(1)}% upfront`
            : 'No subsidy deducted'}
        </span>
      </div>

      {/* Stacked proportion bar */}
      <div className="space-y-3">
        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="font-medium text-slate-700">Total Turnkey Installation Price</span>
            <span className="font-mono-tabular font-semibold text-slate-900">
              {formatInr(solar.grossInstallationCostInr)}
            </span>
          </div>
          <div className="h-5 w-full overflow-hidden rounded bg-slate-200">
            <div className="h-full w-full rounded bg-slate-700" />
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="font-medium text-slate-700">
              Final Cost After Subsidy + Govt. Subsidy Share
            </span>
            <span className="font-mono-tabular font-semibold text-slate-900">
              {formatInr(solar.netInstallationCostInr)} net · -{formatInr(solar.subsidyAmountInr)}{' '}
              subsidy
            </span>
          </div>
          <div className="flex h-5 w-full overflow-hidden rounded bg-slate-100">
            <div
              className="h-full bg-amber-600 transition-all"
              style={{ width: `${netPct}%` }}
              title={`Final Net Cost: ${formatInr(solar.netInstallationCostInr)}`}
            />
            {solar.subsidyAmountInr > 0 && (
              <div
                className="h-full bg-green-600 transition-all"
                style={{ width: `${subsidyPct}%` }}
                title={`Government Subsidy: ${formatInr(solar.subsidyAmountInr)}`}
              />
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-700" />
          Total Gross Cost
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-amber-600" />
          Final Net Cost Payable
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-xs bg-green-600" />
          Government Subsidy
        </span>
      </div>

      <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
        {solar.subsidySlabNote}. Eligible maximum for {solar.recommendedSolarKw.toFixed(1)} kWp:{' '}
        <span className="font-mono-tabular font-semibold text-slate-800">
          {formatInr(solar.eligibleSubsidyMaxInr)}
        </span>
        .
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Visual F: Investment Recovery & 10/15/20/25-Year Long-Term Savings Chart   */
/* -------------------------------------------------------------------------- */
export function InvestmentRecoveryAndSavingsChart({ solar }: { solar: SolarRecommendationResult }) {
  const [hoverYear, setHoverYear] = useState<number | null>(null);
  const points = solar.yearlyCashflow;
  const w = 680;
  const h = 240;
  const padL = 68;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const minNet = Math.min(0, -solar.netInstallationCostInr, ...points.map((p) => p.cumulativeNetSavingsInr));
  const maxNet = Math.max(10000, ...points.map((p) => p.cumulativeNetSavingsInr));
  const range = Math.max(1, maxNet - minNet);

  const toX = (yr: number) => padL + (yr / 25) * plotW;
  const toY = (val: number) => padT + plotH - ((val - minNet) / range) * plotH;
  const zeroY = toY(0);

  const pathCoords = [
    { year: 0, net: -solar.netInstallationCostInr, x: toX(0), y: toY(-solar.netInstallationCostInr) },
    ...points.map((p) => ({
      year: p.year,
      net: p.cumulativeNetSavingsInr,
      x: toX(p.year),
      y: toY(p.cumulativeNetSavingsInr),
    })),
  ];

  const pathD = pathCoords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
  const activePoint =
    hoverYear !== null
      ? points.find((p) => p.year === hoverYear) ?? points[points.length - 1]
      : points[points.length - 1];

  const milestoneYears = new Set([10, 15, 20, 25]);
  const paybackX =
    solar.estimatedPaybackYears > 0 && solar.estimatedPaybackYears <= 25
      ? toX(solar.estimatedPaybackYears)
      : null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Investment Recovery &amp; 25-Year Cumulative Net Savings
          </h3>
          <p className="text-xs text-slate-500">
            Net financial position after recovering {formatInr(solar.netInstallationCostInr)} net
            investment (0.5%/yr panel degradation modeled)
          </p>
        </div>
        {activePoint && (
          <div className="font-mono-tabular text-xs text-slate-700">
            <span className="font-semibold text-slate-900">Year {activePoint.year}:</span>{' '}
            <span
              className={
                activePoint.cumulativeNetSavingsInr >= 0
                  ? 'font-semibold text-green-700'
                  : 'font-semibold text-amber-700'
              }
            >
              {activePoint.cumulativeNetSavingsInr >= 0 ? '+' : ''}
              {formatInr(activePoint.cumulativeNetSavingsInr)} net
            </span>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${w} ${h}`}
          className="h-60 w-full min-w-[480px]"
          role="img"
          aria-label="Chart showing solar investment payback break-even point and cumulative net savings over 10, 15, 20, and 25 years"
        >
          {/* Break-even zero line */}
          <line
            x1={padL}
            y1={zeroY}
            x2={w - padR}
            y2={zeroY}
            stroke="#64748b"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <text x={padL - 8} y={zeroY + 3} textAnchor="end" className="fill-slate-600 font-mono text-[10px] font-semibold">
            ₹0
          </text>

          {/* Max Y gridline */}
          <line x1={padL} y1={padT} x2={w - padR} y2={padT} stroke="#e2e8f0" strokeDasharray="3 3" />
          <text x={padL - 8} y={padT + 4} textAnchor="end" className="fill-slate-500 font-mono text-[10px]">
            ₹{Math.round(maxNet / 100000)}L
          </text>

          {/* Min Y gridline */}
          {minNet < -1000 && (
            <text
              x={padL - 8}
              y={padT + plotH}
              textAnchor="end"
              className="fill-slate-500 font-mono text-[10px]"
            >
              -{formatInr(Math.abs(minNet))}
            </text>
          )}

          {/* Payback vertical marker */}
          {paybackX !== null && (
            <g>
              <line
                x1={paybackX}
                y1={padT + 18}
                x2={paybackX}
                y2={padT + plotH}
                stroke="#d97706"
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
              <circle cx={paybackX} cy={zeroY} r={5} fill="#d97706" stroke="#ffffff" strokeWidth={1.5} />
              <rect
                x={Math.min(w - padR - 122, Math.max(padL + 2, paybackX - 10))}
                y={padT}
                width={120}
                height={18}
                rx={4}
                fill="#fffbeb"
                stroke="#fcd34d"
              />
              <text
                x={Math.min(w - padR - 62, Math.max(padL + 62, paybackX + 50))}
                y={padT + 12}
                textAnchor="middle"
                className="fill-amber-800 font-mono text-[10px] font-semibold"
              >
                Break-even: {solar.estimatedPaybackYears} yrs
              </text>
            </g>
          )}

          <path d={pathD} fill="none" stroke="#16a34a" strokeWidth={2.5} />

          {pathCoords.slice(1).map((c) => {
            const isMilestone = milestoneYears.has(c.year);
            return (
              <g
                key={c.year}
                onMouseEnter={() => setHoverYear(c.year)}
                onMouseLeave={() => setHoverYear(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isMilestone ? 5.5 : 3}
                  fill={c.net >= 0 ? '#15803d' : '#b45309'}
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
                {(isMilestone || c.year === 5) && (
                  <text
                    x={c.x}
                    y={h - 10}
                    textAnchor="middle"
                    className={`font-mono text-[10px] ${isMilestone ? 'fill-slate-800 font-semibold' : 'fill-slate-500'}`}
                  >
                    Y{c.year}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Visual G: Solar Panel Lifespan & 25-Year Output Retention                  */
/* -------------------------------------------------------------------------- */
export function PanelLifespanEfficiencyChart({ solar }: { solar: SolarRecommendationResult }) {
  const checkpoints = [
    { year: 1, pct: 100, label: 'Yr 1 (New)' },
    { year: 10, pct: 95.5, label: 'Yr 10' },
    { year: 15, pct: 93.0, label: 'Yr 15' },
    { year: 20, pct: 90.5, label: 'Yr 20' },
    { year: 25, pct: solar.year25EfficiencyPercent, label: 'Yr 25 Warranty' },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Solar Panel Lifespan &amp; Output Retention ({solar.panelExpectedLifespanYears})
          </h3>
          <p className="text-xs text-slate-500">
            Efficient generation guaranteed for {solar.panelEfficientUseYears} years (~0.5%/yr linear
            degradation)
          </p>
        </div>
        <span className="font-mono-tabular text-xs font-semibold text-slate-900">
          {solar.year25EfficiencyPercent}% output at Year 25
        </span>
      </div>

      <div className="space-y-3">
        {checkpoints.map((c) => (
          <div key={c.year} className="space-y-1">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium text-slate-700">{c.label}</span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {c.pct.toFixed(1)}% rated output ·{' '}
                {Math.round((solar.estimatedYearlyGenerationKwh * c.pct) / 100).toLocaleString(
                  'en-IN'
                )}{' '}
                kWh/yr
              </span>
            </div>
            <div className="h-3.5 w-full overflow-hidden rounded bg-slate-100">
              <div className="h-full rounded bg-slate-800" style={{ width: `${c.pct}%` }} />
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
        Photovoltaic modules operate reliably for {solar.panelExpectedLifespanYears} (25 years
        efficient performance warranty). Grid-tie inverters typically require servicing or replacement
        once around Years 10–12.
      </p>
    </div>
  );
}

