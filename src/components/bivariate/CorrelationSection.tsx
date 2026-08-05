import React from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ZAxis
} from 'recharts';
import { Sparkles, Copy, Check, Table, TrendingUp } from 'lucide-react';
import { CorrelationResult } from '../../lib/bivariateEngine';

interface CorrelationSectionProps {
  result: CorrelationResult;
}

export default function CorrelationSection({ result }: CorrelationSectionProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopyTable = () => {
    const text = `SPSS Bivariate Correlations: ${result.xLabel} and ${result.yLabel}
Pearson Correlation r = ${result.pearsonR.toFixed(3)}${result.pearsonFlag}, Sig. (2-tailed) = ${result.pearsonSig < 0.001 ? '< 0.001' : result.pearsonSig.toFixed(3)} (N=${result.n})
Spearman's Rho = ${result.spearmanRho.toFixed(3)}${result.spearmanFlag}, Sig. (2-tailed) = ${result.spearmanSig < 0.001 ? '< 0.001' : result.spearmanSig.toFixed(3)}
Regression: Y = ${result.slope.toFixed(3)}X + ${result.intercept.toFixed(3)}, R² = ${(result.pearsonRSquared * 100).toFixed(1)}%`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="spss-correlation-section">
      {/* 1. SPSS DESCRIPTIVE STATISTICS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <div>
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Table className="w-3.5 h-3.5 text-indigo-600" />
              Descriptive Statistics
            </h4>
            <p className="text-[10px] text-slate-500 font-sans">
              Statistik Deskriptif Variabel Korelasi Kuantitatif
            </p>
          </div>
          <button
            onClick={handleCopyTable}
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Tersalin' : 'Salin Data SPSS'}</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                <th className="py-2 px-3">Variabel</th>
                <th className="py-2 px-3 text-right">Mean</th>
                <th className="py-2 px-3 text-right">Std. Deviation</th>
                <th className="py-2 px-3 text-center">N</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[11px]">
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 font-bold text-indigo-950">{result.xLabel}</td>
                <td className="py-2 px-3 text-right font-black">{result.xMean.toFixed(3)}</td>
                <td className="py-2 px-3 text-right">{result.xStdDev.toFixed(3)}</td>
                <td className="py-2 px-3 text-center font-bold">{result.n}</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 font-bold text-indigo-950">{result.yLabel}</td>
                <td className="py-2 px-3 text-right font-black">{result.yMean.toFixed(3)}</td>
                <td className="py-2 px-3 text-right">{result.yStdDev.toFixed(3)}</td>
                <td className="py-2 px-3 text-center font-bold">{result.n}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. SPSS CORRELATIONS MATRIX TABLE (PEARSON & SPEARMAN) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
            Correlations (Pearson & Spearman's rho)
          </h4>
          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold">
            SPSS Output Table #2
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                <th className="py-2 px-3" colSpan={2}>Metode Korelasi</th>
                <th className="py-2 px-3 text-center border-l border-slate-300">{result.xLabel}</th>
                <th className="py-2 px-3 text-center border-l border-slate-300">{result.yLabel}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[11px]">
              {/* Pearson Rows */}
              <tr className="hover:bg-slate-50">
                <td rowSpan={6} className="py-2 px-3 font-bold border-r border-slate-200 bg-slate-50/70 align-top text-indigo-950">
                  Pearson Correlation
                </td>
                <td className="py-1.5 px-2 font-bold">{result.xLabel}</td>
                <td className="py-1.5 px-3 text-center border-l border-slate-100 font-bold">1</td>
                <td className="py-1.5 px-3 text-center border-l border-slate-100 font-black text-cyan-900 bg-cyan-50/30">
                  {result.pearsonR.toFixed(3)}{result.pearsonFlag}
                </td>
              </tr>
              <tr className="text-slate-500 text-[10px]">
                <td className="py-1 px-2">Sig. (2-tailed)</td>
                <td className="py-1 px-3 text-center border-l border-slate-100">-</td>
                <td className="py-1 px-3 text-center border-l border-slate-100 font-bold text-cyan-900 bg-cyan-50/30">
                  {result.pearsonSig < 0.001 ? '.000' : result.pearsonSig.toFixed(3).replace('0.', '.')}
                </td>
              </tr>
              <tr className="text-slate-500 text-[10px]">
                <td className="py-1 px-2">N</td>
                <td className="py-1 px-3 text-center border-l border-slate-100">{result.n}</td>
                <td className="py-1 px-3 text-center border-l border-slate-100 bg-cyan-50/30">{result.n}</td>
              </tr>

              <tr className="hover:bg-slate-50 border-t border-slate-200">
                <td className="py-1.5 px-2 font-bold">{result.yLabel}</td>
                <td className="py-1.5 px-3 text-center border-l border-slate-100 font-black text-cyan-900 bg-cyan-50/30">
                  {result.pearsonR.toFixed(3)}{result.pearsonFlag}
                </td>
                <td className="py-1.5 px-3 text-center border-l border-slate-100 font-bold">1</td>
              </tr>
              <tr className="text-slate-500 text-[10px]">
                <td className="py-1 px-2">Sig. (2-tailed)</td>
                <td className="py-1 px-3 text-center border-l border-slate-100 font-bold text-cyan-900 bg-cyan-50/30">
                  {result.pearsonSig < 0.001 ? '.000' : result.pearsonSig.toFixed(3).replace('0.', '.')}
                </td>
                <td className="py-1 px-3 text-center border-l border-slate-100">-</td>
              </tr>
              <tr className="text-slate-500 text-[10px]">
                <td className="py-1 px-2">N</td>
                <td className="py-1 px-3 text-center border-l border-slate-100 bg-cyan-50/30">{result.n}</td>
                <td className="py-1 px-3 text-center border-l border-slate-100">{result.n}</td>
              </tr>

              {/* Spearman Rows */}
              <tr className="hover:bg-slate-50 border-t-2 border-slate-300">
                <td rowSpan={6} className="py-2 px-3 font-bold border-r border-slate-200 bg-amber-50/30 align-top text-amber-950">
                  Nonparametric: Spearman's rho (ρ)
                </td>
                <td className="py-1.5 px-2 font-bold">{result.xLabel}</td>
                <td className="py-1.5 px-3 text-center border-l border-slate-100 font-bold">1.000</td>
                <td className="py-1.5 px-3 text-center border-l border-slate-100 font-black text-amber-900 bg-amber-50/20">
                  {result.spearmanRho.toFixed(3)}{result.spearmanFlag}
                </td>
              </tr>
              <tr className="text-slate-500 text-[10px]">
                <td className="py-1 px-2">Sig. (2-tailed)</td>
                <td className="py-1 px-3 text-center border-l border-slate-100">-</td>
                <td className="py-1 px-3 text-center border-l border-slate-100 font-bold text-amber-900 bg-amber-50/20">
                  {result.spearmanSig < 0.001 ? '.000' : result.spearmanSig.toFixed(3).replace('0.', '.')}
                </td>
              </tr>
              <tr className="text-slate-500 text-[10px]">
                <td className="py-1 px-2">N</td>
                <td className="py-1 px-3 text-center border-l border-slate-100">{result.n}</td>
                <td className="py-1 px-3 text-center border-l border-slate-100 bg-amber-50/20">{result.n}</td>
              </tr>

              <tr className="hover:bg-slate-50 border-t border-slate-200">
                <td className="py-1.5 px-2 font-bold">{result.yLabel}</td>
                <td className="py-1.5 px-3 text-center border-l border-slate-100 font-black text-amber-900 bg-amber-50/20">
                  {result.spearmanRho.toFixed(3)}{result.spearmanFlag}
                </td>
                <td className="py-1.5 px-3 text-center border-l border-slate-100 font-bold">1.000</td>
              </tr>
              <tr className="text-slate-500 text-[10px]">
                <td className="py-1 px-2">Sig. (2-tailed)</td>
                <td className="py-1 px-3 text-center border-l border-slate-100 font-bold text-amber-900 bg-amber-50/20">
                  {result.spearmanSig < 0.001 ? '.000' : result.spearmanSig.toFixed(3).replace('0.', '.')}
                </td>
                <td className="py-1 px-3 text-center border-l border-slate-100">-</td>
              </tr>
              <tr className="text-slate-500 text-[10px]">
                <td className="py-1 px-2">N</td>
                <td className="py-1 px-3 text-center border-l border-slate-100 bg-amber-50/20">{result.n}</td>
                <td className="py-1 px-3 text-center border-l border-slate-100">{result.n}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SPSS Significance Footnote */}
        <div className="mt-3 text-[10px] text-slate-500 font-mono space-y-0.5 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
          {result.pearsonSig < 0.01 && <p>**. Correlation is significant at the 0.01 level (2-tailed).</p>}
          {result.pearsonSig >= 0.01 && result.pearsonSig < 0.05 && <p>*. Correlation is significant at the 0.05 level (2-tailed).</p>}
          {result.pearsonSig >= 0.05 && <p>c. Correlation is not statistically significant at the 0.05 level (2-tailed).</p>}
        </div>
      </div>

      {/* 3. LINEAR REGRESSION & SCATTER PLOT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Model Summary & Coefficients */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono border-b border-slate-200 pb-2">
            Model Summary & Linear Regression
          </h4>
          <div className="grid grid-cols-3 gap-2 text-center font-mono">
            <div className="bg-slate-50 p-2 rounded-xl border border-slate-200">
              <span className="text-[9px] text-slate-400 block uppercase">R</span>
              <span className="text-sm font-black text-slate-800">{Math.abs(result.pearsonR).toFixed(3)}</span>
            </div>
            <div className="bg-cyan-50 p-2 rounded-xl border border-cyan-200">
              <span className="text-[9px] text-cyan-700 block uppercase">R Square (r²)</span>
              <span className="text-sm font-black text-cyan-900">{(result.pearsonRSquared * 100).toFixed(1)}%</span>
            </div>
            <div className="bg-slate-50 p-2 rounded-xl border border-slate-200">
              <span className="text-[9px] text-slate-400 block uppercase">Std. Error Est</span>
              <span className="text-sm font-black text-slate-800">{result.stdErrorEstimate.toFixed(3)}</span>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 font-mono text-xs space-y-1">
            <span className="text-[9px] text-slate-400 block uppercase font-bold">Persamaan Regresi Linier:</span>
            <div className="text-sm font-black text-indigo-950">
              Y = {result.slope.toFixed(3)}X {result.intercept >= 0 ? '+' : '-'} {Math.abs(result.intercept).toFixed(3)}
            </div>
            <p className="text-[10px] text-slate-500 font-sans">
              Setiap kenaikan 1 unit pada {result.xLabel} diprediksi mengubah {result.yLabel} sebesar {result.slope.toFixed(3)} unit.
            </p>
          </div>

          <div className="text-[10px] text-slate-600 bg-indigo-50/50 p-2.5 rounded-xl border border-indigo-100 font-sans">
            <strong>Kategori Guilford / Sugiyono:</strong> Hubungan korelasi tergolong <strong>{result.strengthLabel}</strong> dengan arah <strong>{result.directionLabel}</strong>.
          </div>
        </div>

        {/* Scatter Plot */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono border-b border-slate-200 pb-2 mb-2">
            Scatter Plot & Sebaran Data Responden
          </h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 15, bottom: 15, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name={result.xLabel}
                  stroke="#94a3b8"
                  tick={{ fontSize: 9 }}
                  label={{ value: result.xLabel, position: 'insideBottom', offset: -10, fontSize: 9, fontWeight: 'bold' }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={result.yLabel}
                  stroke="#94a3b8"
                  tick={{ fontSize: 9 }}
                  label={{ value: result.yLabel, angle: -90, position: 'insideLeft', fontSize: 9, fontWeight: 'bold' }}
                />
                <ZAxis type="category" dataKey="name" name="Pasien" />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter name="Responden" data={result.points} fill="#4f46e5" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4. CLINICAL INTERPRETATION CARD */}
      <div className="bg-gradient-to-r from-indigo-50/80 to-cyan-50/80 rounded-2xl border border-indigo-200/70 p-4 space-y-2">
        <div className="flex items-center gap-2 text-indigo-950 font-extrabold text-xs uppercase tracking-wider">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          Interpretasi Hasil Analisis Korelasi SPSS
        </div>
        <p className="text-xs text-slate-700 leading-relaxed font-medium">
          {result.clinicalInterpretation}
        </p>
      </div>
    </div>
  );
}
