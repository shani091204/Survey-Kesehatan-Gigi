import React from 'react';
import { Sparkles, Copy, Check, Table, ArrowLeftRight } from 'lucide-react';
import { PairedSamplesResult } from '../../lib/bivariateEngine';

interface PairedSamplesSectionProps {
  result: PairedSamplesResult;
}

export default function PairedSamplesSection({ result }: PairedSamplesSectionProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopyTable = () => {
    const text = `SPSS Paired Samples T-Test & Wilcoxon: ${result.var1Label} - ${result.var2Label}
Pair 1: ${result.var1Label} (Mean=${result.var1Mean}, SD=${result.var1StdDev}) & ${result.var2Label} (Mean=${result.var2Mean}, SD=${result.var2StdDev})
Paired Correlation r = ${result.correlation}, Sig = ${result.corrSig}
Mean Difference = ${result.meanDiff}, Std Dev Diff = ${result.stdDevDiff}, t = ${result.t}, df = ${result.df}, Sig (2-tailed) = ${result.sig2Tailed < 0.001 ? '< 0.001' : result.sig2Tailed}
Wilcoxon Signed Ranks: Z = ${result.wilcoxon.z}, Asymp Sig = ${result.wilcoxon.asympSig2Tailed}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="spss-paired-samples-section">
      {/* 1. SPSS PAIRED SAMPLES STATISTICS */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <div>
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono flex items-center gap-1.5">
              <Table className="w-3.5 h-3.5 text-indigo-600" />
              Paired Samples Statistics
            </h4>
            <p className="text-[10px] text-slate-500 font-sans">
              Statistik Deskriptif Sampel Berpasangan (Pre vs Post / Variabel 1 vs Variabel 2)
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
                <th className="py-2 px-3" colSpan={2}>Pasangan Variabel</th>
                <th className="py-2 px-3 text-right">Mean</th>
                <th className="py-2 px-3 text-center">N</th>
                <th className="py-2 px-3 text-right">Std. Deviation</th>
                <th className="py-2 px-3 text-right">Std. Error Mean</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[11px]">
              <tr className="hover:bg-slate-50">
                <td rowSpan={2} className="py-2 px-3 font-bold border-r border-slate-200 bg-slate-50/70 align-top">
                  Pair 1
                </td>
                <td className="py-2 px-3 font-bold text-indigo-950">{result.var1Label}</td>
                <td className="py-2 px-3 text-right font-black text-cyan-900">{result.var1Mean.toFixed(3)}</td>
                <td className="py-2 px-3 text-center font-bold">{result.n}</td>
                <td className="py-2 px-3 text-right">{result.var1StdDev.toFixed(3)}</td>
                <td className="py-2 px-3 text-right text-slate-600">{result.var1StdError.toFixed(3)}</td>
              </tr>
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 font-bold text-indigo-950">{result.var2Label}</td>
                <td className="py-2 px-3 text-right font-black text-cyan-900">{result.var2Mean.toFixed(3)}</td>
                <td className="py-2 px-3 text-center font-bold">{result.n}</td>
                <td className="py-2 px-3 text-right">{result.var2StdDev.toFixed(3)}</td>
                <td className="py-2 px-3 text-right text-slate-600">{result.var2StdError.toFixed(3)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. SPSS PAIRED SAMPLES CORRELATIONS */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
            Paired Samples Correlations
          </h4>
          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold">
            SPSS Output Table #2
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                <th className="py-2 px-3">Pasangan</th>
                <th className="py-2 px-3">Variabel 1 & Variabel 2</th>
                <th className="py-2 px-3 text-center">N</th>
                <th className="py-2 px-3 text-right">Correlation (r)</th>
                <th className="py-2 px-3 text-center">Sig. (2-tailed)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[11px]">
              <tr className="hover:bg-slate-50">
                <td className="py-2 px-3 font-bold text-slate-700">Pair 1</td>
                <td className="py-2 px-3 font-bold text-indigo-950">{result.var1Label} & {result.var2Label}</td>
                <td className="py-2 px-3 text-center font-bold">{result.n}</td>
                <td className="py-2 px-3 text-right font-black text-cyan-900">{result.correlation.toFixed(3)}</td>
                <td className="py-2 px-3 text-center font-bold">
                  {result.corrSig < 0.001 ? '.000' : result.corrSig.toFixed(3).replace('0.', '.')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. SPSS PAIRED SAMPLES TEST TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-3">
          <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
            Paired Samples Test (Uji T-Berpasangan)
          </h4>
          <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono font-bold">
            SPSS Output Table #3
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-300 text-[10px] uppercase">
                <th className="py-2 px-3" rowSpan={2}>Pasangan</th>
                <th colSpan={5} className="py-1 px-3 text-center border-l border-slate-300">
                  Paired Differences (Selisih Berpasangan)
                </th>
                <th className="py-1 px-3 text-right border-l border-slate-300" rowSpan={2}>t</th>
                <th className="py-1 px-3 text-center border-l border-slate-300" rowSpan={2}>df</th>
                <th className="py-1 px-3 text-center border-l border-slate-300" rowSpan={2}>Sig. (2-tailed)</th>
              </tr>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200 text-[9px] uppercase">
                <th className="py-1 px-2 text-right border-l border-slate-200">Mean Diff</th>
                <th className="py-1 px-2 text-right">Std. Deviation</th>
                <th className="py-1 px-2 text-right">Std. Error Mean</th>
                <th className="py-1 px-2 text-center">95% CI Lower</th>
                <th className="py-1 px-2 text-center">95% CI Upper</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[11px]">
              <tr className="hover:bg-slate-50 bg-cyan-50/20 font-semibold">
                <td className="py-2 px-3 font-bold text-indigo-950">
                  Pair 1: {result.var1Label} - {result.var2Label}
                </td>
                <td className="py-2 px-2 text-right font-black text-indigo-950 border-l border-slate-100">
                  {result.meanDiff.toFixed(3)}
                </td>
                <td className="py-2 px-2 text-right text-slate-700">{result.stdDevDiff.toFixed(3)}</td>
                <td className="py-2 px-2 text-right text-slate-600">{result.stdErrorMeanDiff.toFixed(3)}</td>
                <td className="py-2 px-2 text-center text-slate-600">{result.ci95LowDiff.toFixed(3)}</td>
                <td className="py-2 px-2 text-center text-slate-600">{result.ci95HighDiff.toFixed(3)}</td>
                <td className="py-2 px-2 text-right border-l border-slate-100 font-black text-indigo-950">
                  {result.t.toFixed(3)}
                </td>
                <td className="py-2 px-2 text-center border-l border-slate-100 font-bold">{result.df}</td>
                <td className="py-2 px-2 text-center border-l border-slate-100 font-black text-indigo-900">
                  {result.sig2Tailed < 0.001 ? '.000' : result.sig2Tailed.toFixed(3).replace('0.', '.')}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. SPSS NONPARAMETRIC PAIRED: WILCOXON SIGNED-RANK TEST */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Ranks Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider font-mono">
              Wilcoxon Signed Ranks Test: Ranks
            </h4>
            <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">
              Nonparametric Ranks
            </span>
          </div>
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[9px] uppercase">
                <th className="py-1.5 px-2">Kategori Selisih ({result.var2Label} - {result.var1Label})</th>
                <th className="py-1.5 px-2 text-center">N</th>
                <th className="py-1.5 px-2 text-right">Mean Rank</th>
                <th className="py-1.5 px-2 text-right">Sum of Ranks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[10px]">
              <tr>
                <td className="py-1.5 px-2 font-bold text-rose-900">Negative Ranksᵃ ({result.var2Label} &lt; {result.var1Label})</td>
                <td className="py-1.5 px-2 text-center font-bold">{result.wilcoxon.negativeRanksN}</td>
                <td className="py-1.5 px-2 text-right">{result.wilcoxon.negativeMeanRank.toFixed(2)}</td>
                <td className="py-1.5 px-2 text-right">{result.wilcoxon.negativeSumRanks.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="py-1.5 px-2 font-bold text-emerald-900">Positive Ranksᵇ ({result.var2Label} &gt; {result.var1Label})</td>
                <td className="py-1.5 px-2 text-center font-bold">{result.wilcoxon.positiveRanksN}</td>
                <td className="py-1.5 px-2 text-right">{result.wilcoxon.positiveMeanRank.toFixed(2)}</td>
                <td className="py-1.5 px-2 text-right">{result.wilcoxon.positiveSumRanks.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="py-1.5 px-2 text-slate-500">Tiesᶜ ({result.var2Label} = {result.var1Label})</td>
                <td className="py-1.5 px-2 text-center text-slate-500">{result.wilcoxon.tiesN}</td>
                <td className="py-1.5 px-2 text-right text-slate-400">-</td>
                <td className="py-1.5 px-2 text-right text-slate-400">-</td>
              </tr>
              <tr className="bg-slate-50 font-bold">
                <td className="py-1.5 px-2 uppercase">Total</td>
                <td className="py-1.5 px-2 text-center">{result.wilcoxon.totalN}</td>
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
              Test Statisticsᵃ (Wilcoxon)
            </h4>
            <span className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono font-bold">
              SPSS Test Statistics
            </span>
          </div>
          <table className="w-full text-xs text-left border-collapse font-mono">
            <thead>
              <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[9px] uppercase">
                <th className="py-1.5 px-2">Parameter Uji</th>
                <th className="py-1.5 px-2 text-right">{result.var1Label} - {result.var2Label}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 text-[10px]">
              <tr>
                <td className="py-1.5 px-2 font-bold">Z-score</td>
                <td className="py-1.5 px-2 text-right font-black text-indigo-950">{result.wilcoxon.z.toFixed(3)}ᵇ</td>
              </tr>
              <tr className="bg-cyan-50/40">
                <td className="py-1.5 px-2 font-black text-cyan-950">Asymp. Sig. (2-tailed)</td>
                <td className="py-1.5 px-2 text-right font-black text-cyan-950">
                  {result.wilcoxon.asympSig2Tailed < 0.001 ? '.000' : result.wilcoxon.asympSig2Tailed.toFixed(3).replace('0.', '.')}
                </td>
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-[9px] text-slate-400 font-mono">
            a. Wilcoxon Signed Ranks Test. b. Based on negative / positive ranks difference.
          </p>
        </div>
      </div>

      {/* 5. CLINICAL INTERPRETATION CARD */}
      <div className="bg-gradient-to-r from-indigo-50/80 to-cyan-50/80 rounded-2xl border border-indigo-200/70 p-4 space-y-2">
        <div className="flex items-center gap-2 text-indigo-950 font-extrabold text-xs uppercase tracking-wider">
          <Sparkles className="w-4 h-4 text-indigo-600" />
          Interpretasi Uji Beda Berpasangan (Paired T-Test & Wilcoxon)
        </div>
        <p className="text-xs text-slate-700 leading-relaxed font-medium">
          {result.clinicalInterpretation}
        </p>
      </div>
    </div>
  );
}
