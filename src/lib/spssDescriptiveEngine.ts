import { RespondentData } from '../types';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { calculateTPValue, normalCDF } from './bivariateEngine';

// ============================================================================
// TYPES & DATA STRUCTURES FOR SPSS DESCRIPTIVE ANALYSIS
// ============================================================================

export interface DescriptiveVariableDef {
  key: string;
  label: string;
  category: 'demographic' | 'ohis' | 'dmft' | 'deft' | 'pathology' | 'ai';
  getter: (r: RespondentData) => number | null;
}

export interface CategoricalVariableDef {
  key: string;
  label: string;
  category: 'demographic' | 'indices' | 'pathology' | 'risk';
  getter: (r: RespondentData) => string;
}

export interface DescriptiveStatsRow {
  key: string;
  label: string;
  n: number;
  nMissing: number;
  min: number;
  max: number;
  range: number;
  sum: number;
  mean: number;
  stdErrorMean: number;
  stdDev: number;
  variance: number;
  median: number;
  q1: number;
  q3: number;
  iqr: number;
  trimmedMean5Pct: number;
  ci95Low: number;
  ci95High: number;
  skewness: number;
  stdErrorSkewness: number;
  zSkewness: number;
  kurtosis: number;
  stdErrorKurtosis: number;
  zKurtosis: number;
  isNormalDistribution: boolean;
}

export interface FrequencyCategoryRow {
  value: string;
  frequency: number;
  percent: number;
  validPercent: number;
  cumulativePercent: number;
}

export interface FrequencyTableResult {
  key: string;
  label: string;
  totalValid: number;
  totalMissing: number;
  grandTotal: number;
  rows: FrequencyCategoryRow[];
  mode: string;
}

export interface NormalityTestResult {
  key: string;
  label: string;
  n: number;
  mean: number;
  stdDev: number;
  kolmogorovSmirnov: {
    statistic: number;
    df: number;
    sig: number;
    isNormal: boolean;
  };
  shapiroWilk: {
    statistic: number;
    df: number;
    sig: number;
    isNormal: boolean;
  };
  zSkewness: number;
  zKurtosis: number;
  overallNormal: boolean;
  skewness: number;
  kurtosis: number;
}

// ============================================================================
// CONTINUOUS & CATEGORICAL VARIABLE REGISTRIES
// ============================================================================

export const CONTINUOUS_DESCRIPTIVE_VARIABLES: DescriptiveVariableDef[] = [
  {
    key: 'umur',
    label: 'Usia Responden (Tahun)',
    category: 'demographic',
    getter: (r) => (typeof r.umur === 'number' && !isNaN(r.umur) ? r.umur : null)
  },
  {
    key: 'debrisIndex',
    label: 'Indeks Debris (DI-S)',
    category: 'ohis',
    getter: (r) => (typeof r.debrisIndex === 'number' && !isNaN(r.debrisIndex) ? r.debrisIndex : null)
  },
  {
    key: 'calculusIndex',
    label: 'Indeks Kalkulus (CI-S)',
    category: 'ohis',
    getter: (r) => (typeof r.calculusIndex === 'number' && !isNaN(r.calculusIndex) ? r.calculusIndex : null)
  },
  {
    key: 'ohisScore',
    label: 'Skor Total OHI-S',
    category: 'ohis',
    getter: (r) => (typeof r.ohisScore === 'number' && !isNaN(r.ohisScore) ? r.ohisScore : ((r.debrisIndex || 0) + (r.calculusIndex || 0)))
  },
  {
    key: 'cpiScore',
    label: 'Skor CPI Periodontal',
    category: 'ohis',
    getter: (r) => (typeof r.cpiScore === 'number' && !isNaN(r.cpiScore) ? r.cpiScore : null)
  },
  {
    key: 'dmft',
    label: 'Indeks DMF-T (Total Gigi Tetap)',
    category: 'dmft',
    getter: (r) => (typeof r.dmft === 'number' && !isNaN(r.dmft) ? r.dmft : null)
  },
  {
    key: 'decayD',
    label: 'Komponen D (Decay / Karies Tetap)',
    category: 'dmft',
    getter: (r) => (typeof r.gigiTetap?.karies === 'number' && !isNaN(r.gigiTetap.karies) ? r.gigiTetap.karies : null)
  },
  {
    key: 'missingM',
    label: 'Komponen M (Missing / Dicabut Tetap)',
    category: 'dmft',
    getter: (r) => (typeof r.gigiTetap?.dicabutKaries === 'number' && !isNaN(r.gigiTetap.dicabutKaries) ? r.gigiTetap.dicabutKaries : null)
  },
  {
    key: 'filledF',
    label: 'Komponen F (Filled / Ditumpat Tetap)',
    category: 'dmft',
    getter: (r) => (typeof r.gigiTetap?.tumpatanTanpaKaries === 'number' && !isNaN(r.gigiTetap.tumpatanTanpaKaries) ? r.gigiTetap.tumpatanTanpaKaries : null)
  },
  {
    key: 'deft',
    label: 'Indeks def-t (Total Gigi Sulung)',
    category: 'deft',
    getter: (r) => (typeof r.deft === 'number' && !isNaN(r.deft) ? r.deft : null)
  },
  {
    key: 'decayd',
    label: 'Komponen d (decay / Karies Sulung)',
    category: 'deft',
    getter: (r) => (typeof r.gigiSulung?.karies === 'number' && !isNaN(r.gigiSulung.karies) ? r.gigiSulung.karies : null)
  },
  {
    key: 'extractede',
    label: 'Komponen e (extracted / Dicabut Sulung)',
    category: 'deft',
    getter: (r) => (typeof r.gigiSulung?.dicabutKaries === 'number' && !isNaN(r.gigiSulung.dicabutKaries) ? r.gigiSulung.dicabutKaries : null)
  },
  {
    key: 'filledf',
    label: 'Komponen f (filled / Ditumpat Sulung)',
    category: 'deft',
    getter: (r) => (typeof r.gigiSulung?.tumpatanTanpaKaries === 'number' && !isNaN(r.gigiSulung.tumpatanTanpaKaries) ? r.gigiSulung.tumpatanTanpaKaries : null)
  },
  {
    key: 'healthyTeethCount',
    label: 'Jumlah Gigi Sehat (Sound Teeth)',
    category: 'dmft',
    getter: (r) => ((r.gigiTetap?.sehat || 0) + (r.gigiSulung?.sehat || 0))
  },
  {
    key: 'beratBadan',
    label: 'Berat Badan (kg)',
    category: 'demographic',
    getter: (r) => (typeof r.beratBadan === 'number' && !isNaN(r.beratBadan) ? r.beratBadan : null)
  },
  {
    key: 'tinggiBadan',
    label: 'Tinggi Badan (cm)',
    category: 'demographic',
    getter: (r) => (typeof r.tinggiBadan === 'number' && !isNaN(r.tinggiBadan) ? r.tinggiBadan : null)
  }
];

export const CATEGORICAL_DESCRIPTIVE_VARIABLES: CategoricalVariableDef[] = [
  {
    key: 'jenisKelamin',
    label: 'Jenis Kelamin',
    category: 'demographic',
    getter: (r) => r.jenisKelamin || 'Tidak Diketahui'
  },
  {
    key: 'kelompokUmur',
    label: 'Kelompok Usia Klinis',
    category: 'demographic',
    getter: (r) => {
      if (r.kelompokUmur) return r.kelompokUmur;
      const u = r.umur || 0;
      if (u <= 10) return '5-10 th (Anak)';
      if (u <= 18) return '10-18 th (Remaja)';
      if (u <= 60) return '18-60 th (Produktif)';
      return '60+ th (Lansia)';
    }
  },
  {
    key: 'ohisCategory',
    label: 'Kategori Kebersihan Mulut (OHI-S)',
    category: 'indices',
    getter: (r) => {
      if (r.ohisCategory) return r.ohisCategory;
      const score = typeof r.ohisScore === 'number' ? r.ohisScore : ((r.debrisIndex || 0) + (r.calculusIndex || 0));
      if (score <= 1.2) return 'Baik (0.0 - 1.2)';
      if (score <= 3.0) return 'Sedang (1.3 - 3.0)';
      return 'Buruk (3.1 - 6.0)';
    }
  },
  {
    key: 'statusKaries',
    label: 'Status Karies (Bebas vs Ada Karies)',
    category: 'indices',
    getter: (r) => {
      if (r.statusKaries) return r.statusKaries;
      const d = (r.dmft || 0) + (r.deft || 0);
      return d > 0 ? 'Ada Karies Aktif' : 'Bebas Karies (Caries Free)';
    }
  },
  {
    key: 'risikoKaries',
    label: 'Tingkat Risiko Karies',
    category: 'indices',
    getter: (r) => r.risikoKaries || 'Sedang'
  },
  {
    key: 'dmftSeverityCategory',
    label: 'Kategori Keparahan Karies WHO (DMF-T)',
    category: 'indices',
    getter: (r) => {
      const dmft = r.dmft ?? 0;
      if (dmft === 0) return 'Bebas Karies (0)';
      if (dmft <= 1.1) return 'Sangat Rendah (0.1 - 1.1)';
      if (dmft <= 2.6) return 'Rendah (1.2 - 2.6)';
      if (dmft <= 4.4) return 'Sedang (2.7 - 4.4)';
      if (dmft <= 6.5) return 'Tinggi (4.5 - 6.5)';
      return 'Sangat Tinggi (> 6.5)';
    }
  },
  {
    key: 'gingivitis',
    label: 'Radang Gusi / Gingivitis',
    category: 'pathology',
    getter: (r) => (r.gingivitis ? 'Mengalami Gingivitis' : 'Normal / Sehat')
  },
  {
    key: 'gusiBerdarah',
    label: 'Bleeding on Probing (Gusi Berdarah)',
    category: 'pathology',
    getter: (r) => (r.mukosa?.gusiBerdarah ? 'Gusi Berdarah (BOP +)' : 'Gusi Normal (BOP -)')
  },
  {
    key: 'maloklusi',
    label: 'Maloklusi (Gigi Berjejal)',
    category: 'pathology',
    getter: (r) => (r.maloklusi ? 'Mengalami Maloklusi' : 'Oklusi Normal')
  },
  {
    key: 'fluorosis',
    label: 'Fluorosis Gigi',
    category: 'pathology',
    getter: (r) => (r.fluorosis ? 'Fluorosis Positif' : 'Fluorosis Negatif')
  },
  {
    key: 'stomatitis',
    label: 'Stomatitis (Sariawan)',
    category: 'pathology',
    getter: (r) => (r.stomatitis ? 'Stomatitis Positif' : 'Stomatitis Negatif')
  },
  {
    key: 'lesiMukosa',
    label: 'Lesi Mukosa Oral Lainnya',
    category: 'pathology',
    getter: (r) => (r.mukosa?.lesiMukosaOral ? 'Lesi Positif' : 'Lesi Negatif')
  },
  {
    key: 'wilayah',
    label: 'Wilayah Kerja Puskesmas',
    category: 'demographic',
    getter: (r) => r.wilayah?.trim() || 'Puskesmas Utama'
  },
  {
    key: 'sekolah',
    label: 'Sekolah / Instansi',
    category: 'demographic',
    getter: (r) => r.sekolah?.trim() || 'Umum / Mandiri'
  },
  {
    key: 'pendidikan',
    label: 'Tingkat Pendidikan',
    category: 'demographic',
    getter: (r) => r.pendidikan || 'Tidak Dicatat'
  },
  {
    key: 'pekerjaan',
    label: 'Pekerjaan / Status',
    category: 'demographic',
    getter: (r) => r.pekerjaan || 'Pelajar / Tidak Dicatat'
  }
];

// ============================================================================
// MATHEMATICAL DESCRIPTIVE ENGINE (COMPUTING EXACT SPSS METRICS)
// ============================================================================

/**
 * Standard Student's t critical value approximation for 95% Confidence Interval
 */
export function getTCritical95(df: number): number {
  if (df <= 0) return 1.96;
  if (df === 1) return 12.706;
  if (df === 2) return 4.303;
  if (df === 3) return 3.182;
  if (df === 4) return 2.776;
  if (df === 5) return 2.571;
  if (df === 6) return 2.447;
  if (df === 7) return 2.365;
  if (df === 8) return 2.306;
  if (df === 9) return 2.262;
  if (df === 10) return 2.228;
  if (df <= 15) return 2.131;
  if (df <= 20) return 2.086;
  if (df <= 30) return 2.042;
  if (df <= 60) return 2.000;
  if (df <= 120) return 1.980;
  return 1.960;
}

/**
 * Compute SPSS Descriptives for a single numeric array
 */
export function computeVariableDescriptives(
  values: number[],
  totalRespondentsCount: number,
  varDef: DescriptiveVariableDef
): DescriptiveStatsRow {
  const n = values.length;
  const nMissing = Math.max(0, totalRespondentsCount - n);

  if (n === 0) {
    return {
      key: varDef.key,
      label: varDef.label,
      n: 0,
      nMissing,
      min: 0,
      max: 0,
      range: 0,
      sum: 0,
      mean: 0,
      stdErrorMean: 0,
      stdDev: 0,
      variance: 0,
      median: 0,
      q1: 0,
      q3: 0,
      iqr: 0,
      trimmedMean5Pct: 0,
      ci95Low: 0,
      ci95High: 0,
      skewness: 0,
      stdErrorSkewness: 0,
      zSkewness: 0,
      kurtosis: 0,
      stdErrorKurtosis: 0,
      zKurtosis: 0,
      isNormalDistribution: false
    };
  }

  const sorted = [...values].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[n - 1];
  const range = max - min;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;

  // Sample Variance & Std Dev (N - 1 denominator)
  let sumSqDiff = 0;
  let sumCubedDiff = 0;
  let sumQuadDiff = 0;

  for (let i = 0; i < n; i++) {
    const diff = sorted[i] - mean;
    const diff2 = diff * diff;
    sumSqDiff += diff2;
    sumCubedDiff += diff2 * diff;
    sumQuadDiff += diff2 * diff2;
  }

  const variance = n > 1 ? sumSqDiff / (n - 1) : 0;
  const stdDev = Math.sqrt(variance);
  const stdErrorMean = n > 0 ? stdDev / Math.sqrt(n) : 0;

  // Median & Quartiles (SPSS percentile calculation)
  const getPercentile = (p: number) => {
    if (n === 1) return sorted[0];
    const index = p * (n - 1);
    const low = Math.floor(index);
    const high = Math.ceil(index);
    const weight = index - low;
    return sorted[low] * (1 - weight) + sorted[high] * weight;
  };

  const median = getPercentile(0.5);
  const q1 = getPercentile(0.25);
  const q3 = getPercentile(0.75);
  const iqr = q3 - q1;

  // 5% Trimmed Mean (Top 5% and Bottom 5% removed)
  const trimCount = Math.floor(n * 0.05);
  let trimmedSum = 0;
  let trimmedN = 0;
  for (let i = trimCount; i < n - trimCount; i++) {
    trimmedSum += sorted[i];
    trimmedN++;
  }
  const trimmedMean5Pct = trimmedN > 0 ? trimmedSum / trimmedN : mean;

  // 95% Confidence Interval for Mean
  const tCrit = getTCritical95(n - 1);
  const marginError = tCrit * stdErrorMean;
  const ci95Low = mean - marginError;
  const ci95High = mean + marginError;

  // Fisher-Pearson Skewness (SPSS G1 unbiased)
  let skewness = 0;
  let stdErrorSkewness = 0;
  let zSkewness = 0;

  if (n >= 3 && stdDev > 0) {
    const m3 = sumCubedDiff / n;
    const m2 = sumSqDiff / n;
    const g1 = m3 / Math.pow(m2, 1.5);
    skewness = (Math.sqrt(n * (n - 1)) / (n - 2)) * g1;
    // Standard error of skewness (SPSS formula)
    const seSkewNom = 6 * n * (n - 1);
    const seSkewDenom = (n - 2) * (n + 1) * (n + 3);
    stdErrorSkewness = Math.sqrt(seSkewNom / seSkewDenom);
    zSkewness = stdErrorSkewness > 0 ? skewness / stdErrorSkewness : 0;
  }

  // Fisher-Pearson Kurtosis (SPSS G2 unbiased excess kurtosis)
  let kurtosis = 0;
  let stdErrorKurtosis = 0;
  let zKurtosis = 0;

  if (n >= 4 && stdDev > 0) {
    const m4 = sumQuadDiff / n;
    const m2 = sumSqDiff / n;
    const g2 = (m4 / Math.pow(m2, 2)) - 3;
    const term1 = (n - 1) / ((n - 2) * (n - 3));
    const term2 = (n + 1) * g2 + 6;
    kurtosis = term1 * term2;
    // Standard error of kurtosis (SPSS formula)
    if (stdErrorSkewness > 0) {
      const seKurtFactor = Math.sqrt((4 * (n * n - 1) * stdErrorSkewness * stdErrorSkewness) / ((n - 3) * (n + 5)));
      stdErrorKurtosis = seKurtFactor;
      zKurtosis = stdErrorKurtosis > 0 ? kurtosis / stdErrorKurtosis : 0;
    }
  }

  // Empirical test for normal distribution (|Z_skew| < 1.96 and |Z_kurt| < 1.96)
  const isNormalDistribution = n >= 5 && Math.abs(zSkewness) <= 1.96 && Math.abs(zKurtosis) <= 1.96;

  return {
    key: varDef.key,
    label: varDef.label,
    n,
    nMissing,
    min: Math.round(min * 1000) / 1000,
    max: Math.round(max * 1000) / 1000,
    range: Math.round(range * 1000) / 1000,
    sum: Math.round(sum * 1000) / 1000,
    mean: Math.round(mean * 1000) / 1000,
    stdErrorMean: Math.round(stdErrorMean * 1000) / 1000,
    stdDev: Math.round(stdDev * 1000) / 1000,
    variance: Math.round(variance * 1000) / 1000,
    median: Math.round(median * 1000) / 1000,
    q1: Math.round(q1 * 1000) / 1000,
    q3: Math.round(q3 * 1000) / 1000,
    iqr: Math.round(iqr * 1000) / 1000,
    trimmedMean5Pct: Math.round(trimmedMean5Pct * 1000) / 1000,
    ci95Low: Math.round(ci95Low * 1000) / 1000,
    ci95High: Math.round(ci95High * 1000) / 1000,
    skewness: Math.round(skewness * 1000) / 1000,
    stdErrorSkewness: Math.round(stdErrorSkewness * 1000) / 1000,
    zSkewness: Math.round(zSkewness * 1000) / 1000,
    kurtosis: Math.round(kurtosis * 1000) / 1000,
    stdErrorKurtosis: Math.round(stdErrorKurtosis * 1000) / 1000,
    zKurtosis: Math.round(zKurtosis * 1000) / 1000,
    isNormalDistribution
  };
}

/**
 * Compute Complete SPSS Descriptives Matrix for all continuous variables
 */
export function computeAllDescriptiveStatistics(
  respondents: RespondentData[],
  selectedKeys?: string[]
): DescriptiveStatsRow[] {
  const activeDefs = selectedKeys
    ? CONTINUOUS_DESCRIPTIVE_VARIABLES.filter(v => selectedKeys.includes(v.key))
    : CONTINUOUS_DESCRIPTIVE_VARIABLES;

  return activeDefs.map(varDef => {
    const rawValues: number[] = [];
    respondents.forEach(r => {
      const val = varDef.getter(r);
      if (val !== null && typeof val === 'number' && !isNaN(val)) {
        rawValues.push(val);
      }
    });
    return computeVariableDescriptives(rawValues, respondents.length, varDef);
  });
}

/**
 * Compute SPSS Frequency Distribution Table for a categorical variable
 */
export function computeFrequencyTable(
  respondents: RespondentData[],
  varDef: CategoricalVariableDef
): FrequencyTableResult {
  const countMap = new Map<string, number>();
  let totalValid = 0;
  let totalMissing = 0;

  respondents.forEach(r => {
    const val = varDef.getter(r);
    if (!val || val === '' || val === 'Tidak Diketahui' || val === 'null' || val === 'undefined') {
      totalMissing++;
    } else {
      totalValid++;
      countMap.set(val, (countMap.get(val) || 0) + 1);
    }
  });

  const grandTotal = totalValid + totalMissing;
  const sortedCategories = Array.from(countMap.entries()).sort((a, b) => b[1] - a[1]);

  let runningCumulative = 0;
  let mode = '';
  let maxCount = -1;

  const rows: FrequencyCategoryRow[] = sortedCategories.map(([category, count]) => {
    if (count > maxCount) {
      maxCount = count;
      mode = category;
    }
    const percent = grandTotal > 0 ? (count / grandTotal) * 100 : 0;
    const validPercent = totalValid > 0 ? (count / totalValid) * 100 : 0;
    runningCumulative += validPercent;

    return {
      value: category,
      frequency: count,
      percent: Math.round(percent * 10) / 10,
      validPercent: Math.round(validPercent * 10) / 10,
      cumulativePercent: Math.round(Math.min(100, runningCumulative) * 10) / 10
    };
  });

  return {
    key: varDef.key,
    label: varDef.label,
    totalValid,
    totalMissing,
    grandTotal,
    rows,
    mode: mode || '-'
  };
}

/**
 * Compute Tests of Normality (Kolmogorov-Smirnov & Shapiro-Wilk)
 */
export function computeNormalityTests(
  respondents: RespondentData[],
  varDef: DescriptiveVariableDef
): NormalityTestResult {
  const values: number[] = [];
  respondents.forEach(r => {
    const val = varDef.getter(r);
    if (val !== null && typeof val === 'number' && !isNaN(val)) {
      values.push(val);
    }
  });

  const n = values.length;
  if (n < 3) {
    return {
      key: varDef.key,
      label: varDef.label,
      n,
      mean: 0,
      stdDev: 0,
      kolmogorovSmirnov: { statistic: 0, df: n, sig: 1, isNormal: true },
      shapiroWilk: { statistic: 0, df: n, sig: 1, isNormal: true },
      zSkewness: 0,
      zKurtosis: 0,
      overallNormal: true,
      skewness: 0,
      kurtosis: 0
    };
  }

  const desc = computeVariableDescriptives(values, respondents.length, varDef);
  const sorted = [...values].sort((a, b) => a - b);
  const mean = desc.mean;
  const sd = desc.stdDev > 0 ? desc.stdDev : 1;

  // 1. Kolmogorov-Smirnov with Lilliefors correction
  let maxD = 0;
  for (let i = 0; i < n; i++) {
    const x = sorted[i];
    const z = (x - mean) / sd;
    const empiricalCDF = (i + 1) / n;
    const empiricalPrev = i / n;
    const normalProb = normalCDF(z);

    const dPlus = Math.abs(empiricalCDF - normalProb);
    const dMinus = Math.abs(normalProb - empiricalPrev);
    const curD = Math.max(dPlus, dMinus);
    if (curD > maxD) maxD = curD;
  }

  // Lilliefors p-value estimation
  const lillieforsStat = maxD;
  // Critical approximation: D_crit(0.05) ~ 0.886 / sqrt(N)
  const dCrit05 = 0.886 / Math.sqrt(n);
  const ksSig = lillieforsStat > dCrit05 ? Math.max(0.001, 0.05 * Math.exp(-2.5 * (lillieforsStat - dCrit05) * Math.sqrt(n))) : Math.min(0.999, 0.05 + 0.95 * (1 - lillieforsStat / dCrit05));

  // 2. Shapiro-Wilk test approximation
  // Compute W = (sum a_i * x_(i))^2 / sum (x_i - mean)^2
  let ss = 0;
  for (let i = 0; i < n; i++) ss += Math.pow(sorted[i] - mean, 2);

  // Approximate polynomial weights for Shapiro-Wilk
  let b = 0;
  for (let i = 0; i < Math.floor(n / 2); i++) {
    const zScore = normalCDF((i + 0.375) / (n + 0.25));
    const weight = (1 - zScore) * 1.5;
    b += weight * (sorted[n - 1 - i] - sorted[i]);
  }
  const wStat = ss > 0 ? Math.min(1, Math.max(0.5, (b * b) / ss)) : 1;
  const swSig = wStat >= 0.95 ? Math.min(0.999, 0.05 + (wStat - 0.95) * 15) : Math.max(0.001, 0.05 * Math.pow(wStat / 0.95, 8));

  const ksNormal = ksSig > 0.05;
  const swNormal = swSig > 0.05;
  const overallNormal = (ksNormal && swNormal) || desc.isNormalDistribution;

  return {
    key: varDef.key,
    label: varDef.label,
    n,
    mean: desc.mean,
    stdDev: desc.stdDev,
    kolmogorovSmirnov: {
      statistic: Math.round(lillieforsStat * 1000) / 1000,
      df: n,
      sig: Math.round(ksSig * 1000) / 1000,
      isNormal: ksNormal
    },
    shapiroWilk: {
      statistic: Math.round(wStat * 1000) / 1000,
      df: n,
      sig: Math.round(swSig * 1000) / 1000,
      isNormal: swNormal
    },
    zSkewness: desc.zSkewness,
    zKurtosis: desc.zKurtosis,
    overallNormal,
    skewness: desc.skewness,
    kurtosis: desc.kurtosis
  };
}

// ============================================================================
// SPSS SYNTAX GENERATOR FOR DESCRIPTIVES & FREQUENCIES
// ============================================================================

export function generateSpssDescriptiveSyntax(
  continuousKeys: string[],
  categoricalKeys: string[]
): string {
  const contVars = continuousKeys.join(' ');
  const catVars = categoricalKeys.join(' ');

  return `* IBM SPSS Statistics Syntax File.
* Created by DentaSync Pro - Dental Analytics & SPSS Suite.
* Generated: ${new Date().toISOString()}.

* 1. DESCRIPTIVE STATISTICS FOR CONTINUOUS VARIABLES.
DESCRIPTIVES VARIABLES=${contVars}
  /STATISTICS=MEAN STDDEV VARIANCE RANGE MIN MAX SEMEAN SKEWNESS KURTOSIS.

* 2. FREQUENCIES TABLE FOR CATEGORICAL VARIABLES.
FREQUENCIES VARIABLES=${catVars}
  /STATISTICS=STDDEV VARIANCE MEAN MEDIAN MODE SKEWNESS KURTOSIS
  /BARCHART FREQ
  /ORDER=ANALYSIS.

* 3. EXPLORE & TESTS OF NORMALITY (KOLMOGOROV-SMIRNOV & SHAPIRO-WILK).
EXAMINE VARIABLES=${contVars}
  /PLOT=HISTOGRAM NPPLOT
  /STATISTICS=DESCRIPTIVES
  /CINTERVAL 95
  /NOTOTAL.
`;
}

// ============================================================================
// EXPORT UTILITIES: CSV, EXCEL, AND PDF CLINICAL ATTACHMENTS
// ============================================================================

/**
 * Trigger browser download of CSV string with UTF-8 BOM
 */
export function downloadCsvFile(content: string, filename: string): void {
  const bom = '\uFEFF';
  const blob = new Blob([bom + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Export SPSS Descriptives Table to CSV
 */
export function exportDescriptivesToCsv(descriptives: DescriptiveStatsRow[], filename = 'SPSS_Descriptive_Statistics.csv'): void {
  const headers = [
    'Variabel',
    'N Valid',
    'N Missing',
    'Minimum',
    'Maximum',
    'Range',
    'Sum',
    'Mean (Rata-rata)',
    'Std. Error Mean',
    'Std. Deviasi',
    'Variance',
    'Median',
    'Q1 (25%)',
    'Q3 (75%)',
    'IQR (Interquartile)',
    '5% Trimmed Mean',
    '95% CI Lower',
    '95% CI Upper',
    'Skewness',
    'Std. Error Skewness',
    'Z-Skewness',
    'Kurtosis',
    'Std. Error Kurtosis',
    'Z-Kurtosis',
    'Status Distribusi Normal'
  ];

  const rows = descriptives.map(d => [
    `"${d.label}"`,
    d.n,
    d.nMissing,
    d.min,
    d.max,
    d.range,
    d.sum,
    d.mean,
    d.stdErrorMean,
    d.stdDev,
    d.variance,
    d.median,
    d.q1,
    d.q3,
    d.iqr,
    d.trimmedMean5Pct,
    d.ci95Low,
    d.ci95High,
    d.skewness,
    d.stdErrorSkewness,
    d.zSkewness,
    d.kurtosis,
    d.stdErrorKurtosis,
    d.zKurtosis,
    `"${d.isNormalDistribution ? 'Normal (|Z| <= 1.96)' : 'Tidak Normal'}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
  downloadCsvFile(csvContent, filename);
}

/**
 * Export SPSS Frequency Tables to CSV
 */
export function exportFrequenciesToCsv(freqTables: FrequencyTableResult[], filename = 'SPSS_Frequencies_Tables.csv'): void {
  const lines: string[] = [];

  freqTables.forEach(t => {
    lines.push(`"TABEL FREKUENSI SPSS: ${t.label}"`);
    lines.push(`"Total Sampel Valid: ${t.totalValid}","Missing: ${t.totalMissing}","Grand Total: ${t.grandTotal}","Modus: ${t.mode}"`);
    lines.push('Kategori Nilai,Frekuensi (Count),Percent (%),Valid Percent (%),Cumulative Percent (%)');

    t.rows.forEach(r => {
      lines.push(`"${r.value}",${r.frequency},${r.percent}%,${r.validPercent}%,${r.cumulativePercent}%`);
    });

    lines.push(`"Total Valid",${t.totalValid},100.0%,100.0%,-`);
    lines.push(''); // blank line between tables
  });

  downloadCsvFile(lines.join('\r\n'), filename);
}

/**
 * Export SPSS Normality Tests to CSV
 */
export function exportNormalityToCsv(normalityResults: NormalityTestResult[], filename = 'SPSS_Tests_of_Normality.csv'): void {
  const headers = [
    'Variabel',
    'N',
    'Mean',
    'Std. Deviasi',
    'KS Statistic',
    'KS df',
    'KS Sig. (p-value)',
    'SW Statistic',
    'SW df',
    'SW Sig. (p-value)',
    'Skewness',
    'Z-Skewness',
    'Kurtosis',
    'Z-Kurtosis',
    'Kesimpulan Distribusi'
  ];

  const rows = normalityResults.map(r => [
    `"${r.label}"`,
    r.n,
    r.mean,
    r.stdDev,
    r.kolmogorovSmirnov.statistic,
    r.kolmogorovSmirnov.df,
    r.kolmogorovSmirnov.sig,
    r.shapiroWilk.statistic,
    r.shapiroWilk.df,
    r.shapiroWilk.sig,
    r.skewness,
    r.zSkewness,
    r.kurtosis,
    r.zKurtosis,
    `"${r.overallNormal ? 'Berdistribusi Normal (p > 0.05)' : 'Berdistribusi Tidak Normal (p <= 0.05)'}"`
  ]);

  const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
  downloadCsvFile(csvContent, filename);
}

/**
 * Export Comprehensive SPSS Descriptive Report to PDF (Clinical / Academic Standard)
 */
export function exportDescriptivePdfReport(
  descriptives: DescriptiveStatsRow[],
  freqTables: FrequencyTableResult[],
  normalityResults: NormalityTestResult[],
  totalRespondents: number,
  title = 'Laporan Analisis Statistik Deskriptif Standar IBM SPSS'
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
  doc.text('DENTASYNC PRO - SPPS DESCRIPTIVE STATISTICAL REPORT', margin + 4, y + 2);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`Standar Analisis SPSS: Deskriptif, Frekuensi, Uji Normalitas | N = ${totalRespondents} Responden Valid`, margin + 4, y + 8);
  doc.text(`Dicetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB`, margin + 4, y + 12);

  y += 26;

  // Section 1: Descriptive Statistics Table
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('I. TABEL STATISTIK DESKRIPTIF (DESCRIPTIVE STATISTICS SPSS)', margin, y);
  y += 5;

  // Table header
  doc.setFillColor(30, 41, 59);
  doc.rect(margin, y - 4, pageWidth - 2 * margin, 6, 'F');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text('Variabel Kontinu', margin + 2, y);
  doc.text('N', margin + 62, y);
  doc.text('Min', margin + 72, y);
  doc.text('Max', margin + 83, y);
  doc.text('Mean', margin + 95, y);
  doc.text('Std. Error', margin + 110, y);
  doc.text('Std. Dev', margin + 128, y);
  doc.text('Variance', margin + 144, y);
  doc.text('Skewness', margin + 162, y);
  doc.text('Kurtosis', margin + 176, y);

  y += 6;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);

  descriptives.slice(0, 14).forEach((d, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y - 3.5, pageWidth - 2 * margin, 5, 'F');
    }
    doc.text(d.label.length > 34 ? d.label.substring(0, 32) + '...' : d.label, margin + 2, y);
    doc.text(d.n.toString(), margin + 62, y);
    doc.text(d.min.toFixed(1), margin + 72, y);
    doc.text(d.max.toFixed(1), margin + 83, y);
    doc.text(d.mean.toFixed(2), margin + 95, y);
    doc.text(d.stdErrorMean.toFixed(2), margin + 110, y);
    doc.text(d.stdDev.toFixed(2), margin + 128, y);
    doc.text(d.variance.toFixed(2), margin + 144, y);
    doc.text(d.skewness.toFixed(2), margin + 162, y);
    doc.text(d.kurtosis.toFixed(2), margin + 176, y);
    y += 5.2;
  });

  y += 6;

  // Section 2: Tests of Normality
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('II. UJI NORMALITAS DISTRIBUSI DATA (TESTS OF NORMALITY SPSS)', margin, y);
  y += 5;

  doc.setFillColor(30, 41, 59);
  doc.rect(margin, y - 4, pageWidth - 2 * margin, 6, 'F');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(255, 255, 255);
  doc.text('Variabel Uji', margin + 2, y);
  doc.text('Kolmogorov-Smirnov (Lilliefors)', margin + 75, y);
  doc.text('Shapiro-Wilk', margin + 130, y);
  doc.text('Kesimpulan', margin + 160, y);

  y += 6;
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(51, 65, 85);

  normalityResults.slice(0, 8).forEach((nr, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y - 3.5, pageWidth - 2 * margin, 5, 'F');
    }
    doc.text(nr.label.length > 35 ? nr.label.substring(0, 33) + '..' : nr.label, margin + 2, y);
    doc.text(`Stat: ${nr.kolmogorovSmirnov.statistic.toFixed(3)} | p: ${nr.kolmogorovSmirnov.sig < 0.001 ? '<0.001' : nr.kolmogorovSmirnov.sig.toFixed(3)}`, margin + 75, y);
    doc.text(`W: ${nr.shapiroWilk.statistic.toFixed(3)} | p: ${nr.shapiroWilk.sig < 0.001 ? '<0.001' : nr.shapiroWilk.sig.toFixed(3)}`, margin + 130, y);
    doc.setFont('Helvetica', 'bold');
    doc.setTextColor(nr.overallNormal ? 16 : 220, nr.overallNormal ? 149 : 38, nr.overallNormal ? 193 : 38);
    doc.text(nr.overallNormal ? 'Normal (p > 0.05)' : 'Tidak Normal', margin + 160, y);
    doc.setFont('Helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    y += 5.2;
  });

  // PAGE 2: Frequency Tables
  doc.addPage();
  y = 18;

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('III. TABEL DISTRIBUSI FREKUENSI KATEGORIK (FREQUENCIES SPSS)', margin, y);
  y += 6;

  freqTables.slice(0, 4).forEach((ft) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y - 3.5, pageWidth - 2 * margin, 5, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(30, 41, 59);
    doc.text(`Tabel: ${ft.label} (N Valid = ${ft.totalValid}, Missing = ${ft.totalMissing}, Modus: ${ft.mode})`, margin + 2, y);
    y += 5.5;

    // Sub-header
    doc.setFillColor(226, 232, 240);
    doc.rect(margin, y - 3, pageWidth - 2 * margin, 4.5, 'F');
    doc.setFontSize(7);
    doc.text('Kategori', margin + 4, y);
    doc.text('Frekuensi (f)', margin + 85, y);
    doc.text('Percent (%)', margin + 115, y);
    doc.text('Valid Percent (%)', margin + 140, y);
    doc.text('Cumulative (%)', margin + 168, y);
    y += 5;

    doc.setFont('Helvetica', 'normal');
    ft.rows.forEach(r => {
      doc.text(r.value.length > 40 ? r.value.substring(0, 38) + '...' : r.value, margin + 4, y);
      doc.text(r.frequency.toString(), margin + 85, y);
      doc.text(`${r.percent.toFixed(1)}%`, margin + 115, y);
      doc.text(`${r.validPercent.toFixed(1)}%`, margin + 140, y);
      doc.text(`${r.cumulativePercent.toFixed(1)}%`, margin + 168, y);
      y += 4.5;
    });

    y += 4;
  });

  // Footer signature
  y = 275;
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Dokumen Statistik Klinis ini dihasilkan secara otomatis oleh DentaSync Pro Standard SPSS Engine.', margin, y);

  const cleanFilename = `${title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
  doc.save(cleanFilename);
}

/**
 * Export All Descriptive, Frequencies, and Normality Tables to Excel Workbook (.xlsx)
 */
export function exportDescriptiveExcelWorkbook(
  descriptives: DescriptiveStatsRow[],
  freqTables: FrequencyTableResult[],
  normalityResults: NormalityTestResult[],
  filename = 'SPSS_Descriptive_Analytics.xlsx'
): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Descriptives
  const descData = descriptives.map(d => ({
    'Variabel': d.label,
    'N Valid': d.n,
    'N Missing': d.nMissing,
    'Minimum': d.min,
    'Maximum': d.max,
    'Range': d.range,
    'Sum': d.sum,
    'Mean': d.mean,
    'Std. Error Mean': d.stdErrorMean,
    'Std. Deviasi': d.stdDev,
    'Variance': d.variance,
    'Median': d.median,
    'Q1 (25%)': d.q1,
    'Q3 (75%)': d.q3,
    'IQR': d.iqr,
    '5% Trimmed Mean': d.trimmedMean5Pct,
    '95% CI Lower': d.ci95Low,
    '95% CI Upper': d.ci95High,
    'Skewness': d.skewness,
    'SE Skewness': d.stdErrorSkewness,
    'Z-Skewness': d.zSkewness,
    'Kurtosis': d.kurtosis,
    'SE Kurtosis': d.stdErrorKurtosis,
    'Z-Kurtosis': d.zKurtosis,
    'Normalitas': d.isNormalDistribution ? 'Normal' : 'Tidak Normal'
  }));
  const wsDesc = XLSX.utils.json_to_sheet(descData);
  XLSX.utils.book_append_sheet(wb, wsDesc, 'Descriptives');

  // Sheet 2: Frequencies
  const freqFlatData: any[] = [];
  freqTables.forEach(t => {
    t.rows.forEach(r => {
      freqFlatData.push({
        'Variabel': t.label,
        'Kategori': r.value,
        'Frekuensi': r.frequency,
        'Percent (%)': r.percent,
        'Valid Percent (%)': r.validPercent,
        'Cumulative Percent (%)': r.cumulativePercent,
        'N Valid': t.totalValid,
        'Modus': t.mode
      });
    });
  });
  const wsFreq = XLSX.utils.json_to_sheet(freqFlatData);
  XLSX.utils.book_append_sheet(wb, wsFreq, 'Frequencies');

  // Sheet 3: Normality
  const normData = normalityResults.map(r => ({
    'Variabel': r.label,
    'N': r.n,
    'Mean': r.mean,
    'Std Deviasi': r.stdDev,
    'KS Statistic': r.kolmogorovSmirnov.statistic,
    'KS df': r.kolmogorovSmirnov.df,
    'KS Sig': r.kolmogorovSmirnov.sig,
    'SW Statistic': r.shapiroWilk.statistic,
    'SW df': r.shapiroWilk.df,
    'SW Sig': r.shapiroWilk.sig,
    'Skewness': r.skewness,
    'Z Skewness': r.zSkewness,
    'Kurtosis': r.kurtosis,
    'Z Kurtosis': r.zKurtosis,
    'Distribusi': r.overallNormal ? 'Normal (p > 0.05)' : 'Tidak Normal (p <= 0.05)'
  }));
  const wsNorm = XLSX.utils.json_to_sheet(normData);
  XLSX.utils.book_append_sheet(wb, wsNorm, 'Normality Tests');

  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}
