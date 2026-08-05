import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  FileDown,
  Table,
  BarChart3,
  PieChart as PieIcon,
  HelpCircle,
  Copy,
  Check,
  CheckSquare,
  Square,
  Sparkles,
  SlidersHorizontal,
  FileCode,
  Info,
  Layers,
  Search,
  Activity,
  ArrowUpDown,
  Download,
  Database
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Line,
  ComposedChart
} from 'recharts';
import { RespondentData } from '../types';
import {
  CONTINUOUS_DESCRIPTIVE_VARIABLES,
  CATEGORICAL_DESCRIPTIVE_VARIABLES,
  computeAllDescriptiveStatistics,
  computeFrequencyTable,
  computeNormalityTests,
  generateSpssDescriptiveSyntax,
  exportDescriptivesToCsv,
  exportFrequenciesToCsv,
  exportNormalityToCsv,
  exportDescriptivePdfReport,
  exportDescriptiveExcelWorkbook,
  DescriptiveStatsRow,
  FrequencyTableResult,
  NormalityTestResult
} from '../lib/spssDescriptiveEngine';
import {
  exportMasterDataToSpssExcel,
  exportMasterDataToSpssCsv
} from '../lib/spssMasterExport';
import { SpssMasterExportModal } from './SpssMasterExportModal';

interface DescriptiveAnalysisModuleProps {
  respondents: RespondentData[];
}

export default function DescriptiveAnalysisModule({ respondents }: DescriptiveAnalysisModuleProps) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'descriptives' | 'frequencies' | 'normality'>('descriptives');

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedContinuousKeys, setSelectedContinuousKeys] = useState<string[]>(
    CONTINUOUS_DESCRIPTIVE_VARIABLES.map(v => v.key)
  );
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string>('ohisCategory');
  const [selectedNormalityKey, setSelectedNormalityKey] = useState<string>('ohisScore');
  const [chartType, setChartType] = useState<'bar' | 'pie'>('bar');
  const [expandedVarKey, setExpandedVarKey] = useState<string | null>(null);

  // Modal State for SPSS Syntax and Master Export
  const [isSyntaxModalOpen, setIsSyntaxModalOpen] = useState(false);
  const [isMasterExportModalOpen, setIsMasterExportModalOpen] = useState(false);
  const [syntaxCopied, setSyntaxCopied] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  // Compute Descriptives Matrix
  const descriptivesData: DescriptiveStatsRow[] = useMemo(() => {
    return computeAllDescriptiveStatistics(respondents, selectedContinuousKeys);
  }, [respondents, selectedContinuousKeys]);

  // Filtered by Search Term
  const filteredDescriptives = useMemo(() => {
    if (!searchTerm.trim()) return descriptivesData;
    const term = searchTerm.toLowerCase();
    return descriptivesData.filter(d => d.label.toLowerCase().includes(term) || d.key.toLowerCase().includes(term));
  }, [descriptivesData, searchTerm]);

  // Compute Active Frequency Table
  const activeFreqDef = useMemo(() => {
    return CATEGORICAL_DESCRIPTIVE_VARIABLES.find(v => v.key === selectedCategoryKey) || CATEGORICAL_DESCRIPTIVE_VARIABLES[0];
  }, [selectedCategoryKey]);

  const activeFreqTable: FrequencyTableResult = useMemo(() => {
    return computeFrequencyTable(respondents, activeFreqDef);
  }, [respondents, activeFreqDef]);

  // Compute All Frequency Tables for PDF/Excel Export
  const allFreqTables: FrequencyTableResult[] = useMemo(() => {
    return CATEGORICAL_DESCRIPTIVE_VARIABLES.map(v => computeFrequencyTable(respondents, v));
  }, [respondents]);

  // Compute Normality Tests
  const allNormalityResults: NormalityTestResult[] = useMemo(() => {
    return CONTINUOUS_DESCRIPTIVE_VARIABLES.map(v => computeNormalityTests(respondents, v));
  }, [respondents]);

  const activeNormalityResult: NormalityTestResult = useMemo(() => {
    const vDef = CONTINUOUS_DESCRIPTIVE_VARIABLES.find(v => v.key === selectedNormalityKey) || CONTINUOUS_DESCRIPTIVE_VARIABLES[0];
    return computeNormalityTests(respondents, vDef);
  }, [respondents, selectedNormalityKey]);

  // Generate SPSS Syntax string
  const spssSyntax = useMemo(() => {
    return generateSpssDescriptiveSyntax(
      selectedContinuousKeys,
      CATEGORICAL_DESCRIPTIVE_VARIABLES.map(v => v.key)
    );
  }, [selectedContinuousKeys]);

  const handleCopySyntax = () => {
    navigator.clipboard.writeText(spssSyntax);
    setSyntaxCopied(true);
    setTimeout(() => setSyntaxCopied(false), 2000);
  };

  // Preset Variable Selection Handlers
  const handleSelectAllContinuous = () => {
    setSelectedContinuousKeys(CONTINUOUS_DESCRIPTIVE_VARIABLES.map(v => v.key));
  };

  const handleSelectPreset = (category: 'ohis' | 'dmft' | 'deft' | 'demographic') => {
    const keys = CONTINUOUS_DESCRIPTIVE_VARIABLES.filter(v => v.category === category).map(v => v.key);
    setSelectedContinuousKeys(keys);
  };

  const handleToggleContinuousKey = (key: string) => {
    setSelectedContinuousKeys(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  // Prepare Histogram Data with Normal Curve for Normality Tab
  const histogramData = useMemo(() => {
    const vDef = CONTINUOUS_DESCRIPTIVE_VARIABLES.find(v => v.key === selectedNormalityKey);
    if (!vDef || respondents.length === 0) return [];

    const rawValues: number[] = [];
    respondents.forEach(r => {
      const val = vDef.getter(r);
      if (val !== null && typeof val === 'number' && !isNaN(val)) rawValues.push(val);
    });

    if (rawValues.length === 0) return [];

    const min = Math.min(...rawValues);
    const max = Math.max(...rawValues);
    const mean = activeNormalityResult.mean;
    const sd = activeNormalityResult.stdDev > 0 ? activeNormalityResult.stdDev : 1;
    const n = rawValues.length;

    const binCount = Math.min(10, Math.max(5, Math.ceil(Math.sqrt(n))));
    const binWidth = max === min ? 1 : (max - min) / binCount;

    const bins: { label: string; min: number; max: number; count: number; normalCurve: number }[] = [];

    for (let i = 0; i < binCount; i++) {
      const bMin = min + i * binWidth;
      const bMax = i === binCount - 1 ? max + 0.0001 : bMin + binWidth;
      const mid = (bMin + bMax) / 2;

      // Count occurrences in bin
      const count = rawValues.filter(v => v >= bMin && v < bMax).length;

      // Calculate theoretical normal height at bin midpoint
      const z = (mid - mean) / sd;
      const normalDensity = (1 / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * z * z);
      const expectedFrequency = normalDensity * binWidth * n;

      bins.push({
        label: `${bMin.toFixed(1)}-${(bMin + binWidth).toFixed(1)}`,
        min: bMin,
        max: bMax,
        count,
        normalCurve: Math.round(expectedFrequency * 10) / 10
      });
    }

    return bins;
  }, [respondents, selectedNormalityKey, activeNormalityResult]);

  const CHART_COLORS = ['#0284c7', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#0d9488', '#f97316', '#64748b'];

  if (respondents.length === 0) {
    return (
      <div className="glass-panel p-8 rounded-3xl border border-white/40 text-center max-w-2xl mx-auto my-10 animate-fadeIn" id="descriptive-empty-state">
        <Table className="w-12 h-12 text-slate-400 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Belum Ada Data untuk Analisis Deskriptif</h3>
        <p className="text-xs text-slate-500 mt-1">Silakan masukkan data responden melalui menu input pemeriksaan atau muat data sampel.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-fadeIn" id="spss-descriptive-module-root">
      
      {/* 1. HEADER BANNER & ACTION TOOLBAR */}
      <div className="glass-panel p-6 rounded-3xl border border-indigo-100 bg-gradient-to-r from-slate-900 via-indigo-950 to-cyan-950 text-white shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-indigo-500/20 text-indigo-300 rounded-lg border border-indigo-400/30">
                <FileSpreadsheet className="w-5 h-5" />
              </span>
              <h2 className="text-base sm:text-lg font-black uppercase tracking-wider text-cyan-200">
                Modul Analisis Statistik Deskriptif (Standar IBM SPSS)
              </h2>
            </div>
            <p className="text-xs text-slate-300 font-medium leading-relaxed max-w-2xl">
              Perhitungan presisi identik aplikasi <strong>IBM SPSS Statistics</strong>: N, Mean ± SE, Std. Deviasi, Varians, Skewness, Kurtosis, 95% Confidence Interval, Distribusi Frekuensi Kategori, serta Uji Normalitas Kolmogorov-Smirnov & Shapiro-Wilk.
            </p>
          </div>

          {/* Quick Action Export Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Dedicated SPSS Master Data Export Button */}
            <button
              onClick={() => setIsMasterExportModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 rounded-xl text-xs font-black transition shadow-lg shadow-amber-500/20 cursor-pointer group"
              title="Buka Pusat Ekspor Master Data untuk IBM SPSS Statistics"
              id="btn-open-spss-master-export-descriptive"
            >
              <Database className="w-4 h-4 text-slate-950 group-hover:scale-110 transition" />
              <span>Ekspor Master SPSS</span>
            </button>

            {/* SPSS Syntax Viewer Button */}
            <button
              onClick={() => setIsSyntaxModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-indigo-500/30 hover:bg-indigo-500/50 border border-indigo-400/40 text-indigo-200 hover:text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              title="Lihat & Salin Kode SPSS Syntax (.sps)"
              id="btn-spss-syntax"
            >
              <FileCode className="w-4 h-4 text-indigo-300" />
              <span className="hidden sm:inline">Syntax SPSS</span>
            </button>

            {/* Export PDF Button */}
            <button
              onClick={() => exportDescriptivePdfReport(descriptivesData, allFreqTables, allNormalityResults, respondents.length)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-rose-200 hover:text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              title="Unduh Laporan Deskriptif PDF Lengkap"
              id="btn-export-descriptive-pdf"
            >
              <FileDown className="w-4 h-4 text-rose-400" />
              <span>Ekspor PDF</span>
            </button>

            {/* Export Excel Button */}
            <button
              onClick={() => exportDescriptiveExcelWorkbook(descriptivesData, allFreqTables, allNormalityResults)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-emerald-200 hover:text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              title="Unduh Lembar Kerja Excel (.xlsx)"
              id="btn-export-descriptive-excel"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Ekspor Excel</span>
            </button>

            {/* Export CSV Dropdown */}
            <div className="relative">
              <button
                onClick={() => setExportMenuOpen(!exportMenuOpen)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl text-xs font-black transition shadow-md cursor-pointer"
                title="Pilihan Ekspor CSV"
                id="btn-export-descriptive-csv-dropdown"
              >
                <Download className="w-4 h-4" />
                <span>Unduh CSV</span>
              </button>

              {exportMenuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setExportMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 w-64 bg-slate-900 rounded-2xl shadow-2xl border border-slate-700 py-2 z-40 animate-fadeIn text-slate-200">
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 border-b border-slate-800">
                      Master Data IBM SPSS
                    </div>
                    <button
                      onClick={() => {
                        exportMasterDataToSpssExcel(respondents);
                        setExportMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-bold hover:bg-slate-800 flex items-center gap-2 text-emerald-300"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Excel Master SPSS (.xlsx)</span>
                    </button>
                    <button
                      onClick={() => {
                        exportMasterDataToSpssCsv(respondents);
                        setExportMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-bold hover:bg-slate-800 flex items-center gap-2 text-cyan-300"
                    >
                      <Database className="w-3.5 h-3.5" />
                      <span>CSV Master Data SPSS (.csv)</span>
                    </button>
                    <div className="my-1 border-t border-slate-800" />
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Tabel Output Statistik
                    </div>
                    <button
                      onClick={() => {
                        exportDescriptivesToCsv(descriptivesData);
                        setExportMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-bold hover:bg-slate-800 flex items-center gap-2"
                    >
                      <Table className="w-3.5 h-3.5 text-indigo-400" />
                      <span>CSV Statistik Deskriptif</span>
                    </button>
                    <button
                      onClick={() => {
                        exportFrequenciesToCsv(allFreqTables);
                        setExportMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-bold hover:bg-slate-800 flex items-center gap-2"
                    >
                      <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>CSV Tabel Frekuensi</span>
                    </button>
                    <button
                      onClick={() => {
                        exportNormalityToCsv(allNormalityResults);
                        setExportMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-bold hover:bg-slate-800 flex items-center gap-2"
                    >
                      <Activity className="w-3.5 h-3.5 text-cyan-400" />
                      <span>CSV Uji Normalitas</span>
                    </button>
                  </div>
                </>
              )}
            </div>

          </div>
        </div>

        {/* Quick Highlights Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest block">Total Responden Valid (N)</span>
            <span className="text-sm font-black text-cyan-300 mt-0.5 block">{respondents.length} Sampel</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest block">Variabel Kontinu Uji</span>
            <span className="text-sm font-black text-emerald-300 mt-0.5 block">{CONTINUOUS_DESCRIPTIVE_VARIABLES.length} Parameter</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest block">Variabel Kategorik</span>
            <span className="text-sm font-black text-amber-300 mt-0.5 block">{CATEGORICAL_DESCRIPTIVE_VARIABLES.length} Kategori</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest block">Uji Normalitas SPSS</span>
            <span className="text-sm font-black text-indigo-300 mt-0.5 block">KS & Shapiro-Wilk</span>
          </div>
        </div>
      </div>

      {/* 2. SUB-NAVIGATION TABS */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs" id="descriptive-subtabs">
        <button
          onClick={() => setActiveTab('descriptives')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
            activeTab === 'descriptives'
              ? 'bg-white dark:bg-slate-900 text-indigo-900 dark:text-cyan-300 shadow-sm border border-slate-200 dark:border-slate-800'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
          id="tab-spss-descriptives"
        >
          <Table className="w-4 h-4 text-indigo-600" />
          <span>Statistik Deskriptif (Descriptives)</span>
        </button>

        <button
          onClick={() => setActiveTab('frequencies')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
            activeTab === 'frequencies'
              ? 'bg-white dark:bg-slate-900 text-indigo-900 dark:text-cyan-300 shadow-sm border border-slate-200 dark:border-slate-800'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
          id="tab-spss-frequencies"
        >
          <BarChart3 className="w-4 h-4 text-emerald-600" />
          <span>Tabel Frekuensi Kategori (Frequencies)</span>
        </button>

        <button
          onClick={() => setActiveTab('normality')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
            activeTab === 'normality'
              ? 'bg-white dark:bg-slate-900 text-indigo-900 dark:text-cyan-300 shadow-sm border border-slate-200 dark:border-slate-800'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
          id="tab-spss-normality"
        >
          <Activity className="w-4 h-4 text-cyan-600" />
          <span>Uji Normalitas & Explore (Kolmogorov-Smirnov & Shapiro-Wilk)</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: DESCRIPTIVE STATISTICS TABLE (DESCRIPTIVES) */}
      {/* ========================================================================= */}
      {activeTab === 'descriptives' && (
        <div className="space-y-4 animate-fadeIn" id="view-spss-descriptives">
          
          {/* Controls Bar: Search & Preset Variable Selection */}
          <div className="glass-panel p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari variabel deskriptif..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl text-slate-800 font-bold focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="text-[11px] text-slate-500 font-bold hidden sm:block">
                Menampilkan <strong>{filteredDescriptives.length}</strong> variabel
              </div>
            </div>

            {/* Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider mr-1">Preset:</span>
              <button
                onClick={handleSelectAllContinuous}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg transition"
              >
                Semua Variabel
              </button>
              <button
                onClick={() => handleSelectPreset('ohis')}
                className="px-2.5 py-1 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 text-[10px] font-bold rounded-lg transition"
              >
                OHI-S & Debris
              </button>
              <button
                onClick={() => handleSelectPreset('dmft')}
                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold rounded-lg transition"
              >
                DMF-T Gigi Tetap
              </button>
              <button
                onClick={() => handleSelectPreset('deft')}
                className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-lg transition"
              >
                def-t Gigi Sulung
              </button>
            </div>
          </div>

          {/* Authentic SPSS Descriptives Table */}
          <div className="bg-white rounded-2xl border border-slate-300 shadow-sm overflow-hidden font-mono" id="spss-output-descriptives-table">
            <div className="p-3.5 bg-slate-100 border-b border-slate-300 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Table className="w-4 h-4 text-indigo-600" />
                  Descriptive Statistics (SPSS Standard Output)
                </h3>
                <p className="text-[10px] text-slate-500 font-sans mt-0.5">
                  Tabel rangkuman nilai pemusatan (Mean, Median), dispersi (SD, Varians, Range), dan bentuk kurva (Kemiringan/Skewness & Keruncingan/Kurtosis).
                </p>
              </div>
              <button
                onClick={() => exportDescriptivesToCsv(descriptivesData)}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-[10px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer font-sans"
              >
                <Download className="w-3 h-3 text-indigo-600" />
                <span>Salin CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-200/80 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                    <th className="py-2.5 px-3">Variabel</th>
                    <th className="py-2.5 px-2 text-center border-l border-slate-300">N Valid</th>
                    <th className="py-2.5 px-2 text-right border-l border-slate-300">Minimum</th>
                    <th className="py-2.5 px-2 text-right border-l border-slate-300">Maximum</th>
                    <th className="py-2.5 px-3 text-right border-l border-slate-300 bg-indigo-50/40 text-indigo-950 font-bold">
                      Mean (Rata-rata)
                    </th>
                    <th className="py-2.5 px-2 text-right border-l border-slate-300">Std. Error</th>
                    <th className="py-2.5 px-2 text-right border-l border-slate-300">Std. Deviation</th>
                    <th className="py-2.5 px-2 text-right border-l border-slate-300">Variance</th>
                    <th className="py-2.5 px-2 text-right border-l border-slate-300">Skewness</th>
                    <th className="py-2.5 px-2 text-right border-l border-slate-300">Kurtosis</th>
                    <th className="py-2.5 px-2 text-center border-l border-slate-300 font-sans">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {filteredDescriptives.map((d, index) => {
                    const isExpanded = expandedVarKey === d.key;
                    return (
                      <React.Fragment key={d.key}>
                        <tr className={`hover:bg-indigo-50/30 transition-colors ${index % 2 === 1 ? 'bg-slate-50/50' : 'bg-white'}`}>
                          <td className="py-2 px-3 font-bold text-slate-900 font-sans text-xs">
                            {d.label}
                          </td>
                          <td className="py-2 px-2 text-center border-l border-slate-200">{d.n}</td>
                          <td className="py-2 px-2 text-right border-l border-slate-200">{d.min.toFixed(2)}</td>
                          <td className="py-2 px-2 text-right border-l border-slate-200">{d.max.toFixed(2)}</td>
                          <td className="py-2 px-3 text-right border-l border-slate-200 font-black text-indigo-900 bg-indigo-50/30">
                            {d.mean.toFixed(3)}
                          </td>
                          <td className="py-2 px-2 text-right border-l border-slate-200 text-slate-600">{d.stdErrorMean.toFixed(3)}</td>
                          <td className="py-2 px-2 text-right border-l border-slate-200 font-semibold">{d.stdDev.toFixed(3)}</td>
                          <td className="py-2 px-2 text-right border-l border-slate-200 text-slate-600">{d.variance.toFixed(3)}</td>
                          <td className="py-2 px-2 text-right border-l border-slate-200">
                            <span className={Math.abs(d.zSkewness) > 1.96 ? 'text-amber-700 font-bold' : 'text-slate-700'}>
                              {d.skewness.toFixed(3)}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right border-l border-slate-200">
                            <span className={Math.abs(d.zKurtosis) > 1.96 ? 'text-amber-700 font-bold' : 'text-slate-700'}>
                              {d.kurtosis.toFixed(3)}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-center border-l border-slate-200 font-sans">
                            <button
                              onClick={() => setExpandedVarKey(isExpanded ? null : d.key)}
                              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded cursor-pointer transition"
                            >
                              {isExpanded ? 'Tutup' : 'Rinci'}
                            </button>
                          </td>
                        </tr>

                        {/* Expanded SPSS Explore Box for Selected Variable */}
                        {isExpanded && (
                          <tr className="bg-indigo-50/20 font-sans">
                            <td colSpan={11} className="p-4 border-b border-indigo-200">
                              <div className="bg-white p-4 rounded-xl border border-indigo-100 shadow-xs space-y-3">
                                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                  <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                                    <Info className="w-3.5 h-3.5 text-indigo-600" />
                                    SPSS Explore / Rincian Tambahan: {d.label}
                                  </h4>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${d.isNormalDistribution ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                    {d.isNormalDistribution ? 'Distribusi Normal (|Z| <= 1.96)' : 'Perlu Uji Non-Parametrik (|Z| > 1.96)'}
                                  </span>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                  <div className="p-2 bg-slate-50 rounded-lg">
                                    <span className="text-[9px] text-slate-400 font-bold uppercase block">95% Confidence Interval Mean</span>
                                    <span className="font-mono font-bold text-indigo-900 mt-0.5 block">{d.ci95Low.toFixed(3)} s/d {d.ci95High.toFixed(3)}</span>
                                  </div>
                                  <div className="p-2 bg-slate-50 rounded-lg">
                                    <span className="text-[9px] text-slate-400 font-bold uppercase block">5% Trimmed Mean</span>
                                    <span className="font-mono font-bold text-slate-800 mt-0.5 block">{d.trimmedMean5Pct.toFixed(3)}</span>
                                  </div>
                                  <div className="p-2 bg-slate-50 rounded-lg">
                                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Median & IQR</span>
                                    <span className="font-mono font-bold text-slate-800 mt-0.5 block">Med: {d.median.toFixed(2)} | IQR: {d.iqr.toFixed(2)}</span>
                                  </div>
                                  <div className="p-2 bg-slate-50 rounded-lg">
                                    <span className="text-[9px] text-slate-400 font-bold uppercase block">Kuartil Q1 (25%) & Q3 (75%)</span>
                                    <span className="font-mono font-bold text-slate-800 mt-0.5 block">Q1: {d.q1.toFixed(2)} | Q3: {d.q3.toFixed(2)}</span>
                                  </div>
                                </div>

                                <div className="p-2.5 bg-slate-100 rounded-lg text-[11px] text-slate-600 font-medium">
                                  <strong>Catatan SPSS:</strong> Nilai Skewness Ratio (Z-Skew) = <code>{d.zSkewness.toFixed(2)}</code> (SE = {d.stdErrorSkewness.toFixed(3)}) dan Kurtosis Ratio (Z-Kurt) = <code>{d.zKurtosis.toFixed(2)}</code> (SE = {d.stdErrorKurtosis.toFixed(3)}). {Math.abs(d.zSkewness) <= 1.96 && Math.abs(d.zKurtosis) <= 1.96 ? 'Data berdistribusi simetris dan memenuhi asumsi uji parametrik.' : 'Data memiliki kemiringan atau keruncingan asimetris, disarankan melampirkan uji non-parametrik.'}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: FREQUENCY DISTRIBUTION TABLES (FREQUENCIES) */}
      {/* ========================================================================= */}
      {activeTab === 'frequencies' && (
        <div className="space-y-6 animate-fadeIn" id="view-spss-frequencies">
          
          {/* Categorical Variable Selector Pills */}
          <div className="glass-panel p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                Pilih Variabel Kategorik SPSS:
              </span>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setChartType('bar')}
                  className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${chartType === 'bar' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'}`}
                  title="Diagram Batang (Bar Chart)"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setChartType('pie')}
                  className={`p-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${chartType === 'pie' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'}`}
                  title="Diagram Lingkaran (Pie Chart)"
                >
                  <PieIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {CATEGORICAL_DESCRIPTIVE_VARIABLES.map(v => (
                <button
                  key={v.key}
                  onClick={() => setSelectedCategoryKey(v.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    selectedCategoryKey === v.key
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Authentic SPSS Frequencies Table */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-300 shadow-sm overflow-hidden font-mono" id="spss-output-frequency-table">
              <div className="p-3.5 bg-slate-100 border-b border-slate-300 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    {activeFreqTable.label} (Frequencies Table)
                  </h4>
                  <p className="text-[10px] text-slate-500 font-sans">
                    N Valid = {activeFreqTable.totalValid}, Missing = {activeFreqTable.totalMissing}, Modus = <strong>{activeFreqTable.mode}</strong>
                  </p>
                </div>
                <button
                  onClick={() => exportFrequenciesToCsv([activeFreqTable])}
                  className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-[10px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer font-sans"
                >
                  <Download className="w-3 h-3 text-emerald-600" />
                  <span>CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-200/80 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                      <th className="py-2.5 px-3">Kategori Nilai</th>
                      <th className="py-2.5 px-2 text-right border-l border-slate-300">Frequency (f)</th>
                      <th className="py-2.5 px-2 text-right border-l border-slate-300">Percent (%)</th>
                      <th className="py-2.5 px-2 text-right border-l border-slate-300 bg-emerald-50/50 text-emerald-950 font-bold">
                        Valid Percent (%)
                      </th>
                      <th className="py-2.5 px-2 text-right border-l border-slate-300">Cumulative (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-slate-800">
                    {activeFreqTable.rows.map((row, idx) => (
                      <tr key={row.value} className={`hover:bg-slate-50 transition-colors ${idx % 2 === 1 ? 'bg-slate-50/40' : 'bg-white'}`}>
                        <td className="py-2 px-3 font-bold font-sans text-slate-900">{row.value}</td>
                        <td className="py-2 px-2 text-right border-l border-slate-200 font-mono font-bold">{row.frequency}</td>
                        <td className="py-2 px-2 text-right border-l border-slate-200 font-mono">{row.percent.toFixed(1)}%</td>
                        <td className="py-2 px-2 text-right border-l border-slate-200 font-mono font-black text-emerald-800 bg-emerald-50/30">
                          {row.validPercent.toFixed(1)}%
                        </td>
                        <td className="py-2 px-2 text-right border-l border-slate-200 font-mono">{row.cumulativePercent.toFixed(1)}%</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-bold border-t-2 border-slate-300 text-slate-900">
                      <td className="py-2.5 px-3 font-sans">Total Valid</td>
                      <td className="py-2.5 px-2 text-right border-l border-slate-300 font-mono">{activeFreqTable.totalValid}</td>
                      <td className="py-2.5 px-2 text-right border-l border-slate-300 font-mono">100.0%</td>
                      <td className="py-2.5 px-2 text-right border-l border-slate-300 font-mono">100.0%</td>
                      <td className="py-2.5 px-2 text-right border-l border-slate-300 font-mono">-</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Visual Frequency Chart */}
            <div className="lg:col-span-5 glass-panel p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
              <div>
                <div className="border-b border-slate-200 pb-2.5 mb-3">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                    Visualisasi Distribusi Frekuensi
                  </h4>
                  <p className="text-[10px] text-slate-500 font-medium">{activeFreqTable.label}</p>
                </div>

                <div className="h-64 flex items-center justify-center">
                  {chartType === 'bar' ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={activeFreqTable.rows.map(r => ({ name: r.value, Frekuensi: r.frequency, Persen: r.validPercent }))} margin={{ top: 10, right: 10, left: -25, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 'bold' }} interval={0} angle={-15} textAnchor="end" stroke="#94a3b8" />
                        <YAxis allowDecimals={false} tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#94a3b8" />
                        <Tooltip formatter={(value: any, name: any) => [`${value} ${name === 'Persen' ? '%' : 'Orang'}`, name]} />
                        <Bar dataKey="Frekuensi" fill="#0284c7" radius={[6, 6, 0, 0]}>
                          {activeFreqTable.rows.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={activeFreqTable.rows.map(r => ({ name: r.value, value: r.frequency }))}
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={4}
                          dataKey="value"
                        >
                          {activeFreqTable.rows.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => [`${value} Orang`, 'Frekuensi']} />
                        <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: 10 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-600 leading-relaxed font-sans">
                Kategori mayoritas (modus) adalah <strong>"{activeFreqTable.mode}"</strong> sebanyak <strong>{activeFreqTable.rows[0]?.frequency || 0} responden</strong> ({activeFreqTable.rows[0]?.validPercent || 0}%).
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: NORMALITY TESTS & EXPLORE (KOLMOGOROV-SMIRNOV & SHAPIRO-WILK) */}
      {/* ========================================================================= */}
      {activeTab === 'normality' && (
        <div className="space-y-6 animate-fadeIn" id="view-spss-normality">
          
          {/* Master Tests of Normality Table */}
          <div className="bg-white rounded-2xl border border-slate-300 shadow-sm overflow-hidden font-mono" id="spss-output-normality-table">
            <div className="p-3.5 bg-slate-100 border-b border-slate-300 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-600" />
                  Tests of Normality (Kolmogorov-Smirnov & Shapiro-Wilk)
                </h3>
                <p className="text-[10px] text-slate-500 font-sans mt-0.5">
                  Standar SPSS Explore: Lilliefors Significance Correction pada Kolmogorov-Smirnov dan Shapiro-Wilk untuk pengujian distribusi Gaussian (Alpha = 0.05).
                </p>
              </div>
              <button
                onClick={() => exportNormalityToCsv(allNormalityResults)}
                className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-[10px] font-bold rounded-lg transition flex items-center gap-1 cursor-pointer font-sans"
              >
                <Download className="w-3 h-3 text-cyan-600" />
                <span>Salin CSV</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-200/80 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                    <th className="py-2 px-3" rowSpan={2}>Variabel Kontinu</th>
                    <th colSpan={3} className="py-1.5 px-2 text-center border-l border-slate-300 bg-sky-50/50 text-sky-950 font-bold">
                      Kolmogorov-Smirnov (Lilliefors)
                    </th>
                    <th colSpan={3} className="py-1.5 px-2 text-center border-l border-slate-300 bg-indigo-50/50 text-indigo-950 font-bold">
                      Shapiro-Wilk
                    </th>
                    <th className="py-2 px-3 text-center border-l border-slate-300 font-sans" rowSpan={2}>
                      Kesimpulan Uji
                    </th>
                  </tr>
                  <tr className="bg-slate-100 text-slate-600 border-b border-slate-300 text-[9px] uppercase">
                    <th className="py-1 px-2 text-center border-l border-slate-300">Statistic</th>
                    <th className="py-1 px-2 text-center">df</th>
                    <th className="py-1 px-2 text-center">Sig. (p)</th>
                    <th className="py-1 px-2 text-center border-l border-slate-300">Statistic (W)</th>
                    <th className="py-1 px-2 text-center">df</th>
                    <th className="py-1 px-2 text-center">Sig. (p)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-800">
                  {allNormalityResults.map((nr, idx) => {
                    const isSelected = selectedNormalityKey === nr.key;
                    return (
                      <tr
                        key={nr.key}
                        onClick={() => setSelectedNormalityKey(nr.key)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-indigo-50 font-bold' : idx % 2 === 1 ? 'bg-slate-50/40 hover:bg-slate-100' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2 px-3 font-sans flex items-center justify-between">
                          <span>{nr.label}</span>
                          {isSelected && <span className="text-[9px] bg-indigo-600 text-white px-1.5 py-0.5 rounded font-sans">Aktif</span>}
                        </td>
                        <td className="py-2 px-2 text-center border-l border-slate-200 font-mono">{nr.kolmogorovSmirnov.statistic.toFixed(3)}</td>
                        <td className="py-2 px-2 text-center font-mono">{nr.kolmogorovSmirnov.df}</td>
                        <td className="py-2 px-2 text-center font-mono font-bold text-slate-900">
                          {nr.kolmogorovSmirnov.sig < 0.001 ? '< 0.001' : nr.kolmogorovSmirnov.sig.toFixed(3)}
                        </td>
                        <td className="py-2 px-2 text-center border-l border-slate-200 font-mono">{nr.shapiroWilk.statistic.toFixed(3)}</td>
                        <td className="py-2 px-2 text-center font-mono">{nr.shapiroWilk.df}</td>
                        <td className="py-2 px-2 text-center font-mono font-bold text-slate-900">
                          {nr.shapiroWilk.sig < 0.001 ? '< 0.001' : nr.shapiroWilk.sig.toFixed(3)}
                        </td>
                        <td className="py-2 px-3 text-center border-l border-slate-200 font-sans">
                          <span
                            className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border inline-block ${
                              nr.overallNormal
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                : 'bg-rose-50 text-rose-700 border-rose-300'
                            }`}
                          >
                            {nr.overallNormal ? 'Normal (p > 0.05)' : 'Tidak Normal (p ≤ 0.05)'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detailed Histogram & Normal Curve Overlay */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Histogram dengan Kurva Normal Teoretis: {activeNormalityResult.label}
                </h4>
                <p className="text-[10px] text-slate-500 font-medium">
                  Rata-rata = <strong>{activeNormalityResult.mean.toFixed(2)}</strong>, Std. Deviasi = <strong>{activeNormalityResult.stdDev.toFixed(2)}</strong>, N = {activeNormalityResult.n}
                </p>
              </div>

              {/* Variable Selector */}
              <select
                value={selectedNormalityKey}
                onChange={(e) => setSelectedNormalityKey(e.target.value)}
                className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-800 font-bold focus:outline-none cursor-pointer"
              >
                {CONTINUOUS_DESCRIPTIVE_VARIABLES.map(v => (
                  <option key={v.key} value={v.key}>{v.label}</option>
                ))}
              </select>
            </div>

            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={histogramData} margin={{ top: 15, right: 15, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 9, fontWeight: 'bold' }} stroke="#94a3b8" />
                  <YAxis tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#94a3b8" />
                  <Tooltip formatter={(val: any, name: any) => [val, name === 'count' ? 'Frekuensi Sampel' : 'Kurva Normal Teoretis']} />
                  <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="count" name="Frekuensi Sampel" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                  <Line type="monotone" dataKey="normalCurve" name="Kurva Normal Teoretis" stroke="#e11d48" strokeWidth={2.5} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Methodological Guidance Recommendation */}
            <div className={`p-4 rounded-xl border text-xs leading-relaxed ${
              activeNormalityResult.overallNormal
                ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                : 'bg-amber-50/80 border-amber-200 text-amber-900'
            }`}>
              <div className="font-bold flex items-center gap-1.5 mb-1">
                <Info className="w-4 h-4 shrink-0" />
                <span>Rekomendasi Metodologi Uji Statistik Lanjutan:</span>
              </div>
              {activeNormalityResult.overallNormal ? (
                <p>
                  Variabel <strong>{activeNormalityResult.label}</strong> memenuhi asumsi distribusi normal (p &gt; 0.05). Pada analisis inferensial / bivariat lanjutan, Anda valid menggunakan <strong>Uji Parametrik</strong> seperti <em>Independent Samples T-Test</em>, <em>Paired Samples T-Test</em>, dan <em>Korelasi Pearson Product Moment</em>.
                </p>
              ) : (
                <p>
                  Variabel <strong>{activeNormalityResult.label}</strong> tidak berdistribusi normal (p ≤ 0.05). Pada analisis inferensial / bivariat lanjutan, disarankan menggunakan <strong>Uji Non-Parametrik</strong> seperti <em>Mann-Whitney U Test</em>, <em>Wilcoxon Signed-Rank Test</em>, dan <em>Korelasi Spearman's Rank</em>.
                </p>
              )}
            </div>

          </div>

        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MODAL: SPSS SYNTAX VIEWER & RUNNER */}
      {/* ========================================================================= */}
      {isSyntaxModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl max-w-2xl w-full p-6 text-white space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <FileCode className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-black uppercase tracking-wider text-cyan-200">
                  IBM SPSS Statistics Command Syntax
                </h3>
              </div>
              <button
                onClick={() => setIsSyntaxModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs font-bold px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer transition"
              >
                Tutup
              </button>
            </div>

            <p className="text-xs text-slate-300 font-medium">
              Salin kode syntax di bawah ini dan tempelkan langsung ke menu <strong>File → New → Syntax</strong> pada software IBM SPSS Statistics untuk mereproduksi hasil yang sama persis:
            </p>

            <div className="relative bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-xs text-emerald-400 overflow-x-auto max-h-72">
              <pre>{spssSyntax}</pre>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[10px] text-slate-400">
                Mencakup perintah: <code>DESCRIPTIVES</code>, <code>FREQUENCIES</code>, dan <code>EXAMINE (NPPLOT)</code>.
              </span>
              <button
                onClick={handleCopySyntax}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                {syntaxCopied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                <span>{syntaxCopied ? 'Syntax Tersalin!' : 'Salin Syntax SPSS'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. MODAL: SPSS MASTER DATA EXPORT CENTER */}
      {/* ========================================================================= */}
      <SpssMasterExportModal
        isOpen={isMasterExportModalOpen}
        onClose={() => setIsMasterExportModalOpen(false)}
        respondents={respondents}
        sourceModuleName="Analisis Statistik Deskriptif"
      />

    </div>
  );
}
