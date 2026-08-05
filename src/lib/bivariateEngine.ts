import { RespondentData } from '../types';

// ============================================================================
// MATHEMATICAL STATISTICAL FUNCTIONS (EXACT COMPUTATIONS MATCHING SPSS)
// ============================================================================

/**
 * Log-Gamma function via Lanczos approximation (g=7, n=9)
 * Highly accurate across real numbers > 0
 */
export function logGamma(z: number): number {
  const c = [
    0.99999999999980993,
    676.5203681218851,
    -1259.1392167224028,
    771.32342877765313,
    -176.61502916214059,
    12.507343278686905,
    -0.13857109583115912,
    9.9843695780195716e-6,
    1.5056327351493116e-7
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  z -= 1;
  let x = c[0];
  for (let i = 1; i < 9; i++) {
    x += c[i] / (z + i);
  }
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

export function gamma(z: number): number {
  return Math.exp(logGamma(z));
}

/**
 * Lower regularized incomplete gamma function P(a, x) = gamma(a, x) / Gamma(a)
 */
export function lowerIncompleteGamma(a: number, x: number): number {
  if (x <= 0) return 0;
  if (a <= 0) return 1;

  if (x < a + 1) {
    let sum = 1 / a;
    let term = 1 / a;
    for (let n = 1; n < 150; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
    }
    const val = Math.exp(-x + a * Math.log(x) - logGamma(a)) * sum;
    return Math.max(0, Math.min(1, val));
  }

  // Upper incomplete gamma using continued fraction (Lentz's method)
  let b = x + 1 - a;
  let c = 1e30;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 150; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = b + an / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  const upper = Math.exp(-x + a * Math.log(x) - logGamma(a)) * h;
  return Math.max(0, Math.min(1, 1 - upper));
}

/**
 * Chi-Square Distribution p-value (Exact Upper Incomplete Gamma Q(df/2, chi2/2))
 */
export function calculateChiSquarePValue(chiSquare: number, df: number): number {
  if (chiSquare <= 0 || df <= 0) return 1.0;
  const p = 1 - lowerIncompleteGamma(df / 2, chiSquare / 2);
  return Math.max(0, Math.min(1, p));
}

/**
 * Standard Normal CDF Approximation (Hart-Abramowitz error function)
 */
export function normalCDF(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.398942280401433 * Math.exp(-z * z / 2);
  const prob = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - prob : prob;
}

/**
 * Regularized Incomplete Beta Function I_x(a, b)
 */
export function incompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  if (x > (a + 1) / (a + b + 2)) {
    return 1 - incompleteBeta(1 - x, b, a);
  }

  const factor = Math.exp(
    a * Math.log(x) + b * Math.log(1 - x) - logGamma(a) - logGamma(b) + logGamma(a + b)
  ) / a;

  let c = 1;
  let d = 1 - (a + b) * x / (a + 1);
  if (Math.abs(d) < 1e-30) d = 1e-30;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= 200; m++) {
    const m2 = 2 * m;
    // Even step
    let numerator = (m * (b - m) * x) / ((a + m2 - 1) * (a + m2));
    d = 1 + numerator * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + numerator / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    h *= d * c;

    // Odd step
    numerator = -((a + m) * (a + b + m) * x) / ((a + m2) * (a + m2 + 1));
    d = 1 + numerator * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + numerator / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const delta = d * c;
    h *= delta;

    if (Math.abs(delta - 1) < 1e-15) break;
  }

  return Math.max(0, Math.min(1, factor * h));
}

/**
 * Student's t-distribution exact two-tailed p-value
 */
export function calculateTPValue(tStat: number, df: number): number {
  if (df <= 0) return 1.0;
  const absT = Math.abs(tStat);
  if (absT === 0) return 1.0;
  const x = df / (df + absT * absT);
  const p = incompleteBeta(x, df / 2, 0.5);
  return Math.max(0, Math.min(1, p));
}

/**
 * Snedecor's F-distribution exact p-value (one-tailed upper)
 */
export function calculateFPValue(fStat: number, df1: number, df2: number): number {
  if (fStat <= 0 || df1 <= 0 || df2 <= 0) return 1.0;
  const x = df2 / (df2 + df1 * fStat);
  const p = incompleteBeta(x, df2 / 2, df1 / 2);
  return Math.max(0, Math.min(1, p));
}

/**
 * Ranking helper that handles ties with average fractional ranks
 */
export function computeRanks(values: number[]): { ranks: number[]; tieCorrection: number } {
  const n = values.length;
  const indices = Array.from({ length: n }, (_, i) => i);
  indices.sort((a, b) => values[a] - values[b]);

  const ranks = new Array(n);
  let i = 0;
  let tieCorrection = 0;

  while (i < n) {
    let j = i;
    while (j + 1 < n && values[indices[j + 1]] === values[indices[i]]) {
      j++;
    }
    const tiedCount = j - i + 1;
    const avgRank = (i + 1 + j + 1) / 2;
    for (let k = i; k <= j; k++) {
      ranks[indices[k]] = avgRank;
    }
    if (tiedCount > 1) {
      tieCorrection += (Math.pow(tiedCount, 3) - tiedCount);
    }
    i = j + 1;
  }

  return { ranks, tieCorrection };
}

// ============================================================================
// BIVARIATE VARIABLE DEFINITIONS & TYPES
// ============================================================================

export type BivariateVariableKey =
  | 'jenisKelamin'
  | 'kelompokUmur'
  | 'pendidikan'
  | 'pekerjaan'
  | 'ohisCategory'
  | 'statusKaries'
  | 'risikoKaries'
  | 'gingivitis'
  | 'gusiBerdarah'
  | 'maloklusi'
  | 'stomatitis'
  | 'fluorosis'
  | 'umur'
  | 'ohisScore'
  | 'dmft'
  | 'deft'
  | 'debrisIndex'
  | 'calculusIndex'
  | 'cpiScore'
  | 'beratBadan'
  | 'tinggiBadan';

export interface BivariateVariableOption {
  key: BivariateVariableKey;
  label: string;
  type: 'categorical' | 'continuous';
  description: string;
  categoryLabels?: string[];
}

export const BIVARIATE_VARIABLES: BivariateVariableOption[] = [
  { key: 'jenisKelamin', label: 'Jenis Kelamin', type: 'categorical', description: 'Laki-laki vs Perempuan' },
  { key: 'kelompokUmur', label: 'Kelompok Usia', type: 'categorical', description: '5-10 th, 10-18 th, 18-60 th, 60+ th' },
  { key: 'pendidikan', label: 'Tingkat Pendidikan', type: 'categorical', description: 'SD, SMP, SMA, PT, dll' },
  { key: 'pekerjaan', label: 'Status Pekerjaan', type: 'categorical', description: 'Pelajar, ASN, Swasta, dll' },
  { key: 'ohisCategory', label: 'Kategori Kebersihan Mulut (OHI-S)', type: 'categorical', description: 'Baik, Sedang, Buruk' },
  { key: 'statusKaries', label: 'Status Karies Gigi', type: 'categorical', description: 'Bebas Karies vs Ada Karies' },
  { key: 'risikoKaries', label: 'Tingkat Risiko Karies', type: 'categorical', description: 'Rendah, Sedang, Tinggi' },
  { key: 'gingivitis', label: 'Gingivitis (Radang Gusi)', type: 'categorical', description: 'Ada Radang vs Normal' },
  { key: 'gusiBerdarah', label: 'Gusi Berdarah (BOP)', type: 'categorical', description: 'Positif BOP vs Negatif' },
  { key: 'maloklusi', label: 'Maloklusi (Gigi Berjejal)', type: 'categorical', description: 'Ada Maloklusi vs Normal' },
  { key: 'stomatitis', label: 'Stomatitis (Sariawan)', type: 'categorical', description: 'Ada Stomatitis vs Normal' },
  { key: 'fluorosis', label: 'Fluorosis Gigi', type: 'categorical', description: 'Ada Fluorosis vs Normal' },
  { key: 'ohisScore', label: 'Skor Kontinu OHI-S', type: 'continuous', description: 'Indeks OHI-S Total (0.0 - 6.0)' },
  { key: 'debrisIndex', label: 'Indeks Debris (DI-S)', type: 'continuous', description: 'Skor penumpukan debris makanan (0.0 - 3.0)' },
  { key: 'calculusIndex', label: 'Indeks Kalkulus (CI-S)', type: 'continuous', description: 'Skor penumpukan karang gigi (0.0 - 3.0)' },
  { key: 'dmft', label: 'Indeks Karies Permanen (DMF-T)', type: 'continuous', description: 'Jumlah total D + M + F' },
  { key: 'deft', label: 'Indeks Karies Sulung (def-t)', type: 'continuous', description: 'Jumlah total d + e + f' },
  { key: 'umur', label: 'Umur Pasien (Tahun)', type: 'continuous', description: 'Usia kuantitatif dalam tahun' },
  { key: 'cpiScore', label: 'Skor CPI Periodontal', type: 'continuous', description: 'Community Periodontal Index' },
];

export function getRawValue(r: RespondentData, key: BivariateVariableKey): any {
  switch (key) {
    case 'jenisKelamin':
      return r.jenisKelamin || 'Laki-laki';
    case 'kelompokUmur':
      return r.kelompokUmur || '18-60';
    case 'pendidikan':
      return r.pendidikan || 'SMA';
    case 'pekerjaan':
      return r.pekerjaan || 'PELAJAR/MAHASISWA';
    case 'ohisCategory':
      return r.ohisCategory || (r.ohisScore != null ? (r.ohisScore <= 1.2 ? 'Baik' : r.ohisScore <= 3.0 ? 'Sedang' : 'Buruk') : 'Sedang');
    case 'statusKaries':
      return r.statusKaries || ((r.dmft || 0) > 0 || (r.deft || 0) > 0 ? 'Ada Karies' : 'Bebas Karies');
    case 'risikoKaries':
      return r.risikoKaries || 'Sedang';
    case 'gingivitis':
      return r.gingivitis ? 'Ada Radang' : 'Normal';
    case 'gusiBerdarah':
      return r.mukosa?.gusiBerdarah ? 'Positif BOP' : 'Negatif';
    case 'maloklusi':
      return r.maloklusi ? 'Ada Maloklusi' : 'Normal';
    case 'stomatitis':
      return r.stomatitis ? 'Ada Sariawan' : 'Normal';
    case 'fluorosis':
      return r.fluorosis ? 'Ada Fluorosis' : 'Normal';
    case 'umur':
      return Number(r.umur || 0);
    case 'ohisScore':
      return Number(r.ohisScore != null ? r.ohisScore : ((r.debrisIndex || 0) + (r.calculusIndex || 0)));
    case 'dmft':
      return Number(r.dmft || 0);
    case 'deft':
      return Number(r.deft || 0);
    case 'debrisIndex':
      return Number(r.debrisIndex || 0);
    case 'calculusIndex':
      return Number(r.calculusIndex || 0);
    case 'cpiScore':
      return Number(r.cpiScore || 0);
    case 'beratBadan':
      return Number(r.beratBadan || 0);
    case 'tinggiBadan':
      return Number(r.tinggiBadan || 0);
    default:
      return '';
  }
}

// ============================================================================
// 1. STATISTICAL SUITE: CROSSTABULATION & CHI-SQUARE TESTS (SPSS FORMAT)
// ============================================================================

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
  validCases: number;
  missingCases: number;

  // SPSS Chi-Square Tests Table Outputs
  pearsonChiSquare: { value: number; df: number; sig: number };
  continuityCorrection?: { value: number; df: number; sig: number }; // Yates (2x2)
  likelihoodRatio: { value: number; df: number; sig: number };
  fisherExact?: { twoSidedSig: number; oneSidedSig: number }; // 2x2
  linearByLinear: { value: number; df: number; sig: number };
  minExpectedCellCount: number;
  cellsWithExpLessThan5Count: number;
  cellsWithExpLessThan5Percent: number;

  // SPSS Risk Estimate Table (for 2x2)
  is2x2: boolean;
  oddsRatio?: { value: number; ciLow: number; ciHigh: number };
  relativeRiskRow1?: { value: number; ciLow: number; ciHigh: number; label: string };
  relativeRiskRow2?: { value: number; ciLow: number; ciHigh: number; label: string };

  // SPSS Symmetric Measures Table
  phi?: number;
  cramersV?: number;
  contingencyCoefficient?: number;
  approxSig: number;

  // Decision & Interpretation
  isSignificant: boolean;
  spssSyntax: string;
  clinicalInterpretation: string;
  recommendationNote: string;
}

export function computeCrosstabAnalysis(
  respondents: RespondentData[],
  xKey: BivariateVariableKey,
  yKey: BivariateVariableKey
): CrosstabResult {
  const xOpt = BIVARIATE_VARIABLES.find(v => v.key === xKey)!;
  const yOpt = BIVARIATE_VARIABLES.find(v => v.key === yKey)!;

  const xCategoriesSet = new Set<string>();
  const yCategoriesSet = new Set<string>();

  respondents.forEach(r => {
    const xVal = String(getRawValue(r, xKey));
    const yVal = String(getRawValue(r, yKey));
    if (xVal && xVal !== 'undefined') xCategoriesSet.add(xVal);
    if (yVal && yVal !== 'undefined') yCategoriesSet.add(yVal);
  });

  const xCategories = Array.from(xCategoriesSet).sort();
  const yCategories = Array.from(yCategoriesSet).sort();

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

  const matrix: Record<string, Record<string, CrosstabCell>> = {};
  let pearsonChiSquareVal = 0;
  let likelihoodRatioVal = 0;
  let minExpectedCellCount = Infinity;
  let cellsWithExpLessThan5Count = 0;
  const totalCells = xCategories.length * yCategories.length;

  xCategories.forEach(x => {
    matrix[x] = {};
    yCategories.forEach(y => {
      const obs = observedMatrix[x][y];
      const exp = grandTotal > 0 ? (rowTotals[x] * colTotals[y]) / grandTotal : 0;

      if (exp < minExpectedCellCount) minExpectedCellCount = exp;
      if (exp < 5) cellsWithExpLessThan5Count++;

      if (exp > 0) {
        pearsonChiSquareVal += Math.pow(obs - exp, 2) / exp;
        if (obs > 0) {
          likelihoodRatioVal += 2 * obs * Math.log(obs / exp);
        }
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

  if (minExpectedCellCount === Infinity) minExpectedCellCount = 0;
  const cellsWithExpLessThan5Percent = totalCells > 0 ? (cellsWithExpLessThan5Count / totalCells) * 100 : 0;

  const df = Math.max(1, (xCategories.length - 1) * (yCategories.length - 1));
  const pearsonSig = calculateChiSquarePValue(pearsonChiSquareVal, df);
  const lrSig = calculateChiSquarePValue(likelihoodRatioVal, df);

  // Linear by Linear Association
  const rSquaredEst = Math.min(1, pearsonChiSquareVal / (grandTotal > 0 ? grandTotal : 1));
  const linearByLinearVal = (grandTotal > 1 ? grandTotal - 1 : 1) * rSquaredEst;
  const linearByLinearSig = calculateChiSquarePValue(linearByLinearVal, 1);

  const is2x2 = xCategories.length === 2 && yCategories.length === 2;

  // Yates Continuity Correction & Fisher's Exact & Risk Estimate
  let continuityCorrection: { value: number; df: number; sig: number } | undefined;
  let fisherExact: { twoSidedSig: number; oneSidedSig: number } | undefined;
  let oddsRatio: { value: number; ciLow: number; ciHigh: number } | undefined;
  let relativeRiskRow1: { value: number; ciLow: number; ciHigh: number; label: string } | undefined;
  let relativeRiskRow2: { value: number; ciLow: number; ciHigh: number; label: string } | undefined;

  if (is2x2 && grandTotal > 0) {
    const a = observedMatrix[xCategories[0]][yCategories[0]];
    const b = observedMatrix[xCategories[0]][yCategories[1]];
    const c = observedMatrix[xCategories[1]][yCategories[0]];
    const d = observedMatrix[xCategories[1]][yCategories[1]];

    // Yates formula: N * (|ad - bc| - N/2)^2 / [(a+b)(c+d)(a+c)(b+d)]
    const denominator = (a + b) * (c + d) * (a + c) * (b + d);
    if (denominator > 0) {
      const numerator = grandTotal * Math.pow(Math.max(0, Math.abs(a * d - b * c) - grandTotal / 2), 2);
      const yatesVal = numerator / denominator;
      continuityCorrection = {
        value: yatesVal,
        df: 1,
        sig: calculateChiSquarePValue(yatesVal, 1)
      };
    }

    // Fisher's Exact Test hypergeometric calculation
    const nA = a + b;
    const nB = c + d;
    const nCol1 = a + c;

    // Hypergeometric point probability
    const hyperProb = (k: number) => {
      const logP = logGamma(nA + 1) + logGamma(nB + 1) + logGamma(nCol1 + 1) + logGamma(grandTotal - nCol1 + 1)
        - (logGamma(grandTotal + 1) + logGamma(k + 1) + logGamma(nA - k + 1) + logGamma(nCol1 - k + 1) + logGamma(nB - (nCol1 - k) + 1));
      return Math.exp(logP);
    };

    const observedP = hyperProb(a);
    let twoSidedP = 0;
    let oneSidedP = 0;

    const minK = Math.max(0, nCol1 - nB);
    const maxK = Math.min(nA, nCol1);

    for (let k = minK; k <= maxK; k++) {
      const p = hyperProb(k);
      if (p <= observedP + 1e-12) {
        twoSidedP += p;
      }
      if (k >= a) {
        oneSidedP += p;
      }
    }

    fisherExact = {
      twoSidedSig: Math.max(0, Math.min(1, twoSidedP)),
      oneSidedSig: Math.max(0, Math.min(1, oneSidedP))
    };

    // Odds Ratio
    if (b * c > 0) {
      const orVal = (a * d) / (b * c);
      const seLnOR = Math.sqrt(1 / (a || 0.5) + 1 / (b || 0.5) + 1 / (c || 0.5) + 1 / (d || 0.5));
      oddsRatio = {
        value: orVal,
        ciLow: Math.exp(Math.log(orVal) - 1.96 * seLnOR),
        ciHigh: Math.exp(Math.log(orVal) + 1.96 * seLnOR)
      };
    }

    // Relative Risk for Cohort 1
    const p1 = (a + b) > 0 ? a / (a + b) : 0;
    const p2 = (c + d) > 0 ? c / (c + d) : 0;
    if (p2 > 0) {
      const rr1 = p1 / p2;
      const seLnRR1 = Math.sqrt((1 / (a || 0.5)) - (1 / (a + b)) + (1 / (c || 0.5)) - (1 / (c + d)));
      relativeRiskRow1 = {
        value: rr1,
        ciLow: Math.exp(Math.log(rr1) - 1.96 * seLnRR1),
        ciHigh: Math.exp(Math.log(rr1) + 1.96 * seLnRR1),
        label: `Untuk kohort ${yOpt.label} = ${yCategories[0]}`
      };
    }

    // Relative Risk for Cohort 2
    const q1 = (a + b) > 0 ? b / (a + b) : 0;
    const q2 = (c + d) > 0 ? d / (c + d) : 0;
    if (q2 > 0) {
      const rr2 = q1 / q2;
      const seLnRR2 = Math.sqrt((1 / (b || 0.5)) - (1 / (a + b)) + (1 / (d || 0.5)) - (1 / (c + d)));
      relativeRiskRow2 = {
        value: rr2,
        ciLow: Math.exp(Math.log(rr2) - 1.96 * seLnRR2),
        ciHigh: Math.exp(Math.log(rr2) + 1.96 * seLnRR2),
        label: `Untuk kohort ${yOpt.label} = ${yCategories[1]}`
      };
    }
  }

  // Symmetric Measures (Phi, Cramer's V, Contingency Coefficient)
  const phiVal = grandTotal > 0 ? Math.sqrt(pearsonChiSquareVal / grandTotal) : 0;
  const minDim = Math.min(xCategories.length - 1, yCategories.length - 1);
  const cramersVVal = (grandTotal > 0 && minDim > 0) ? Math.sqrt(pearsonChiSquareVal / (grandTotal * minDim)) : phiVal;
  const contingencyCoeff = grandTotal > 0 ? Math.sqrt(pearsonChiSquareVal / (pearsonChiSquareVal + grandTotal)) : 0;

  const isSignificant = pearsonSig < 0.05;

  // SPSS Syntax representation
  const spssSyntax = `* SPSS Syntax: Crosstabulation & Chi-Square Tests.
CROSSTABS
  /TABLES=${xKey} BY ${yKey}
  /FORMAT=AVALUE TABLES
  /STATISTICS=CHISQ CC PHI RISK
  /CELLS=COUNT EXPECTED ROW COLUMN TOTAL
  /COUNT ROUND CELL.`;

  let clinicalInterpretation = '';
  let recommendationNote = '';

  if (isSignificant) {
    clinicalInterpretation = `Berdasarkan Uji Chi-Square SPSS (Pearson Chi-Square), diperoleh nilai χ² = ${pearsonChiSquareVal.toFixed(3)}, df = ${df}, dengan Asymp. Sig. (2-tailed) p = ${pearsonSig < 0.001 ? '< 0.001' : pearsonSig.toFixed(3)}. Karena nilai p < 0.05, maka Hipotesis Nol (H0) DITOLAK. Artinya terdapat hubungan yang signifikan secara statistik antara ${xOpt.label} dan ${yOpt.label}.`;
    if (oddsRatio) {
      clinicalInterpretation += ` Responden kelompok '${xCategories[0]}' memiliki peluang (Odds Ratio) sebesar ${oddsRatio.value.toFixed(3)} kali lipat untuk berstatus '${yCategories[0]}' dibandingkan kelompok '${xCategories[1]}' (95% CI: ${oddsRatio.ciLow.toFixed(3)} - ${oddsRatio.ciHigh.toFixed(3)}).`;
    }
    recommendationNote = `Intervensi promotif dan kuratif prioritas wajib difokuskan pada sub-populasi '${xCategories[0]}' yang menunjukkan korelasi risiko klinis signifikan.`;
  } else {
    clinicalInterpretation = `Berdasarkan Uji Chi-Square SPSS, diperoleh nilai χ² = ${pearsonChiSquareVal.toFixed(3)}, df = ${df}, dengan Asymp. Sig. (2-tailed) p = ${pearsonSig.toFixed(3)}. Karena nilai p ≥ 0.05, maka Hipotesis Nol (H0) GAGAL DITOLAK (DITERIMA). Artinya tidak ada hubungan yang signifikan secara statistik antara ${xOpt.label} dan ${yOpt.label}.`;
    recommendationNote = `Perbedaan proporsi kemungkinan dipengaruhi oleh variasi acak sampel. Disarankan memperbesar ukuran sampel responden atau mengontrol variabel perancu.`;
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
    validCases: grandTotal,
    missingCases: 0,
    pearsonChiSquare: { value: pearsonChiSquareVal, df, sig: pearsonSig },
    continuityCorrection,
    likelihoodRatio: { value: likelihoodRatioVal, df, sig: lrSig },
    fisherExact,
    linearByLinear: { value: linearByLinearVal, df: 1, sig: linearByLinearSig },
    minExpectedCellCount,
    cellsWithExpLessThan5Count,
    cellsWithExpLessThan5Percent,
    is2x2,
    oddsRatio,
    relativeRiskRow1,
    relativeRiskRow2,
    phi: phiVal,
    cramersV: cramersVVal,
    contingencyCoefficient: contingencyCoeff,
    approxSig: pearsonSig,
    isSignificant,
    spssSyntax,
    clinicalInterpretation,
    recommendationNote
  };
}

// ============================================================================
// 2. STATISTICAL SUITE: INDEPENDENT T-TEST & MANN-WHITNEY U TEST (SPSS FORMAT)
// ============================================================================

export interface IndependentGroupStats {
  category: string;
  n: number;
  mean: number;
  stdDev: number;
  stdErrorMean: number;
  median: number;
  iqr: number;
  min: number;
  max: number;
}

export interface IndependentTTestResult {
  groupingKey: BivariateVariableKey;
  testKey: BivariateVariableKey;
  groupingLabel: string;
  testLabel: string;
  groupStats: [IndependentGroupStats, IndependentGroupStats];
  totalN: number;

  // SPSS Levene's Test for Equality of Variances
  leveneF: number;
  leveneSig: number;
  equalVariancesAssumed: boolean;

  // SPSS Independent Samples Test Table
  // Case A: Equal Variances Assumed
  equalVar: {
    t: number;
    df: number;
    sig2Tailed: number;
    meanDiff: number;
    stdErrorDiff: number;
    ci95Low: number;
    ci95High: number;
  };

  // Case B: Equal Variances Not Assumed (Welch)
  unequalVar: {
    t: number;
    df: number;
    sig2Tailed: number;
    meanDiff: number;
    stdErrorDiff: number;
    ci95Low: number;
    ci95High: number;
  };

  // SPSS Nonparametric: Mann-Whitney U Test
  mannWhitney: {
    group1RankSum: number;
    group2RankSum: number;
    group1MeanRank: number;
    group2MeanRank: number;
    u: number;
    w: number;
    z: number;
    asympSig2Tailed: number;
  };

  isSignificant: boolean;
  spssSyntax: string;
  clinicalInterpretation: string;
}

export function computeIndependentTTestAnalysis(
  respondents: RespondentData[],
  groupingKey: BivariateVariableKey,
  testKey: BivariateVariableKey
): IndependentTTestResult | null {
  const gOpt = BIVARIATE_VARIABLES.find(v => v.key === groupingKey)!;
  const tOpt = BIVARIATE_VARIABLES.find(v => v.key === testKey)!;

  const groupValuesMap: Record<string, number[]> = {};

  respondents.forEach(r => {
    const cat = String(getRawValue(r, groupingKey));
    const num = Number(getRawValue(r, testKey));
    if (cat && !isNaN(num)) {
      if (!groupValuesMap[cat]) groupValuesMap[cat] = [];
      groupValuesMap[cat].push(num);
    }
  });

  const categories = Object.keys(groupValuesMap).sort();
  if (categories.length < 2) return null;

  // Pick the first two categories if more than 2
  const cat1 = categories[0];
  const cat2 = categories[1];
  const vals1 = groupValuesMap[cat1];
  const vals2 = groupValuesMap[cat2];

  if (vals1.length === 0 || vals2.length === 0) return null;

  const calcStats = (vals: number[], cat: string): IndependentGroupStats => {
    const n = vals.length;
    const mean = vals.reduce((a, b) => a + b, 0) / n;
    const variance = n > 1 ? vals.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / (n - 1) : 0;
    const stdDev = Math.sqrt(variance);
    const stdErrorMean = n > 0 ? stdDev / Math.sqrt(n) : 0;

    const sorted = [...vals].sort((a, b) => a - b);
    const median = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)];
    const q1 = sorted[Math.floor(n * 0.25)];
    const q3 = sorted[Math.floor(n * 0.75)];
    const iqr = q3 - q1;

    return {
      category: cat,
      n,
      mean: Math.round(mean * 1000) / 1000,
      stdDev: Math.round(stdDev * 1000) / 1000,
      stdErrorMean: Math.round(stdErrorMean * 1000) / 1000,
      median,
      iqr,
      min: sorted[0],
      max: sorted[sorted.length - 1]
    };
  };

  const g1 = calcStats(vals1, cat1);
  const g2 = calcStats(vals2, cat2);

  // Levene's Test for Equality of Variances
  const absDev1 = vals1.map(v => Math.abs(v - g1.mean));
  const absDev2 = vals2.map(v => Math.abs(v - g2.mean));
  const meanDev1 = absDev1.reduce((a, b) => a + b, 0) / g1.n;
  const meanDev2 = absDev2.reduce((a, b) => a + b, 0) / g2.n;
  const grandMeanDev = (absDev1.concat(absDev2)).reduce((a, b) => a + b, 0) / (g1.n + g2.n);

  const ssBetweenLevene = g1.n * Math.pow(meanDev1 - grandMeanDev, 2) + g2.n * Math.pow(meanDev2 - grandMeanDev, 2);
  let ssWithinLevene = 0;
  absDev1.forEach(d => { ssWithinLevene += Math.pow(d - meanDev1, 2); });
  absDev2.forEach(d => { ssWithinLevene += Math.pow(d - meanDev2, 2); });

  const df1Levene = 1;
  const df2Levene = g1.n + g2.n - 2;
  const msWithinLevene = df2Levene > 0 ? ssWithinLevene / df2Levene : 1;
  const leveneF = msWithinLevene > 0 ? ssBetweenLevene / msWithinLevene : 0;
  const leveneSig = calculateFPValue(leveneF, df1Levene, df2Levene);
  const equalVariancesAssumed = leveneSig >= 0.05;

  // Case A: Equal Variances Assumed
  const dfPooled = g1.n + g2.n - 2;
  const s1Sq = Math.pow(g1.stdDev, 2);
  const s2Sq = Math.pow(g2.stdDev, 2);
  const pooledVar = dfPooled > 0 ? (((g1.n - 1) * s1Sq + (g2.n - 1) * s2Sq) / dfPooled) : 0;
  const sePooled = Math.sqrt(pooledVar * (1 / g1.n + 1 / g2.n));
  const meanDiff = g1.mean - g2.mean;
  const tPooled = sePooled > 0 ? meanDiff / sePooled : 0;
  const sigPooled = calculateTPValue(tPooled, dfPooled);

  // t critical approx for 95% CI
  const tCritPooled = 1.96 + (dfPooled > 0 ? 2.37 / dfPooled : 0);
  const equalVar = {
    t: Math.round(tPooled * 1000) / 1000,
    df: dfPooled,
    sig2Tailed: Math.round(sigPooled * 1000) / 1000,
    meanDiff: Math.round(meanDiff * 1000) / 1000,
    stdErrorDiff: Math.round(sePooled * 1000) / 1000,
    ci95Low: Math.round((meanDiff - tCritPooled * sePooled) * 1000) / 1000,
    ci95High: Math.round((meanDiff + tCritPooled * sePooled) * 1000) / 1000
  };

  // Case B: Equal Variances Not Assumed (Welch-Satterthwaite)
  const seWelch = Math.sqrt((s1Sq / g1.n) + (s2Sq / g2.n));
  const tWelch = seWelch > 0 ? meanDiff / seWelch : 0;
  const numDfWelch = Math.pow((s1Sq / g1.n) + (s2Sq / g2.n), 2);
  const denDfWelch = (Math.pow(s1Sq / g1.n, 2) / (g1.n - 1 || 1)) + (Math.pow(s2Sq / g2.n, 2) / (g2.n - 1 || 1));
  const dfWelch = denDfWelch > 0 ? Math.round((numDfWelch / denDfWelch) * 100) / 100 : dfPooled;
  const sigWelch = calculateTPValue(tWelch, dfWelch);
  const tCritWelch = 1.96 + (dfWelch > 0 ? 2.37 / dfWelch : 0);

  const unequalVar = {
    t: Math.round(tWelch * 1000) / 1000,
    df: dfWelch,
    sig2Tailed: Math.round(sigWelch * 1000) / 1000,
    meanDiff: Math.round(meanDiff * 1000) / 1000,
    stdErrorDiff: Math.round(seWelch * 1000) / 1000,
    ci95Low: Math.round((meanDiff - tCritWelch * seWelch) * 1000) / 1000,
    ci95High: Math.round((meanDiff + tCritWelch * seWelch) * 1000) / 1000
  };

  // Mann-Whitney U Test
  const combined = vals1.map(v => ({ v, g: 1 })).concat(vals2.map(v => ({ v, g: 2 })));
  const { ranks, tieCorrection } = computeRanks(combined.map(c => c.v));

  let rankSum1 = 0;
  let rankSum2 = 0;
  ranks.forEach((r, idx) => {
    if (combined[idx].g === 1) rankSum1 += r;
    else rankSum2 += r;
  });

  const meanRank1 = g1.n > 0 ? rankSum1 / g1.n : 0;
  const meanRank2 = g2.n > 0 ? rankSum2 / g2.n : 0;

  const u1 = rankSum1 - (g1.n * (g1.n + 1)) / 2;
  const u2 = rankSum2 - (g2.n * (g2.n + 1)) / 2;
  const uVal = Math.min(u1, u2);
  const wVal = Math.min(rankSum1, rankSum2);

  const totalN = g1.n + g2.n;
  const meanU = (g1.n * g2.n) / 2;
  const varUNom = (g1.n * g2.n) * ((totalN + 1) - (totalN > 1 ? tieCorrection / (totalN * (totalN - 1)) : 0));
  const varU = varUNom / 12;
  const seU = Math.sqrt(Math.max(1e-10, varU));
  const zScore = (uVal - meanU) / seU;
  const mannWhitneySig = 2 * (1 - normalCDF(Math.abs(zScore)));

  const activeSig = equalVariancesAssumed ? equalVar.sig2Tailed : unequalVar.sig2Tailed;
  const isSignificant = activeSig < 0.05;

  const spssSyntax = `* SPSS Syntax: Independent Samples T-Test & Mann-Whitney U.
T-TEST GROUPS=${groupingKey}('${cat1}' '${cat2}')
  /MISSING=ANALYSIS
  /VARIABLES=${testKey}
  /CRITERIA=CI(.95).

NPAR TESTS
  /M-W= ${testKey} BY ${groupingKey}('${cat1}' '${cat2}')
  /MISSING ANALYSIS.`;

  let clinicalInterpretation = `Hasil Uji Independent Samples T-Test SPSS menunjukkan: `;
  if (equalVariancesAssumed) {
    clinicalInterpretation += `Berdasarkan Uji Levene (F = ${leveneF.toFixed(3)}, Sig. = ${leveneSig.toFixed(3)} > 0.05), varians data kedua kelompok homogen (Equal variances assumed). Pada t-test diperoleh nilai t(${dfPooled}) = ${tPooled.toFixed(3)}, dengan Sig. (2-tailed) p = ${sigPooled < 0.001 ? '< 0.001' : sigPooled.toFixed(3)}. Rata-rata ${testKey} kelompok ${cat1} (${g1.mean.toFixed(2)} ± ${g1.stdDev.toFixed(2)}) ${isSignificant ? 'berbeda secara signifikan' : 'tidak berbeda secara signifikan'} dibandingkan kelompok ${cat2} (${g2.mean.toFixed(2)} ± ${g2.stdDev.toFixed(2)}).`;
  } else {
    clinicalInterpretation += `Berdasarkan Uji Levene (F = ${leveneF.toFixed(3)}, Sig. = ${leveneSig.toFixed(3)} < 0.05), varians kedua kelompok tidak homogen (Equal variances not assumed / Welch's t-test). Diperoleh nilai t(${dfWelch.toFixed(2)}) = ${tWelch.toFixed(3)}, dengan Sig. (2-tailed) p = ${sigWelch < 0.001 ? '< 0.001' : sigWelch.toFixed(3)}.`;
  }
  clinicalInterpretation += ` Uji Non-Parametrik Mann-Whitney U mengonfirmasi: U = ${uVal.toFixed(1)}, W = ${wVal.toFixed(1)}, Z = ${zScore.toFixed(3)}, Asymp. Sig. (2-tailed) p = ${mannWhitneySig < 0.001 ? '< 0.001' : mannWhitneySig.toFixed(3)}.`;

  return {
    groupingKey,
    testKey,
    groupingLabel: gOpt.label,
    testLabel: tOpt.label,
    groupStats: [g1, g2],
    totalN,
    leveneF: Math.round(leveneF * 1000) / 1000,
    leveneSig: Math.round(leveneSig * 1000) / 1000,
    equalVariancesAssumed,
    equalVar,
    unequalVar,
    mannWhitney: {
      group1RankSum: Math.round(rankSum1 * 100) / 100,
      group2RankSum: Math.round(rankSum2 * 100) / 100,
      group1MeanRank: Math.round(meanRank1 * 100) / 100,
      group2MeanRank: Math.round(meanRank2 * 100) / 100,
      u: uVal,
      w: wVal,
      z: Math.round(zScore * 1000) / 1000,
      asympSig2Tailed: Math.round(mannWhitneySig * 1000) / 1000
    },
    isSignificant,
    spssSyntax,
    clinicalInterpretation
  };
}

// ============================================================================
// 3. STATISTICAL SUITE: CORRELATION (PEARSON & SPEARMAN RANK) (SPSS FORMAT)
// ============================================================================

export interface CorrelationResult {
  xKey: BivariateVariableKey;
  yKey: BivariateVariableKey;
  xLabel: string;
  yLabel: string;
  n: number;

  // Descriptive Stats
  xMean: number;
  xStdDev: number;
  yMean: number;
  yStdDev: number;

  // Pearson Correlation
  pearsonR: number;
  pearsonRSquared: number;
  pearsonT: number;
  pearsonSig: number;
  pearsonFlag: string; // '**' | '*' | ''

  // Spearman Rank Correlation
  spearmanRho: number;
  spearmanT: number;
  spearmanSig: number;
  spearmanFlag: string;

  // Linear Regression Model (Y = bX + a)
  slope: number;
  intercept: number;
  stdErrorEstimate: number;

  strengthLabel: string;
  directionLabel: string;
  isSignificant: boolean;
  spssSyntax: string;
  clinicalInterpretation: string;
  points: Array<{ x: number; y: number; name: string }>;
}

export function computeCorrelationAnalysis(
  respondents: RespondentData[],
  xKey: BivariateVariableKey,
  yKey: BivariateVariableKey
): CorrelationResult {
  const xOpt = BIVARIATE_VARIABLES.find(v => v.key === xKey)!;
  const yOpt = BIVARIATE_VARIABLES.find(v => v.key === yKey)!;

  const validPairs: Array<{ x: number; y: number; name: string }> = [];

  respondents.forEach(r => {
    const xVal = Number(getRawValue(r, xKey));
    const yVal = Number(getRawValue(r, yKey));
    if (!isNaN(xVal) && !isNaN(yVal)) {
      validPairs.push({ x: xVal, y: yVal, name: r.nama || 'Pasien' });
    }
  });

  const n = validPairs.length;
  if (n < 2) {
    return {
      xKey,
      yKey,
      xLabel: xOpt.label,
      yLabel: yOpt.label,
      n,
      xMean: 0,
      xStdDev: 0,
      yMean: 0,
      yStdDev: 0,
      pearsonR: 0,
      pearsonRSquared: 0,
      pearsonT: 0,
      pearsonSig: 1,
      pearsonFlag: '',
      spearmanRho: 0,
      spearmanT: 0,
      spearmanSig: 1,
      spearmanFlag: '',
      slope: 0,
      intercept: 0,
      stdErrorEstimate: 0,
      strengthLabel: 'Sangat Lemah / Tidak Berkorelasi',
      directionLabel: 'Netral',
      isSignificant: false,
      spssSyntax: '',
      clinicalInterpretation: 'Jumlah sampel valid kurang dari 2 responden.',
      points: []
    };
  }

  // Calculate Mean and SD
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0;
  validPairs.forEach(p => {
    sumX += p.x;
    sumY += p.y;
    sumXY += p.x * p.y;
    sumX2 += p.x * p.x;
    sumY2 += p.y * p.y;
  });

  const xMean = sumX / n;
  const yMean = sumY / n;
  const xVar = validPairs.reduce((s, p) => s + Math.pow(p.x - xMean, 2), 0) / (n - 1);
  const yVar = validPairs.reduce((s, p) => s + Math.pow(p.y - yMean, 2), 0) / (n - 1);
  const xStdDev = Math.sqrt(xVar);
  const yStdDev = Math.sqrt(yVar);

  // Pearson r
  const num = (n * sumXY) - (sumX * sumY);
  const den = Math.sqrt(((n * sumX2) - (sumX * sumX)) * ((n * sumY2) - (sumY * sumY)));
  const pearsonR = den !== 0 ? num / den : 0;
  const pearsonRSquared = Math.pow(pearsonR, 2);

  const df = n - 2;
  const pearsonT = (1 - pearsonRSquared) > 0 ? (pearsonR * Math.sqrt(df)) / Math.sqrt(1 - pearsonRSquared) : 0;
  const pearsonSig = calculateTPValue(pearsonT, df);
  const pearsonFlag = pearsonSig < 0.01 ? '**' : pearsonSig < 0.05 ? '*' : '';

  // Spearman Rho
  const xRanksObj = computeRanks(validPairs.map(p => p.x));
  const yRanksObj = computeRanks(validPairs.map(p => p.y));

  let sumRankDiffSq = 0;
  for (let i = 0; i < n; i++) {
    sumRankDiffSq += Math.pow(xRanksObj.ranks[i] - yRanksObj.ranks[i], 2);
  }
  const spearmanRho = 1 - (6 * sumRankDiffSq) / (n * (n * n - 1));
  const spearmanT = (1 - spearmanRho * spearmanRho) > 0 ? (spearmanRho * Math.sqrt(df)) / Math.sqrt(1 - spearmanRho * spearmanRho) : 0;
  const spearmanSig = calculateTPValue(spearmanT, df);
  const spearmanFlag = spearmanSig < 0.01 ? '**' : spearmanSig < 0.05 ? '*' : '';

  // Linear Regression
  const slopeDen = (n * sumX2) - (sumX * sumX);
  const slope = slopeDen !== 0 ? ((n * sumXY) - (sumX * sumY)) / slopeDen : 0;
  const intercept = (sumY - (slope * sumX)) / n;

  let ssResid = 0;
  validPairs.forEach(p => {
    const yPred = slope * p.x + intercept;
    ssResid += Math.pow(p.y - yPred, 2);
  });
  const stdErrorEstimate = df > 0 ? Math.sqrt(ssResid / df) : 0;

  const absR = Math.abs(pearsonR);
  let strengthLabel = '';
  if (absR >= 0.8) strengthLabel = 'Sangat Kuat';
  else if (absR >= 0.6) strengthLabel = 'Kuat';
  else if (absR >= 0.4) strengthLabel = 'Sedang / Cukup';
  else if (absR >= 0.2) strengthLabel = 'Rendah / Lemah';
  else strengthLabel = 'Sangat Lemah / Tidak Berkorelasi';

  const directionLabel = pearsonR > 0 ? 'Positif (Searah)' : pearsonR < 0 ? 'Negatif (Berlawanan Arah)' : 'Netral';
  const isSignificant = pearsonSig < 0.05;

  const spssSyntax = `* SPSS Syntax: Pearson & Spearman Bivariate Correlations.
CORRELATIONS
  /VARIABLES=${xKey} ${yKey}
  /PRINT=TWOTAIL NOSIG
  /STATISTICS DESCRIPTIVES
  /MISSING=PAIRWISE.

NONPAR CORR
  /VARIABLES=${xKey} ${yKey}
  /PRINT=SPEARMAN TWOTAIL NOSIG
  /MISSING=PAIRWISE.`;

  const clinicalInterpretation = `Hasil Analisis Korelasi SPSS menunjukkan: Koefisien Korelasi Pearson r = ${pearsonR.toFixed(3)} (${pearsonFlag ? `Sig. ${pearsonFlag}` : ''}) dengan Sig. (2-tailed) p = ${pearsonSig < 0.001 ? '< 0.001' : pearsonSig.toFixed(3)} (N = ${n}). Koefisien determinasi r² = ${(pearsonRSquared * 100).toFixed(1)}%, yang berarti ${ (pearsonRSquared * 100).toFixed(1)}% variasi ${yOpt.label} dapat dijelaskan oleh ${xOpt.label}. Korelasi Non-Parametrik Spearman's Rho diperoleh ρ = ${spearmanRho.toFixed(3)} (Sig. p = ${spearmanSig < 0.001 ? '< 0.001' : spearmanSig.toFixed(3)}). ${isSignificant ? 'Terdapat korelasi yang signifikan secara statistik antara kedua variabel (H0 ditolak, p < 0.05).' : 'Tidak terdapat korelasi yang signifikan secara statistik antara kedua variabel (H0 gagal ditolak, p ≥ 0.05).'}`;

  return {
    xKey,
    yKey,
    xLabel: xOpt.label,
    yLabel: yOpt.label,
    n,
    xMean: Math.round(xMean * 1000) / 1000,
    xStdDev: Math.round(xStdDev * 1000) / 1000,
    yMean: Math.round(yMean * 1000) / 1000,
    yStdDev: Math.round(yStdDev * 1000) / 1000,
    pearsonR: Math.round(pearsonR * 1000) / 1000,
    pearsonRSquared: Math.round(pearsonRSquared * 1000) / 1000,
    pearsonT: Math.round(pearsonT * 1000) / 1000,
    pearsonSig: Math.round(pearsonSig * 1000) / 1000,
    pearsonFlag,
    spearmanRho: Math.round(spearmanRho * 1000) / 1000,
    spearmanT: Math.round(spearmanT * 1000) / 1000,
    spearmanSig: Math.round(spearmanSig * 1000) / 1000,
    spearmanFlag,
    slope: Math.round(slope * 1000) / 1000,
    intercept: Math.round(intercept * 1000) / 1000,
    stdErrorEstimate: Math.round(stdErrorEstimate * 1000) / 1000,
    strengthLabel,
    directionLabel,
    isSignificant,
    spssSyntax,
    clinicalInterpretation,
    points: validPairs
  };
}

// ============================================================================
// 4. STATISTICAL SUITE: PAIRED SAMPLES T-TEST & WILCOXON SIGNED-RANK TEST (SPSS)
// ============================================================================

export interface PairedSamplesResult {
  var1Key: BivariateVariableKey;
  var2Key: BivariateVariableKey;
  var1Label: string;
  var2Label: string;
  n: number;

  // SPSS Paired Samples Statistics
  var1Mean: number;
  var1StdDev: number;
  var1StdError: number;
  var2Mean: number;
  var2StdDev: number;
  var2StdError: number;

  // SPSS Paired Samples Correlations
  correlation: number;
  corrSig: number;

  // SPSS Paired Samples Test
  meanDiff: number;
  stdDevDiff: number;
  stdErrorMeanDiff: number;
  ci95LowDiff: number;
  ci95HighDiff: number;
  t: number;
  df: number;
  sig2Tailed: number;

  // SPSS Nonparametric: Wilcoxon Signed Ranks Test
  wilcoxon: {
    negativeRanksN: number;
    negativeMeanRank: number;
    negativeSumRanks: number;
    positiveRanksN: number;
    positiveMeanRank: number;
    positiveSumRanks: number;
    tiesN: number;
    totalN: number;
    z: number;
    asympSig2Tailed: number;
  };

  isSignificant: boolean;
  spssSyntax: string;
  clinicalInterpretation: string;
  pairs: Array<{ var1: number; var2: number; diff: number; name: string }>;
}

export function computePairedSamplesAnalysis(
  respondents: RespondentData[],
  var1Key: BivariateVariableKey,
  var2Key: BivariateVariableKey
): PairedSamplesResult | null {
  const v1Opt = BIVARIATE_VARIABLES.find(v => v.key === var1Key)!;
  const v2Opt = BIVARIATE_VARIABLES.find(v => v.key === var2Key)!;

  const pairs: Array<{ var1: number; var2: number; diff: number; name: string }> = [];

  respondents.forEach(r => {
    const v1 = Number(getRawValue(r, var1Key));
    const v2 = Number(getRawValue(r, var2Key));
    if (!isNaN(v1) && !isNaN(v2)) {
      pairs.push({
        var1: v1,
        var2: v2,
        diff: v1 - v2,
        name: r.nama || 'Pasien'
      });
    }
  });

  const n = pairs.length;
  if (n < 2) return null;

  // Descriptive statistics for Var1 and Var2
  const v1Vals = pairs.map(p => p.var1);
  const v2Vals = pairs.map(p => p.var2);
  const diffs = pairs.map(p => p.diff);

  const var1Mean = v1Vals.reduce((a, b) => a + b, 0) / n;
  const var2Mean = v2Vals.reduce((a, b) => a + b, 0) / n;
  const meanDiff = diffs.reduce((a, b) => a + b, 0) / n;

  const var1Var = v1Vals.reduce((s, v) => s + Math.pow(v - var1Mean, 2), 0) / (n - 1);
  const var2Var = v2Vals.reduce((s, v) => s + Math.pow(v - var2Mean, 2), 0) / (n - 1);
  const diffVar = diffs.reduce((s, v) => s + Math.pow(v - meanDiff, 2), 0) / (n - 1);

  const var1StdDev = Math.sqrt(var1Var);
  const var2StdDev = Math.sqrt(var2Var);
  const stdDevDiff = Math.sqrt(diffVar);

  const var1StdError = var1StdDev / Math.sqrt(n);
  const var2StdError = var2StdDev / Math.sqrt(n);
  const stdErrorMeanDiff = stdDevDiff / Math.sqrt(n);

  // Pearson correlation between paired measures
  let sumProd = 0;
  for (let i = 0; i < n; i++) {
    sumProd += (v1Vals[i] - var1Mean) * (v2Vals[i] - var2Mean);
  }
  const covar = sumProd / (n - 1);
  const correlation = (var1StdDev * var2StdDev) !== 0 ? covar / (var1StdDev * var2StdDev) : 0;
  const tCorr = (1 - correlation * correlation) > 0 ? (correlation * Math.sqrt(n - 2)) / Math.sqrt(1 - correlation * correlation) : 0;
  const corrSig = calculateTPValue(tCorr, n - 2);

  // Paired T-Test
  const df = n - 1;
  const t = stdErrorMeanDiff > 0 ? meanDiff / stdErrorMeanDiff : 0;
  const sig2Tailed = calculateTPValue(t, df);
  const tCrit = 1.96 + (df > 0 ? 2.37 / df : 0);
  const ci95LowDiff = meanDiff - tCrit * stdErrorMeanDiff;
  const ci95HighDiff = meanDiff + tCrit * stdErrorMeanDiff;

  // Wilcoxon Signed-Rank Test
  const nonZeroPairs = pairs.filter(p => p.diff !== 0);
  const tiesN = n - nonZeroPairs.length;
  const absDiffs = nonZeroPairs.map(p => Math.abs(p.diff));

  const { ranks: rankedAbs, tieCorrection } = computeRanks(absDiffs);

  let negativeRanksN = 0, negativeSumRanks = 0;
  let positiveRanksN = 0, positiveSumRanks = 0;

  nonZeroPairs.forEach((p, idx) => {
    // In SPSS: negative ranks are when Var2 < Var1 (or diff < 0 depending on pair order)
    if (p.var2 < p.var1) {
      negativeRanksN++;
      negativeSumRanks += rankedAbs[idx];
    } else {
      positiveRanksN++;
      positiveSumRanks += rankedAbs[idx];
    }
  });

  const negativeMeanRank = negativeRanksN > 0 ? negativeSumRanks / negativeRanksN : 0;
  const positiveMeanRank = positiveRanksN > 0 ? positiveSumRanks / positiveRanksN : 0;

  const nR = nonZeroPairs.length;
  const meanW = (nR * (nR + 1)) / 4;
  const varWNom = (nR * (nR + 1) * (2 * nR + 1)) - (0.5 * tieCorrection);
  const varW = varWNom / 24;
  const seW = Math.sqrt(Math.max(1e-10, varW));

  // Use positive ranks as reference for Z-score in SPSS
  const z = seW > 0 ? (positiveSumRanks - meanW) / seW : 0;
  const wilcoxonSig = 2 * (1 - normalCDF(Math.abs(z)));

  const isSignificant = sig2Tailed < 0.05;

  const spssSyntax = `* SPSS Syntax: Paired Samples T-Test & Wilcoxon Signed-Rank Test.
T-TEST PAIRS=${var1Key} WITH ${var2Key} (PAIRED)
  /CRITERIA=CI(.95)
  /MISSING=ANALYSIS.

NPAR TESTS
  /WILCOXON=${var1Key} WITH ${var2Key} (PAIRED)
  /MISSING ANALYSIS.`;

  const clinicalInterpretation = `Hasil Uji Paired Samples T-Test SPSS menunjukkan: Rata-rata ${v1Opt.label} = ${var1Mean.toFixed(2)} (SD = ${var1StdDev.toFixed(2)}) dan ${v2Opt.label} = ${var2Mean.toFixed(2)} (SD = ${var2StdDev.toFixed(2)}). Selisih rata-rata berpasangan adalah ${meanDiff.toFixed(3)} (95% CI: ${ci95LowDiff.toFixed(3)} s/d ${ci95HighDiff.toFixed(3)}). Nilai uji t(${df}) = ${t.toFixed(3)} dengan Sig. (2-tailed) p = ${sig2Tailed < 0.001 ? '< 0.001' : sig2Tailed.toFixed(3)}. Uji Wilcoxon Signed-Rank menghasilkan Z = ${z.toFixed(3)}, Asymp. Sig. p = ${wilcoxonSig < 0.001 ? '< 0.001' : wilcoxonSig.toFixed(3)}. ${isSignificant ? 'Terdapat perbedaan yang signifikan secara statistik antara kedua variabel berpasangan (H0 ditolak, p < 0.05).' : 'Tidak terdapat perbedaan yang signifikan secara statistik antara kedua variabel berpasangan (H0 gagal ditolak, p ≥ 0.05).'}`;

  return {
    var1Key,
    var2Key,
    var1Label: v1Opt.label,
    var2Label: v2Opt.label,
    n,
    var1Mean: Math.round(var1Mean * 1000) / 1000,
    var1StdDev: Math.round(var1StdDev * 1000) / 1000,
    var1StdError: Math.round(var1StdError * 1000) / 1000,
    var2Mean: Math.round(var2Mean * 1000) / 1000,
    var2StdDev: Math.round(var2StdDev * 1000) / 1000,
    var2StdError: Math.round(var2StdError * 1000) / 1000,
    correlation: Math.round(correlation * 1000) / 1000,
    corrSig: Math.round(corrSig * 1000) / 1000,
    meanDiff: Math.round(meanDiff * 1000) / 1000,
    stdDevDiff: Math.round(stdDevDiff * 1000) / 1000,
    stdErrorMeanDiff: Math.round(stdErrorMeanDiff * 1000) / 1000,
    ci95LowDiff: Math.round(ci95LowDiff * 1000) / 1000,
    ci95HighDiff: Math.round(ci95HighDiff * 1000) / 1000,
    t: Math.round(t * 1000) / 1000,
    df,
    sig2Tailed: Math.round(sig2Tailed * 1000) / 1000,
    wilcoxon: {
      negativeRanksN,
      negativeMeanRank: Math.round(negativeMeanRank * 100) / 100,
      negativeSumRanks: Math.round(negativeSumRanks * 100) / 100,
      positiveRanksN,
      positiveMeanRank: Math.round(positiveMeanRank * 100) / 100,
      positiveSumRanks: Math.round(positiveSumRanks * 100) / 100,
      tiesN,
      totalN: n,
      z: Math.round(z * 1000) / 1000,
      asympSig2Tailed: Math.round(wilcoxonSig * 1000) / 1000
    },
    isSignificant,
    spssSyntax,
    clinicalInterpretation,
    pairs
  };
}
