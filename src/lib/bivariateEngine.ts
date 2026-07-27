import { RespondentData } from '../types';

// ============================================================================
// STATISTICAL MATHEMATICAL UTILITIES FOR BIVARIATE QUANTITATIVE ANALYSIS
// ============================================================================

/**
 * Standard Normal Cumulative Distribution Function Approximation
 * (Abramowitz & Stegun 7.1.26 error function approximation)
 */
export function normalCDF(x: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x >= 0 ? 1 - prob : prob;
}

/**
 * Chi-Square Distribution p-value calculation
 * Uses exact normal transformation for df=1 and Wilson-Hilferty transformation for df > 1
 */
export function calculateChiSquarePValue(chiSquare: number, df: number): number {
  if (chiSquare <= 0 || df <= 0) return 1.0;

  if (df === 1) {
    const z = Math.sqrt(chiSquare);
    const p = 2 * (1 - normalCDF(z));
    return Math.max(0.0001, Math.min(1.0, p));
  }

  // Wilson-Hilferty transformation for df >= 2
  const term1 = Math.pow(chiSquare / df, 1 / 3);
  const term2 = 1 - 2 / (9 * df);
  const term3 = Math.sqrt(2 / (9 * df));
  const z = (term1 - term2) / term3;
  const p = 1 - normalCDF(z);
  return Math.max(0.0001, Math.min(1.0, p));
}

/**
 * T-Distribution p-value approximation via normal approximation for df >= 5
 */
export function calculateTPValue(tStat: number, df: number): number {
  if (df <= 0) return 1.0;
  const absT = Math.abs(tStat);
  // Adjusted z-score transformation for t-distribution
  const z = absT * (1 - 1 / (4 * df));
  const p = 2 * (1 - normalCDF(z));
  return Math.max(0.0001, Math.min(1.0, p));
}

// ============================================================================
// BIVARIATE TYPES & ANALYSIS RESULT INTERFACES
// ============================================================================

export type BivariateVariableKey =
  | 'jenisKelamin'
  | 'kelompokUmur'
  | 'pendidikan'
  | 'ohisCategory'
  | 'statusKaries'
  | 'risikoKaries'
  | 'gingivitis'
  | 'gusiBerdarah'
  | 'maloklusi'
  | 'stomatitis'
  | 'umur'
  | 'ohisScore'
  | 'dmft'
  | 'deft'
  | 'debrisIndex'
  | 'calculusIndex';

export interface BivariateVariableOption {
  key: BivariateVariableKey;
  label: string;
  type: 'categorical' | 'continuous';
  description: string;
}

export const BIVARIATE_VARIABLES: BivariateVariableOption[] = [
  { key: 'jenisKelamin', label: 'Jenis Kelamin', type: 'categorical', description: 'Laki-laki vs Perempuan' },
  { key: 'kelompokUmur', label: 'Kelompok Usia', type: 'categorical', description: '5-10 th, 10-18 th, 18-60 th, 60+ th' },
  { key: 'pendidikan', label: 'Tingkat Pendidikan', type: 'categorical', description: 'SD, SMP, SMA, PT, dll' },
  { key: 'ohisCategory', label: 'Kategori Kebersihan Mulut (OHI-S)', type: 'categorical', description: 'Baik, Sedang, Buruk' },
  { key: 'statusKaries', label: 'Status Karies Gigi', type: 'categorical', description: 'Bebas Karies vs Ada Karies' },
  { key: 'risikoKaries', label: 'Tingkat Risiko Karies', type: 'categorical', description: 'Rendah, Sedang, Tinggi' },
  { key: 'gingivitis', label: 'Gingivitis (Radang Gusi)', type: 'categorical', description: 'Ada Radang vs Normal' },
  { key: 'gusiBerdarah', label: 'Gusi Berdarah (BOP)', type: 'categorical', description: 'Positif BOP vs Negatif' },
  { key: 'maloklusi', label: 'Maloklusi (Gigi Berjejal)', type: 'categorical', description: 'Ada Maloklusi vs Normal' },
  { key: 'stomatitis', label: 'Stomatitis (Sariawan)', type: 'categorical', description: 'Ada Stomatitis vs Normal' },
  { key: 'umur', label: 'Umur Pasien (Tahun)', type: 'continuous', description: 'Usia kuantitatif dalam tahun' },
  { key: 'ohisScore', label: 'Skor Kontinu OHI-S', type: 'continuous', description: 'Indeks kuantitatif OHI-S (0.0 - 6.0)' },
  { key: 'dmft', label: 'Indeks Karies Permanent (DMF-T)', type: 'continuous', description: 'Jumlah D + M + F' },
  { key: 'deft', label: 'Indeks Karies Sulung (def-t)', type: 'continuous', description: 'Jumlah d + e + f' },
  { key: 'debrisIndex', label: 'Indeks Debris (DI-S)', type: 'continuous', description: 'Skor penumpukan debris makanan' },
  { key: 'calculusIndex', label: 'Indeks Kalkulus (CI-S)', type: 'continuous', description: 'Skor penumpukan karang gigi' },
];

export interface CrosstabCell {
  xVal: string;
  yVal: string;
  observed: number;
  expected: number;
  rowPercent: number;
  colPercent: number;
  totalPercent: number;
}

export interface CrosstabResult {
  xKey: BivariateVariableKey;
  yKey: BivariateVariableKey;
  xLabel: string;
  yLabel: string;
  xCategories: string[];
  yCategories: string[];
  matrix: Record<string, Record<string, CrosstabCell>>;
  rowTotals: Record<string, number>;
  colTotals: Record<string, number>;
  grandTotal: number;
  
  // Statistical Metrics
  chiSquare: number;
  df: number;
  pValue: number;
  isSignificant: boolean;
  
  // Risk Metrics for 2x2
  is2x2: boolean;
  oddsRatio?: number;
  orCI95Low?: number;
  orCI95High?: number;
  relativeRisk?: number;
  rrCI95Low?: number;
  rrCI95High?: number;

  // Analytical interpretation text
  clinicalInterpretation: string;
  recommendationNote: string;
}

export interface CorrelationResult {
  xKey: BivariateVariableKey;
  yKey: BivariateVariableKey;
  xLabel: string;
  yLabel: string;
  n: number;
  r: number;
  rSquared: number;
  tStat: number;
  pValue: number;
  isSignificant: boolean;
  slope: number;
  intercept: number;
  strengthLabel: string;
  clinicalInterpretation: string;
  points: Array<{ x: number; y: number; name: string }>;
}

export interface GroupComparisonResult {
  xKey: BivariateVariableKey;
  yKey: BivariateVariableKey;
  xLabel: string;
  yLabel: string;
  groups: Array<{
    category: string;
    count: number;
    mean: number;
    stdDev: number;
    stdError: number;
    min: number;
    max: number;
  }>;
  overallMean: number;
  tStatOrFStat: number;
  pValue: number;
  isSignificant: boolean;
  testType: 't-test' | 'anova';
  clinicalInterpretation: string;
}

// ============================================================================
// EXTRACTOR UTILITIES
// ============================================================================

export function getRawValue(r: RespondentData, key: BivariateVariableKey): any {
  switch (key) {
    case 'jenisKelamin':
      return r.jenisKelamin || 'Laki-laki';
    case 'kelompokUmur':
      return r.kelompokUmur || '18-60';
    case 'pendidikan':
      return r.pendidikan || 'SMA';
    case 'ohisCategory':
      return r.ohisCategory || (r.ohisScore != null ? (r.ohisScore <= 1.2 ? 'Baik' : r.ohisScore <= 3.0 ? 'Sedang' : 'Buruk') : 'Sedang');
    case 'statusKaries':
      return r.statusKaries || (r.dmft > 0 || r.deft > 0 ? 'Ada Karies' : 'Bebas Karies');
    case 'risikoKaries':
      return r.risikoKaries || 'Sedang';
    case 'gingivitis':
      return r.gingivitis ? 'Ya (Radang)' : 'Tidak (Normal)';
    case 'gusiBerdarah':
      return r.mukosa?.gusiBerdarah ? 'Ya (BOP)' : 'Tidak (BOP -)';
    case 'maloklusi':
      return r.maloklusi ? 'Ya (Berjejal)' : 'Tidak (Normal)';
    case 'stomatitis':
      return r.stomatitis ? 'Ya (Sariawan)' : 'Tidak (Normal)';
    case 'umur':
      return Number(r.umur || 0);
    case 'ohisScore':
      return Number(r.ohisScore || (r.debrisIndex != null && r.calculusIndex != null ? r.debrisIndex + r.calculusIndex : 0));
    case 'dmft':
      return Number(r.dmft || 0);
    case 'deft':
      return Number(r.deft || 0);
    case 'debrisIndex':
      return Number(r.debrisIndex || 0);
    case 'calculusIndex':
      return Number(r.calculusIndex || 0);
    default:
      return '';
  }
}

// ============================================================================
// 1. COMPUTATION ENGINE: CHI-SQUARE & CROSSTAB (CATEGORICAL VS CATEGORICAL)
// ============================================================================

export function computeCrosstabAnalysis(
  respondents: RespondentData[],
  xKey: BivariateVariableKey,
  yKey: BivariateVariableKey
): CrosstabResult {
  const xOpt = BIVARIATE_VARIABLES.find(v => v.key === xKey)!;
  const yOpt = BIVARIATE_VARIABLES.find(v => v.key === yKey)!;

  // Extract categories
  const xCategoriesSet = new Set<string>();
  const yCategoriesSet = new Set<string>();

  respondents.forEach(r => {
    const xVal = String(getRawValue(r, xKey));
    const yVal = String(getRawValue(r, yKey));
    if (xVal) xCategoriesSet.add(xVal);
    if (yVal) yCategoriesSet.add(yVal);
  });

  const xCategories = Array.from(xCategoriesSet).sort();
  const yCategories = Array.from(yCategoriesSet).sort();

  // Initialize frequency matrix
  const observedMatrix: Record<string, Record<string, number>> = {};
  const rowTotals: Record<string, number> = {};
  const colTotals: Record<string, number> = {};
  let grandTotal = 0;

  xCategories.forEach(x => {
    observedMatrix[x] = {};
    rowTotals[x] = 0;
    yCategories.forEach(y => {
      observedMatrix[x][y] = 0;
      if (!colTotals[y]) colTotals[y] = 0;
    });
  });

  // Populate observed counts
  respondents.forEach(r => {
    const xVal = String(getRawValue(r, xKey));
    const yVal = String(getRawValue(r, yKey));
    if (observedMatrix[xVal] && observedMatrix[xVal][yVal] !== undefined) {
      observedMatrix[xVal][yVal]++;
      rowTotals[xVal]++;
      colTotals[yVal]++;
      grandTotal++;
    }
  });

  // Compute expected frequencies and full matrix
  const matrix: Record<string, Record<string, CrosstabCell>> = {};
  let chiSquare = 0;

  xCategories.forEach(x => {
    matrix[x] = {};
    yCategories.forEach(y => {
      const obs = observedMatrix[x][y];
      const exp = grandTotal > 0 ? (rowTotals[x] * colTotals[y]) / grandTotal : 0;
      
      if (exp > 0) {
        chiSquare += Math.pow(obs - exp, 2) / exp;
      }

      matrix[x][y] = {
        xVal: x,
        yVal: y,
        observed: obs,
        expected: Math.round(exp * 100) / 100,
        rowPercent: rowTotals[x] > 0 ? (obs / rowTotals[x]) * 100 : 0,
        colPercent: colTotals[y] > 0 ? (obs / colTotals[y]) * 100 : 0,
        totalPercent: grandTotal > 0 ? (obs / grandTotal) * 100 : 0
      };
    });
  });

  const df = Math.max(1, (xCategories.length - 1) * (yCategories.length - 1));
  const pValue = calculateChiSquarePValue(chiSquare, df);
  const isSignificant = pValue < 0.05;

  // Check 2x2 Risk Metrics (Odds Ratio & Relative Risk)
  const is2x2 = xCategories.length === 2 && yCategories.length === 2;
  let oddsRatio: number | undefined;
  let orCI95Low: number | undefined;
  let orCI95High: number | undefined;
  let relativeRisk: number | undefined;
  let rrCI95Low: number | undefined;
  let rrCI95High: number | undefined;

  if (is2x2 && grandTotal > 0) {
    const a = observedMatrix[xCategories[0]][yCategories[0]];
    const b = observedMatrix[xCategories[0]][yCategories[1]];
    const c = observedMatrix[xCategories[1]][yCategories[0]];
    const d = observedMatrix[xCategories[1]][yCategories[1]];

    if (b * c > 0) {
      oddsRatio = (a * d) / (b * c);
      if (a > 0 && b > 0 && c > 0 && d > 0) {
        const seLnOR = Math.sqrt(1 / a + 1 / b + 1 / c + 1 / d);
        orCI95Low = Math.exp(Math.log(oddsRatio) - 1.96 * seLnOR);
        orCI95High = Math.exp(Math.log(oddsRatio) + 1.96 * seLnOR);
      }
    }

    const riskGroup1 = (a + b) > 0 ? a / (a + b) : 0;
    const riskGroup2 = (c + d) > 0 ? c / (c + d) : 0;
    if (riskGroup2 > 0) {
      relativeRisk = riskGroup1 / riskGroup2;
      if (a > 0 && c > 0 && (a + b) > 0 && (c + d) > 0) {
        const seLnRR = Math.sqrt((1 / a) - (1 / (a + b)) + (1 / c) - (1 / (c + d)));
        rrCI95Low = Math.exp(Math.log(relativeRisk) - 1.96 * seLnRR);
        rrCI95High = Math.exp(Math.log(relativeRisk) + 1.96 * seLnRR);
      }
    }
  }

  // Generate automated clinical epidemiology interpretation
  let clinicalInterpretation = '';
  let recommendationNote = '';

  if (isSignificant) {
    clinicalInterpretation = `Terdapat hubungan kuantitatif signifikan secara statistik antara ${xOpt.label} dan ${yOpt.label} (Chi-Square χ² = ${chiSquare.toFixed(2)}, df = ${df}, p-value = ${pValue < 0.001 ? '< 0.001' : pValue.toFixed(3)}). Hipotesis nol (H0) ditolak pada tingkat signifikansi α = 0.05.`;
    if (oddsRatio) {
      clinicalInterpretation += ` Responden pada kategori '${xCategories[0]}' memiliki peluang (Odds Ratio) sebesar ${oddsRatio.toFixed(2)} kali lipat untuk mengalami status '${yCategories[0]}' dibandingkan kategori '${xCategories[1]}'${orCI95Low ? ` (95% CI: ${orCI95Low.toFixed(2)} - ${orCI95High?.toFixed(2)})` : ''}.`;
    }
    recommendationNote = `Intervensi promotif dan preventif kesehatan gigi perlu diprioritaskan secara spesifik pada kelompok responden '${xCategories[0]}' karena terbukti berisiko signifikan secara statistik.`;
  } else {
    clinicalInterpretation = `Tidak ditemukan hubungan signifikan secara statistik antara ${xOpt.label} dan ${yOpt.label} (Chi-Square χ² = ${chiSquare.toFixed(2)}, df = ${df}, p-value = ${pValue.toFixed(3)}). Hipotesis nol (H0) gagal ditolak (p ≥ 0.05).`;
    recommendationNote = `Variasi antara ${xOpt.label} dan ${yOpt.label} kemungkinan terjadi akibat fluktuasi acak populasi sampel. Disarankan menambah jumlah sampel atau mengontrol variabel perancu (confounding variables).`;
  }

  return {
    xKey,
    yKey,
    xLabel: xOpt.label,
    yLabel: yOpt.label,
    xCategories,
    yCategories,
    matrix,
    rowTotals,
    colTotals,
    grandTotal,
    chiSquare,
    df,
    pValue,
    isSignificant,
    is2x2,
    oddsRatio,
    orCI95Low,
    orCI95High,
    relativeRisk,
    rrCI95Low,
    rrCI95High,
    clinicalInterpretation,
    recommendationNote
  };
}

// ============================================================================
// 2. COMPUTATION ENGINE: PEARSON CORRELATION & REGRESSION (CONTINUOUS VS CONTINUOUS)
// ============================================================================

export function computeCorrelationAnalysis(
  respondents: RespondentData[],
  xKey: BivariateVariableKey,
  yKey: BivariateVariableKey
): CorrelationResult {
  const xOpt = BIVARIATE_VARIABLES.find(v => v.key === xKey)!;
  const yOpt = BIVARIATE_VARIABLES.find(v => v.key === yKey)!;

  const points: Array<{ x: number; y: number; name: string }> = [];

  respondents.forEach(r => {
    const xVal = Number(getRawValue(r, xKey));
    const yVal = Number(getRawValue(r, yKey));
    if (!isNaN(xVal) && !isNaN(yVal)) {
      points.push({ x: xVal, y: yVal, name: r.nama || 'Pasien' });
    }
  });

  const n = points.length;
  if (n < 2) {
    return {
      xKey,
      yKey,
      xLabel: xOpt.label,
      yLabel: yOpt.label,
      n,
      r: 0,
      rSquared: 0,
      tStat: 0,
      pValue: 1,
      isSignificant: false,
      slope: 0,
      intercept: 0,
      strengthLabel: 'Sangat Lemah / Tidak Ada Correlation',
      clinicalInterpretation: 'Jumlah data sampel tidak mencukupi untuk menghitung korelasi linier.',
      points: []
    };
  }

  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;

  points.forEach(p => {
    sumX += p.x;
    sumY += p.y;
    sumXY += p.x * p.y;
    sumX2 += p.x * p.x;
    sumY2 += p.y * p.y;
  });

  const num = (n * sumXY) - (sumX * sumY);
  const den = Math.sqrt(((n * sumX2) - (sumX * sumX)) * ((n * sumY2) - (sumY * sumY)));

  const r = den !== 0 ? num / den : 0;
  const rSquared = r * r;

  const df = n - 2;
  const tStat = (1 - rSquared) > 0 ? (r * Math.sqrt(df)) / Math.sqrt(1 - rSquared) : 0;
  const pValue = calculateTPValue(tStat, df);
  const isSignificant = pValue < 0.05;

  // Linear Regression y = bx + a
  const slopeDen = (n * sumX2) - (sumX * sumX);
  const slope = slopeDen !== 0 ? ((n * sumXY) - (sumX * sumY)) / slopeDen : 0;
  const intercept = (sumY - (slope * sumX)) / n;

  // Strength label
  const absR = Math.abs(r);
  let strengthLabel = '';
  if (absR >= 0.8) strengthLabel = 'Sangat Kuat';
  else if (absR >= 0.6) strengthLabel = 'Kuat';
  else if (absR >= 0.4) strengthLabel = 'Sedang / Moderat';
  else if (absR >= 0.2) strengthLabel = 'Lemah';
  else strengthLabel = 'Sangat Lemah / Tidak Berkorelasi';

  const direction = r > 0 ? 'Positif (Berbanding Lurus)' : 'Negatif (Berbanding Terbalik)';

  const clinicalInterpretation = `Ditemukan korelasi linier ${strengthLabel.toLowerCase()} bernilai ${direction} antara ${xOpt.label} dan ${yOpt.label} dengan koefisien Pearson r = ${r.toFixed(3)} (r² = ${(rSquared * 100).toFixed(1)}%, t = ${tStat.toFixed(2)}, p-value = ${pValue < 0.001 ? '< 0.001' : pValue.toFixed(3)}). ${isSignificant ? 'Hubungan korelasi ini signifikan secara statistik (p < 0.05).' : 'Korelasi ini tidak signifikan secara statistik (p ≥ 0.05).'}`;

  return {
    xKey,
    yKey,
    xLabel: xOpt.label,
    yLabel: yOpt.label,
    n,
    r,
    rSquared,
    tStat,
    pValue,
    isSignificant,
    slope,
    intercept,
    strengthLabel,
    clinicalInterpretation,
    points
  };
}

// ============================================================================
// 3. COMPUTATION ENGINE: GROUP COMPARISON / T-TEST / ANOVA (CATEGORICAL VS CONTINUOUS)
// ============================================================================

export function computeGroupComparisonAnalysis(
  respondents: RespondentData[],
  xKey: BivariateVariableKey,
  yKey: BivariateVariableKey
): GroupComparisonResult {
  const xOpt = BIVARIATE_VARIABLES.find(v => v.key === xKey)!;
  const yOpt = BIVARIATE_VARIABLES.find(v => v.key === yKey)!;

  const groupValuesMap: Record<string, number[]> = {};

  respondents.forEach(r => {
    const groupCat = String(getRawValue(r, xKey));
    const numVal = Number(getRawValue(r, yKey));

    if (groupCat && !isNaN(numVal)) {
      if (!groupValuesMap[groupCat]) groupValuesMap[groupCat] = [];
      groupValuesMap[groupCat].push(numVal);
    }
  });

  const categories = Object.keys(groupValuesMap).sort();
  let allNumbers: number[] = [];

  const groups = categories.map(cat => {
    const vals = groupValuesMap[cat];
    allNumbers = allNumbers.concat(vals);
    const count = vals.length;
    const mean = count > 0 ? vals.reduce((a, b) => a + b, 0) / count : 0;
    
    // Standard deviation
    const variance = count > 1 ? vals.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (count - 1) : 0;
    const stdDev = Math.sqrt(variance);
    const stdError = count > 0 ? stdDev / Math.sqrt(count) : 0;
    const min = count > 0 ? Math.min(...vals) : 0;
    const max = count > 0 ? Math.max(...vals) : 0;

    return {
      category: cat,
      count,
      mean: Math.round(mean * 100) / 100,
      stdDev: Math.round(stdDev * 100) / 100,
      stdError: Math.round(stdError * 100) / 100,
      min,
      max
    };
  });

  const overallMean = allNumbers.length > 0 ? allNumbers.reduce((a, b) => a + b, 0) / allNumbers.length : 0;

  // Perform Independent T-Test if 2 groups, or ANOVA F-test if > 2 groups
  const testType = groups.length === 2 ? 't-test' : 'anova';
  let tStatOrFStat = 0;
  let pValue = 1.0;

  if (groups.length === 2 && groups[0].count > 1 && groups[1].count > 1) {
    const g1 = groups[0];
    const g2 = groups[1];
    const seDiff = Math.sqrt((Math.pow(g1.stdDev, 2) / g1.count) + (Math.pow(g2.stdDev, 2) / g2.count));
    if (seDiff > 0) {
      tStatOrFStat = (g1.mean - g2.mean) / seDiff;
      const df = g1.count + g2.count - 2;
      pValue = calculateTPValue(tStatOrFStat, df);
    }
  } else if (groups.length > 2 && allNumbers.length > groups.length) {
    // One-Way ANOVA F-test
    let ssBetween = 0;
    let ssWithin = 0;

    groups.forEach(g => {
      ssBetween += g.count * Math.pow(g.mean - overallMean, 2);
      const vals = groupValuesMap[g.category];
      vals.forEach(v => {
        ssWithin += Math.pow(v - g.mean, 2);
      });
    });

    const dfBetween = groups.length - 1;
    const dfWithin = allNumbers.length - groups.length;

    const msBetween = ssBetween / dfBetween;
    const msWithin = dfWithin > 0 ? ssWithin / dfWithin : 1;

    tStatOrFStat = msWithin > 0 ? msBetween / msWithin : 0;
    pValue = calculateChiSquarePValue(tStatOrFStat * dfBetween, dfBetween);
  }

  const isSignificant = pValue < 0.05;

  let clinicalInterpretation = `Perbandingan rata-rata nilai ${yOpt.label} berdasarkan kelompok ${xOpt.label}: `;
  if (isSignificant) {
    clinicalInterpretation += `Terdapat perbedaan rata-rata yang signifikan secara statistik antara kelompok ${xOpt.label} (Uji ${testType.toUpperCase()}, Statistic = ${tStatOrFStat.toFixed(2)}, p-value = ${pValue < 0.001 ? '< 0.001' : pValue.toFixed(3)}).`;
  } else {
    clinicalInterpretation += `Tidak terdapat perbedaan rata-rata yang signifikan secara statistik antara kelompok ${xOpt.label} (Uji ${testType.toUpperCase()}, Statistic = ${tStatOrFStat.toFixed(2)}, p-value = ${pValue.toFixed(3)}).`;
  }

  return {
    xKey,
    yKey,
    xLabel: xOpt.label,
    yLabel: yOpt.label,
    groups,
    overallMean,
    tStatOrFStat,
    pValue,
    isSignificant,
    testType,
    clinicalInterpretation
  };
}
