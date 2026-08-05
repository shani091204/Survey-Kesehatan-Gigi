import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import {
  CrosstabResult,
  IndependentTTestResult,
  CorrelationResult,
  PairedSamplesResult
} from './bivariateEngine';
import { downloadCsvFile } from './spssDescriptiveEngine';

// ============================================================================
// 1. CSV EXPORTERS FOR BIVARIATE TESTS
// ============================================================================

/**
 * Export Chi-Square and Crosstabs Matrix to CSV
 */
export function exportCrosstabToCsv(result: CrosstabResult, filename?: string): void {
  const defaultName = `SPSS_Crosstab_${result.xKey}_vs_${result.yKey}.csv`;
  const lines: string[] = [];

  // Title and Case Processing Summary
  lines.push(`"SPSS CASE PROCESSING SUMMARY: ${result.xLabel} * ${result.yLabel}"`);
  lines.push(`"Valid Cases",${result.validCases},100.0%`);
  lines.push(`"Missing Cases",0,0.0%`);
  lines.push(`"Total Cases",${result.grandTotal},100.0%`);
  lines.push('');

  // Crosstabulation Table
  lines.push(`"SPSS CROSSTABULATION: ${result.xLabel} * ${result.yLabel}"`);
  const headerCols = [
    `"${result.xLabel}"`,
    '"Statistik Sel"',
    ...result.yCategories.map(c => `"${result.yLabel}: ${c}"`),
    '"Total"'
  ];
  lines.push(headerCols.join(','));

  result.xCategories.forEach(xCat => {
    // Count Row
    const countCells = [
      `"${xCat}"`,
      '"Count (Frekuensi Teramati)"',
      ...result.yCategories.map(yCat => result.matrix[xCat]?.[yCat]?.observed || 0),
      result.rowTotals[xCat] || 0
    ];
    lines.push(countCells.join(','));

    // Expected Count Row
    const expCells = [
      '""',
      '"Expected Count (Frekuensi Harapan)"',
      ...result.yCategories.map(yCat => (result.matrix[xCat]?.[yCat]?.expected || 0).toFixed(2)),
      (result.rowTotals[xCat] || 0).toFixed(2)
    ];
    lines.push(expCells.join(','));

    // % within Row
    const rowPctCells = [
      '""',
      `"% within ${result.xLabel}"`,
      ...result.yCategories.map(yCat => `${(result.matrix[xCat]?.[yCat]?.rowPercent || 0).toFixed(1)}%`),
      '100.0%'
    ];
    lines.push(rowPctCells.join(','));

    // % within Column
    const colPctCells = [
      '""',
      `"% within ${result.yLabel}"`,
      ...result.yCategories.map(yCat => `${(result.matrix[xCat]?.[yCat]?.colPercent || 0).toFixed(1)}%`),
      `${(((result.rowTotals[xCat] || 0) / result.grandTotal) * 100).toFixed(1)}%`
    ];
    lines.push(colPctCells.join(','));
  });

  // Total Summary Row
  const totalCountCells = [
    '"Total"',
    '"Count"',
    ...result.yCategories.map(yCat => result.colTotals[yCat] || 0),
    result.grandTotal
  ];
  lines.push(totalCountCells.join(','));
  lines.push('');

  // Chi-Square Tests Table
  lines.push('"SPSS CHI-SQUARE TESTS TABLE"');
  lines.push('Uji Statistik,Value,df,Asymp. Sig. (2-sided),Exact Sig. (2-sided),Exact Sig. (1-sided)');
  lines.push(`"Pearson Chi-Square",${result.pearsonChiSquare.value.toFixed(3)},${result.pearsonChiSquare.df},${result.pearsonChiSquare.sig < 0.001 ? '< 0.001' : result.pearsonChiSquare.sig.toFixed(3)},-,-`);

  if (result.continuityCorrection) {
    lines.push(`"Continuity Correction (Yates)",${result.continuityCorrection.value.toFixed(3)},${result.continuityCorrection.df},${result.continuityCorrection.sig < 0.001 ? '< 0.001' : result.continuityCorrection.sig.toFixed(3)},-,-`);
  }
  if (result.likelihoodRatio) {
    lines.push(`"Likelihood Ratio",${result.likelihoodRatio.value.toFixed(3)},${result.likelihoodRatio.df},${result.likelihoodRatio.sig < 0.001 ? '< 0.001' : result.likelihoodRatio.sig.toFixed(3)},-,-`);
  }
  if (result.fisherExact) {
    lines.push(`"Fisher\'s Exact Test",-,1,-,${result.fisherExact.twoSidedSig.toFixed(3)},${result.fisherExact.oneSidedSig.toFixed(3)}`);
  }
  if (result.linearByLinear) {
    lines.push(`"Linear-by-Linear Association",${result.linearByLinear.value.toFixed(3)},${result.linearByLinear.df},${result.linearByLinear.sig < 0.001 ? '< 0.001' : result.linearByLinear.sig.toFixed(3)},-,-`);
  }
  lines.push(`"N of Valid Cases",${result.grandTotal},-,-,-,-`);
  lines.push('');

  // Risk Estimate (Odds Ratio & Relative Risk)
  if (result.oddsRatio) {
    lines.push('"SPSS RISK ESTIMATE (ODDS RATIO & RELATIVE RISK)"');
    lines.push('Ukuran Risiko,Value,95% CI Lower,95% CI Upper');
    lines.push(`"Odds Ratio for ${result.xLabel}",${result.oddsRatio.value.toFixed(3)},${result.oddsRatio.ciLow.toFixed(3)},${result.oddsRatio.ciHigh.toFixed(3)}`);
    if (result.relativeRiskRow1) {
      lines.push(`"For cohort ${result.yLabel} = ${result.relativeRiskRow1.label}",${result.relativeRiskRow1.value.toFixed(3)},${result.relativeRiskRow1.ciLow.toFixed(3)},${result.relativeRiskRow1.ciHigh.toFixed(3)}`);
    }
    if (result.relativeRiskRow2) {
      lines.push(`"For cohort ${result.yLabel} = ${result.relativeRiskRow2.label}",${result.relativeRiskRow2.value.toFixed(3)},${result.relativeRiskRow2.ciLow.toFixed(3)},${result.relativeRiskRow2.ciHigh.toFixed(3)}`);
    }
    lines.push('');
  }

  // Symmetric Measures
  if (result.cramersV !== undefined) {
    lines.push('"SPSS SYMMETRIC MEASURES"');
    lines.push('Koefisien Korelasi Nominal,Value,Approx. Sig.');
    lines.push(`"Phi Coefficient",${(result.phi || 0).toFixed(3)},${result.pearsonChiSquare.sig < 0.001 ? '< 0.001' : result.pearsonChiSquare.sig.toFixed(3)}`);
    lines.push(`"Cramer\'s V",${result.cramersV.toFixed(3)},${result.pearsonChiSquare.sig < 0.001 ? '< 0.001' : result.pearsonChiSquare.sig.toFixed(3)}`);
    lines.push('');
  }

  lines.push(`"INTERPRETASI KLINIS","${result.clinicalInterpretation.replace(/"/g, '""')}"`);

  downloadCsvFile(lines.join('\r\n'), filename || defaultName);
}

/**
 * Export Independent Samples T-Test and Mann-Whitney U to CSV
 */
export function exportIndependentTToCsv(result: IndependentTTestResult, filename?: string): void {
  const defaultName = `SPSS_TTest_${result.groupingKey}_vs_${result.testKey}.csv`;
  const lines: string[] = [];

  // Group Statistics
  const g1 = result.groupStats[0];
  const g2 = result.groupStats[1];
  lines.push(`"SPSS GROUP STATISTICS: ${result.testLabel} by ${result.groupingLabel}"`);
  lines.push(`"${result.groupingLabel}",N,Mean (Rata-rata),Std. Deviation,Std. Error Mean`);
  lines.push(`"${g1.category}",${g1.n},${g1.mean.toFixed(3)},${g1.stdDev.toFixed(3)},${g1.stdErrorMean.toFixed(3)}`);
  lines.push(`"${g2.category}",${g2.n},${g2.mean.toFixed(3)},${g2.stdDev.toFixed(3)},${g2.stdErrorMean.toFixed(3)}`);
  lines.push('');

  // Independent Samples Test Table
  lines.push('"SPSS INDEPENDENT SAMPLES TEST TABLE"');
  lines.push('Asumsi Varians,Levene F,Levene Sig,t-statistic,df,Sig. (2-tailed),Mean Difference,Std. Error Difference,95% CI Lower,95% CI Upper');
  lines.push(`"Equal variances assumed",${result.leveneF.toFixed(3)},${result.leveneSig < 0.001 ? '< 0.001' : result.leveneSig.toFixed(3)},${result.equalVar.t.toFixed(3)},${result.equalVar.df},${result.equalVar.sig2Tailed < 0.001 ? '< 0.001' : result.equalVar.sig2Tailed.toFixed(3)},${result.equalVar.meanDiff.toFixed(3)},${result.equalVar.stdErrorDiff.toFixed(3)},${result.equalVar.ci95Low.toFixed(3)},${result.equalVar.ci95High.toFixed(3)}`);
  lines.push(`"Equal variances not assumed (Welch)",-,-,${result.unequalVar.t.toFixed(3)},${result.unequalVar.df.toFixed(2)},${result.unequalVar.sig2Tailed < 0.001 ? '< 0.001' : result.unequalVar.sig2Tailed.toFixed(3)},${result.unequalVar.meanDiff.toFixed(3)},${result.unequalVar.stdErrorDiff.toFixed(3)},${result.unequalVar.ci95Low.toFixed(3)},${result.unequalVar.ci95High.toFixed(3)}`);
  lines.push('');

  // Non-parametric Mann-Whitney U
  lines.push('"SPSS MANN-WHITNEY U TEST (NON-PARAMETRIC)"');
  lines.push(`"${result.groupingLabel}",N,Mean Rank,Sum of Ranks`);
  lines.push(`"${g1.category}",${g1.n},${result.mannWhitney.group1MeanRank.toFixed(2)},${result.mannWhitney.group1RankSum.toFixed(2)}`);
  lines.push(`"${g2.category}",${g2.n},${result.mannWhitney.group2MeanRank.toFixed(2)},${result.mannWhitney.group2RankSum.toFixed(2)}`);
  lines.push('Statistik Uji Non-Parametrik,Nilai');
  lines.push(`"Mann-Whitney U",${result.mannWhitney.u.toFixed(2)}`);
  lines.push(`"Wilcoxon W",${result.mannWhitney.w.toFixed(2)}`);
  lines.push(`"Z Score",${result.mannWhitney.z.toFixed(3)}`);
  lines.push(`"Asymp. Sig. (2-tailed)",${result.mannWhitney.asympSig2Tailed < 0.001 ? '< 0.001' : result.mannWhitney.asympSig2Tailed.toFixed(3)}`);
  lines.push('');

  lines.push(`"INTERPRETASI KLINIS","${result.clinicalInterpretation.replace(/"/g, '""')}"`);

  downloadCsvFile(lines.join('\r\n'), filename || defaultName);
}

/**
 * Export Correlation Matrix (Pearson & Spearman) to CSV
 */
export function exportCorrelationToCsv(result: CorrelationResult, filename?: string): void {
  const defaultName = `SPSS_Correlations_${result.xKey}_vs_${result.yKey}.csv`;
  const lines: string[] = [];

  // Descriptive Statistics
  lines.push(`"SPSS DESCRIPTIVE STATISTICS: ${result.xLabel} & ${result.yLabel}"`);
  lines.push('Variabel,Mean,Std. Deviation,N');
  lines.push(`"${result.xLabel}",${result.xMean.toFixed(3)},${result.xStdDev.toFixed(3)},${result.n}`);
  lines.push(`"${result.yLabel}",${result.yMean.toFixed(3)},${result.yStdDev.toFixed(3)},${result.n}`);
  lines.push('');

  // Pearson Correlation Matrix
  lines.push('"SPSS PEARSON CORRELATION MATRIX"');
  lines.push(`Variabel,Statistik,"${result.xLabel}","${result.yLabel}"`);
  lines.push(`"${result.xLabel}","Pearson Correlation",1.000,${result.pearsonR.toFixed(3)}`);
  lines.push(`"","Sig. (2-tailed)",-,${result.pearsonSig < 0.001 ? '< 0.001' : result.pearsonSig.toFixed(3)}`);
  lines.push(`"","N",${result.n},${result.n}`);
  lines.push(`"${result.yLabel}","Pearson Correlation",${result.pearsonR.toFixed(3)},1.000`);
  lines.push(`"","Sig. (2-tailed)",${result.pearsonSig < 0.001 ? '< 0.001' : result.pearsonSig.toFixed(3)},-`);
  lines.push(`"","N",${result.n},${result.n}`);
  lines.push('');

  // Spearman Rank Matrix
  lines.push('"SPSS SPEARMAN\'S RHO NON-PARAMETRIC CORRELATION MATRIX"');
  lines.push(`Variabel,Statistik,"${result.xLabel}","${result.yLabel}"`);
  lines.push(`"${result.xLabel}","Correlation Coefficient (rho)",1.000,${result.spearmanRho.toFixed(3)}`);
  lines.push(`"","Sig. (2-tailed)",-,${result.spearmanSig < 0.001 ? '< 0.001' : result.spearmanSig.toFixed(3)}`);
  lines.push(`"","N",${result.n},${result.n}`);
  lines.push(`"${result.yLabel}","Correlation Coefficient (rho)",${result.spearmanRho.toFixed(3)},1.000`);
  lines.push(`"","Sig. (2-tailed)",${result.spearmanSig < 0.001 ? '< 0.001' : result.spearmanSig.toFixed(3)},-`);
  lines.push(`"","N",${result.n},${result.n}`);
  lines.push('');

  // Regression Model Summary
  lines.push('"SPSS LINEAR REGRESSION MODEL SUMMARY"');
  lines.push('R,R Square,Adjusted R Square,Std. Error of Estimate,Slope (B),Constant (Intercept)');
  lines.push(`${result.pearsonR.toFixed(3)},${result.pearsonRSquared.toFixed(3)},${result.pearsonRSquared.toFixed(3)},${result.stdErrorEstimate.toFixed(3)},${result.slope.toFixed(3)},${result.intercept.toFixed(3)}`);
  lines.push('');

  lines.push(`"INTERPRETASI KLINIS","${result.clinicalInterpretation.replace(/"/g, '""')}"`);

  downloadCsvFile(lines.join('\r\n'), filename || defaultName);
}

/**
 * Export Paired Samples T-Test & Wilcoxon to CSV
 */
export function exportPairedSamplesToCsv(result: PairedSamplesResult, filename?: string): void {
  const defaultName = `SPSS_Paired_${result.var1Key}_vs_${result.var2Key}.csv`;
  const lines: string[] = [];

  // Paired Samples Statistics
  lines.push(`"SPSS PAIRED SAMPLES STATISTICS: ${result.var1Label} & ${result.var2Label}"`);
  lines.push('Pasangan,Variabel,Mean,N,Std. Deviation,Std. Error Mean');
  lines.push(`"Pair 1","${result.var1Label}",${result.var1Mean.toFixed(3)},${result.n},${result.var1StdDev.toFixed(3)},${result.var1StdError.toFixed(3)}`);
  lines.push(`"","${result.var2Label}",${result.var2Mean.toFixed(3)},${result.n},${result.var2StdDev.toFixed(3)},${result.var2StdError.toFixed(3)}`);
  lines.push('');

  // Paired Samples Correlations
  lines.push('"SPSS PAIRED SAMPLES CORRELATIONS"');
  lines.push('Pasangan,N,Correlation (r),Sig.');
  lines.push(`"Pair 1: ${result.var1Label} & ${result.var2Label}",${result.n},${result.correlation.toFixed(3)},${result.corrSig < 0.001 ? '< 0.001' : result.corrSig.toFixed(3)}`);
  lines.push('');

  // Paired Samples Test
  lines.push('"SPSS PAIRED SAMPLES TEST TABLE"');
  lines.push('Pasangan,Mean Diff,Std. Dev Diff,Std. Error Mean Diff,95% CI Lower,95% CI Upper,t,df,Sig. (2-tailed)');
  lines.push(`"Pair 1: ${result.var1Label} - ${result.var2Label}",${result.meanDiff.toFixed(3)},${result.stdDevDiff.toFixed(3)},${result.stdErrorMeanDiff.toFixed(3)},${result.ci95LowDiff.toFixed(3)},${result.ci95HighDiff.toFixed(3)},${result.t.toFixed(3)},${result.df},${result.sig2Tailed < 0.001 ? '< 0.001' : result.sig2Tailed.toFixed(3)}`);
  lines.push('');

  // Wilcoxon Signed-Rank Test
  lines.push('"SPSS WILCOXON SIGNED-RANK TEST (NON-PARAMETRIC)"');
  lines.push('Peringkat,N,Mean Rank,Sum of Ranks');
  lines.push(`"Negative Ranks",${result.wilcoxon.negativeRanksN},${result.wilcoxon.negativeMeanRank.toFixed(2)},${result.wilcoxon.negativeSumRanks.toFixed(2)}`);
  lines.push(`"Positive Ranks",${result.wilcoxon.positiveRanksN},${result.wilcoxon.positiveMeanRank.toFixed(2)},${result.wilcoxon.positiveSumRanks.toFixed(2)}`);
  lines.push(`"Ties (Sama)",${result.wilcoxon.tiesN},-,-`);
  lines.push(`"Total",${result.wilcoxon.totalN},-,-`);
  lines.push('Statistik Uji,Nilai');
  lines.push(`"Z Score",${result.wilcoxon.z.toFixed(3)}`);
  lines.push(`"Asymp. Sig. (2-tailed)",${result.wilcoxon.asympSig2Tailed < 0.001 ? '< 0.001' : result.wilcoxon.asympSig2Tailed.toFixed(3)}`);
  lines.push('');

  lines.push(`"INTERPRETASI KLINIS","${result.clinicalInterpretation.replace(/"/g, '""')}"`);

  downloadCsvFile(lines.join('\r\n'), filename || defaultName);
}

// ============================================================================
// 2. BIVARIATE PDF CLINICAL REPORT EXPORTER
// ============================================================================

export function exportBivariatePdfReport(
  testType: 'chisquare' | 'independent_t' | 'correlation' | 'paired_samples',
  result: any,
  title?: string
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const margin = 14;
  let y = 18;

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(margin, y - 6, pageWidth - 2 * margin, 20, 'F');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text('DENTASYNC PRO - SPSS BIVARIATE STATISTICAL REPORT', margin + 4, y + 2);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  const subtitle = title || 'Laporan Uji Hipotesis & Analisis Kuantitatif Bivariat SPSS';
  doc.text(subtitle, margin + 4, y + 8);
  doc.text(`Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB`, margin + 4, y + 12);

  y += 24;

  if (testType === 'chisquare') {
    const cs = result as CrosstabResult;

    // Section 1: Crosstab
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`I. TABEL TABULASI SILANG (CROSSTABULATION): ${cs.xLabel} × ${cs.yLabel}`, margin, y);
    y += 5;

    doc.setFillColor(30, 41, 59);
    doc.rect(margin, y - 4, pageWidth - 2 * margin, 6, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(cs.xLabel, margin + 2, y);
    doc.text('Statistik Sel', margin + 50, y);
    const colStep = (pageWidth - 2 * margin - 100) / cs.yCategories.length;
    cs.yCategories.forEach((yCat, i) => {
      doc.text(yCat, margin + 95 + i * colStep, y);
    });
    doc.text('Total', margin + 95 + cs.yCategories.length * colStep, y);

    y += 6;
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(51, 65, 85);

    cs.xCategories.forEach((xCat, idx) => {
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y - 3.5, pageWidth - 2 * margin, 14, 'F');
      }
      doc.setFont('Helvetica', 'bold');
      doc.text(xCat, margin + 2, y);
      doc.setFont('Helvetica', 'normal');
      doc.text('Count (Observed)', margin + 50, y);
      cs.yCategories.forEach((yCat, i) => {
        doc.text((cs.matrix[xCat]?.[yCat]?.observed || 0).toString(), margin + 95 + i * colStep, y);
      });
      doc.text((cs.rowTotals[xCat] || 0).toString(), margin + 95 + cs.yCategories.length * colStep, y);
      y += 4.5;

      doc.text('Expected Count', margin + 50, y);
      cs.yCategories.forEach((yCat, i) => {
        doc.text((cs.matrix[xCat]?.[yCat]?.expected || 0).toFixed(2), margin + 95 + i * colStep, y);
      });
      doc.text((cs.rowTotals[xCat] || 0).toFixed(2), margin + 95 + cs.yCategories.length * colStep, y);
      y += 4.5;

      doc.text('% within Row', margin + 50, y);
      cs.yCategories.forEach((yCat, i) => {
        doc.text(`${(cs.matrix[xCat]?.[yCat]?.rowPercent || 0).toFixed(1)}%`, margin + 95 + i * colStep, y);
      });
      doc.text('100.0%', margin + 95 + cs.yCategories.length * colStep, y);
      y += 5.5;
    });

    y += 4;

    // Section 2: Chi-Square Tests
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('II. HASIL UJI CHI-SQUARE TESTS (SPSS OUTPUT)', margin, y);
    y += 5;

    doc.setFillColor(30, 41, 59);
    doc.rect(margin, y - 4, pageWidth - 2 * margin, 6, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text('Uji Statistik', margin + 2, y);
    doc.text('Value', margin + 70, y);
    doc.text('df', margin + 95, y);
    doc.text('Asymp. Sig. (2-sided)', margin + 120, y);
    doc.text('Exact Sig. (2-sided)', margin + 155, y);

    y += 6;
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);

    const testRows = [
      { name: 'Pearson Chi-Square', val: cs.pearsonChiSquare.value.toFixed(3), df: cs.pearsonChiSquare.df.toString(), sig: cs.pearsonChiSquare.sig < 0.001 ? '< 0.001' : cs.pearsonChiSquare.sig.toFixed(3), exact: '-' },
      ...(cs.continuityCorrection ? [{ name: 'Continuity Correction (Yates)', val: cs.continuityCorrection.value.toFixed(3), df: cs.continuityCorrection.df.toString(), sig: cs.continuityCorrection.sig < 0.001 ? '< 0.001' : cs.continuityCorrection.sig.toFixed(3), exact: '-' }] : []),
      ...(cs.fisherExact ? [{ name: "Fisher's Exact Test", val: '-', df: '1', sig: '-', exact: cs.fisherExact.twoSidedSig.toFixed(3) }] : []),
      { name: 'Linear-by-Linear Association', val: (cs.linearByLinear?.value || 0).toFixed(3), df: '1', sig: (cs.linearByLinear?.sig || 0) < 0.001 ? '< 0.001' : (cs.linearByLinear?.sig || 0).toFixed(3), exact: '-' },
      { name: 'N of Valid Cases', val: cs.grandTotal.toString(), df: '-', sig: '-', exact: '-' }
    ];

    testRows.forEach((r, i) => {
      if (i % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(margin, y - 3.5, pageWidth - 2 * margin, 5, 'F');
      }
      doc.text(r.name, margin + 2, y);
      doc.text(r.val, margin + 70, y);
      doc.text(r.df, margin + 95, y);
      doc.text(r.sig, margin + 120, y);
      doc.text(r.exact, margin + 155, y);
      y += 5;
    });

    y += 6;

    // Section 3: Risk Estimate OR
    if (cs.oddsRatio) {
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text('III. ESTIMASI RISIKO (ODDS RATIO & 95% CONFIDENCE INTERVAL)', margin, y);
      y += 5;

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(`• Odds Ratio (OR): ${cs.oddsRatio.value.toFixed(3)} (95% CI: ${cs.oddsRatio.ciLow.toFixed(3)} - ${cs.oddsRatio.ciHigh.toFixed(3)})`, margin + 2, y);
      y += 4.5;
      if (cs.relativeRiskRow1) {
        doc.text(`• Relative Risk (RR) Kelompok 1: ${cs.relativeRiskRow1.value.toFixed(3)} (95% CI: ${cs.relativeRiskRow1.ciLow.toFixed(3)} - ${cs.relativeRiskRow1.ciHigh.toFixed(3)})`, margin + 2, y);
        y += 4.5;
      }
      y += 2;
    }

    // Clinical Interpretation Box
    doc.setFillColor(240, 249, 255);
    doc.rect(margin, y, pageWidth - 2 * margin, 24, 'F');
    doc.rect(margin, y, pageWidth - 2 * margin, 24, 'S');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(3, 105, 161);
    doc.text('KESIMPULAN UJI STATISTIK & IMPLIKASI KLINIS:', margin + 3, y + 5);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    const splitText = doc.splitTextToSize(cs.clinicalInterpretation, pageWidth - 2 * margin - 6);
    doc.text(splitText, margin + 3, y + 10);
  } else if (testType === 'independent_t') {
    const tt = result as IndependentTTestResult;
    const g1 = tt.groupStats[0];
    const g2 = tt.groupStats[1];

    // Group stats
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`I. GROUP STATISTICS: ${tt.testLabel} berdasarkan ${tt.groupingLabel}`, margin, y);
    y += 5;

    doc.setFillColor(30, 41, 59);
    doc.rect(margin, y - 4, pageWidth - 2 * margin, 6, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(tt.groupingLabel, margin + 2, y);
    doc.text('N', margin + 65, y);
    doc.text('Mean', margin + 90, y);
    doc.text('Std. Deviation', margin + 120, y);
    doc.text('Std. Error Mean', margin + 155, y);

    y += 6;
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);

    doc.text(g1.category, margin + 2, y);
    doc.text(g1.n.toString(), margin + 65, y);
    doc.text(g1.mean.toFixed(3), margin + 90, y);
    doc.text(g1.stdDev.toFixed(3), margin + 120, y);
    doc.text(g1.stdErrorMean.toFixed(3), margin + 155, y);
    y += 5.5;

    doc.text(g2.category, margin + 2, y);
    doc.text(g2.n.toString(), margin + 65, y);
    doc.text(g2.mean.toFixed(3), margin + 90, y);
    doc.text(g2.stdDev.toFixed(3), margin + 120, y);
    doc.text(g2.stdErrorMean.toFixed(3), margin + 155, y);
    y += 8;

    // Test Table
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('II. INDEPENDENT SAMPLES TEST (LEVENE & STUDENT T-TEST)', margin, y);
    y += 5;

    doc.setFillColor(30, 41, 59);
    doc.rect(margin, y - 4, pageWidth - 2 * margin, 6, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(255, 255, 255);
    doc.text('Model Varians', margin + 2, y);
    doc.text('Levene F', margin + 48, y);
    doc.text('Levene Sig', margin + 68, y);
    doc.text('t-stat', margin + 90, y);
    doc.text('df', margin + 106, y);
    doc.text('Sig. (2-tailed)', margin + 120, y);
    doc.text('Mean Diff', margin + 145, y);
    doc.text('95% CI Diff', margin + 165, y);

    y += 6;
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(51, 65, 85);

    doc.text('Equal var assumed', margin + 2, y);
    doc.text(tt.leveneF.toFixed(3), margin + 48, y);
    doc.text(tt.leveneSig < 0.001 ? '<0.001' : tt.leveneSig.toFixed(3), margin + 68, y);
    doc.text(tt.equalVar.t.toFixed(3), margin + 90, y);
    doc.text(tt.equalVar.df.toString(), margin + 106, y);
    doc.text(tt.equalVar.sig2Tailed < 0.001 ? '<0.001' : tt.equalVar.sig2Tailed.toFixed(3), margin + 120, y);
    doc.text(tt.equalVar.meanDiff.toFixed(3), margin + 145, y);
    doc.text(`${tt.equalVar.ci95Low.toFixed(2)} s/d ${tt.equalVar.ci95High.toFixed(2)}`, margin + 165, y);
    y += 5.5;

    doc.text('Equal var not assumed', margin + 2, y);
    doc.text('-', margin + 48, y);
    doc.text('-', margin + 68, y);
    doc.text(tt.unequalVar.t.toFixed(3), margin + 90, y);
    doc.text(tt.unequalVar.df.toFixed(1), margin + 106, y);
    doc.text(tt.unequalVar.sig2Tailed < 0.001 ? '<0.001' : tt.unequalVar.sig2Tailed.toFixed(3), margin + 120, y);
    doc.text(tt.unequalVar.meanDiff.toFixed(3), margin + 145, y);
    doc.text(`${tt.unequalVar.ci95Low.toFixed(2)} s/d ${tt.unequalVar.ci95High.toFixed(2)}`, margin + 165, y);
    y += 8;

    // Mann-Whitney
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('III. UJI NON-PARAMETRIK MANN-WHITNEY U', margin, y);
    y += 5;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`• Mann-Whitney U: ${tt.mannWhitney.u.toFixed(2)} | Wilcoxon W: ${tt.mannWhitney.w.toFixed(2)}`, margin + 2, y);
    y += 4.5;
    doc.text(`• Z-Score: ${tt.mannWhitney.z.toFixed(3)} | Asymp. Sig. (2-tailed): p = ${tt.mannWhitney.asympSig2Tailed < 0.001 ? '< 0.001' : tt.mannWhitney.asympSig2Tailed.toFixed(3)}`, margin + 2, y);
    y += 8;

    // Clinical Interpretation Box
    doc.setFillColor(240, 249, 255);
    doc.rect(margin, y, pageWidth - 2 * margin, 24, 'F');
    doc.rect(margin, y, pageWidth - 2 * margin, 24, 'S');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(3, 105, 161);
    doc.text('KESIMPULAN UJI STATISTIK & IMPLIKASI KLINIS:', margin + 3, y + 5);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    const splitText = doc.splitTextToSize(tt.clinicalInterpretation, pageWidth - 2 * margin - 6);
    doc.text(splitText, margin + 3, y + 10);
  } else if (testType === 'correlation') {
    const cr = result as CorrelationResult;

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`I. MATRIKS KORELASI PEARSON & SPEARMAN: ${cr.xLabel} × ${cr.yLabel}`, margin, y);
    y += 5;

    doc.setFillColor(30, 41, 59);
    doc.rect(margin, y - 4, pageWidth - 2 * margin, 6, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text('Metode Korelasi', margin + 2, y);
    doc.text('Koefisien (r / rho)', margin + 70, y);
    doc.text('Sig. (2-tailed)', margin + 115, y);
    doc.text('Kekuatan Hubungan', margin + 150, y);

    y += 6;
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);

    doc.text('Pearson Product Moment', margin + 2, y);
    doc.text(cr.pearsonR.toFixed(3), margin + 70, y);
    doc.text(cr.pearsonSig < 0.001 ? '< 0.001' : cr.pearsonSig.toFixed(3), margin + 115, y);
    doc.text(`${cr.directionLabel} (${cr.strengthLabel})`, margin + 150, y);
    y += 5.5;

    doc.text("Spearman's Rank (rho)", margin + 2, y);
    doc.text(cr.spearmanRho.toFixed(3), margin + 70, y);
    doc.text(cr.spearmanSig < 0.001 ? '< 0.001' : cr.spearmanSig.toFixed(3), margin + 115, y);
    doc.text(`${cr.directionLabel} (${cr.strengthLabel})`, margin + 150, y);
    y += 8;

    // Regression model
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('II. MODEL REGRESI LINIER SEDERHANA', margin, y);
    y += 5;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`• Persamaan Regresi: Y = ${cr.intercept.toFixed(3)} + (${cr.slope.toFixed(3)} × X)`, margin + 2, y);
    y += 4.5;
    doc.text(`• Koefisien Determinasi R-Square (R²): ${cr.pearsonRSquared.toFixed(3)} (Variansi ${cr.yLabel} dijelaskan ${(cr.pearsonRSquared * 100).toFixed(1)}% oleh ${cr.xLabel})`, margin + 2, y);
    y += 8;

    // Clinical Interpretation Box
    doc.setFillColor(240, 249, 255);
    doc.rect(margin, y, pageWidth - 2 * margin, 24, 'F');
    doc.rect(margin, y, pageWidth - 2 * margin, 24, 'S');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(3, 105, 161);
    doc.text('KESIMPULAN UJI STATISTIK & IMPLIKASI KLINIS:', margin + 3, y + 5);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    const splitText = doc.splitTextToSize(cr.clinicalInterpretation, pageWidth - 2 * margin - 6);
    doc.text(splitText, margin + 3, y + 10);
  } else if (testType === 'paired_samples') {
    const pr = result as PairedSamplesResult;

    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(`I. STATISTIK SAMPEL BERPASANGAN: ${pr.var1Label} vs ${pr.var2Label}`, margin, y);
    y += 5;

    doc.setFillColor(30, 41, 59);
    doc.rect(margin, y - 4, pageWidth - 2 * margin, 6, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text('Variabel Pasangan', margin + 2, y);
    doc.text('Mean', margin + 80, y);
    doc.text('N', margin + 105, y);
    doc.text('Std. Deviation', margin + 125, y);
    doc.text('Std. Error Mean', margin + 155, y);

    y += 6;
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);

    doc.text(pr.var1Label, margin + 2, y);
    doc.text(pr.var1Mean.toFixed(3), margin + 80, y);
    doc.text(pr.n.toString(), margin + 105, y);
    doc.text(pr.var1StdDev.toFixed(3), margin + 125, y);
    doc.text(pr.var1StdError.toFixed(3), margin + 155, y);
    y += 5.5;

    doc.text(pr.var2Label, margin + 2, y);
    doc.text(pr.var2Mean.toFixed(3), margin + 80, y);
    doc.text(pr.n.toString(), margin + 105, y);
    doc.text(pr.var2StdDev.toFixed(3), margin + 125, y);
    doc.text(pr.var2StdError.toFixed(3), margin + 155, y);
    y += 8;

    // Test Table
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text('II. PAIRED SAMPLES TEST (SELISIH RATA-RATA & UJI T)', margin, y);
    y += 5;

    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`• Mean Difference: ${pr.meanDiff.toFixed(3)} (SD = ${pr.stdDevDiff.toFixed(3)}, Std. Error = ${pr.stdErrorMeanDiff.toFixed(3)})`, margin + 2, y);
    y += 4.5;
    doc.text(`• 95% Confidence Interval: ${pr.ci95LowDiff.toFixed(3)} s/d ${pr.ci95HighDiff.toFixed(3)}`, margin + 2, y);
    y += 4.5;
    doc.text(`• Nilai Uji: t(${pr.df}) = ${pr.t.toFixed(3)} | Sig. (2-tailed): p = ${pr.sig2Tailed < 0.001 ? '< 0.001' : pr.sig2Tailed.toFixed(3)}`, margin + 2, y);
    y += 4.5;
    doc.text(`• Uji Wilcoxon Signed-Rank: Z = ${pr.wilcoxon.z.toFixed(3)} | Asymp. Sig.: p = ${pr.wilcoxon.asympSig2Tailed < 0.001 ? '< 0.001' : pr.wilcoxon.asympSig2Tailed.toFixed(3)}`, margin + 2, y);
    y += 8;

    // Clinical Interpretation Box
    doc.setFillColor(240, 249, 255);
    doc.rect(margin, y, pageWidth - 2 * margin, 24, 'F');
    doc.rect(margin, y, pageWidth - 2 * margin, 24, 'S');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(3, 105, 161);
    doc.text('KESIMPULAN UJI STATISTIK & IMPLIKASI KLINIS:', margin + 3, y + 5);
    doc.setFont('Helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    const splitText = doc.splitTextToSize(pr.clinicalInterpretation, pageWidth - 2 * margin - 6);
    doc.text(splitText, margin + 3, y + 10);
  }

  // Footer signature
  y = 275;
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Dokumen Statistik Klinis ini dihasilkan secara otomatis oleh DentaSync Pro Standard SPSS Engine.', margin, y);

  const cleanFilename = `SPSS_Bivariate_Report_${testType}.pdf`;
  doc.save(cleanFilename);
}
