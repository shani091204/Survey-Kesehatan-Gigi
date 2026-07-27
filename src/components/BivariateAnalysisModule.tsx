import React, { useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ScatterChart, Scatter, ZAxis
} from 'recharts';
import {
  Calculator, Activity, AlertCircle, CheckCircle2, FileSpreadsheet,
  FileDown, Sparkles, HelpCircle, Layers, ArrowRightLeft, TrendingUp,
  PieChart as PieChartIcon, ShieldAlert, BarChart2, Hash
} from 'lucide-react';
import { RespondentData } from '../types';
import {
  BivariateVariableKey,
  BIVARIATE_VARIABLES,
  computeCrosstabAnalysis,
  computeCorrelationAnalysis,
  computeGroupComparisonAnalysis,
  CrosstabResult,
  CorrelationResult,
  GroupComparisonResult
} from '../lib/bivariateEngine';
import { exportToPdf, exportToExcel } from '../lib/surveyEngine';

interface BivariateAnalysisModuleProps {
  respondents: RespondentData[];
  onOpenReport?: () => void;
}

export default function BivariateAnalysisModule({ respondents }: BivariateAnalysisModuleProps) {
  // Variable Selection States
  const [xKey, setXKey] = useState<BivariateVariableKey>('jenisKelamin');
  const [yKey, setYKey] = useState<BivariateVariableKey>('statusKaries');

  const xVar = useMemo(() => BIVARIATE_VARIABLES.find(v => v.key === xKey)!, [xKey]);
  const yVar = useMemo(() => BIVARIATE_VARIABLES.find(v => v.key === yKey)!, [yKey]);

  // Determine Analysis Method Type
  const analysisMode = useMemo(() => {
    if (xVar.type === 'categorical' && yVar.type === 'categorical') return 'crosstab';
    if (xVar.type === 'continuous' && yVar.type === 'continuous') return 'correlation';
    return 'group_comparison';
  }, [xVar, yVar]);

  // Compute Results dynamically based on selected variables
  const crosstabResult: CrosstabResult | null = useMemo(() => {
    if (analysisMode !== 'crosstab') return null;
    return computeCrosstabAnalysis(respondents, xKey, yKey);
  }, [respondents, xKey, yKey, analysisMode]);

  const correlationResult: CorrelationResult | null = useMemo(() => {
    if (analysisMode !== 'correlation') return null;
    return computeCorrelationAnalysis(respondents, xKey, yKey);
  }, [respondents, xKey, yKey, analysisMode]);

  const groupResult: GroupComparisonResult | null = useMemo(() => {
    if (analysisMode !== 'group_comparison') return null;
    if (xVar.type === 'categorical') {
      return computeGroupComparisonAnalysis(respondents, xKey, yKey);
    } else {
      return computeGroupComparisonAnalysis(respondents, yKey, xKey);
    }
  }, [respondents, xKey, yKey, xVar, yVar, analysisMode]);

  // Handle Preset Hypothesis Selection
  const handleApplyPreset = (presetX: BivariateVariableKey, presetY: BivariateVariableKey) => {
    setXKey(presetX);
    setYKey(presetY);
  };

  // Swap Variables
  const handleSwapVariables = () => {
    setXKey(yKey);
    setYKey(xKey);
  };

  if (respondents.length < 2) {
    return (
      <div className="glass-panel p-8 rounded-3xl text-center max-w-xl mx-auto my-6 border border-white/50 space-y-3">
        <Calculator className="w-10 h-10 text-cyan-600 mx-auto animate-bounce" />
        <h3 className="text-base font-extrabold text-slate-900">Membutuhkan Minimal 2 Data Responden</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Silakan tambahkan data pemeriksaan pasien melalui form input atau muat data simulasi untuk membuka fitur <strong>Analisis Kuantitatif Bivariat</strong>.
        </p>
      </div>
    );
  }

  // Color Palette for Charts
  const CHART_COLORS = ['#0284c7', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#0d9488'];

  // Prepare Crosstab Chart Data for Recharts
  const crosstabChartData = crosstabResult
    ? crosstabResult.xCategories.map(xCat => {
        const row: Record<string, any> = { name: xCat };
        crosstabResult.yCategories.forEach(yCat => {
          row[yCat] = crosstabResult.matrix[xCat][yCat].observed;
        });
        return row;
      })
    : [];

  // Export Bivariate Report Action
  const handleExportBivariatePdf = () => {
    const reportTitle = `Laporan Analisis Bivariat Kuantitatif: ${xVar.label} vs ${yVar.label}`;
    exportToPdf(respondents, reportTitle);
  };

  const handleExportBivariateExcel = () => {
    const reportTitle = `Rekap Bivariat ${xVar.label} vs ${yVar.label}`;
    exportToExcel(respondents, reportTitle);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-2 animate-fadeIn" id="bivariate-analysis-module">
      {/* 1. HEADER & PRESETS BANNER */}
      <div className="glass-panel p-6 rounded-3xl border border-indigo-100 bg-gradient-to-r from-slate-900 via-indigo-950 to-cyan-950 text-white shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-cyan-500/20 text-cyan-300 rounded-xl border border-cyan-400/30">
                <Calculator className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-sm md:text-base font-black uppercase tracking-wider text-cyan-200">
                  Modul Analisis Kuantitatif Bivariat Epidemiologi
                </h2>
                <p className="text-xs text-slate-300 font-medium">
                  Pengujian Hipotesis Kuantitatif, Tabulasi Silang (Chi-Square χ²), Odds Ratio (OR), & Korelasi Pearson
                </p>
              </div>
            </div>
          </div>

          {/* Export Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportBivariatePdf}
              className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition flex items-center gap-1.5"
            >
              <FileDown className="w-3.5 h-3.5" /> Cetak PDF Bivariat
            </button>
            <button
              onClick={handleExportBivariateExcel}
              className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel Bivariat
            </button>
          </div>
        </div>

        {/* QUICK PRESET HYPOTHESES */}
        <div>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">
            Pilih Hipotesis Penelitian Bivariat Populer (1-Klik Auto Select):
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleApplyPreset('jenisKelamin', 'statusKaries')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                xKey === 'jenisKelamin' && yKey === 'statusKaries'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md'
                  : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/15'
              }`}
            >
              <Sparkles className="w-3 h-3 text-amber-300" /> Gender vs Status Karies
            </button>

            <button
              onClick={() => handleApplyPreset('ohisCategory', 'statusKaries')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                xKey === 'ohisCategory' && yKey === 'statusKaries'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md'
                  : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/15'
              }`}
            >
              <Sparkles className="w-3 h-3 text-amber-300" /> Kebersihan OHI-S vs Status Karies
            </button>

            <button
              onClick={() => handleApplyPreset('kelompokUmur', 'dmft')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                xKey === 'kelompokUmur' && yKey === 'dmft'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md'
                  : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/15'
              }`}
            >
              <Sparkles className="w-3 h-3 text-amber-300" /> Kelompok Usia vs Indeks DMF-T
            </button>

            <button
              onClick={() => handleApplyPreset('ohisScore', 'dmft')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                xKey === 'ohisScore' && yKey === 'dmft'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md'
                  : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/15'
              }`}
            >
              <Sparkles className="w-3 h-3 text-amber-300" /> Skor OHI-S vs Skor DMF-T (Korelasi)
            </button>

            <button
              onClick={() => handleApplyPreset('gingivitis', 'statusKaries')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                xKey === 'gingivitis' && yKey === 'statusKaries'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md'
                  : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/15'
              }`}
            >
              <Sparkles className="w-3 h-3 text-amber-300" /> Gingivitis vs Status Karies
            </button>
          </div>
        </div>
      </div>

      {/* 2. DYNAMIC VARIABLE SELECTION CONTROLS */}
      <div className="glass-panel p-5 rounded-3xl border border-white/45 space-y-4">
        <div className="flex items-center justify-between border-b border-indigo-950/5 pb-2.5">
          <h3 className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-cyan-600" />
            Konfigurasi Variabel Penelitian
          </h3>
          <span className="text-[10px] font-bold text-slate-500">
            Terhubung ke: <strong>{respondents.length} Sampel Responden Live</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          {/* Variabel X (Independen) */}
          <div className="md:col-span-5 space-y-1.5">
            <label className="block text-[10px] font-black text-indigo-950 uppercase tracking-widest">
              Variabel Independen (X / Faktor Risiko)
            </label>
            <select
              value={xKey}
              onChange={e => setXKey(e.target.value as BivariateVariableKey)}
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-2xl text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
            >
              {BIVARIATE_VARIABLES.map(v => (
                <option key={v.key} value={v.key}>
                  {v.label} ({v.type === 'categorical' ? 'Kategorik' : 'Kontinu'})
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-500">{xVar.description}</p>
          </div>

          {/* Swap Button */}
          <div className="md:col-span-2 flex justify-center pt-2 md:pt-4">
            <button
              onClick={handleSwapVariables}
              title="Tukar Posisi Variabel X dan Y"
              className="p-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-2xl border border-indigo-200 transition cursor-pointer shadow-xs flex items-center gap-1 text-xs font-bold"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span className="md:hidden">Tukar Variabel</span>
            </button>
          </div>

          {/* Variabel Y (Dependen) */}
          <div className="md:col-span-5 space-y-1.5">
            <label className="block text-[10px] font-black text-indigo-950 uppercase tracking-widest">
              Variabel Dependen (Y / Luaran Kesehatan Gigi)
            </label>
            <select
              value={yKey}
              onChange={e => setYKey(e.target.value as BivariateVariableKey)}
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-2xl text-xs font-bold text-slate-800 shadow-xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
            >
              {BIVARIATE_VARIABLES.map(v => (
                <option key={v.key} value={v.key}>
                  {v.label} ({v.type === 'categorical' ? 'Kategorik' : 'Kontinu'})
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-500">{yVar.description}</p>
          </div>
        </div>

        {/* Method Badge Indicator */}
        <div className="pt-2 flex items-center justify-between border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase">Metode Uji Statistik Otomatis:</span>
            <span className="px-2.5 py-1 bg-cyan-100 text-cyan-900 border border-cyan-300 rounded-lg font-mono font-black uppercase text-[10px]">
              {analysisMode === 'crosstab' && 'Tabulasi Silang & Uji Chi-Square (χ²)'}
              {analysisMode === 'correlation' && 'Korelasi Pearson (r) & Regresi Linier'}
              {analysisMode === 'group_comparison' && 'Uji Komparasi Rata-Rata (T-Test / ANOVA)'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. MODE 1: CROSSTAB & CHI-SQUARE (CATEGORICAL VS CATEGORICAL) */}
      {crosstabResult && (
        <div className="space-y-6">
          {/* Key Statistical Test Card */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Uji Chi-Square (χ²)</span>
              <div className="text-2xl font-black text-indigo-950 font-mono">
                {crosstabResult.chiSquare.toFixed(2)}
              </div>
              <span className="text-[10px] text-slate-500 font-bold block">df = {crosstabResult.df}</span>
            </div>

            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Nilai p (p-value)</span>
              <div className="text-2xl font-black text-indigo-950 font-mono">
                {crosstabResult.pValue < 0.001 ? '< 0.001' : crosstabResult.pValue.toFixed(3)}
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${crosstabResult.isSignificant ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                {crosstabResult.isSignificant ? 'Signifikan (p < 0.05)' : 'Tidak Signifikan (p ≥ 0.05)'}
              </span>
            </div>

            {crosstabResult.oddsRatio !== undefined ? (
              <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Odds Ratio (OR)</span>
                <div className="text-2xl font-black text-amber-600 font-mono">
                  {crosstabResult.oddsRatio.toFixed(2)}x
                </div>
                {crosstabResult.orCI95Low && (
                  <span className="text-[10px] text-slate-500 font-bold block">
                    95% CI: [{crosstabResult.orCI95Low.toFixed(2)} - {crosstabResult.orCI95High?.toFixed(2)}]
                  </span>
                )}
              </div>
            ) : (
              <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Ukuran Tabel</span>
                <div className="text-2xl font-black text-slate-700 font-mono">
                  {crosstabResult.xCategories.length} x {crosstabResult.yCategories.length}
                </div>
                <span className="text-[10px] text-slate-500 font-bold block">Multikategori</span>
              </div>
            )}

            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Total Responden Valid</span>
              <div className="text-2xl font-black text-cyan-950 font-mono">
                {crosstabResult.grandTotal}
              </div>
              <span className="text-[10px] text-slate-500 font-bold block">100% Sampel</span>
            </div>
          </div>

          {/* Crosstab Contingency Table & Visual Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Table */}
            <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-3">
              <div className="border-b border-indigo-950/5 pb-2">
                <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">
                  Tabel Kontingensi Silang ({xVar.label} × {yVar.label})
                </h4>
                <p className="text-[10px] text-slate-500">
                  Frekuensi Teramati (Observed) dan Persentase per Baris (%)
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                      <th className="py-2.5 px-3 font-bold text-[10px] uppercase">{xVar.label}</th>
                      {crosstabResult.yCategories.map(yCat => (
                        <th key={yCat} className="py-2.5 px-3 text-center font-bold text-[10px] uppercase">
                          {yCat}
                        </th>
                      ))}
                      <th className="py-2.5 px-3 text-right font-bold text-[10px] uppercase bg-slate-200/50">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {crosstabResult.xCategories.map(xCat => (
                      <tr key={xCat} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-bold text-slate-900">{xCat}</td>
                        {crosstabResult.yCategories.map(yCat => {
                          const cell = crosstabResult.matrix[xCat][yCat];
                          return (
                            <td key={yCat} className="py-2.5 px-3 text-center">
                              <span className="font-mono font-black text-slate-800">{cell.observed}</span>
                              <span className="block text-[9px] text-slate-400 font-mono">
                                ({cell.rowPercent.toFixed(1)}%)
                              </span>
                            </td>
                          );
                        })}
                        <td className="py-2.5 px-3 text-right font-mono font-black text-indigo-950 bg-slate-50">
                          {crosstabResult.rowTotals[xCat]}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-100 font-black text-slate-900">
                      <td className="py-2.5 px-3 text-[10px] uppercase">Total Kolom</td>
                      {crosstabResult.yCategories.map(yCat => (
                        <td key={yCat} className="py-2.5 px-3 text-center font-mono">
                          {crosstabResult.colTotals[yCat]}
                        </td>
                      ))}
                      <td className="py-2.5 px-3 text-right font-mono text-cyan-900 bg-cyan-100/50">
                        {crosstabResult.grandTotal}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Stacked / Grouped Bar Chart */}
            <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-3">
              <div className="border-b border-indigo-950/5 pb-2">
                <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">
                  Visualisasi Distribusi Bivariat
                </h4>
                <p className="text-[10px] text-slate-500">
                  Grafik batang komparasi frekuensi distribusi variabel
                </p>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={crosstabChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 'bold' }} stroke="#94a3b8" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#94a3b8" />
                    <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} />
                    <Legend verticalAlign="bottom" height={30} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                    {crosstabResult.yCategories.map((yCat, idx) => (
                      <Bar
                        key={yCat}
                        dataKey={yCat}
                        name={yCat}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                        radius={[4, 4, 0, 0]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Clinical Interpretation Card */}
          <div className="glass-panel p-5 rounded-3xl border border-cyan-200 bg-cyan-50/40 space-y-2">
            <div className="flex items-center gap-2 text-cyan-900 font-extrabold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-cyan-600" />
              Interpretasi Epidemiologis & Kesimpulan Statistik
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-medium">
              {crosstabResult.clinicalInterpretation}
            </p>
            <div className="pt-2 border-t border-cyan-200/60 text-xs text-slate-600 font-semibold flex items-start gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span><strong>Rekomendasi Tindakan:</strong> {crosstabResult.recommendationNote}</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. MODE 2: PEARSON CORRELATION (CONTINUOUS VS CONTINUOUS) */}
      {correlationResult && (
        <div className="space-y-6">
          {/* Key Correlation Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Koefisien Pearson (r)</span>
              <div className="text-2xl font-black text-indigo-950 font-mono">
                {correlationResult.r.toFixed(3)}
              </div>
              <span className="text-[10px] text-slate-500 font-bold block">{correlationResult.strengthLabel}</span>
            </div>

            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Koefisien Determinasi (r²)</span>
              <div className="text-2xl font-black text-cyan-900 font-mono">
                {(correlationResult.rSquared * 100).toFixed(1)}%
              </div>
              <span className="text-[10px] text-slate-500 font-bold block">Variansi Terjelaskan</span>
            </div>

            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Nilai p (p-value)</span>
              <div className="text-2xl font-black text-indigo-950 font-mono">
                {correlationResult.pValue < 0.001 ? '< 0.001' : correlationResult.pValue.toFixed(3)}
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${correlationResult.isSignificant ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                {correlationResult.isSignificant ? 'Signifikan (p < 0.05)' : 'Tidak Signifikan (p ≥ 0.05)'}
              </span>
            </div>

            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Persamaan Regresi Linier</span>
              <div className="text-sm font-black text-slate-800 font-mono pt-1">
                Y = {correlationResult.slope.toFixed(2)}X {correlationResult.intercept >= 0 ? '+' : ''} {correlationResult.intercept.toFixed(2)}
              </div>
              <span className="text-[10px] text-slate-500 font-bold block">Model Prediksi</span>
            </div>
          </div>

          {/* Scatter Plot Chart */}
          <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-3">
            <div className="border-b border-indigo-950/5 pb-2">
              <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">
                Diagram Sebar (Scatter Plot) & Garis Tren Regresi
              </h4>
              <p className="text-[10px] text-slate-500">
                Sebaran titik data individu responden ({xVar.label} vs {yVar.label})
              </p>
            </div>

            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    dataKey="x"
                    name={xVar.label}
                    unit=""
                    stroke="#94a3b8"
                    tick={{ fontSize: 10, fontWeight: 'bold' }}
                    label={{ value: xVar.label, position: 'insideBottom', offset: -10, fontSize: 10, fontWeight: 'bold' }}
                  />
                  <YAxis
                    type="number"
                    dataKey="y"
                    name={yVar.label}
                    unit=""
                    stroke="#94a3b8"
                    tick={{ fontSize: 10, fontWeight: 'bold' }}
                    label={{ value: yVar.label, angle: -90, position: 'insideLeft', fontSize: 10, fontWeight: 'bold' }}
                  />
                  <ZAxis type="category" dataKey="name" name="Pasien" />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter name="Responden" data={correlationResult.points} fill="#0284c7" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Clinical Interpretation Card */}
          <div className="glass-panel p-5 rounded-3xl border border-cyan-200 bg-cyan-50/40 space-y-2">
            <div className="flex items-center gap-2 text-cyan-900 font-extrabold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-cyan-600" />
              Interpretasi Hasil Korelasi Linier
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-medium">
              {correlationResult.clinicalInterpretation}
            </p>
          </div>
        </div>
      )}

      {/* 5. MODE 3: GROUP COMPARISON / T-TEST / ANOVA */}
      {groupResult && (
        <div className="space-y-6">
          {/* Summary Badges */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Metode Uji Statistik</span>
              <div className="text-lg font-black text-indigo-950 font-mono uppercase">
                {groupResult.testType === 't-test' ? 'Independent T-Test' : 'One-Way ANOVA'}
              </div>
              <span className="text-[10px] text-slate-500 font-bold block">{groupResult.groups.length} Kelompok Pembanding</span>
            </div>

            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Statistik Uji ({groupResult.testType === 't-test' ? 't-stat' : 'F-stat'})</span>
              <div className="text-2xl font-black text-indigo-950 font-mono">
                {groupResult.tStatOrFStat.toFixed(2)}
              </div>
              <span className="text-[10px] text-slate-500 font-bold block">Nilai Komparasi</span>
            </div>

            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Nilai p (p-value)</span>
              <div className="text-2xl font-black text-indigo-950 font-mono">
                {groupResult.pValue < 0.001 ? '< 0.001' : groupResult.pValue.toFixed(3)}
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${groupResult.isSignificant ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                {groupResult.isSignificant ? 'Signifikan (p < 0.05)' : 'Tidak Signifikan (p ≥ 0.05)'}
              </span>
            </div>

            <div className="glass-panel p-4 rounded-2xl border border-white/50 space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Rata-Rata Keseluruhan</span>
              <div className="text-2xl font-black text-cyan-950 font-mono">
                {groupResult.overallMean.toFixed(2)}
              </div>
              <span className="text-[10px] text-slate-500 font-bold block">Mean Sampel</span>
            </div>
          </div>

          {/* Group Comparison Table & Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Table */}
            <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-3">
              <div className="border-b border-indigo-950/5 pb-2">
                <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">
                  Tabel Rincian Statistik Deskriptif per Kelompok
                </h4>
                <p className="text-[10px] text-slate-500">
                  Mean, Standar Deviasi (SD), Standar Error (SE), Min, dan Max
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                      <th className="py-2.5 px-3 font-bold text-[10px] uppercase">Kategori</th>
                      <th className="py-2.5 px-3 text-center font-bold text-[10px] uppercase">N</th>
                      <th className="py-2.5 px-3 text-right font-bold text-[10px] uppercase font-mono">Mean</th>
                      <th className="py-2.5 px-3 text-right font-bold text-[10px] uppercase font-mono">SD</th>
                      <th className="py-2.5 px-3 text-right font-bold text-[10px] uppercase font-mono">SE</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {groupResult.groups.map(g => (
                      <tr key={g.category} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-bold text-slate-900">{g.category}</td>
                        <td className="py-2.5 px-3 text-center font-mono">{g.count}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-black text-cyan-900">{g.mean}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-600">{g.stdDev}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-500">{g.stdError}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bar Chart */}
            <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-3">
              <div className="border-b border-indigo-950/5 pb-2">
                <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">
                  Grafik Batang Perbandingan Rata-Rata
                </h4>
                <p className="text-[10px] text-slate-500">
                  Komparasi visual nilai mean {groupResult.yLabel} per kelompok {groupResult.xLabel}
                </p>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={groupResult.groups} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="category" tick={{ fontSize: 9, fontWeight: 'bold' }} stroke="#94a3b8" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#94a3b8" />
                    <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} />
                    <Bar dataKey="mean" name={`Rata-rata ${groupResult.yLabel}`} fill="#0284c7" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Clinical Interpretation Card */}
          <div className="glass-panel p-5 rounded-3xl border border-cyan-200 bg-cyan-50/40 space-y-2">
            <div className="flex items-center gap-2 text-cyan-900 font-extrabold text-xs uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-cyan-600" />
              Interpretasi Komparasi Uji Statistik
            </div>
            <p className="text-xs text-slate-700 leading-relaxed font-medium">
              {groupResult.clinicalInterpretation}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
