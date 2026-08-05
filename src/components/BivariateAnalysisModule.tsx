import React, { useState, useMemo } from 'react';
import {
  Calculator, Activity, FileSpreadsheet, FileDown, Sparkles,
  ArrowRightLeft, Terminal, BarChart2, GitCommit, Binary,
  GitCompare, Layers, Info, Database
} from 'lucide-react';
import { RespondentData } from '../types';
import {
  BivariateVariableKey,
  BIVARIATE_VARIABLES,
  computeCrosstabAnalysis,
  computeIndependentTTestAnalysis,
  computeCorrelationAnalysis,
  computePairedSamplesAnalysis,
  CrosstabResult,
  IndependentTTestResult,
  CorrelationResult,
  PairedSamplesResult
} from '../lib/bivariateEngine';
import {
  exportBivariatePdfReport,
  exportCrosstabToCsv,
  exportIndependentTToCsv,
  exportCorrelationToCsv,
  exportPairedSamplesToCsv
} from '../lib/bivariateExport';
import { exportToPdf, exportToExcel } from '../lib/surveyEngine';
import {
  exportMasterDataToSpssExcel,
  exportMasterDataToSpssCsv
} from '../lib/spssMasterExport';
import ChiSquareSection from './bivariate/ChiSquareSection';
import IndependentTTestSection from './bivariate/IndependentTTestSection';
import CorrelationSection from './bivariate/CorrelationSection';
import PairedSamplesSection from './bivariate/PairedSamplesSection';
import SpssSyntaxModal from './bivariate/SpssSyntaxModal';
import { SpssMasterExportModal } from './SpssMasterExportModal';

interface BivariateAnalysisModuleProps {
  respondents: RespondentData[];
  onOpenReport?: () => void;
}

export type SpssAnalysisTab = 'chisquare' | 'independent_t' | 'correlation' | 'paired_samples';

export default function BivariateAnalysisModule({ respondents }: BivariateAnalysisModuleProps) {
  // Active Statistical Suite Tab
  const [activeTab, setActiveTab] = useState<SpssAnalysisTab>('chisquare');

  // Variable Selection States for Tab 1 (Chi-Square: Cat vs Cat)
  const [csXKey, setCsXKey] = useState<BivariateVariableKey>('jenisKelamin');
  const [csYKey, setCsYKey] = useState<BivariateVariableKey>('statusKaries');

  // Variable Selection States for Tab 2 (Independent T-Test: Cat Grouping vs Cont Test)
  const [ttGroupKey, setTtGroupKey] = useState<BivariateVariableKey>('jenisKelamin');
  const [ttTestKey, setTtTestKey] = useState<BivariateVariableKey>('ohisScore');

  // Variable Selection States for Tab 3 (Correlation: Cont X vs Cont Y)
  const [corrXKey, setCorrXKey] = useState<BivariateVariableKey>('ohisScore');
  const [corrYKey, setCorrYKey] = useState<BivariateVariableKey>('dmft');

  // Variable Selection States for Tab 4 (Paired Samples: Cont Pair 1 vs Cont Pair 2)
  const [pair1Key, setPair1Key] = useState<BivariateVariableKey>('debrisIndex');
  const [pair2Key, setPair2Key] = useState<BivariateVariableKey>('calculusIndex');

  // SPSS Syntax Modal & Master Export Modal State
  const [syntaxModalOpen, setSyntaxModalOpen] = useState(false);
  const [masterExportModalOpen, setMasterExportModalOpen] = useState(false);

  // Categorical vs Continuous Variable Options
  const categoricalVariables = useMemo(
    () => BIVARIATE_VARIABLES.filter(v => v.type === 'categorical'),
    []
  );
  const continuousVariables = useMemo(
    () => BIVARIATE_VARIABLES.filter(v => v.type === 'continuous'),
    []
  );

  // Computed Results
  const crosstabResult: CrosstabResult | null = useMemo(() => {
    if (activeTab !== 'chisquare') return null;
    return computeCrosstabAnalysis(respondents, csXKey, csYKey);
  }, [respondents, csXKey, csYKey, activeTab]);

  const independentTResult: IndependentTTestResult | null = useMemo(() => {
    if (activeTab !== 'independent_t') return null;
    return computeIndependentTTestAnalysis(respondents, ttGroupKey, ttTestKey);
  }, [respondents, ttGroupKey, ttTestKey, activeTab]);

  const correlationResult: CorrelationResult | null = useMemo(() => {
    if (activeTab !== 'correlation') return null;
    return computeCorrelationAnalysis(respondents, corrXKey, corrYKey);
  }, [respondents, corrXKey, corrYKey, activeTab]);

  const pairedResult: PairedSamplesResult | null = useMemo(() => {
    if (activeTab !== 'paired_samples') return null;
    return computePairedSamplesAnalysis(respondents, pair1Key, pair2Key);
  }, [respondents, pair1Key, pair2Key, activeTab]);

  // Current active syntax for the modal
  const activeSyntax = useMemo(() => {
    if (activeTab === 'chisquare') return crosstabResult?.spssSyntax || '';
    if (activeTab === 'independent_t') return independentTResult?.spssSyntax || '';
    if (activeTab === 'correlation') return correlationResult?.spssSyntax || '';
    if (activeTab === 'paired_samples') return pairedResult?.spssSyntax || '';
    return '';
  }, [activeTab, crosstabResult, independentTResult, correlationResult, pairedResult]);

  const activeTitle = useMemo(() => {
    if (activeTab === 'chisquare') return 'Uji Chi-Square & Tabulasi Silang (Crosstabs)';
    if (activeTab === 'independent_t') return 'Uji Independent Samples T-Test & Mann-Whitney U';
    if (activeTab === 'correlation') return 'Uji Korelasi Pearson & Spearman Rank';
    if (activeTab === 'paired_samples') return 'Uji Paired Samples T-Test & Wilcoxon Signed-Rank';
    return 'Analisis Statistik Bivariat SPSS';
  }, [activeTab]);

  if (respondents.length < 2) {
    return (
      <div className="glass-panel p-8 rounded-3xl text-center max-w-xl mx-auto my-6 border border-white/50 space-y-3">
        <Calculator className="w-10 h-10 text-cyan-600 mx-auto animate-bounce" />
        <h3 className="text-base font-extrabold text-slate-900">Membutuhkan Minimal 2 Data Responden</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Silakan tambahkan data pemeriksaan pasien melalui formulir input atau muat data simulasi untuk membuka fitur <strong>Analisis Kuantitatif Bivariat SPSS</strong>.
        </p>
      </div>
    );
  }

  // Export Actions
  const handleExportPdf = () => {
    const reportTitle = `Laporan Analisis Kuantitatif Bivariat SPSS: ${activeTitle}`;
    if (activeTab === 'chisquare' && crosstabResult) {
      exportBivariatePdfReport('chisquare', crosstabResult, reportTitle);
    } else if (activeTab === 'independent_t' && independentTResult) {
      exportBivariatePdfReport('independent_t', independentTResult, reportTitle);
    } else if (activeTab === 'correlation' && correlationResult) {
      exportBivariatePdfReport('correlation', correlationResult, reportTitle);
    } else if (activeTab === 'paired_samples' && pairedResult) {
      exportBivariatePdfReport('paired_samples', pairedResult, reportTitle);
    } else {
      exportToPdf(respondents, reportTitle);
    }
  };

  const handleExportCsv = () => {
    if (activeTab === 'chisquare' && crosstabResult) {
      exportCrosstabToCsv(crosstabResult);
    } else if (activeTab === 'independent_t' && independentTResult) {
      exportIndependentTToCsv(independentTResult);
    } else if (activeTab === 'correlation' && correlationResult) {
      exportCorrelationToCsv(correlationResult);
    } else if (activeTab === 'paired_samples' && pairedResult) {
      exportPairedSamplesToCsv(pairedResult);
    }
  };

  const handleExportExcel = () => {
    const reportTitle = `Rekap Bivariat SPSS - ${activeTitle}`;
    exportToExcel(respondents, reportTitle);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-2 animate-fadeIn" id="bivariate-analysis-module">
      {/* 1. MASTER HEADER & SUITE SELECTOR BANNER */}
      <div className="glass-panel p-6 rounded-3xl border border-indigo-100 bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-400/30">
                <Calculator className="w-5 h-5 text-cyan-400" />
              </span>
              <div>
                <h2 className="text-sm md:text-base font-black uppercase tracking-wider text-cyan-200 flex items-center gap-2">
                  <span>Analisis Kuantitatif Bivariat SPSS</span>
                  <span className="text-[10px] bg-indigo-500/30 text-indigo-200 border border-indigo-400/40 px-2 py-0.5 rounded-full font-mono">
                    SPSS Engine Standard
                  </span>
                </h2>
                <p className="text-xs text-slate-300 font-medium">
                  Uji Chi-Square (χ²), T-Independent / Mann-Whitney, Korelasi Pearson / Spearman, &amp; Uji Berpasangan / Wilcoxon
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setMasterExportModalOpen(true)}
              className="px-3.5 py-2 bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-amber-500/20 cursor-pointer transition flex items-center gap-1.5 group"
              title="Buka Pusat Ekspor Master Data untuk IBM SPSS Statistics"
              id="btn-open-spss-master-export-bivariate"
            >
              <Database className="w-3.5 h-3.5 text-slate-950 group-hover:scale-110 transition" />
              <span>Ekspor Master SPSS</span>
            </button>
            <button
              onClick={() => setSyntaxModalOpen(true)}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition flex items-center gap-1.5 font-mono"
              title="Lihat Sintaks IBM SPSS"
            >
              <Terminal className="w-3.5 h-3.5 text-cyan-300" /> Syntax SPSS
            </button>
            <button
              onClick={handleExportCsv}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-400/30 font-bold text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition flex items-center gap-1.5"
              title="Unduh Tabel Uji Format CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              onClick={handleExportPdf}
              className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition flex items-center gap-1.5"
              title="Unduh Laporan Uji Bivariat Format PDF"
            >
              <FileDown className="w-3.5 h-3.5" /> PDF
            </button>
            <button
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition flex items-center gap-1.5"
              title="Unduh Rekap Excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
          </div>
        </div>

        {/* 4 PRIMARY SPSS METHOD TABS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {/* TAB 1: CHI-SQUARE */}
          <button
            onClick={() => setActiveTab('chisquare')}
            className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
              activeTab === 'chisquare'
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-lg ring-2 ring-cyan-400/50'
                : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className={`text-[10px] font-black uppercase tracking-wider font-mono ${activeTab === 'chisquare' ? 'text-slate-900' : 'text-cyan-400'}`}>
                1. Uji Silang
              </span>
              <Binary className="w-4 h-4 opacity-80" />
            </div>
            <div className="font-bold text-xs leading-tight">
              Chi-Square (χ²) &amp; Fisher
            </div>
            <div className={`text-[9px] mt-1 ${activeTab === 'chisquare' ? 'text-slate-800' : 'text-slate-400'}`}>
              Kategorik vs Kategorik (Odds Ratio)
            </div>
          </button>

          {/* TAB 2: T-INDEPENDENT & MANN-WHITNEY */}
          <button
            onClick={() => setActiveTab('independent_t')}
            className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
              activeTab === 'independent_t'
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-lg ring-2 ring-cyan-400/50'
                : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className={`text-[10px] font-black uppercase tracking-wider font-mono ${activeTab === 'independent_t' ? 'text-slate-900' : 'text-cyan-400'}`}>
                2. Uji 2 Kelompok
              </span>
              <GitCompare className="w-4 h-4 opacity-80" />
            </div>
            <div className="font-bold text-xs leading-tight">
              T-Indep. / Mann-Whitney
            </div>
            <div className={`text-[9px] mt-1 ${activeTab === 'independent_t' ? 'text-slate-800' : 'text-slate-400'}`}>
              Levene Homogeneity &amp; Non-Parametrik
            </div>
          </button>

          {/* TAB 3: CORRELATION (PEARSON & SPEARMAN) */}
          <button
            onClick={() => setActiveTab('correlation')}
            className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
              activeTab === 'correlation'
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-lg ring-2 ring-cyan-400/50'
                : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className={`text-[10px] font-black uppercase tracking-wider font-mono ${activeTab === 'correlation' ? 'text-slate-900' : 'text-cyan-400'}`}>
                3. Uji Korelasi
              </span>
              <BarChart2 className="w-4 h-4 opacity-80" />
            </div>
            <div className="font-bold text-xs leading-tight">
              Pearson / Spearman
            </div>
            <div className={`text-[9px] mt-1 ${activeTab === 'correlation' ? 'text-slate-800' : 'text-slate-400'}`}>
              Matriks Korelasi (**) &amp; Regresi Linier
            </div>
          </button>

          {/* TAB 4: PAIRED SAMPLES & WILCOXON */}
          <button
            onClick={() => setActiveTab('paired_samples')}
            className={`p-3 rounded-2xl border text-left transition cursor-pointer flex flex-col justify-between ${
              activeTab === 'paired_samples'
                ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-lg ring-2 ring-cyan-400/50'
                : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/10'
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className={`text-[10px] font-black uppercase tracking-wider font-mono ${activeTab === 'paired_samples' ? 'text-slate-900' : 'text-cyan-400'}`}>
                4. Uji Berpasangan
              </span>
              <GitCommit className="w-4 h-4 opacity-80" />
            </div>
            <div className="font-bold text-xs leading-tight">
              Paired T-Test / Wilcoxon
            </div>
            <div className={`text-[9px] mt-1 ${activeTab === 'paired_samples' ? 'text-slate-800' : 'text-slate-400'}`}>
              Selisih Rata-rata &amp; Signed-Rank Z
            </div>
          </button>
        </div>
      </div>

      {/* 2. DYNAMIC VARIABLE SELECTION CONTROLS PER TEST */}
      <div className="glass-panel p-5 rounded-3xl border border-white/45 space-y-4">
        <div className="flex items-center justify-between border-b border-indigo-950/5 pb-2.5">
          <h3 className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-2 font-mono">
            <ArrowRightLeft className="w-4 h-4 text-cyan-600" />
            Konfigurasi Variabel Uji SPSS ({activeTitle})
          </h3>
          <span className="text-[10px] font-bold text-slate-500 font-mono">
            N = <strong>{respondents.length} Sampel Valid</strong>
          </span>
        </div>

        {/* TAB 1 CONTROLS: CHI-SQUARE (CAT X vs CAT Y) */}
        {activeTab === 'chisquare' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-5 space-y-1">
                <label className="block text-[10px] font-black text-indigo-950 uppercase tracking-widest">
                  Baris / Row Variable (X)
                </label>
                <select
                  value={csXKey}
                  onChange={e => setCsXKey(e.target.value as BivariateVariableKey)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-2xl text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
                >
                  {categoricalVariables.map(v => (
                    <option key={v.key} value={v.key}>{v.label} (Kategorik)</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 flex justify-center pt-2 md:pt-4">
                <button
                  onClick={() => { const temp = csXKey; setCsXKey(csYKey); setCsYKey(temp); }}
                  className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl border border-indigo-200 transition cursor-pointer text-xs font-bold flex items-center gap-1"
                  title="Tukar Baris dan Kolom"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" /> Tukar
                </button>
              </div>

              <div className="md:col-span-5 space-y-1">
                <label className="block text-[10px] font-black text-indigo-950 uppercase tracking-widest">
                  Kolom / Column Variable (Y)
                </label>
                <select
                  value={csYKey}
                  onChange={e => setCsYKey(e.target.value as BivariateVariableKey)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-2xl text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
                >
                  {categoricalVariables.map(v => (
                    <option key={v.key} value={v.key}>{v.label} (Kategorik)</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Presets for Chi-Square */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
              <span className="font-bold text-slate-500">Preset Riset:</span>
              <button
                onClick={() => { setCsXKey('jenisKelamin'); setCsYKey('statusKaries'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Jenis Kelamin vs Status Karies (2x2)
              </button>
              <button
                onClick={() => { setCsXKey('ohisCategory'); setCsYKey('statusKaries'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                OHI-S Kategori vs Status Karies (3x2)
              </button>
              <button
                onClick={() => { setCsXKey('gingivitis'); setCsYKey('statusKaries'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Gingivitis vs Status Karies (2x2)
              </button>
              <button
                onClick={() => { setCsXKey('pendidikan'); setCsYKey('ohisCategory'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Pendidikan vs Kategori OHI-S
              </button>
            </div>
          </div>
        )}

        {/* TAB 2 CONTROLS: INDEPENDENT T-TEST (CAT GROUP vs CONT TEST) */}
        {activeTab === 'independent_t' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="space-y-1">
                <label className="block text-[10px] font-black text-indigo-950 uppercase tracking-widest">
                  Grouping Variable (Variabel Bebas 2 Kelompok)
                </label>
                <select
                  value={ttGroupKey}
                  onChange={e => setTtGroupKey(e.target.value as BivariateVariableKey)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-2xl text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
                >
                  {categoricalVariables.map(v => (
                    <option key={v.key} value={v.key}>{v.label} (Kategorik)</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black text-indigo-950 uppercase tracking-widest">
                  Test Variable (Variabel Terikat Numerik/Kontinu)
                </label>
                <select
                  value={ttTestKey}
                  onChange={e => setTtTestKey(e.target.value as BivariateVariableKey)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-2xl text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
                >
                  {continuousVariables.map(v => (
                    <option key={v.key} value={v.key}>{v.label} (Kontinu)</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Presets for T-Test */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
              <span className="font-bold text-slate-500">Preset Riset:</span>
              <button
                onClick={() => { setTtGroupKey('jenisKelamin'); setTtTestKey('ohisScore'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Jenis Kelamin vs Skor OHI-S
              </button>
              <button
                onClick={() => { setTtGroupKey('jenisKelamin'); setTtTestKey('dmft'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Jenis Kelamin vs Indeks DMF-T
              </button>
              <button
                onClick={() => { setTtGroupKey('statusKaries'); setTtTestKey('ohisScore'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Status Karies vs Skor OHI-S
              </button>
              <button
                onClick={() => { setTtGroupKey('gingivitis'); setTtTestKey('debrisIndex'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Gingivitis vs Indeks Debris (DI-S)
              </button>
            </div>
          </div>
        )}

        {/* TAB 3 CONTROLS: CORRELATION (CONT X vs CONT Y) */}
        {activeTab === 'correlation' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-5 space-y-1">
                <label className="block text-[10px] font-black text-indigo-950 uppercase tracking-widest">
                  Variabel 1 (X / Numerik)
                </label>
                <select
                  value={corrXKey}
                  onChange={e => setCorrXKey(e.target.value as BivariateVariableKey)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-2xl text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
                >
                  {continuousVariables.map(v => (
                    <option key={v.key} value={v.key}>{v.label} (Kontinu)</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 flex justify-center pt-2 md:pt-4">
                <button
                  onClick={() => { const temp = corrXKey; setCorrXKey(corrYKey); setCorrYKey(temp); }}
                  className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl border border-indigo-200 transition cursor-pointer text-xs font-bold flex items-center gap-1"
                  title="Tukar Posisi X dan Y"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" /> Tukar
                </button>
              </div>

              <div className="md:col-span-5 space-y-1">
                <label className="block text-[10px] font-black text-indigo-950 uppercase tracking-widest">
                  Variabel 2 (Y / Numerik)
                </label>
                <select
                  value={corrYKey}
                  onChange={e => setCorrYKey(e.target.value as BivariateVariableKey)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-2xl text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
                >
                  {continuousVariables.map(v => (
                    <option key={v.key} value={v.key}>{v.label} (Kontinu)</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Presets for Correlation */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
              <span className="font-bold text-slate-500">Preset Riset:</span>
              <button
                onClick={() => { setCorrXKey('ohisScore'); setCorrYKey('dmft'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Skor OHI-S vs Indeks DMF-T
              </button>
              <button
                onClick={() => { setCorrXKey('debrisIndex'); setCorrYKey('calculusIndex'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Indeks Debris vs Indeks Kalkulus
              </button>
              <button
                onClick={() => { setCorrXKey('umur'); setCorrYKey('dmft'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Umur Responden vs Indeks DMF-T
              </button>
              <button
                onClick={() => { setCorrXKey('umur'); setCorrYKey('ohisScore'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Umur Responden vs Skor OHI-S
              </button>
            </div>
          </div>
        )}

        {/* TAB 4 CONTROLS: PAIRED SAMPLES (PAIR 1 vs PAIR 2) */}
        {activeTab === 'paired_samples' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-5 space-y-1">
                <label className="block text-[10px] font-black text-indigo-950 uppercase tracking-widest">
                  Variabel Pasangan 1 (Pre / Ukuran 1)
                </label>
                <select
                  value={pair1Key}
                  onChange={e => setPair1Key(e.target.value as BivariateVariableKey)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-2xl text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
                >
                  {continuousVariables.map(v => (
                    <option key={v.key} value={v.key}>{v.label} (Kontinu)</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2 flex justify-center pt-2 md:pt-4">
                <button
                  onClick={() => { const temp = pair1Key; setPair1Key(pair2Key); setPair2Key(temp); }}
                  className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl border border-indigo-200 transition cursor-pointer text-xs font-bold flex items-center gap-1"
                  title="Tukar Variabel Pasangan"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5" /> Tukar
                </button>
              </div>

              <div className="md:col-span-5 space-y-1">
                <label className="block text-[10px] font-black text-indigo-950 uppercase tracking-widest">
                  Variabel Pasangan 2 (Post / Ukuran 2)
                </label>
                <select
                  value={pair2Key}
                  onChange={e => setPair2Key(e.target.value as BivariateVariableKey)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-2xl text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
                >
                  {continuousVariables.map(v => (
                    <option key={v.key} value={v.key}>{v.label} (Kontinu)</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Presets for Paired Test */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px]">
              <span className="font-bold text-slate-500">Preset Riset Berpasangan:</span>
              <button
                onClick={() => { setPair1Key('debrisIndex'); setPair2Key('calculusIndex'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Indeks Debris (DI-S) vs Kalkulus (CI-S)
              </button>
              <button
                onClick={() => { setPair1Key('dmft'); setPair2Key('deft'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Karies Gigi Permanen (DMF-T) vs Sulung (def-t)
              </button>
              <button
                onClick={() => { setPair1Key('ohisScore'); setPair2Key('debrisIndex'); }}
                className="px-2.5 py-1 bg-slate-100 hover:bg-cyan-100 text-slate-700 hover:text-cyan-900 rounded-lg font-semibold transition cursor-pointer"
              >
                Skor OHI-S Total vs Komponen Debris
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. ACTIVE SUITE OUTPUT TABLES (SPSS FORMATTED) */}
      <div className="space-y-6">
        {activeTab === 'chisquare' && crosstabResult && (
          <ChiSquareSection result={crosstabResult} />
        )}

        {activeTab === 'independent_t' && independentTResult && (
          <IndependentTTestSection result={independentTResult} />
        )}

        {activeTab === 'correlation' && correlationResult && (
          <CorrelationSection result={correlationResult} />
        )}

        {activeTab === 'paired_samples' && pairedResult && (
          <PairedSamplesSection result={pairedResult} />
        )}
      </div>

      {/* 4. SPSS SYNTAX VIEWER MODAL */}
      <SpssSyntaxModal
        isOpen={syntaxModalOpen}
        onClose={() => setSyntaxModalOpen(false)}
        syntax={activeSyntax}
        testTitle={activeTitle}
      />

      {/* 5. SPSS MASTER DATA EXPORT CENTER */}
      <SpssMasterExportModal
        isOpen={masterExportModalOpen}
        onClose={() => setMasterExportModalOpen(false)}
        respondents={respondents}
        sourceModuleName="Analisis Kuantitatif Bivariat"
      />
    </div>
  );
}
