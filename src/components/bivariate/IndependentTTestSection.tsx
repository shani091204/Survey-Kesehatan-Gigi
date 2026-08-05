import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer
} from 'recharts';
import { Sparkles, AlertCircle, Copy, Check, Table, Activity } from 'lucide-react';
import { IndependentTTestResult } from '../../lib/bivariateEngine';

interface IndependentTTestSectionProps {
  result: IndependentTTestResult;
}

export default function IndependentTTestSection({ result }: IndependentTTestSectionProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopyTable = () => {
    const text = `SPSS Independent Samples T-Test: ${result.testLabel} by ${result.groupingLabel}
Group 1 (${result.groupStats[0].category}): Mean = ${result.groupStats[0].mean}, SD = ${result.groupStats[0].stdDev} (N=${result.groupStats[0].n})
Group 2 (${result.groupStats[1].category}): Mean = ${result.groupStats[1].mean}, SD = ${result.groupStats[1].stdDev} (N=${result.groupStats[1].n})
Levene's Test F = ${result.leveneF}, Sig = ${result.leveneSig} (${result.equalVariancesAssumed ? 'Equal variances assumed' : 'Equal variances not assumed'})
t = ${result.equalVariancesAssumed ? result.equalVar.t : result.unequalVar.t}, df = ${result.equalVariancesAssumed ? result.equalVar.df : result.unequalVar.df}, Sig (2-tailed) = ${result.equalVariancesAssumed ? result.equalVar.sig2Tailed : result.unequalVar.sig2Tailed}
Mann-Whitney U = ${result.mannWhitney.u}, W = ${result.mannWhitney.w}, Z = ${result.mannWhitney.z}, Asymp Sig = ${result.mannWhitney.asympSig2Tailed}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const chartData = [
    {
      name: result.groupStats[0].category,
      mean: result.groupStats[0].mean,
      stdDev: result.groupStats[0].stdDev,
      count: result.groupStats[0].n
    },
    {
      name: result.groupStats[1].category,
      mean: result.groupStats[1].mean,
      stdDev: result.groupStats[1].stdDev,
      count: result.groupStats[1].n
    }
  ];

  return (
    <div className="space-y-6 animate-fadeIn" id="spss-independent-ttest-section">
      {/* 1. SPSS GROUP STATISTICS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <div>
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Table className="w-3.5 h-3.5 text-indigo-600" />
              Group Statistics
            </h4>
            <p className="text-[10px] text-slate-500 font-sans">
              Statistik Deskriptif Sampel Berdasarkan Variabel Pengelompok ({result.groupingLabel})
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
                <th className="py-2 px-3">Variabel Uji</th>
                <th className="py-2 px-3">{result.groupingLabel}</th>
                <th className="py-2 px-3 text-center">N</th>
                <th className="py-2 px-3 text-right">Mean</th>
                <th className="py-2 px-3 text-right">Std. Deviation</th>
                <th className="py-2 px-3 text-right">Std. Error Mean</th>
                <th className="py-2 px-3 text-center">Median (IQR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[11px]">
              {result.groupStats.map((g, idx) => (
                <tr key={g.category} className="hover:bg-slate-50">
                  {idx === 0 && (
                    <td rowSpan={2} className="py-2 px-3 font-bold border-r border-slate-200 bg-slate-50/70 align-top">
                      {result.testLabel}
                    </td>
                  )}
                  <td className="py-2 px-3 font-bold text-indigo-950">{g.category}</td>
                  <td className="py-2 px-3 text-center font-bold">{g.n}</td>
                  <td className="py-2 px-3 text-right font-black text-cyan-900">{g.mean.toFixed(3)}</td>
                  <td className="py-2 px-3 text-right">{g.stdDev.toFixed(3)}</td>
                  <td className="py-2 px-3 text-right text-slate-600">{g.stdErrorMean.toFixed(3)}</td>
                  <td className="py-2 px-3 text-center text-slate-500">{g.median} ({g.iqr})</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. SPSS INDEPENDENT SAMPLES TEST TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
            Independent Samples Test
          </h4>
          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold">
            SPSS Output Table #2
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                <th className="py-2 px-3" colSpan={2} rowSpan={2}>Variabel & Asumsi Varians</th>
                <th colSpan={2} className="py-1 px-3 text-center border-l border-slate-300">
                  Levene's Test for Equality of Variances
                </th>
                <th colSpan={7} className="py-1 px-3 text-center border-l border-slate-300">
                  t-test for Equality of Means
                </th>
              </tr>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[9px] uppercase">
                <th className="py-1 px-2 text-center border-l border-slate-200">F</th>
                <th className="py-1 px-2 text-center">Sig.</th>
                <th className="py-1 px-2 text-right border-l border-slate-200">t</th>
                <th className="py-1 px-2 text-center">df</th>
                <th className="py-1 px-2 text-center">Sig. (2-tailed)</th>
                <th className="py-1 px-2 text-right">Mean Diff</th>
                <th className="py-1 px-2 text-right">Std. Error Diff</th>
                <th className="py-1 px-2 text-center">95% CI Lower</th>
                <th className="py-1 px-2 text-center">95% CI Upper</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[11px]">
              {/* Row 1: Equal variances assumed */}
              <tr className={`hover:bg-slate-50 ${result.equalVariancesAssumed ? 'bg-cyan-50/30 font-semibold' : ''}`}>
                <td rowSpan={2} className="py-2 px-3 font-bold border-r border-slate-200 bg-slate-50/70 align-top">
                  {result.testLabel}
                </td>
                <td className="py-2 px-2 text-slate-700 text-[10px]">
                  Equal variances assumed {result.equalVariancesAssumed && '✓ (Terpilih)'}
                </td>
                <td className="py-2 px-2 text-center border-l border-slate-100 font-bold">{result.leveneF.toFixed(3)}</td>
                <td className="py-2 px-2 text-center font-bold">
                  {result.leveneSig < 0.001 ? '.000' : result.leveneSig.toFixed(3).replace('0.', '.')}
                </td>
                <td className="py-2 px-2 text-right border-l border-slate-100 font-black text-indigo-950">
                  {result.equalVar.t.toFixed(3)}
                </td>
                <td className="py-2 px-2 text-center">{result.equalVar.df}</td>
                <td className="py-2 px-2 text-center font-black text-indigo-900">
                  {result.equalVar.sig2Tailed < 0.001 ? '.000' : result.equalVar.sig2Tailed.toFixed(3).replace('0.', '.')}
                </td>
                <td className="py-2 px-2 text-right">{result.equalVar.meanDiff.toFixed(3)}</td>
                <td className="py-2 px-2 text-right text-slate-600">{result.equalVar.stdErrorDiff.toFixed(3)}</td>
                <td className="py-2 px-2 text-center text-slate-600">{result.equalVar.ci95Low.toFixed(3)}</td>
                <td className="py-2 px-2 text-center text-slate-600">{result.equalVar.ci95High.toFixed(3)}</td>
              </tr>

              {/* Row 2: Equal variances not assumed (Welch) */}
              <tr className={`hover:bg-slate-50 ${!result.equalVariancesAssumed ? 'bg-amber-50/30 font-semibold' : ''}`}>
                <td className="py-2 px-2 text-slate-700 text-[10px]">
                  Equal variances not assumed {!result.equalVariancesAssumed && '✓ (Terpilih)'}
                </td>
                <td className="py-2 px-2 text-center border-l border-slate-100 text-slate-400">-</td>
                <td className="py-2 px-2 text-center text-slate-400">-</td>
                <td className="py-2 px-2 text-right border-l border-slate-100 font-black text-amber-950">
                  {result.unequalVar.t.toFixed(3)}
                </td>
                <td className="py-2 px-2 text-center">{result.unequalVar.df.toFixed(2)}</td>
                <td className="py-2 px-2 text-center font-black text-amber-900">
                  {result.unequalVar.sig2Tailed < 0.001 ? '.000' : result.unequalVar.sig2Tailed.toFixed(3).replace('0.', '.')}
                </td>
                <td className="py-2 px-2 text-right">{result.unequalVar.meanDiff.toFixed(3)}</td>
                <td className="py-2 px-2 text-right text-slate-600">{result.unequalVar.stdErrorDiff.toFixed(3)}</td>
                <td className="py-2 px-2 text-center text-slate-600">{result.unequalVar.ci95Low.toFixed(3)}</td>
                <td className="py-2 px-2 text-center text-slate-600">{result.unequalVar.ci95High.toFixed(3)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-3 text-[10px] text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex items-start gap-2 font-sans">
          <Activity className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
          <span>
            <strong>Panduan Keputusan SPSS:</strong> Levene's Test menghasilkan p-value = <strong>{result.leveneSig.toFixed(3)}</strong>. {result.equalVariancesAssumed ? 'Karena p ≥ 0.05, maka varians kedua kelompok homogen sehingga digunakan baris "Equal variances assumed".' : 'Karena p < 0.05, maka varians tidak homogen sehingga digunakan baris "Equal variances not assumed" (Welch-Satterthwaite).'}
          </span>
        </div>
      </div>

      {/* 3. SPSS NONPARAMETRIC ALTERNATIVE: MANN-WHITNEY U TEST */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Ranks Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
              Mann-Whitney U Test: Ranks
            </h4>
            <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">
              Nonparametric Table
            </span>
          </div>
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[9px] uppercase">
                <th className="py-1.5 px-2">Variabel Uji</th>
                <th className="py-1.5 px-2">{result.groupingLabel}</th>
                <th className="py-1.5 px-2 text-center">N</th>
                <th className="py-1.5 px-2 text-right">Mean Rank</th>
                <th className="py-1.5 px-2 text-right">Sum of Ranks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[10px]">
              <tr>
                <td rowSpan={3} className="py-1.5 px-2 font-bold border-r border-slate-200 bg-slate-50/50 align-top">
                  {result.testLabel}
                </td>
                <td className="py-1.5 px-2 font-bold">{result.groupStats[0].category}</td>
                <td className="py-1.5 px-2 text-center">{result.groupStats[0].n}</td>
                <td className="py-1.5 px-2 text-right font-bold text-indigo-900">{result.mannWhitney.group1MeanRank.toFixed(2)}</td>
                <td className="py-1.5 px-2 text-right">{result.mannWhitney.group1RankSum.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="py-1.5 px-2 font-bold">{result.groupStats[1].category}</td>
                <td className="py-1.5 px-2 text-center">{result.groupStats[1].n}</td>
                <td className="py-1.5 px-2 text-right font-bold text-indigo-900">{result.mannWhitney.group2MeanRank.toFixed(2)}</td>
                <td className="py-1.5 px-2 text-right">{result.mannWhitney.group2RankSum.toFixed(2)}</td>
              </tr>
              <tr className="bg-slate-50 font-bold">
                <td className="py-1.5 px-2 uppercase">Total</td>
                <td className="py-1.5 px-2 text-center">{result.totalN}</td>
                <td className="py-1.5 px-2 text-right">-</td>
                <td className="py-1.5 px-2 text-right">-</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Test Statistics Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
              Test Statisticsᵃ (Mann-Whitney U)
            </h4>
            <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">
              SPSS Test Statistics
            </span>
          </div>
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[9px] uppercase">
                <th className="py-1.5 px-2">Parameter Uji Non-Parametrik</th>
                <th className="py-1.5 px-2 text-right">{result.testLabel}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[10px]">
              <tr>
                <td className="py-1.5 px-2 font-bold">Mann-Whitney U</td>
                <td className="py-1.5 px-2 text-right font-black text-indigo-950">{result.mannWhitney.u.toFixed(3)}</td>
              </tr>
              <tr>
                <td className="py-1.5 px-2 font-bold">Wilcoxon W</td>
                <td className="py-1.5 px-2 text-right font-black text-indigo-950">{result.mannWhitney.w.toFixed(3)}</td>
              </tr>
              <tr>
                <td className="py-1.5 px-2 font-bold">Z</td>
                <td className="py-1.5 px-2 text-right font-black text-indigo-950">{result.mannWhitney.z.toFixed(3)}</td>
              </tr>
              <tr className="bg-cyan-50/40">
                <td className="py-1.5 px-2 font-black text-cyan-950">Asymp. Sig. (2-tailed)</td>
                <td className="py-1.5 px-2 text-right font-black text-cyan-950">
                  {result.mannWhitney.asympSig2Tailed < 0.001 ? '.000' : result.mannWhitney.asympSig2Tailed.toFixed(3).replace('0.', '.')}
                </td>
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-[9px] text-slate-400 font-mono">
            a. Grouping Variable: {result.groupingLabel} ({result.groupStats[0].category}, {result.groupStats[1].category})
          </p>
        </div>
      </div>

      {/* 4. CLINICAL INTERPRETATION CARD */}
      <div className="bg-gradient-to-r from-indigo-50/80 to-cyan-50/80 rounded-2xl border border-indigo-200/70 p-4 space-y-2">
        <div className="flex items-center gap-2 text-indigo-950 font-extrabold text-xs uppercase tracking-wider">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          Interpretasi Uji Beda Dua Kelompok SPSS
        </div>
        <p className="text-xs text-slate-700 leading-relaxed font-medium">
          {result.clinicalInterpretation}
        </p>
      </div>
    </div>
  );
}
