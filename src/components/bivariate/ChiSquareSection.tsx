import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer
} from 'recharts';
import { Sparkles, AlertCircle, Copy, Check, Table, HelpCircle } from 'lucide-react';
import { CrosstabResult } from '../../lib/bivariateEngine';

interface ChiSquareSectionProps {
  result: CrosstabResult;
  onCopySpss?: () => void;
}

export default function ChiSquareSection({ result }: ChiSquareSectionProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopyTable = () => {
    const text = `SPSS Chi-Square & Crosstabs: ${result.xLabel} * ${result.yLabel}
Pearson Chi-Square: ${result.pearsonChiSquare.value.toFixed(3)}, df: ${result.pearsonChiSquare.df}, Sig (2-tailed): ${result.pearsonChiSquare.sig < 0.001 ? '< 0.001' : result.pearsonChiSquare.sig.toFixed(3)}
${result.oddsRatio ? `Odds Ratio (OR): ${result.oddsRatio.value.toFixed(3)} (95% CI: ${result.oddsRatio.ciLow.toFixed(3)} - ${result.oddsRatio.ciHigh.toFixed(3)})` : ''}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const chartData = result.xCategories.map(xCat => {
    const row: Record<string, any> = { name: xCat };
    result.yCategories.forEach(yCat => {
      row[yCat] = result.matrix[xCat]?.[yCat]?.observed || 0;
    });
    return row;
  });

  const CHART_COLORS = ['#0284c7', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#0d9488'];

  return (
    <div className="space-y-6 animate-fadeIn" id="spss-chisquare-section">
      {/* 1. SPSS CASE PROCESSING SUMMARY */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 font-mono">
            <Table className="w-3.5 h-3.5 text-indigo-600" />
            Case Processing Summary
          </h4>
          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold">
            SPSS Output Table #1
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                <th className="py-2 px-3 rowspan-2">Variabel Silang (X × Y)</th>
                <th colSpan={2} className="py-1 px-3 text-center border-l border-slate-300">Valid Cases</th>
                <th colSpan={2} className="py-1 px-3 text-center border-l border-slate-300">Missing Cases</th>
                <th colSpan={2} className="py-1 px-3 text-center border-l border-slate-300">Total Cases</th>
              </tr>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[9px]">
                <th className="py-1 px-3"></th>
                <th className="py-1 px-2 text-center border-l border-slate-200">N</th>
                <th className="py-1 px-2 text-center">Percent</th>
                <th className="py-1 px-2 text-center border-l border-slate-200">N</th>
                <th className="py-1 px-2 text-center">Percent</th>
                <th className="py-1 px-2 text-center border-l border-slate-200">N</th>
                <th className="py-1 px-2 text-center">Percent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              <tr>
                <td className="py-2 px-3 font-bold">{result.xLabel} * {result.yLabel}</td>
                <td className="py-2 px-2 text-center border-l border-slate-100 font-bold">{result.validCases}</td>
                <td className="py-2 px-2 text-center">100.0%</td>
                <td className="py-2 px-2 text-center border-l border-slate-100">0</td>
                <td className="py-2 px-2 text-center">0.0%</td>
                <td className="py-2 px-2 text-center border-l border-slate-100 font-bold">{result.grandTotal}</td>
                <td className="py-2 px-2 text-center">100.0%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. SPSS CROSSTABULATION TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <div>
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
              {result.xLabel} * {result.yLabel} Crosstabulation
            </h4>
            <p className="text-[10px] text-slate-500 font-sans">
              Tabulasi Silang Frekuensi Teramati (Count), Frekuensi Harapan (Expected Count), % Baris, % Kolom, dan % Total
            </p>
          </div>
          <button
            onClick={handleCopyTable}
            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Tersalin' : 'Salin Ringkasan'}</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                <th className="py-2 px-3" colSpan={2}>{result.xLabel}</th>
                <th colSpan={result.yCategories.length} className="py-2 px-3 text-center border-l border-slate-300">
                  {result.yLabel}
                </th>
                <th className="py-2 px-3 text-right border-l border-slate-300 bg-slate-200/50">Total</th>
              </tr>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[9px] uppercase">
                <th className="py-1 px-3">Kategori</th>
                <th className="py-1 px-2">Statistik Sel</th>
                {result.yCategories.map(yCat => (
                  <th key={yCat} className="py-1 px-3 text-center border-l border-slate-200">{yCat}</th>
                ))}
                <th className="py-1 px-3 text-right border-l border-slate-200">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800 text-[11px]">
              {result.xCategories.map(xCat => (
                <React.Fragment key={xCat}>
                  <tr className="hover:bg-slate-50/50">
                    <td rowSpan={5} className="py-2 px-3 font-bold border-r border-slate-200 bg-slate-50/70 align-top">
                      {xCat}
                    </td>
                    <td className="py-1 px-2 text-slate-500 text-[10px]">Count</td>
                    {result.yCategories.map(yCat => (
                      <td key={yCat} className="py-1 px-3 text-center font-bold border-l border-slate-100">
                        {result.matrix[xCat]?.[yCat]?.observed ?? 0}
                      </td>
                    ))}
                    <td className="py-1 px-3 text-right font-black border-l border-slate-200 bg-slate-50">
                      {result.rowTotals[xCat]}
                    </td>
                  </tr>
                  <tr className="text-slate-500 text-[10px] bg-slate-50/30">
                    <td className="py-1 px-2">Expected Count</td>
                    {result.yCategories.map(yCat => (
                      <td key={yCat} className="py-1 px-3 text-center border-l border-slate-100">
                        {(result.matrix[xCat]?.[yCat]?.expected ?? 0).toFixed(1)}
                      </td>
                    ))}
                    <td className="py-1 px-3 text-right border-l border-slate-200 bg-slate-50">
                      {result.rowTotals[xCat].toFixed(1)}
                    </td>
                  </tr>
                  <tr className="text-slate-600 text-[10px]">
                    <td className="py-1 px-2">% within {result.xLabel}</td>
                    {result.yCategories.map(yCat => (
                      <td key={yCat} className="py-1 px-3 text-center border-l border-slate-100">
                        {(result.matrix[xCat]?.[yCat]?.rowPercent ?? 0).toFixed(1)}%
                      </td>
                    ))}
                    <td className="py-1 px-3 text-right border-l border-slate-200 bg-slate-50 font-bold">100.0%</td>
                  </tr>
                  <tr className="text-slate-600 text-[10px] bg-slate-50/30">
                    <td className="py-1 px-2">% within {result.yLabel}</td>
                    {result.yCategories.map(yCat => (
                      <td key={yCat} className="py-1 px-3 text-center border-l border-slate-100">
                        {(result.matrix[xCat]?.[yCat]?.colPercent ?? 0).toFixed(1)}%
                      </td>
                    ))}
                    <td className="py-1 px-3 text-right border-l border-slate-200 bg-slate-50 font-bold">
                      {result.grandTotal > 0 ? ((result.rowTotals[xCat] / result.grandTotal) * 100).toFixed(1) : 0}%
                    </td>
                  </tr>
                  <tr className="text-slate-600 text-[10px]">
                    <td className="py-1 px-2">% of Total</td>
                    {result.yCategories.map(yCat => (
                      <td key={yCat} className="py-1 px-3 text-center border-l border-slate-100">
                        {(result.matrix[xCat]?.[yCat]?.totalPercent ?? 0).toFixed(1)}%
                      </td>
                    ))}
                    <td className="py-1 px-3 text-right border-l border-slate-200 bg-slate-50 font-bold">
                      {result.grandTotal > 0 ? ((result.rowTotals[xCat] / result.grandTotal) * 100).toFixed(1) : 0}%
                    </td>
                  </tr>
                </React.Fragment>
              ))}

              {/* Total Row */}
              <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                <td rowSpan={4} className="py-2 px-3 border-r border-slate-200 align-top uppercase text-[10px]">
                  Total
                </td>
                <td className="py-1 px-2 text-slate-700 text-[10px]">Count</td>
                {result.yCategories.map(yCat => (
                  <td key={yCat} className="py-1 px-3 text-center border-l border-slate-200">
                    {result.colTotals[yCat]}
                  </td>
                ))}
                <td className="py-1 px-3 text-right border-l border-slate-300 text-indigo-950 font-black">
                  {result.grandTotal}
                </td>
              </tr>
              <tr className="bg-slate-100 text-slate-600 text-[10px]">
                <td className="py-1 px-2">Expected Count</td>
                {result.yCategories.map(yCat => (
                  <td key={yCat} className="py-1 px-3 text-center border-l border-slate-200">
                    {result.colTotals[yCat].toFixed(1)}
                  </td>
                ))}
                <td className="py-1 px-3 text-right border-l border-slate-300 font-black">
                  {result.grandTotal.toFixed(1)}
                </td>
              </tr>
              <tr className="bg-slate-100 text-slate-600 text-[10px]">
                <td className="py-1 px-2">% within {result.xLabel}</td>
                {result.yCategories.map(yCat => (
                  <td key={yCat} className="py-1 px-3 text-center border-l border-slate-200">
                    {result.grandTotal > 0 ? ((result.colTotals[yCat] / result.grandTotal) * 100).toFixed(1) : 0}%
                  </td>
                ))}
                <td className="py-1 px-3 text-right border-l border-slate-300 font-black">100.0%</td>
              </tr>
              <tr className="bg-slate-100 text-slate-600 text-[10px]">
                <td className="py-1 px-2">% of Total</td>
                {result.yCategories.map(yCat => (
                  <td key={yCat} className="py-1 px-3 text-center border-l border-slate-200">
                    {result.grandTotal > 0 ? ((result.colTotals[yCat] / result.grandTotal) * 100).toFixed(1) : 0}%
                  </td>
                ))}
                <td className="py-1 px-3 text-right border-l border-slate-300 font-black text-indigo-950">100.0%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. SPSS CHI-SQUARE TESTS OUTPUT TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
            Chi-Square Tests
          </h4>
          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold">
            SPSS Output Table #3
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                <th className="py-2 px-3">Uji Statistik</th>
                <th className="py-2 px-3 text-right">Value</th>
                <th className="py-2 px-3 text-center">df</th>
                <th className="py-2 px-3 text-center">Asymptotic Sig. (2-sided)</th>
                {result.is2x2 && <th className="py-2 px-3 text-center">Exact Sig. (2-sided)</th>}
                {result.is2x2 && <th className="py-2 px-3 text-center">Exact Sig. (1-sided)</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              <tr className="hover:bg-slate-50 font-bold bg-cyan-50/20">
                <td className="py-2 px-3 text-indigo-950">Pearson Chi-Square</td>
                <td className="py-2 px-3 text-right font-black">{result.pearsonChiSquare.value.toFixed(3)}ᵃ</td>
                <td className="py-2 px-3 text-center">{result.pearsonChiSquare.df}</td>
                <td className="py-2 px-3 text-center font-bold">
                  {result.pearsonChiSquare.sig < 0.001 ? '.000' : result.pearsonChiSquare.sig.toFixed(3).replace('0.', '.')}
                </td>
                {result.is2x2 && <td className="py-2 px-3 text-center text-slate-400">-</td>}
                {result.is2x2 && <td className="py-2 px-3 text-center text-slate-400">-</td>}
              </tr>

              {result.continuityCorrection && (
                <tr className="hover:bg-slate-50">
                  <td className="py-2 px-3">Continuity Correctionᵇ (Yates)</td>
                  <td className="py-2 px-3 text-right">{result.continuityCorrection.value.toFixed(3)}</td>
                  <td className="py-2 px-3 text-center">{result.continuityCorrection.df}</td>
                  <td className="py-2 px-3 text-center font-bold">
                    {result.continuityCorrection.sig < 0.001 ? '.000' : result.continuityCorrection.sig.toFixed(3).replace('0.', '.')}
                  </td>
                  {result.is2x2 && <td className="py-2 px-3 text-center text-slate-400">-</td>}
                  {result.is2x2 && <td className="py-2 px-3 text-center text-slate-400">-</td>}
                </tr>
              )}

              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3">Likelihood Ratio</td>
                <td className="py-2 px-3 text-right">{result.likelihoodRatio.value.toFixed(3)}</td>
                <td className="py-2 px-3 text-center">{result.likelihoodRatio.df}</td>
                <td className="py-2 px-3 text-center">
                  {result.likelihoodRatio.sig < 0.001 ? '.000' : result.likelihoodRatio.sig.toFixed(3).replace('0.', '.')}
                </td>
                {result.is2x2 && <td className="py-2 px-3 text-center text-slate-400">-</td>}
                {result.is2x2 && <td className="py-2 px-3 text-center text-slate-400">-</td>}
              </tr>

              {result.fisherExact && (
                <tr className="hover:bg-slate-50 bg-amber-50/20">
                  <td className="py-2 px-3 font-semibold text-amber-900">Fisher's Exact Test</td>
                  <td className="py-2 px-3 text-right text-slate-400">-</td>
                  <td className="py-2 px-3 text-center text-slate-400">-</td>
                  <td className="py-2 px-3 text-center text-slate-400">-</td>
                  <td className="py-2 px-3 text-center font-bold text-amber-900">
                    {result.fisherExact.twoSidedSig < 0.001 ? '.000' : result.fisherExact.twoSidedSig.toFixed(3).replace('0.', '.')}
                  </td>
                  <td className="py-2 px-3 text-center text-slate-700">
                    {result.fisherExact.oneSidedSig < 0.001 ? '.000' : result.fisherExact.oneSidedSig.toFixed(3).replace('0.', '.')}
                  </td>
                </tr>
              )}

              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3">Linear-by-Linear Association</td>
                <td className="py-2 px-3 text-right">{result.linearByLinear.value.toFixed(3)}</td>
                <td className="py-2 px-3 text-center">{result.linearByLinear.df}</td>
                <td className="py-2 px-3 text-center">
                  {result.linearByLinear.sig < 0.001 ? '.000' : result.linearByLinear.sig.toFixed(3).replace('0.', '.')}
                </td>
                {result.is2x2 && <td className="py-2 px-3 text-center text-slate-400">-</td>}
                {result.is2x2 && <td className="py-2 px-3 text-center text-slate-400">-</td>}
              </tr>

              <tr className="bg-slate-50 font-bold">
                <td className="py-2 px-3">N of Valid Cases</td>
                <td className="py-2 px-3 text-right">{result.grandTotal}</td>
                <td className="py-2 px-3 text-center">-</td>
                <td className="py-2 px-3 text-center">-</td>
                {result.is2x2 && <td className="py-2 px-3 text-center">-</td>}
                {result.is2x2 && <td className="py-2 px-3 text-center">-</td>}
              </tr>
            </tbody>
          </table>
        </div>

        {/* SPSS Footnotes */}
        <div className="mt-3 text-[10px] text-slate-500 font-mono space-y-1 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
          <p>
            a. {result.cellsWithExpLessThan5Count} cells ({result.cellsWithExpLessThan5Percent.toFixed(1)}%) have expected count less than 5. The minimum expected count is {result.minExpectedCellCount.toFixed(2)}.
          </p>
          {result.continuityCorrection && (
            <p>b. Computed only for a 2x2 table.</p>
          )}
        </div>
      </div>

      {/* 4. RISK ESTIMATE TABLE (2x2) & SYMMETRIC MEASURES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {result.is2x2 && result.oddsRatio ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
              <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
                Risk Estimate (Odds Ratio)
              </h4>
              <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">
                SPSS Risk Output
              </span>
            </div>
            <table className="w-full text-xs text-left border-collapse font-mono">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[9px] uppercase">
                  <th className="py-1.5 px-2">Ukuran Risiko</th>
                  <th className="py-1.5 px-2 text-right">Value</th>
                  <th className="py-1.5 px-2 text-center" colSpan={2}>95% Confidence Interval</th>
                </tr>
                <tr className="text-[9px] text-slate-500 bg-slate-50">
                  <th></th>
                  <th></th>
                  <th className="text-center">Lower</th>
                  <th className="text-center">Upper</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800 text-[10px]">
                <tr className="font-bold">
                  <td className="py-1.5 px-2">Odds Ratio for {result.xLabel} ({result.xCategories[0]} / {result.xCategories[1]})</td>
                  <td className="py-1.5 px-2 text-right font-black text-indigo-900">{result.oddsRatio.value.toFixed(3)}</td>
                  <td className="py-1.5 px-2 text-center">{result.oddsRatio.ciLow.toFixed(3)}</td>
                  <td className="py-1.5 px-2 text-center">{result.oddsRatio.ciHigh.toFixed(3)}</td>
                </tr>
                {result.relativeRiskRow1 && (
                  <tr>
                    <td className="py-1.5 px-2">{result.relativeRiskRow1.label}</td>
                    <td className="py-1.5 px-2 text-right">{result.relativeRiskRow1.value.toFixed(3)}</td>
                    <td className="py-1.5 px-2 text-center">{result.relativeRiskRow1.ciLow.toFixed(3)}</td>
                    <td className="py-1.5 px-2 text-center">{result.relativeRiskRow1.ciHigh.toFixed(3)}</td>
                  </tr>
                )}
                {result.relativeRiskRow2 && (
                  <tr>
                    <td className="py-1.5 px-2">{result.relativeRiskRow2.label}</td>
                    <td className="py-1.5 px-2 text-right">{result.relativeRiskRow2.value.toFixed(3)}</td>
                    <td className="py-1.5 px-2 text-center">{result.relativeRiskRow2.ciLow.toFixed(3)}</td>
                    <td className="py-1.5 px-2 text-center">{result.relativeRiskRow2.ciHigh.toFixed(3)}</td>
                  </tr>
                )}
                <tr className="bg-slate-50 font-bold">
                  <td className="py-1.5 px-2">N of Valid Cases</td>
                  <td className="py-1.5 px-2 text-right">{result.grandTotal}</td>
                  <td className="py-1.5 px-2 text-center">-</td>
                  <td className="py-1.5 px-2 text-center">-</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono border-b border-slate-200 pb-2 mb-2">
              Distribusi Grafik Bivariat
            </h4>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 'bold' }} stroke="#94a3b8" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 9 }} stroke="#94a3b8" />
                  <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} />
                  {result.yCategories.map((yCat, idx) => (
                    <Bar key={yCat} dataKey={yCat} fill={CHART_COLORS[idx % CHART_COLORS.length]} radius={[3, 3, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Symmetric Measures */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
              Symmetric Measures
            </h4>
            <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">
              SPSS Measures Output
            </span>
          </div>
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[9px] uppercase">
                <th className="py-1.5 px-2">Koefisien Simetris</th>
                <th className="py-1.5 px-2 text-right">Value</th>
                <th className="py-1.5 px-2 text-center">Approximate Sig.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[10px]">
              {result.phi !== undefined && (
                <tr>
                  <td className="py-1.5 px-2">Phi (φ)</td>
                  <td className="py-1.5 px-2 text-right font-bold">{result.phi.toFixed(3)}</td>
                  <td className="py-1.5 px-2 text-center">
                    {result.approxSig < 0.001 ? '.000' : result.approxSig.toFixed(3).replace('0.', '.')}
                  </td>
                </tr>
              )}
              {result.cramersV !== undefined && (
                <tr>
                  <td className="py-1.5 px-2">Cramer's V</td>
                  <td className="py-1.5 px-2 text-right font-bold">{result.cramersV.toFixed(3)}</td>
                  <td className="py-1.5 px-2 text-center">
                    {result.approxSig < 0.001 ? '.000' : result.approxSig.toFixed(3).replace('0.', '.')}
                  </td>
                </tr>
              )}
              {result.contingencyCoefficient !== undefined && (
                <tr>
                  <td className="py-1.5 px-2">Contingency Coefficient</td>
                  <td className="py-1.5 px-2 text-right font-bold">{result.contingencyCoefficient.toFixed(3)}</td>
                  <td className="py-1.5 px-2 text-center">
                    {result.approxSig < 0.001 ? '.000' : result.approxSig.toFixed(3).replace('0.', '.')}
                  </td>
                </tr>
              )}
              <tr className="bg-slate-50 font-bold">
                <td className="py-1.5 px-2">N of Valid Cases</td>
                <td className="py-1.5 px-2 text-right">{result.grandTotal}</td>
                <td className="py-1.5 px-2 text-center">-</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. CLINICAL INTERPRETATION CARD */}
      <div className="bg-gradient-to-r from-indigo-50/80 to-cyan-50/80 rounded-2xl border border-indigo-200/70 p-4 space-y-2">
        <div className="flex items-center gap-2 text-indigo-950 font-extrabold text-xs uppercase tracking-wider">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          Interpretasi Epidemiologi & Kaidah Pengambilan Keputusan SPSS
        </div>
        <p className="text-xs text-slate-700 leading-relaxed font-medium">
          {result.clinicalInterpretation}
        </p>
        <div className="pt-2 border-t border-indigo-200/50 text-xs text-slate-600 font-semibold flex items-start gap-1.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span><strong>Rekomendasi Klinis:</strong> {result.recommendationNote}</span>
        </div>
      </div>
    </div>
  );
}
