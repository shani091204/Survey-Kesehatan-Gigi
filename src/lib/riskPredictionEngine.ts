import { RespondentData } from '../types';

export interface DiseaseRiskDetail {
  riskPercent: number; // 0 - 100%
  category: 'Rendah' | 'Sedang' | 'Tinggi' | 'Sangat Tinggi';
  riskColor: string; // TailWind color class
  keyDrivers: string[]; // List of contributing clinical factors
  preventiveAdvice: string; // Clinical recommendation
}

export interface PatientRiskPrediction {
  patientId: string;
  nama: string;
  nik?: string;
  umur: number;
  kelompokUmur: string;
  wilayah?: string;
  tanggalInput: string;
  
  // Risk Predictions
  cariesRisk: DiseaseRiskDetail;
  periodontalRisk: DiseaseRiskDetail;
  toothLossRisk: DiseaseRiskDetail;
  stomatitisRisk: DiseaseRiskDetail;

  // Composite Score
  compositeRiskScore: number; // 0 - 100
  compositeCategory: 'Sangat Baik (Bebas Risiko)' | 'Risiko Rendah' | 'Risiko Sedang' | 'Risiko Tinggi' | 'Risiko Kritis / Sangat Tinggi';
  urgencyLevel: 'Biasa (Rutin 6 Bulan)' | 'Perlu Edukasi (Rutin 3 Bulan)' | 'Segera (Follow-up 1 Bulan)' | 'Darurat / Kritis (Tindakan Langsung)';
  urgencyColor: string;
  topDrivers: string[];
  recommendedActionPlan: string[];
}

export interface PopulationRiskSummary {
  totalPatientsAnalyzed: number;
  avgCompositeScore: number;
  distribution: {
    lowRiskCount: number;
    lowRiskPercent: number;
    mediumRiskCount: number;
    mediumRiskPercent: number;
    highRiskCount: number;
    highRiskPercent: number;
    criticalRiskCount: number;
    criticalRiskPercent: number;
  };
  highRiskDiseaseBreakdown: {
    highCariesRiskCount: number;
    highPeriodontalRiskCount: number;
    highToothLossRiskCount: number;
    highStomatitisRiskCount: number;
  };
  topPopulationRiskFactors: Array<{ factor: string; count: number; percentage: number }>;
  priorityPatientsList: PatientRiskPrediction[];
}

// Helper to determine risk category and color
function getRiskCategory(percent: number): { category: 'Rendah' | 'Sedang' | 'Tinggi' | 'Sangat Tinggi'; riskColor: string } {
  if (percent < 25) return { category: 'Rendah', riskColor: 'emerald' };
  if (percent < 50) return { category: 'Sedang', riskColor: 'amber' };
  if (percent < 75) return { category: 'Tinggi', riskColor: 'orange' };
  return { category: 'Sangat Tinggi', riskColor: 'rose' };
}

/**
 * Statistical Machine-Scoring Model for Predicting Individual Patient Oral Disease Risk
 */
export function predictPatientRisk(patient: RespondentData): PatientRiskPrediction {
  const drivers: string[] = [];
  
  // Extract key raw clinical metrics
  const ohisScore = patient.ohisScore ?? ((patient.debrisIndex || 0) + (patient.calculusIndex || 0));
  const debrisIndex = patient.debrisIndex ?? (ohisScore / 2);
  const calculusIndex = patient.calculusIndex ?? (ohisScore / 2);
  const dmft = patient.dmft || 0;
  const deft = patient.deft || 0;
  const totalCaries = dmft + deft;
  const age = Number(patient.umur || 0);
  const hasGingivitis = Boolean(patient.gingivitis || patient.mukosa?.gusiBerdarah);
  const hasStomatitis = Boolean(patient.stomatitis);
  const hasMalocclusion = Boolean(patient.maloklusi);

  // 1. CARIES PROGRESSION RISK PREDICTION MODEL (0 - 100%)
  let cariesScore = 15; // Baseline population risk %
  const cariesDrivers: string[] = [];

  if (totalCaries > 0) {
    const points = Math.min(35, totalCaries * 7);
    cariesScore += points;
    cariesDrivers.push(`Riwayat karies aktif (DMF-T/def-t = ${totalCaries})`);
  }
  if (debrisIndex > 1.2) {
    cariesScore += 25;
    cariesDrivers.push(`Penumpukan akumulasi debris/plak tinggi (DI-S = ${debrisIndex.toFixed(1)})`);
  } else if (debrisIndex > 0.6) {
    cariesScore += 12;
  }
  if (patient.statusKaries === 'Ada Karies') {
    cariesScore += 15;
    cariesDrivers.push('Status karies saat pemeriksaan terdeteksi positif');
  }
  if (age <= 18 && age >= 5) {
    cariesScore += 10; // High susceptibility period in childhood/adolescence
    cariesDrivers.push('Kelompok usia gigi sulung/molar pertama rawan karies');
  }
  cariesScore = Math.min(98, Math.max(5, cariesScore));
  const cariesCat = getRiskCategory(cariesScore);

  let cariesAdvice = 'Lakukan sikat gigi 2x sehari dengan pasta gigi berfluoride dan kurangi konsumsi gula berlebih.';
  if (cariesScore >= 50) {
    cariesAdvice = 'Direkomendasikan aplikasi Topical Fluoride Varnish / Pit & Fissure Sealant serta penambalan gigi berlubang secepatnya.';
  }

  // 2. PERIODONTAL & GINGIVITIS RISK PREDICTION MODEL (0 - 100%)
  let perioScore = 10;
  const perioDrivers: string[] = [];

  if (calculusIndex > 1.2) {
    perioScore += 35;
    perioDrivers.push(`Penumpukan karang gigi/kalkulus subgingiva tinggi (CI-S = ${calculusIndex.toFixed(1)})`);
  } else if (calculusIndex > 0.6) {
    perioScore += 18;
    perioDrivers.push(`Terdapat karang gigi sedang (CI-S = ${calculusIndex.toFixed(1)})`);
  }
  if (hasGingivitis) {
    perioScore += 30;
    perioDrivers.push('Tanda peradangan gusi (Gingivitis / BOP Positif)');
  }
  if (ohisScore > 3.0) {
    perioScore += 15;
    perioDrivers.push('Kebersihan mulut (OHI-S) dalam kategori buruk (>3.0)');
  }
  if (age >= 40) {
    perioScore += 12;
    perioDrivers.push('Faktor usia matur (>40 th) berisiko resesi gingiva dan periodontitis');
  }
  perioScore = Math.min(98, Math.max(5, perioScore));
  const perioCat = getRiskCategory(perioScore);

  let perioAdvice = 'Pertahankan kebersihan gusi dengan penggunaan dental floss dan sikat gigi metode Bass.';
  if (perioScore >= 50) {
    perioAdvice = 'Sangat disarankan tindakan pembersihan karang gigi (Scaling Subgingiva) dan kontrol peradangan periodontal.';
  }

  // 3. TOOTH LOSS RISK PREDICTION MODEL (0 - 100%)
  let toothLossScore = 5;
  const toothLossDrivers: string[] = [];

  if (dmft >= 4) {
    toothLossScore += 30;
    toothLossDrivers.push(`Beban karies tinggi DMF-T (${dmft}) memicu ekstraksi gigi`);
  }
  if (perioScore >= 60) {
    toothLossScore += 35;
    toothLossDrivers.push('Risiko periodontitis destruktif merusak jaringan penyangga gigi');
  }
  if (age >= 50) {
    toothLossScore += 20;
    toothLossDrivers.push('Faktor degeneratif usia lanjut');
  }
  toothLossScore = Math.min(95, Math.max(2, toothLossScore));
  const toothLossCat = getRiskCategory(toothLossScore);

  let toothLossAdvice = 'Lakukan perawatan konservasi gigi (Penambalan/PSA) sebelum gigi terlanjur mati dan indikasi pencabutan.';
  if (toothLossScore >= 50) {
    toothLossAdvice = 'Penyelamatan jaringan penyangga gigi dan evaluasi kebiasaan mengunyah sangat mendesak untuk mencegah pencabutan.';
  }

  // 4. STOMATITIS & SOFT TISSUE RISK PREDICTION MODEL (0 - 100%)
  let stomatitisScore = 5;
  const stomatitisDrivers: string[] = [];

  if (hasStomatitis) {
    stomatitisScore += 45;
    stomatitisDrivers.push('Riwayat aktif sariawan / stomatitis berulang');
  }
  if (hasMalocclusion) {
    stomatitisScore += 20;
    stomatitisDrivers.push('Maloklusi/gigi berjejal berisiko trauma mekanis mukosa');
  }
  if (ohisScore > 3.0) {
    stomatitisScore += 20;
    stomatitisDrivers.push('Iritasi bakteri akibat kebersihan mulut yang buruk');
  }
  stomatitisScore = Math.min(95, Math.max(5, stomatitisScore));
  const stomatitisCat = getRiskCategory(stomatitisScore);

  let stomatitisAdvice = 'Jaga hidrasi, tingkatkan konsumsi vitamin C & B12, serta hindari iritasi mekanis mukosa.';
  if (stomatitisScore >= 50) {
    stomatitisAdvice = 'Gunakan antiseptik mukosa atau obat kumur bebas alkohol dan periksakan lesi mukosa jika tidak sembuh >14 hari.';
  }

  // COMPOSITE RISK INDEX (Weighted Average: Caries 35%, Perio 35%, Loss 20%, Stomatitis 10%)
  const compositeRiskScore = Math.round(
    (cariesScore * 0.35) + (perioScore * 0.35) + (toothLossScore * 0.20) + (stomatitisScore * 0.10)
  );

  let compositeCategory: PatientRiskPrediction['compositeCategory'] = 'Risiko Rendah';
  let urgencyLevel: PatientRiskPrediction['urgencyLevel'] = 'Biasa (Rutin 6 Bulan)';
  let urgencyColor = 'emerald';

  if (compositeRiskScore >= 70) {
    compositeCategory = 'Risiko Kritis / Sangat Tinggi';
    urgencyLevel = 'Darurat / Kritis (Tindakan Langsung)';
    urgencyColor = 'rose';
  } else if (compositeRiskScore >= 50) {
    compositeCategory = 'Risiko Tinggi';
    urgencyLevel = 'Segera (Follow-up 1 Bulan)';
    urgencyColor = 'orange';
  } else if (compositeRiskScore >= 30) {
    compositeCategory = 'Risiko Sedang';
    urgencyLevel = 'Perlu Edukasi (Rutin 3 Bulan)';
    urgencyColor = 'amber';
  } else {
    compositeCategory = compositeRiskScore < 15 ? 'Sangat Baik (Bebas Risiko)' : 'Risiko Rendah';
    urgencyLevel = 'Biasa (Rutin 6 Bulan)';
    urgencyColor = 'emerald';
  }

  // Combine top drivers
  const allDrivers = [...cariesDrivers, ...perioDrivers, ...toothLossDrivers, ...stomatitisDrivers];
  const uniqueDrivers = Array.from(new Set(allDrivers)).slice(0, 4);

  // Recommended Action Plan
  const actionPlan: string[] = [];
  if (cariesScore >= 40) actionPlan.push('Penyikatan gigi dengan pasta gigi fluorida 1.450 ppm 2x sehari & Diet Kontrol Gula.');
  if (perioScore >= 40) actionPlan.push('Prosedur Scaling & Root Planing untuk menghilangkan kalkulus supra/subgingiva.');
  if (toothLossScore >= 40) actionPlan.push('Restorasi penambalan gigi berlubang & pertimbangan perawatan saluran akar (PSA).');
  if (stomatitisScore >= 40) actionPlan.push('Edukasi kebersihan mulut dan penanganan lesi mukosa oral.');
  if (actionPlan.length === 0) {
    actionPlan.push('Pertahankan kebersihan gigi dan kunjungan rutin setiap 6 bulan.');
  }

  return {
    patientId: patient.nik || patient.id || patient.nama,
    nama: patient.nama || 'Pasien',
    nik: patient.nik,
    umur: age,
    kelompokUmur: patient.kelompokUmur || 'Lainnya',
    wilayah: patient.wilayah || 'Umum',
    tanggalInput: patient.tanggalInput || new Date().toISOString().split('T')[0],
    
    cariesRisk: {
      riskPercent: cariesScore,
      category: cariesCat.category,
      riskColor: cariesCat.riskColor,
      keyDrivers: cariesDrivers,
      preventiveAdvice: cariesAdvice
    },
    periodontalRisk: {
      riskPercent: perioScore,
      category: perioCat.category,
      riskColor: perioCat.riskColor,
      keyDrivers: perioDrivers,
      preventiveAdvice: perioAdvice
    },
    toothLossRisk: {
      riskPercent: toothLossScore,
      category: toothLossCat.category,
      riskColor: toothLossCat.riskColor,
      keyDrivers: toothLossDrivers,
      preventiveAdvice: toothLossAdvice
    },
    stomatitisRisk: {
      riskPercent: stomatitisScore,
      category: stomatitisCat.category,
      riskColor: stomatitisCat.riskColor,
      keyDrivers: stomatitisDrivers,
      preventiveAdvice: stomatitisAdvice
    },

    compositeRiskScore,
    compositeCategory,
    urgencyLevel,
    urgencyColor,
    topDrivers: uniqueDrivers,
    recommendedActionPlan: actionPlan
  };
}

/**
 * Population-level Statistical Aggregation Engine for Disease Risk Prediction
 */
export function analyzePopulationRisk(respondents: RespondentData[]): PopulationRiskSummary {
  if (respondents.length === 0) {
    return {
      totalPatientsAnalyzed: 0,
      avgCompositeScore: 0,
      distribution: {
        lowRiskCount: 0,
        lowRiskPercent: 0,
        mediumRiskCount: 0,
        mediumRiskPercent: 0,
        highRiskCount: 0,
        highRiskPercent: 0,
        criticalRiskCount: 0,
        criticalRiskPercent: 0,
      },
      highRiskDiseaseBreakdown: {
        highCariesRiskCount: 0,
        highPeriodontalRiskCount: 0,
        highToothLossRiskCount: 0,
        highStomatitisRiskCount: 0,
      },
      topPopulationRiskFactors: [],
      priorityPatientsList: []
    };
  }

  const predictions = respondents.map(predictPatientRisk);

  let sumComposite = 0;
  let lowCount = 0;
  let medCount = 0;
  let highCount = 0;
  let critCount = 0;

  let highCariesCount = 0;
  let highPerioCount = 0;
  let highToothLossCount = 0;
  let highStomatitisCount = 0;

  const factorMap = new Map<string, number>();

  predictions.forEach(p => {
    sumComposite += p.compositeRiskScore;

    if (p.compositeRiskScore < 30) lowCount++;
    else if (p.compositeRiskScore < 50) medCount++;
    else if (p.compositeRiskScore < 70) highCount++;
    else critCount++;

    if (p.cariesRisk.riskPercent >= 50) highCariesCount++;
    if (p.periodontalRisk.riskPercent >= 50) highPerioCount++;
    if (p.toothLossRisk.riskPercent >= 50) highToothLossCount++;
    if (p.stomatitisRisk.riskPercent >= 50) highStomatitisCount++;

    p.topDrivers.forEach(d => {
      factorMap.set(d, (factorMap.get(d) || 0) + 1);
    });
  });

  const total = respondents.length;
  const avgCompositeScore = Number((sumComposite / total).toFixed(1));

  // Top risk factors
  const topFactors = Array.from(factorMap.entries())
    .map(([factor, count]) => ({
      factor,
      count,
      percentage: Number(((count / total) * 100).toFixed(1))
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Sort patients by highest predicted risk for dentist priority follow-up
  const priorityPatientsList = [...predictions].sort((a, b) => b.compositeRiskScore - a.compositeRiskScore);

  return {
    totalPatientsAnalyzed: total,
    avgCompositeScore,
    distribution: {
      lowRiskCount: lowCount,
      lowRiskPercent: Number(((lowCount / total) * 100).toFixed(1)),
      mediumRiskCount: medCount,
      mediumRiskPercent: Number(((medCount / total) * 100).toFixed(1)),
      highRiskCount: highCount,
      highRiskPercent: Number(((highCount / total) * 100).toFixed(1)),
      criticalRiskCount: critCount,
      criticalRiskPercent: Number(((critCount / total) * 100).toFixed(1)),
    },
    highRiskDiseaseBreakdown: {
      highCariesRiskCount: highCariesCount,
      highPeriodontalRiskCount: highPerioCount,
      highToothLossRiskCount: highToothLossCount,
      highStomatitisRiskCount: highStomatitisCount,
    },
    topPopulationRiskFactors: topFactors,
    priorityPatientsList
  };
}
