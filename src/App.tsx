import { useEffect, useMemo, useState } from 'react';
import { AssumptionsView } from './components/AssumptionsView';
import { Header, type WorkspaceTab } from './components/Header';
import { LoadAnalysisView } from './components/LoadAnalysisView';
import { SolarResultsView } from './components/SolarResultsView';
import { StepWizard } from './components/StepWizard';
import { runFullAnalysis } from './engine/calculator';
import { DEFAULT_INPUT } from './engine/tariffs';
import type { CalculatorInput } from './engine/types';
import { downloadEngineeringPdfReport } from './utils/pdfReport';

const STORAGE_KEY = 'solarsmart_ai_load_input_v1';

const WIZARD_STEPS = [
  { num: 1, shortLabel: 'Bill' },
  { num: 2, shortLabel: 'Units' },
  { num: 3, shortLabel: 'House Area' },
  { num: 4, shortLabel: 'Appliances' },
  { num: 5, shortLabel: 'Calculate' },
  { num: 6, shortLabel: 'Load Analysis' },
  { num: 7, shortLabel: 'Solar Capacity' },
];

function loadInitialState(): { input: CalculatorInput; initialTab: WorkspaceTab; initialStep: number } {
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';

  let savedInput = DEFAULT_INPUT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CalculatorInput>;
      if (parsed && typeof parsed.monthlyBillInr === 'number' && Array.isArray(parsed.appliances)) {
        savedInput = {
          ...DEFAULT_INPUT,
          ...parsed,
          assumptions: {
            ...DEFAULT_INPUT.assumptions,
            ...(parsed.assumptions ?? {}),
          },
        };
      }
    }
  } catch {
    savedInput = DEFAULT_INPUT;
  }

  return {
    input: savedInput,
    initialTab: autostart ? 'solar_studio' : 'wizard',
    initialStep: autostart ? 7 : 1,
  };
}

export default function App() {
  const boot = useMemo(() => loadInitialState(), []);
  const [input, setInput] = useState<CalculatorInput>(boot.input);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(boot.initialTab);
  const [wizardStep, setWizardStep] = useState<number>(boot.initialStep);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(input));
    } catch {
      // Ignore storage quota errors
    }
  }, [input]);

  const analysis = useMemo(() => runFullAnalysis(input), [input]);

  const handleSelectTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    if (tab === 'wizard' && wizardStep > 5) {
      setWizardStep(1);
    } else if (tab === 'load_analysis') {
      setWizardStep(6);
    } else if (tab === 'solar_studio') {
      setWizardStep(7);
    }
  };

  const handleGoToStep = (nextStep: number) => {
    const clamped = Math.max(1, Math.min(7, nextStep));
    setWizardStep(clamped);
    if (clamped <= 5) {
      setActiveTab('wizard');
    } else if (clamped === 6) {
      setActiveTab('load_analysis');
    } else {
      setActiveTab('solar_studio');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetDefaults = () => {
    setInput({
      ...DEFAULT_INPUT,
      appliances: DEFAULT_INPUT.appliances.map((a) => ({ ...a })),
      assumptions: { ...DEFAULT_INPUT.assumptions },
    });
  };

  const handleDownloadPdf = () => {
    if (!analysis.isValid) return;
    downloadEngineeringPdfReport(input, analysis);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onDownloadPdf={handleDownloadPdf}
        canExportPdf={analysis.isValid}
      />

      {/* Step-by-step Progress Rail (visible on Wizard, Load Analysis, and Solar Capacity views) */}
      {activeTab !== 'tariffs' && (
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
            <ol className="flex items-center gap-2 overflow-x-auto" aria-label="Calculator steps">
              {WIZARD_STEPS.map((s) => {
                const isCurrent =
                  (activeTab === 'wizard' && wizardStep === s.num) ||
                  (activeTab === 'load_analysis' && s.num === 6) ||
                  (activeTab === 'solar_studio' && s.num === 7);
                const isPast =
                  (activeTab === 'load_analysis' && s.num < 6) ||
                  (activeTab === 'solar_studio' && s.num < 7) ||
                  (activeTab === 'wizard' && s.num < wizardStep);

                return (
                  <li key={s.num} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => handleGoToStep(s.num)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        isCurrent
                          ? 'bg-slate-900 text-white'
                          : isPast
                            ? 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span
                        className={`font-mono-tabular inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                          isCurrent
                            ? 'bg-amber-500 text-slate-950'
                            : isPast
                              ? 'bg-amber-200 text-amber-900'
                              : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {s.num}
                      </span>
                      <span>{s.shortLabel}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'wizard' && (
          <StepWizard
            step={Math.min(5, wizardStep)}
            input={input}
            analysis={analysis}
            onUpdateInput={setInput}
            onGoToStep={handleGoToStep}
            onResetDefaults={handleResetDefaults}
          />
        )}

        {activeTab === 'load_analysis' && (
          <LoadAnalysisView
            input={input}
            analysis={analysis}
            onUpdateInput={setInput}
            onBackToInputs={() => handleGoToStep(4)}
            onFindSolarCapacity={() => handleGoToStep(7)}
          />
        )}

        {activeTab === 'solar_studio' && (
          <SolarResultsView
            input={input}
            analysis={analysis}
            onUpdateInput={setInput}
            onBackToLoadAnalysis={() => handleGoToStep(6)}
            onDownloadPdf={handleDownloadPdf}
          />
        )}

        {activeTab === 'tariffs' && (
          <AssumptionsView
            input={input}
            onUpdateInput={setInput}
            onResetDefaults={handleResetDefaults}
          />
        )}
      </main>
    </div>
  );
}
