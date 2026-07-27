import { RespondentData, SoftTissueExam, OhisSextants } from '../types';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';

// ==========================================
// 1. STATISTICAL CALCULATIONS ENGINE
// ==========================================

export interface StatSummary {
  mean: number;
  median: number;
  modus: number;
  stdDev: number;
}

export interface AdvancedSurveyStats {
  totalRespondents: number;
  maleCount: number;
  femaleCount: number;
  averageAge: number;

  // Basic stats for main variables
  usiaStats: StatSummary;
  ohisStats: StatSummary;
  dmftStats: StatSummary;
  deftStats: StatSummary;

  // School and Region Breakdowns
  sekolahBreakdown: Record<string, number>;
  wilayahBreakdown: Record<string, number>;

  // Education & Occupation Breakdowns
  pendidikanBreakdown: Record<string, number>;
  pekerjaanBreakdown: Record<string, number>;

  // OHI-S Categories Breakdown (Baik, Sedang, Buruk)
  ohisBreakdown: { Baik: number; Sedang: number; Buruk: number };

  // DMF-T Categories Breakdown
  dmftBreakdown: {
    'Bebas Karies': number;
    'Sangat Rendah': number;
    'Rendah': number;
    'Sedang': number;
    'Tinggi': number;
    'Sangat Tinggi': number;
  };

  // Caries Risk Breakdown
  risikoBreakdown: { Rendah: number; Sedang: number; Tinggi: number };

  // Dental states totals/averages
  gigiSulungAvg: Record<string, number>;
  gigiTetapAvg: Record<string, number>;

  // General findings percentages
  gingivitisPct: number;
  fluorosisPct: number;
  maloklusiPct: number;
  stomatitisPct: number;
  gusiBerdarahPct: number;
  lesiMukosaPct: number;

  // Age groups
  ageGroupBreakdown: { '5-10': number; '10-18': number; '18-60': number; '60+': number };
}

// Math Utility Functions
function getMean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((sum, val) => sum + val, 0) / arr.length;
}

function getMedian(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function getModus(arr: number[]): number {
  if (arr.length === 0) return 0;
  const frequency: Record<number, number> = {};
  let maxFreq = 0;
  let mode = arr[0];
  arr.forEach(val => {
    // Round to 1 decimal place to handle decimals nicely for indices
    const rounded = Math.round(val * 10) / 10;
    frequency[rounded] = (frequency[rounded] || 0) + 1;
    if (frequency[rounded] > maxFreq) {
      maxFreq = frequency[rounded];
      mode = rounded;
    }
  });
  return mode;
}

function getStdDev(arr: number[]): number {
  if (arr.length <= 1) return 0;
  const mean = getMean(arr);
  const squaredDiffs = arr.map(val => Math.pow(val - mean, 2));
  const variance = squaredDiffs.reduce((sum, val) => sum + val, 0) / (arr.length - 1);
  return Math.sqrt(variance);
}

function getStatSummary(arr: number[]): StatSummary {
  return {
    mean: getMean(arr),
    median: getMedian(arr),
    modus: getModus(arr),
    stdDev: getStdDev(arr),
  };
}

export function calculateSurveyStats(respondents: RespondentData[]): AdvancedSurveyStats {
  const total = respondents.length;

  const initialStats: AdvancedSurveyStats = {
    totalRespondents: total,
    maleCount: 0,
    femaleCount: 0,
    averageAge: 0,
    usiaStats: { mean: 0, median: 0, modus: 0, stdDev: 0 },
    ohisStats: { mean: 0, median: 0, modus: 0, stdDev: 0 },
    dmftStats: { mean: 0, median: 0, modus: 0, stdDev: 0 },
    deftStats: { mean: 0, median: 0, modus: 0, stdDev: 0 },
    sekolahBreakdown: {},
    wilayahBreakdown: {},
    pendidikanBreakdown: { 'SD': 0, 'SMP': 0, 'SMA': 0, 'Diploma': 0, 'S1/D4': 0, 'S2': 0, 'S3': 0, 'Tidak Sekolah': 0 },
    pekerjaanBreakdown: { 'ASN/PNS/PPPK': 0, 'TNI/POLRI': 0, 'PEGAWAI BUMN': 0, 'PEGAWAI SWASTA': 0, 'WIRASWASTA/WIRAUSAHA': 0, 'PELAJAR/MAHASISWA': 0, 'PENGURUS/IBU RUMAH TANGGA': 0, 'ASISTEN RUMAH TANGGA': 0, 'TIDAK BEKERJA': 0 },
    ohisBreakdown: { Baik: 0, Sedang: 0, Buruk: 0 },
    dmftBreakdown: {
      'Bebas Karies': 0,
      'Sangat Rendah': 0,
      'Rendah': 0,
      'Sedang': 0,
      'Tinggi': 0,
      'Sangat Tinggi': 0
    },
    risikoBreakdown: { Rendah: 0, Sedang: 0, Tinggi: 0 },
    gigiSulungAvg: { sehat: 0, karies: 0, dicabutKaries: 0, tumpatanKaries: 0, tumpatanTanpaKaries: 0, dicabutSebabLain: 0, fissureSealant: 0, protesaCekat: 0, tidakTumbuh: 0, lainLain: 0 },
    gigiTetapAvg: { sehat: 0, karies: 0, dicabutKaries: 0, tumpatanKaries: 0, tumpatanTanpaKaries: 0, dicabutSebabLain: 0, fissureSealant: 0, protesaCekat: 0, tidakTumbuh: 0, lainLain: 0 },
    gingivitisPct: 0,
    fluorosisPct: 0,
    maloklusiPct: 0,
    stomatitisPct: 0,
    gusiBerdarahPct: 0,
    lesiMukosaPct: 0,
    ageGroupBreakdown: { '5-10': 0, '10-18': 0, '18-60': 0, '60+': 0 }
  };

  if (total === 0) return initialStats;

  const usiaList: number[] = [];
  const ohisList: number[] = [];
  const dmftList: number[] = [];
  const deftList: number[] = [];

  let male = 0;
  let female = 0;
  let gingivitisCount = 0;
  let fluorosisCount = 0;
  let maloklusiCount = 0;
  let stomatitisCount = 0;
  let gusiBerdarahCount = 0;
  let lesiMukosaCount = 0;

  // Gigi states accumulators
  const gsSum = { sehat: 0, karies: 0, dicabutKaries: 0, tumpatanKaries: 0, tumpatanTanpaKaries: 0, dicabutSebabLain: 0, fissureSealant: 0, protesaCekat: 0, tidakTumbuh: 0, lainLain: 0 };
  const gtSum = { sehat: 0, karies: 0, dicabutKaries: 0, tumpatanKaries: 0, tumpatanTanpaKaries: 0, dicabutSebabLain: 0, fissureSealant: 0, protesaCekat: 0, tidakTumbuh: 0, lainLain: 0 };

  respondents.forEach(r => {
    // Basic demographic counts
    if (r.jenisKelamin === 'Laki-laki') male++;
    else if (r.jenisKelamin === 'Perempuan') female++;

    usiaList.push(r.umur);
    if (r.kelompokUmur) {
      initialStats.ageGroupBreakdown[r.kelompokUmur] = (initialStats.ageGroupBreakdown[r.kelompokUmur] || 0) + 1;
    }

    // School and Region lists
    const sch = r.sekolah || 'TIDAK TERIDENTIFIKASI';
    initialStats.sekolahBreakdown[sch] = (initialStats.sekolahBreakdown[sch] || 0) + 1;

    const reg = r.wilayah || 'TIDAK TERIDENTIFIKASI';
    initialStats.wilayahBreakdown[reg] = (initialStats.wilayahBreakdown[reg] || 0) + 1;

    // Educations & Jobs
    if (r.pendidikan) {
      initialStats.pendidikanBreakdown[r.pendidikan] = (initialStats.pendidikanBreakdown[r.pendidikan] || 0) + 1;
    }
    if (r.pekerjaan) {
      initialStats.pekerjaanBreakdown[r.pekerjaan] = (initialStats.pekerjaanBreakdown[r.pekerjaan] || 0) + 1;
    }

    // Auto calculate OHI-S if missing on data load
    const di = r.debrisIndex || 0;
    const ci = r.calculusIndex || 0;
    const ohis = r.ohisScore ?? parseFloat((di + ci).toFixed(1));
    ohisList.push(ohis);

    // OHI-S category
    let ohisCat: 'Baik' | 'Sedang' | 'Buruk' = 'Baik';
    if (ohis > 1.2 && ohis <= 3.0) ohisCat = 'Sedang';
    else if (ohis > 3.0) ohisCat = 'Buruk';
    initialStats.ohisBreakdown[r.ohisCategory || ohisCat]++;

    // DMF-T and def-t
    const dmft = r.dmft;
    const deft = r.deft;
    dmftList.push(dmft);
    deftList.push(deft);

    // DMF-T Category
    let dmftCat: keyof typeof initialStats.dmftBreakdown = 'Bebas Karies';
    if (dmft === 0) dmftCat = 'Bebas Karies';
    else if (dmft <= 1.1) dmftCat = 'Sangat Rendah';
    else if (dmft <= 2.6) dmftCat = 'Rendah';
    else if (dmft <= 4.4) dmftCat = 'Sedang';
    else if (dmft <= 6.5) dmftCat = 'Tinggi';
    else dmftCat = 'Sangat Tinggi';
    initialStats.dmftBreakdown[dmftCat]++;

    // Risks
    let risk: 'Rendah' | 'Sedang' | 'Tinggi' = 'Rendah';
    if (ohis > 3.0 || dmft > 4.4 || deft > 4.4) risk = 'Tinggi';
    else if (ohis > 1.2 || dmft > 1.1 || deft > 1.1) risk = 'Sedang';
    initialStats.risikoBreakdown[r.risikoKaries || risk]++;

    // Dental state averages
    Object.keys(gsSum).forEach(k => {
      gsSum[k as keyof typeof gsSum] += (r.gigiSulung[k as keyof typeof r.gigiSulung] || 0);
    });
    Object.keys(gtSum).forEach(k => {
      gtSum[k as keyof typeof gtSum] += (r.gigiTetap[k as keyof typeof r.gigiTetap] || 0);
    });

    // Clinical diagnoses boolean tallies
    if (r.gingivitis) gingivitisCount++;
    if (r.fluorosis) fluorosisCount++;
    if (r.maloklusi) maloklusiCount++;
    if (r.stomatitis) stomatitisCount++;
    if (r.mukosa.gusiBerdarah) gusiBerdarahCount++;
    if (r.mukosa.lesiMukosaOral) lesiMukosaCount++;
  });

  // Finalize statistics
  initialStats.maleCount = male;
  initialStats.femaleCount = female;
  initialStats.averageAge = getMean(usiaList);

  // Stats summaries
  initialStats.usiaStats = getStatSummary(usiaList);
  initialStats.ohisStats = getStatSummary(ohisList);
  initialStats.dmftStats = getStatSummary(dmftList);
  initialStats.deftStats = getStatSummary(deftList);

  // Averages for dental states
  Object.keys(gsSum).forEach(k => {
    initialStats.gigiSulungAvg[k] = gsSum[k as keyof typeof gsSum] / total;
  });
  Object.keys(gtSum).forEach(k => {
    initialStats.gigiTetapAvg[k] = gtSum[k as keyof typeof gtSum] / total;
  });

  // Percentages
  initialStats.gingivitisPct = gingivitisCount / total;
  initialStats.fluorosisPct = fluorosisCount / total;
  initialStats.maloklusiPct = maloklusiCount / total;
  initialStats.stomatitisPct = stomatitisCount / total;
  initialStats.gusiBerdarahPct = gusiBerdarahCount / total;
  initialStats.lesiMukosaPct = lesiMukosaCount / total;

  return initialStats;
}

// ==========================================
// 2. AUTOMATIC CLINICAL CALCULATION ENGINE
// ==========================================

export function calculateAutomaticFields(r: Omit<RespondentData, 'id' | 'createdAt' | 'createdBy' | 'deft' | 'dmft'>): Omit<RespondentData, 'id' | 'createdAt' | 'createdBy'> {
  const d = (r.gigiSulung.karies || 0) + (r.gigiSulung.tumpatanKaries || 0);
  const e = r.gigiSulung.dicabutKaries || 0;
  const f = r.gigiSulung.tumpatanTanpaKaries || 0;
  const deft = d + e + f;

  const D = (r.gigiTetap.karies || 0) + (r.gigiTetap.tumpatanKaries || 0);
  const M = r.gigiTetap.dicabutKaries || 0;
  const F = r.gigiTetap.tumpatanTanpaKaries || 0;
  const dmft = D + M + F;

  const di = r.debrisIndex ?? 0;
  const ci = r.calculusIndex ?? 0;
  const ohisScore = parseFloat((di + ci).toFixed(1));

  let ohisCategory: 'Baik' | 'Sedang' | 'Buruk' = 'Baik';
  if (ohisScore > 1.2 && ohisScore <= 3.0) {
    ohisCategory = 'Sedang';
  } else if (ohisScore > 3.0) {
    ohisCategory = 'Buruk';
  }

  const statusKaries = (d > 0 || D > 0) ? 'Ada Karies' : 'Bebas Karies';

  let risikoKaries: 'Rendah' | 'Sedang' | 'Tinggi' = 'Rendah';
  if (ohisScore > 3.0 || dmft > 4.4 || deft > 4.4) {
    risikoKaries = 'Tinggi';
  } else if (ohisScore > 1.2 || dmft > 1.1 || deft > 1.1) {
    risikoKaries = 'Sedang';
  }

  // Automatic Diagnosis Generation (Requirement 1 - System Logic)
  let autoDiagnosis = r.diagnosis || '';
  if (!autoDiagnosis.trim()) {
    const diagnosesList: string[] = [];
    if (D > 0 || d > 0) diagnosesList.push("Karies Gigi Berlubang (Active Caries)");
    if (r.gingivitis || r.mukosa?.gusiBerdarah) diagnosesList.push("Gingivitis Marginalis (Peradangan Gusi)");
    if (r.periodontitisStatus && r.periodontitisStatus !== 'Normal') diagnosesList.push(`Periodontitis (${r.periodontitisStatus})`);
    if (r.stomatitis) diagnosesList.push("Stomatitis Aphtosa (Sariawan)");
    if (r.maloklusi) diagnosesList.push("Maloklusi (Malignant Dental Malocclusion)");
    if (r.fluorosis) diagnosesList.push("Fluorosis Dental");
    if (r.bibir && r.bibir !== 'Normal') diagnosesList.push(`Kelainan Bibir (${r.bibir})`);
    if (r.kelenjarSaliva && r.kelenjarSaliva !== 'Normal') diagnosesList.push(`Kelainan Kelenjar Saliva (${r.kelenjarSaliva})`);
    if (r.tmj && r.tmj !== 'Normal') diagnosesList.push(`Disfungsi TMJ (${r.tmj})`);
    if (r.kelenjarLimfe && r.kelenjarLimfe !== 'Normal') diagnosesList.push(`Limfadenopati (${r.kelenjarLimfe})`);
    
    // Check soft tissue locations for abnormal status
    if (r.softTissueExam) {
      Object.entries(r.softTissueExam).forEach(([locKey, locData]: [string, any]) => {
        if (locData && locData.status && locData.status !== 'Normal') {
          // Format label nicely: mukosaBukalKanan -> Mukosa Bukal Kanan
          const formattedLabel = locKey.replace(/([A-Z])/g, ' $1').trim().replace(/^\w/, c => c.toUpperCase());
          diagnosesList.push(`Lesi ${locData.status} pada ${formattedLabel}`);
        }
      });
    }

    if (r.gigiImpaksi && r.gigiImpaksi !== 'Normal') diagnosesList.push(`Gigi Impaksi (${r.gigiImpaksi})`);
    if (r.gigiHilang && r.gigiHilang !== 'Normal') diagnosesList.push(`Gigi Hilang (${r.gigiHilang})`);
    if (r.gigiSupernumerary && r.gigiSupernumerary !== 'Normal') diagnosesList.push(`Gigi Supernumerary (${r.gigiSupernumerary})`);
    if (r.kelainanPerkembanganGigi && r.kelainanPerkembanganGigi !== 'Normal') diagnosesList.push(`Kelainan Tumbuh Kembang Gigi (${r.kelainanPerkembanganGigi})`);

    autoDiagnosis = diagnosesList.join(', ') || 'Kondisi Rongga Mulut Sehat & Normal';
  }

  // Automatic Recommendations Engine
  const rekomendasi: string[] = ["Menyikat gigi minimal dua kali sehari (pagi setelah sarapan & malam sebelum tidur) secara teratur."];
  if (d > 0 || D > 0) {
    rekomendasi.push("Melakukan penambalan (restorasi) pada gigi berlubang aktif untuk menghindari perluasan karies.");
  }
  if (ci > 0 || ohisScore > 1.2 || (r.kalkulusStatus && r.kalkulusStatus !== 'Normal')) {
    rekomendasi.push("Melakukan pembersihan karang gigi (scaling) secara profesional untuk mencegah gingivitis.");
  }
  if (r.gingivitis || r.mukosa?.gusiBerdarah || (r.periodontitisStatus && r.periodontitisStatus !== 'Normal')) {
    rekomendasi.push("Gunakan obat kumur antiseptik non-alkohol dan bersihkan sela gigi dengan dental floss.");
  }
  if (risikoKaries === 'Tinggi') {
    rekomendasi.push("Mengurangi konsumsi makanan/minuman manis dan lengket di antara waktu makan.");
    rekomendasi.push("Pemberian dental sealant / aplikasi fluor topikal oleh dokter gigi jika diindikasikan.");
  }
  
  // New soft tissue / clinical recommendations
  if (r.softTissueExam) {
    const hasSoftTissueAbnormal = Object.values(r.softTissueExam).some((loc: any) => loc && loc.status !== 'Normal');
    if (hasSoftTissueAbnormal) {
      rekomendasi.push("Konsultasi spesialis penyakit mulut (Oral Medicine) untuk penanganan lesi mukosa oral.");
    }
  }
  if (r.tmj && r.tmj !== 'Normal') {
    rekomendasi.push("Edukasi istirahat sendi TMJ, menghindari mengunyah satu sisi, dan konsultasi spesialis prostodonsia jika nyeri berlanjut.");
  }
  if (r.gigiImpaksi && r.gigiImpaksi !== 'Normal') {
    rekomendasi.push("Rencana odontektomi (bedah minor pencabutan gigi impaksi) oleh Dokter Gigi Spesialis Bedah Mulut.");
  }
  if (r.gigiHilang && r.gigiHilang !== 'Normal') {
    rekomendasi.push("Pembuatan gigi tiruan (protesa) lepasan atau cekat untuk mencegah pergeseran gigi tetangga dan mengembalikan fungsi kunyah.");
  }
  if ((r.abrasiStatus && r.abrasiStatus !== 'Normal') || (r.atrisiStatus && r.atrisiStatus !== 'Normal') || (r.erosiStatus && r.erosiStatus !== 'Normal')) {
    rekomendasi.push("Restorasi (penambalan) gigi abrasi/atrisi/erosi untuk melindungi jaringan dentin/pulpa dari hipersensitivitas.");
  }

  if (r.tindakLanjut.perluDirujuk) {
    rekomendasi.push(`Harap melakukan pemeriksaan rujukan segera ke faskes rujukan pilihan (${r.tindakLanjut.dirujukKe.toUpperCase().replace('_', ' ')}).`);
  }

  return {
    ...r,
    diagnosis: autoDiagnosis,
    deft,
    dmft,
    ohisScore,
    ohisCategory,
    statusKaries,
    risikoKaries,
    rekomendasi
  };
}

// ==========================================
// 3. EXPORT EXCEL GENERATOR (COMPLETE DATA REKAP)
// ==========================================

export function exportToExcel(respondents: RespondentData[], sessionName: string) {
  const stats = calculateSurveyStats(respondents);

  // Tab 1: Detailed Patient Rows
  const respondentRows = respondents.map((r, index) => {
    const di = r.debrisIndex ?? 0;
    const ci = r.calculusIndex ?? 0;
    const ohis = r.ohisScore ?? parseFloat((di + ci).toFixed(1));
    
    let ohisCat = 'Baik';
    if (ohis > 1.2 && ohis <= 3.0) ohisCat = 'Sedang';
    else if (ohis > 3.0) ohisCat = 'Buruk';

    return {
      'No. Responden': index + 1,
      'Nama': r.nama || 'Anonim',
      'Sekolah': r.sekolah || '-',
      'Wilayah': r.wilayah || '-',
      'No. HP': r.nomorHp || '-',
      'Tanggal Periksa': r.tanggalInput,
      'Jenis Kelamin': r.jenisKelamin,
      'Umur (Tahun)': r.umur,
      'Kelompok Umur': r.kelompokUmur,
      'Berat Badan (Kg)': r.beratBadan || '-',
      'Tinggi Badan (Cm)': r.tinggiBadan || '-',
      'Agama': r.agama || '-',
      'Suku': r.suku || '-',
      'Bangsa': r.bangsa || 'Indonesia',
      'Tempat Lahir': r.tempatLahir || '-',
      'Tanggal Lahir': r.tanggalLahir || '-',
      'Alergi': r.alergi || 'Tidak Ada',
      
      // Indexes
      'Debris Index (DI)': di,
      'Calculus Index (CI)': ci,
      'OHI-S Score': ohis,
      'OHI-S Kategori': r.ohisCategory || ohisCat,
      'Community Periodontal Index (CPI)': r.cpiScore ?? '-',
      
      // Clinical Findings
      'Gingivitis': r.gingivitis ? 'Ya' : 'Tidak',
      'Fluorosis': r.fluorosis ? 'Ya' : 'Tidak',
      'Maloklusi': r.maloklusi ? 'Ya' : 'Tidak',
      'Stomatitis': r.stomatitis ? 'Ya' : 'Tidak',
      'Status Karies': r.statusKaries || ((r.deft > 0 || r.dmft > 0) ? 'Ada Karies' : 'Bebas Karies'),
      'Risiko Karies': r.risikoKaries || 'Rendah',
      'Keluhan Utama': r.keluhanUtama || '-',
      'Diagnosis': r.diagnosis || '-',
      'Rencana Perawatan': r.rencanaPerawatan || '-',
      'Catatan': r.catatanPemeriksaan || '-',
      
      // Dental stats
      'Primary - Sehat': r.gigiSulung.sehat,
      'Primary - Decay (d)': r.gigiSulung.karies,
      'Primary - Missing (e)': r.gigiSulung.dicabutKaries,
      'Primary - Filled (f)': r.gigiSulung.tumpatanTanpaKaries,
      'def-t Score': r.deft,
      
      'Permanent - Sehat': r.gigiTetap.sehat,
      'Permanent - Decay (D)': r.gigiTetap.karies,
      'Permanent - Missing (M)': r.gigiTetap.dicabutKaries,
      'Permanent - Filled (F)': r.gigiTetap.tumpatanTanpaKaries,
      'DMF-T Score': r.dmft,
      
      // Mucosal & RTL
      'BOP (Gusi Berdarah)': r.mukosa.gusiBerdarah ? 'Ya' : 'Tidak',
      'Lesi Mukosa Oral': r.mukosa.lesiMukosaOral ? 'Ya' : 'Tidak',
      'Perlu Perawatan Segera': r.tindakLanjut.perluPerawatanSegera ? 'Ya' : 'Tidak',
      'Perlu Perawatan Tidak Segera': r.tindakLanjut.perluPerawatanTidakSegera ? 'Ya' : 'Tidak',
      'Perlu Rujukan': r.tindakLanjut.perluDirujuk ? 'Ya' : 'Tidak',
      'Rujukan Ke': r.tindakLanjut.dirujukKe === 'tidak_dirujuk' ? 'Tidak Dirujuk' : r.tindakLanjut.dirujukKe.toUpperCase().replace('_', ' '),

      // Soft Tissue status (Requirement 2 - Excel export)
      'Mukosa Bukal Kanan': r.softTissueExam?.mukosaBukalKanan?.status || 'Normal',
      'Mukosa Bukal Kiri': r.softTissueExam?.mukosaBukalKiri?.status || 'Normal',
      'Mukosa Labial Atas': r.softTissueExam?.mukosaLabialAtas?.status || 'Normal',
      'Mukosa Labial Bawah': r.softTissueExam?.mukosaLabialBawah?.status || 'Normal',
      'Mukosa Alveolar': r.softTissueExam?.mukosaAlveolar?.status || 'Normal',
      'Palatum Keras': r.softTissueExam?.palatumKeras?.status || 'Normal',
      'Palatum Lunak': r.softTissueExam?.palatumLunak?.status || 'Normal',
      'Dasar Mulut': r.softTissueExam?.dasarMulut?.status || 'Normal',
      'Lidah Dorsum': r.softTissueExam?.lidahDorsum?.status || 'Normal',
      'Lidah Ventral': r.softTissueExam?.lidahVentral?.status || 'Normal',
      'Lidah Lateral Kanan': r.softTissueExam?.lidahLateralKanan?.status || 'Normal',
      'Lidah Lateral Kiri': r.softTissueExam?.lidahLateralKiri?.status || 'Normal',
      'Gingiva': r.softTissueExam?.gingiva?.status || 'Normal',
      'Frenulum': r.softTissueExam?.frenulum?.status || 'Normal',
      'Orofaring': r.softTissueExam?.orofaring?.status || 'Normal',

      // Extra clinical findings (Requirement 2 - Excel export)
      'Bibir': r.bibir || 'Normal',
      'Kelenjar Saliva': r.kelenjarSaliva || 'Normal',
      'Sendi Temporomandibular (TMJ)': r.tmj || 'Normal',
      'Kelenjar Limfe Kepala & Leher': r.kelenjarLimfe || 'Normal',
      'Kalkulus Status': r.kalkulusStatus || 'Normal',
      'Plak Status': r.plakStatus || 'Normal',
      'Periodontitis Status': r.periodontitisStatus || 'Normal',
      'Mobilitas Gigi': r.mobilitasGigi || 'Normal',
      'Poket Periodontal': r.poketPeriodontal || 'Normal',
      'Furkasi Status': r.furkasiStatus || 'Normal',
      'Abrasi Status': r.abrasiStatus || 'Normal',
      'Atrisi Status': r.atrisiStatus || 'Normal',
      'Erosi Status': r.erosiStatus || 'Normal',
      'Hipoplasia Email': r.hipoplasiaEmail || 'Normal',
      'Gigi Impaksi': r.gigiImpaksi || 'Normal',
      'Gigi Hilang': r.gigiHilang || 'Normal',
      'Gigi Supernumerary': r.gigiSupernumerary || 'Normal',
      'Kelainan Tumbuh Kembang Gigi': r.kelainanPerkembanganGigi || 'Normal'
    };
  });

  const wb = XLSX.utils.book_new();
  const wsRows = XLSX.utils.json_to_sheet(respondentRows);
  XLSX.utils.book_append_sheet(wb, wsRows, 'Data Pemeriksaan Gigi');

  // Tab 2: Summarized Stats
  const summaryRows = [
    ['REKAPITULASI LAPORAN KLINIS DENTASYNC PRO'],
    ['Nama Sesi:', sessionName],
    ['Tanggal Export:', new Date().toLocaleDateString('id-ID')],
    ['Jumlah Responden:', stats.totalRespondents],
    [],
    ['DESKRIPTIF KLINIS (STATISTIK UTAMA)'],
    ['Variabel', 'Rata-Rata (Mean)', 'Median', 'Modus', 'Standar Deviasi (SD)'],
    ['Usia Responden (Tahun)', stats.usiaStats.mean.toFixed(2), stats.usiaStats.median, stats.usiaStats.modus, stats.usiaStats.stdDev.toFixed(2)],
    ['OHI-S (Kebersihan Mulut)', stats.ohisStats.mean.toFixed(2), stats.ohisStats.median, stats.ohisStats.modus, stats.ohisStats.stdDev.toFixed(2)],
    ['DMF-T (Karies Gigi Tetap)', stats.dmftStats.mean.toFixed(2), stats.dmftStats.median, stats.dmftStats.modus, stats.dmftStats.stdDev.toFixed(2)],
    ['def-t (Karies Gigi Sulung)', stats.deftStats.mean.toFixed(2), stats.deftStats.median, stats.deftStats.modus, stats.deftStats.stdDev.toFixed(2)],
    [],
    ['FREKUENSI KATEGORIS'],
    ['Kategori', 'Variabel', 'Frekuensi (n)', 'Persentase (%)'],
    ['Jenis Kelamin', 'Laki-laki', stats.maleCount, ((stats.maleCount/stats.totalRespondents)*100).toFixed(1) + '%'],
    ['Jenis Kelamin', 'Perempuan', stats.femaleCount, ((stats.femaleCount/stats.totalRespondents)*100).toFixed(1) + '%'],
    [],
    ['OHI-S (Oral Hygiene)', 'Baik (0.0 - 1.2)', stats.ohisBreakdown.Baik, ((stats.ohisBreakdown.Baik/stats.totalRespondents)*100).toFixed(1) + '%'],
    ['OHI-S (Oral Hygiene)', 'Sedang (1.3 - 3.0)', stats.ohisBreakdown.Sedang, ((stats.ohisBreakdown.Sedang/stats.totalRespondents)*100).toFixed(1) + '%'],
    ['OHI-S (Oral Hygiene)', 'Buruk (3.1 - 6.0)', stats.ohisBreakdown.Buruk, ((stats.ohisBreakdown.Buruk/stats.totalRespondents)*100).toFixed(1) + '%'],
    [],
    ['DMF-T (Keparahan Karies)', 'Bebas Karies (0.0)', stats.dmftBreakdown['Bebas Karies'], ((stats.dmftBreakdown['Bebas Karies']/stats.totalRespondents)*100).toFixed(1) + '%'],
    ['DMF-T (Keparahan Karies)', 'Sangat Rendah (0.1 - 1.1)', stats.dmftBreakdown['Sangat Rendah'], ((stats.dmftBreakdown['Sangat Rendah']/stats.totalRespondents)*100).toFixed(1) + '%'],
    ['DMF-T (Keparahan Karies)', 'Rendah (1.2 - 2.6)', stats.dmftBreakdown.Rendah, ((stats.dmftBreakdown.Rendah/stats.totalRespondents)*100).toFixed(1) + '%'],
    ['DMF-T (Keparahan Karies)', 'Sedang (2.7 - 4.4)', stats.dmftBreakdown.Sedang, ((stats.dmftBreakdown.Sedang/stats.totalRespondents)*100).toFixed(1) + '%'],
    ['DMF-T (Keparahan Karies)', 'Tinggi (4.5 - 6.5)', stats.dmftBreakdown.Tinggi, ((stats.dmftBreakdown.Tinggi/stats.totalRespondents)*100).toFixed(1) + '%'],
    ['DMF-T (Keparahan Karies)', 'Sangat Tinggi (>= 6.6)', stats.dmftBreakdown['Sangat Tinggi'], ((stats.dmftBreakdown['Sangat Tinggi']/stats.totalRespondents)*100).toFixed(1) + '%'],
    [],
    ['Risiko Karies', 'Rendah', stats.risikoBreakdown.Rendah, ((stats.risikoBreakdown.Rendah/stats.totalRespondents)*100).toFixed(1) + '%'],
    ['Risiko Karies', 'Sedang', stats.risikoBreakdown.Sedang, ((stats.risikoBreakdown.Sedang/stats.totalRespondents)*100).toFixed(1) + '%'],
    ['Risiko Karies', 'Tinggi', stats.risikoBreakdown.Tinggi, ((stats.risikoBreakdown.Tinggi/stats.totalRespondents)*100).toFixed(1) + '%'],
    [],
    ['KONDISI JARINGAN KERAS & LUNAK'],
    ['Kondisi Temuan', 'Jumlah Temuan', 'Persentase Keberadaan (%)'],
    ['Gingivitis (Radang Gusi)', stats.totalRespondents * stats.gingivitisPct, (stats.gingivitisPct * 100).toFixed(1) + '%'],
    ['Fluorosis Gigi', stats.totalRespondents * stats.fluorosisPct, (stats.fluorosisPct * 100).toFixed(1) + '%'],
    ['Maloklusi (Susunan Gigi Berjejal/Gingsul)', stats.totalRespondents * stats.maloklusiPct, (stats.maloklusiPct * 100).toFixed(1) + '%'],
    ['Stomatitis (Sariawan)', stats.totalRespondents * stats.stomatitisPct, (stats.stomatitisPct * 100).toFixed(1) + '%'],
    ['Gusi Berdarah (BOP)', stats.totalRespondents * stats.gusiBerdarahPct, (stats.gusiBerdarahPct * 100).toFixed(1) + '%'],
    ['Lesi Mukosa Oral lainnya', stats.totalRespondents * stats.lesiMukosaPct, (stats.lesiMukosaPct * 100).toFixed(1) + '%']
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Statistik & Ringkasan Laporan');

  const cleanName = sessionName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  XLSX.writeFile(wb, `dentasync_rekap_clinical_${cleanName}.xlsx`);
  showExportToast('Laporan Excel Siap', 'Rekapitulasi data klinis dan statistik laporan bulanan berhasil diunduh!');
}

// Toast notification helper for export ready feedback
export function showExportToast(title: string, message: string) {
  if (typeof document === 'undefined') return;

  let container = document.getElementById('dentasync-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'dentasync-toast-container';
    container.className = 'fixed bottom-5 right-5 z-[99999] flex flex-col gap-2.5 pointer-events-none max-w-sm w-full px-4 sm:px-0';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'pointer-events-auto flex items-start gap-3 bg-slate-900/95 text-white p-4 rounded-2xl shadow-2xl border border-cyan-400/40 backdrop-blur-md transition-all duration-300 translate-y-4 opacity-0 scale-95';

  toast.innerHTML = `
    <div class="p-2 bg-cyan-500/20 text-cyan-300 rounded-xl border border-cyan-400/30 shrink-0 mt-0.5">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path>
      </svg>
    </div>
    <div class="flex-1 space-y-0.5">
      <h4 class="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
        ${title}
      </h4>
      <p class="text-xs font-medium text-slate-200 leading-relaxed">${message}</p>
    </div>
    <button class="text-slate-400 hover:text-white transition shrink-0 p-1" onclick="this.closest('.pointer-events-auto').remove()">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
      </svg>
    </button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.remove('translate-y-4', 'opacity-0', 'scale-95');
    toast.classList.add('translate-y-0', 'opacity-100', 'scale-100');
  }, 50);

  setTimeout(() => {
    toast.classList.remove('translate-y-0', 'opacity-100', 'scale-100');
    toast.classList.add('translate-y-2', 'opacity-0', 'scale-95');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 4500);
}

// ==========================================
// 4. DOWNLOAD EXCEL TEMPLATE GENERATOR
// ==========================================

export function generateExcelTemplate() {
  const headers = [
    'Nama',
    'Tanggal Pemeriksaan (YYYY-MM-DD)',
    'Jenis Kelamin (Laki-laki / Perempuan)',
    'Umur',
    'Sekolah',
    'Wilayah',
    'No HP',
    'Agama',
    'Suku',
    'Bangsa',
    'Tempat Lahir',
    'Tanggal Lahir (YYYY-MM-DD)',
    'Alergi',
    'Debris Index',
    'Calculus Index',
    'CPI',
    'Gingivitis (Ya / Tidak)',
    'Fluorosis (Ya / Tidak)',
    'Maloklusi (Ya / Tidak)',
    'Stomatitis (Ya / Tidak)',
    'Keluhan Utama',
    'Diagnosis',
    'Rencana Perawatan',
    'Catatan Pemeriksaan',
    'Gigi Sulung Sehat',
    'Gigi Sulung Karies (d)',
    'Gigi Sulung Dicabut Karies (e)',
    'Gigi Sulung Tumpatan (f)',
    'Gigi Tetap Sehat',
    'Gigi Tetap Karies (D)',
    'Gigi Tetap Dicabut Karies (M)',
    'Gigi Tetap Tumpatan (F)',
    'Gusi Berdarah (Ya / Tidak)',
    'Lesi Mukosa (Ya / Tidak)',
    'Perlu Perawatan Segera (Ya / Tidak)',
    'Perlu Perawatan Tidak Segera (Ya / Tidak)',
    'Perlu Dirujuk (Ya / Tidak)',
    'Dirujuk Ke (puskesmas / rs_umum / rsgm_rskgm / klinik_pratama / klinik_utama / tidak_dirujuk)'
  ];

  const sampleRow = [
    'Ahmad Fauzi',
    '2026-07-15',
    'Laki-laki',
    12,
    'SDN Cibeunying 1',
    'Kecamatan Coblong',
    '081234567890',
    'Islam',
    'Sunda',
    'Indonesia',
    'Bandung',
    '2014-05-12',
    'Tidak Ada',
    1.2,
    0.6,
    0,
    'Tidak',
    'Tidak',
    'Ya',
    'Tidak',
    'Gigi berlubang di geraham bawah kanan',
    'Pulpitis Reversibel pada gigi 46',
    'Restorasi resin komposit gigi 46',
    'Kebersihan mulut sedang',
    4,
    2,
    0,
    0,
    20,
    1,
    0,
    0,
    'Tidak',
    'Tidak',
    'Tidak',
    'Ya',
    'Tidak',
    'tidak_dirujuk'
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['TEMPLATE UNGGAH MASSAL DATA PEMERIKSAAN GIGI DENTASYNC PRO'],
    ['PENTING: Pastikan penulisan kolom identitas, jenis kelamin, dan rujukan sesuai format di bawah!'],
    [],
    headers,
    sampleRow
  ]);

  XLSX.utils.book_append_sheet(wb, ws, 'Template Import');
  XLSX.writeFile(wb, 'dentasync_template_pemeriksaan.xlsx');
  showExportToast('Template Excel Siap', 'Template impor data pemeriksaan gigi massal berhasil diunduh!');
}

// ==========================================
// 5. IMPORT EXCEL PARSER & VALIDATOR
// ==========================================

export async function parseImportExcel(file: File): Promise<RespondentData[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Read cells into raw row array starting from row index 3 (0-indexed)
        const rows: any[] = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        // Find header row indices and data row start
        let dataStartIndex = 4; // defaults to after instructions row and title
        for (let i = 0; i < rows.length; i++) {
          if (rows[i] && rows[i][0] === 'Nama') {
            dataStartIndex = i + 1;
            break;
          }
        }

        const validRespondents: RespondentData[] = [];

        for (let i = dataStartIndex; i < rows.length; i++) {
          const r = rows[i];
          if (!r || !r[0] || String(r[0]).trim() === '') continue; // Skip empty names

          // Validate gender
          let gender: 'Laki-laki' | 'Perempuan' = 'Laki-laki';
          const genderStr = String(r[2]).trim().toLowerCase();
          if (genderStr === 'perempuan' || genderStr === 'p' || genderStr === 'wanita') {
            gender = 'Perempuan';
          }

          // Validate age group based on age value
          const age = Number(r[3]) || 8;
          let ageGroup: '5-10' | '10-18' | '18-60' | '60+' = '5-10';
          if (age >= 5 && age <= 10) ageGroup = '5-10';
          else if (age > 10 && age <= 18) ageGroup = '10-18';
          else if (age > 18 && age <= 60) ageGroup = '18-60';
          else ageGroup = '60+';

          // Helper to map Ya/Tidak to booleans
          const mapBoolean = (val: any) => {
            if (!val) return false;
            const str = String(val).trim().toLowerCase();
            return str === 'ya' || str === 'yes' || str === '1' || str === 'true' || str === 'y';
          };

          // Validate rujukan values
          let dirujukKe: RespondentData['tindakLanjut']['dirujukKe'] = 'tidak_dirujuk';
          const rujukanStr = String(r[37] || '').trim().toLowerCase();
          if (['puskesmas', 'rs_umum', 'rsgm_rskgm', 'klinik_pratama', 'klinik_utama'].includes(rujukanStr)) {
            dirujukKe = rujukanStr as any;
          }

          // Generate basic teeth mappings
          const rawRespondent: Omit<RespondentData, 'id' | 'createdAt' | 'createdBy' | 'deft' | 'dmft'> = {
            nama: String(r[0]).trim(),
            tanggalInput: r[1] ? String(r[1]).trim() : new Date().toISOString().split('T')[0],
            jenisKelamin: gender,
            umur: age,
            kelompokUmur: ageGroup,
            pendidikan: age <= 12 ? 'SD' : age <= 15 ? 'SMP' : 'SMA',
            pekerjaan: age < 18 ? 'PELAJAR/MAHASISWA' : 'TIDAK BEKERJA',
            
            // New identity fields
            sekolah: r[4] ? String(r[4]).trim() : 'SD Negeri 01',
            wilayah: r[5] ? String(r[5]).trim() : 'Wilayah Kerja Margahayu',
            nomorHp: r[6] ? String(r[6]).trim() : '-',
            agama: r[7] ? String(r[7]).trim() : 'Islam',
            suku: r[8] ? String(r[8]).trim() : 'Sunda',
            bangsa: r[9] ? String(r[9]).trim() : 'Indonesia',
            tempatLahir: r[10] ? String(r[10]).trim() : '-',
            tanggalLahir: r[11] ? String(r[11]).trim() : '-',
            alergi: r[12] ? String(r[12]).trim() : 'Tidak Ada',

            // Clinical parameters
            debrisIndex: r[13] !== undefined ? parseFloat(r[13]) : 0,
            calculusIndex: r[14] !== undefined ? parseFloat(r[14]) : 0,
            cpiScore: r[15] !== undefined ? parseInt(r[15]) : 0,
            gingivitis: mapBoolean(r[16]),
            fluorosis: mapBoolean(r[17]),
            maloklusi: mapBoolean(r[18]),
            stomatitis: mapBoolean(r[19]),
            keluhanUtama: r[20] ? String(r[20]).trim() : '-',
            diagnosis: r[21] ? String(r[21]).trim() : '-',
            rencanaPerawatan: r[22] ? String(r[22]).trim() : '-',
            catatanPemeriksaan: r[23] ? String(r[23]).trim() : '-',

            // Gigi sulung
            gigiSulung: {
              sehat: r[24] !== undefined ? parseInt(r[24]) : 20,
              karies: r[25] !== undefined ? parseInt(r[25]) : 0,
              dicabutKaries: r[26] !== undefined ? parseInt(r[26]) : 0,
              tumpatanKaries: 0,
              tumpatanTanpaKaries: r[27] !== undefined ? parseInt(r[27]) : 0,
              dicabutSebabLain: 0,
              fissureSealant: 0,
              protesaCekat: 0,
              tidakTumbuh: 0,
              lainLain: 0
            },

            // Gigi tetap
            gigiTetap: {
              sehat: r[28] !== undefined ? parseInt(r[28]) : 32,
              karies: r[29] !== undefined ? parseInt(r[29]) : 0,
              dicabutKaries: r[30] !== undefined ? parseInt(r[30]) : 0,
              tumpatanKaries: 0,
              tumpatanTanpaKaries: r[31] !== undefined ? parseInt(r[31]) : 0,
              dicabutSebabLain: 0,
              fissureSealant: 0,
              protesaCekat: 0,
              tidakTumbuh: 0,
              lainLain: 0
            },

            mukosa: {
              gusiBerdarah: mapBoolean(r[32]),
              lesiMukosaOral: mapBoolean(r[33])
            },

            tindakLanjut: {
              perluPerawatanSegera: mapBoolean(r[34]),
              perluPerawatanTidakSegera: mapBoolean(r[35]),
              perluDirujuk: mapBoolean(r[36]),
              dirujukKe: dirujukKe
            }
          };

          // Apply calculations
          const calculated = calculateAutomaticFields(rawRespondent);
          validRespondents.push(calculated as RespondentData);
        }

        resolve(validRespondents);
      } catch (err) {
        reject(new Error('Format file Excel salah atau tidak didukung! Harap gunakan template resmi.'));
      }
    };
    reader.readAsArrayBuffer(file);
  });
}

// ==========================================
// 6. EXPORT INDIVIDUAL RESPONDENT REPORT (PDF)
// ==========================================

export function exportIndividualPdf(r: RespondentData) {
  const doc = new jsPDF();
  
  // Custom Color Accents (White, Light Blue / Mint style)
  doc.setFillColor(14, 116, 144); // Cyan-700 header
  doc.rect(0, 0, 210, 35, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('KARTU REKAM MEDIS & HASIL PEMERIKSAAN GIGI', 15, 15);
  doc.setFontSize(9);
  doc.setFont('Helvetica', 'normal');
  doc.text('Aplikasi DentaSync Pro • Portal Analisis Kesehatan Gigi & Mulut', 15, 22);
  doc.text(`Tanggal Pemeriksaan: ${r.tanggalInput}`, 15, 28);
  
  let y = 45;
  
  // Patient Identity Frame
  doc.setFillColor(240, 253, 250); // Light mint
  doc.setDrawColor(204, 251, 241);
  doc.rect(14, y, 182, 48, 'FD');
  
  doc.setTextColor(13, 148, 136); // Teal-600
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('I. IDENTITAS PASIEN / RESPONDEN', 18, y + 6);
  
  doc.setTextColor(30, 41, 59);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  
  const c1 = 20;
  const c2 = 110;
  
  doc.text(`• Nama Pasien: ${r.nama}`, c1, y + 14);
  doc.text(`• Tempat/Tgl Lahir: ${r.tempatLahir || '-'}/${r.tanggalLahir || '-'}`, c1, y + 20);
  doc.text(`• Jenis Kelamin: ${r.jenisKelamin}`, c1, y + 26);
  doc.text(`• Umur: ${r.umur} Tahun (${r.kelompokUmur} th)`, c1, y + 32);
  doc.text(`• No. HP: ${r.nomorHp || '-'}`, c1, y + 38);
  doc.text(`• Alergi: ${r.alergi || 'Tidak Ada'}`, c1, y + 44);

  doc.text(`• Agama: ${r.agama || '-'}`, c2, y + 14);
  doc.text(`• Suku / Bangsa: ${r.suku || '-'}/${r.bangsa || 'Indonesia'}`, c2, y + 20);
  doc.text(`• Sekolah: ${r.sekolah || '-'}`, c2, y + 26);
  doc.text(`• Wilayah Puskesmas: ${r.wilayah || '-'}`, c2, y + 32);
  doc.text(`• Tinggi/Berat Badan: ${r.tinggiBadan ? `${r.tinggiBadan} Cm` : '-'}/${r.beratBadan ? `${r.beratBadan} Kg` : '-'}`, c2, y + 38);
  doc.text(`• Pendidikan: ${r.pendidikan}`, c2, y + 44);

  y += 56;

  // Odontogram / Tooth states summaries
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, y, 182, 35, 'FD');
  
  doc.setTextColor(30, 41, 59);
  doc.setFont('Helvetica', 'bold');
  doc.text('II. ODONTOGRAM & ANALISIS STATUS GIGI', 18, y + 6);
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Kondisi Gigi Geligi:', 20, y + 12);
  doc.text(`- Gigi Sulung (Sehat: ${r.gigiSulung.sehat} | Karies: ${r.gigiSulung.karies} | Cabut Karies: ${r.gigiSulung.dicabutKaries} | Tumpat: ${r.gigiSulung.tumpatanTanpaKaries})`, 22, y + 17);
  doc.text(`- Gigi Tetap (Sehat: ${r.gigiTetap.sehat} | Karies: ${r.gigiTetap.karies} | Cabut Karies: ${r.gigiTetap.dicabutKaries} | Tumpat: ${r.gigiTetap.tumpatanTanpaKaries})`, 22, y + 22);
  
  doc.setFont('Helvetica', 'bold');
  doc.text(`Indeks def-t (Gigi Anak): ${r.deft}`, 20, y + 29);
  doc.text(`Indeks DMF-T (Gigi Dewasa): ${r.dmft}`, 110, y + 29);
  
  y += 42;

  // Clinical checkups
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, y, 182, 45, 'FD');

  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('III. INDEKS KEBERSIHAN & TEMUAN KLINIS', 18, y + 6);

  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`• Debris Index (DI): ${r.debrisIndex ?? '-'}`, c1, y + 14);
  doc.text(`• Calculus Index (CI): ${r.calculusIndex ?? '-'}`, c1, y + 20);
  doc.text(`• OHI-S Score: ${r.ohisScore ?? '-'} (${r.ohisCategory || 'Sedang'})`, c1, y + 26);
  doc.text(`• CPI Score: ${r.cpiScore ?? '-'}`, c1, y + 32);
  doc.text(`• Risiko Karies: ${r.risikoKaries || 'Sedang'}`, c1, y + 38);

  doc.text(`• Gingivitis: ${r.gingivitis ? 'Ya' : 'Tidak'}`, c2, y + 14);
  doc.text(`• Fluorosis Gigi: ${r.fluorosis ? 'Ya' : 'Tidak'}`, c2, y + 20);
  doc.text(`• Maloklusi Gigi: ${r.maloklusi ? 'Ya' : 'Tidak'}`, c2, y + 26);
  doc.text(`• Stomatitis (Sariawan): ${r.stomatitis ? 'Ya' : 'Tidak'}`, c2, y + 32);
  doc.text(`• Gusi Mudah Berdarah (BOP): ${r.mukosa.gusiBerdarah ? 'Ya' : 'Tidak'}`, c2, y + 38);

  y += 52;

  // Diagnosis and Recommendations
  doc.setFillColor(254, 242, 242); // Soft warm pinkish red
  doc.setDrawColor(254, 226, 226);
  doc.rect(14, y, 182, 50, 'FD');

  doc.setTextColor(185, 28, 28);
  doc.setFont('Helvetica', 'bold');
  doc.text('IV. DIAGNOSIS, RENCANA TERAPI & REKOMENDASI', 18, y + 6);

  doc.setTextColor(30, 41, 59);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`• Keluhan Utama: ${r.keluhanUtama || '-'}`, 20, y + 13);
  doc.text(`• Diagnosis Klinis: ${r.diagnosis || '-'}`, 20, y + 18);
  doc.text(`• Rencana Perawatan: ${r.rencanaPerawatan || '-'}`, 20, y + 23);
  doc.text(`• Catatan Tambahan: ${r.catatanPemeriksaan || '-'}`, 20, y + 28);

  doc.setFont('Helvetica', 'bold');
  doc.text('Rekomendasi Tindakan Otomatis:', 20, y + 34);
  doc.setFont('Helvetica', 'normal');
  const recList = r.rekomendasi || ["Menyikat gigi dua kali sehari secara teratur."];
  doc.text(`1. ${recList[0] || '-'}`, 22, y + 39);
  if (recList[1]) doc.text(`2. ${recList[1]}`, 22, y + 43);
  if (recList[2]) doc.text(`3. ${recList[2]}`, 22, y + 47);

  // Add Page 2 (Requirement 2 - PDF export)
  doc.addPage();

  // Banner Page 2
  doc.setFillColor(14, 116, 144); // Cyan-700 header
  doc.rect(0, 0, 210, 25, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('LAPORAN KLINIS JARINGAN LUNAK & ANALISIS EKSTENSIF', 15, 12);
  doc.setFontSize(8);
  doc.setFont('Helvetica', 'normal');
  doc.text(`Nama Pasien: ${r.nama}  |  Tanggal Pemeriksaan: ${r.tanggalInput}`, 15, 18);

  let y2 = 35;

  // V. PEMERIKSAAN JARINGAN LUNAK (SOFT TISSUE EXAMINATION)
  doc.setFillColor(254, 244, 242); // Warm rose tint
  doc.setDrawColor(254, 205, 202);
  doc.rect(14, y2, 182, 85, 'FD');

  doc.setTextColor(190, 24, 74); // Rose-700
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('V. PEMERIKSAAN JARINGAN LUNAK (SOFT TISSUE)', 18, y2 + 6);

  doc.setTextColor(30, 41, 59);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.5);

  const locs = [
    { k: 'mukosaBukalKanan', l: 'Mukosa Bukal Kanan' },
    { k: 'mukosaBukalKiri', l: 'Mukosa Bukal Kiri' },
    { k: 'mukosaLabialAtas', l: 'Mukosa Labial Atas' },
    { k: 'mukosaLabialBawah', l: 'Mukosa Labial Bawah' },
    { k: 'mukosaAlveolar', l: 'Mukosa Alveolar' },
    { k: 'palatumKeras', l: 'Palatum Keras' },
    { k: 'palatumLunak', l: 'Palatum Lunak' },
    { k: 'dasarMulut', l: 'Dasar Mulut' },
    { k: 'lidahDorsum', l: 'Lidah Dorsum' },
    { k: 'lidahVentral', l: 'Lidah Ventral' },
    { k: 'lidahLateralKanan', l: 'Lidah Lateral Kanan' },
    { k: 'lidahLateralKiri', l: 'Lidah Lateral Kiri' },
    { k: 'gingiva', l: 'Gingiva' },
    { k: 'frenulum', l: 'Frenulum' },
    { k: 'orofaring', l: 'Orofaring' },
  ];

  // Draw 3 columns for 15 locations
  let col = 0;
  let row = 0;
  locs.forEach(loc => {
    const item = r.softTissueExam?.[loc.k as keyof SoftTissueExam] || { status: 'Normal' };
    const textX = 18 + col * 60;
    const textY = y2 + 13 + row * 4.5;
    
    if (item.status !== 'Normal') {
      doc.setFont('Helvetica', 'bold');
      doc.setTextColor(225, 29, 72); // Red status
    } else {
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(71, 85, 105);
    }
    doc.text(`${loc.l}: ${item.status}`, textX, textY);
    
    col++;
    if (col > 2) {
      col = 0;
      row++;
    }
  });

  // Check if any "Lesi lainnya" details are present and print them beautifully!
  doc.setFont('Helvetica', 'bold');
  doc.setTextColor(190, 24, 74);
  doc.text('Rincian Lesi Lainnya:', 18, y2 + 42);
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(7);

  let detailY = y2 + 47;
  let detailCount = 0;
  locs.forEach(loc => {
    const item = r.softTissueExam?.[loc.k as keyof SoftTissueExam];
    if (item && item.status === 'Lesi lainnya' && item.detail) {
      if (detailCount < 3) { // limit print details on PDF to avoid overflow
        const det = item.detail;
        doc.setFont('Helvetica', 'bold');
        doc.text(`• ${loc.l}:`, 18, detailY);
        doc.setFont('Helvetica', 'normal');
        
        doc.text(`Lokasi: ${det.lokasiLesi || '-'} | Ukuran: ${det.ukuran || '-'} | Warna: ${det.warna || '-'} | Bentuk: ${det.bentuk || '-'} | Batas: ${det.batasLesi || '-'}`, 38, detailY);
        doc.text(`Permukaan: ${det.permukaan || '-'} | Konsistensi: ${det.konsistensi || '-'} | Nyeri: ${det.nyeri || 'Tidak'} | Lama: ${det.lamaKeluhan || '-'}`, 38, detailY + 3);
        if (det.catatan) {
          doc.text(`Catatan: ${det.catatan}`, 38, detailY + 6);
          detailY += 9;
        } else {
          detailY += 6;
        }
        detailCount++;
      }
    }
  });

  if (detailCount === 0) {
    doc.setTextColor(100, 116, 139);
    doc.text('Tidak ada rincian lesi lainnya (Semua regio terpantau sehat atau lesi standar).', 18, y2 + 47);
  }

  y2 += 88;

  // VI. PEMERIKSAAN KLINIS EKSTENSIF TAMBAHAN
  doc.setFillColor(240, 245, 250); // Soft cyanish blue
  doc.setDrawColor(210, 225, 240);
  doc.rect(14, y2, 182, 52, 'FD');

  doc.setTextColor(29, 78, 216); // Blue-700
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('VI. PEMERIKSAAN KLINIS EKSTENSIF TAMBAHAN', 18, y2 + 6);

  doc.setTextColor(30, 41, 59);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7.5);

  const clinCols = [
    [
      `• Bibir: ${r.bibir || 'Normal'}`,
      `• Kelenjar Saliva: ${r.kelenjarSaliva || 'Normal'}`,
      `• Sendi TMJ: ${r.tmj || 'Normal'}`,
      `• Kelenjar Limfe: ${r.kelenjarLimfe || 'Normal'}`,
      `• Kalkulus (Karang): ${r.kalkulusStatus || 'Normal'}`,
      `• Plak Gigi: ${r.plakStatus || 'Normal'}`,
    ],
    [
      `• Periodontitis: ${r.periodontitisStatus || 'Normal'}`,
      `• Mobilitas Gigi: ${r.mobilitasGigi || 'Normal'}`,
      `• Poket Periodontal: ${r.poketPeriodontal || 'Normal'}`,
      `• Keterlibatan Furkasi: ${r.furkasiStatus || 'Normal'}`,
      `• Abrasi Gigi: ${r.abrasiStatus || 'Normal'}`,
      `• Atrisi Gigi: ${r.atrisiStatus || 'Normal'}`,
    ],
    [
      `• Erosi Gigi: ${r.erosiStatus || 'Normal'}`,
      `• Hipoplasia Email: ${r.hipoplasiaEmail || 'Normal'}`,
      `• Gigi Impaksi: ${r.gigiImpaksi || 'Normal'}`,
      `• Gigi Hilang: ${r.gigiHilang || 'Normal'}`,
      `• Gigi Supernumerary: ${r.gigiSupernumerary || 'Normal'}`,
      `• Kelainan Tumbuh Kembang: ${r.kelainanPerkembanganGigi || 'Normal'}`,
    ]
  ];

  clinCols.forEach((items, cIdx) => {
    items.forEach((itemText, rIdx) => {
      doc.text(itemText, 18 + cIdx * 60, y2 + 13 + rIdx * 5.5);
    });
  });

  y2 += 57;

  // VII. REKOMENDASI RUJUKAN LANJUTAN
  doc.setTextColor(30, 41, 59);
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('VII. REKOMENDASI RUJUKAN LANJUTAN', 14, y2);
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Status Rujukan: ${r.tindakLanjut.perluDirujuk ? `DIRUJUK KE: ${r.tindakLanjut.dirujukKe.toUpperCase().replace('_', ' ')}` : 'TIDAK DIPERLUKAN RUJUKAN'}`, 14, y2 + 5);

  y2 += 16;

  // Signatures on Page 2
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Koordinator / Pemeriksa,', 15, y2);
  doc.text('___________________________', 15, y2 + 15);
  doc.text(`Email: ${r.createdBy || 'DentaSync Examiner'}`, 15, y2 + 20);

  doc.text('Pasien / Wali Responden,', 130, y2);
  doc.text('___________________________', 130, y2 + 15);
  doc.text(`Nama: ${r.nama}`, 130, y2 + 20);

  doc.save(`kartu_periksa_${r.nama.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.pdf`);
  showExportToast('Kartu Periksa PDF Siap', `Kartu rekam medis & hasil pemeriksaan gigi untuk ${r.nama} berhasil diunduh!`);
}

// ==========================================
// 7. PRINT ACTION EMULATOR
// ==========================================

export function triggerPrint() {
  window.print();
}

// ==========================================
// 8. DATA SEEDER (MATCHING 30 OCT 2025 SPREADSHEET)
// ==========================================

export function generateMockRespondents(count: number = 120): RespondentData[] {
  const respondents: RespondentData[] = [];
  
  const fullNames = [
    'Ahmad Fauzi Nurhidayat', 'Siti Aminah Mardiah', 'Budi Santoso Wijaya', 'Dewi Lestari Rahayu', 'Rizky Pratama Putra',
    'Nabila Putri Azzahra', 'Bayu Perkasa Kusuma', 'Anisa Rahma Wati', 'Irfan Kholid Muammar', 'Nurul Hidayah Syafitri',
    'Farhan Hidayatullah', 'Aulia Zahra Maharani', 'Dimas Anggara Setiawan', 'Fitri Handayani Sukma', 'Gita Gutawa Pertiwi',
    'Hafiz Firdaus Robbani', 'Indah Permata Sari', 'Joko Susilo Utomo', 'Kania Dewi Anggraini', 'Lukman Hakim Sujadi',
    'Maya Safitri Kusumawardhani', 'Naufal Abdi Alghifari', 'Olivia Rosita Cahyani', 'Putra Utama Subagja', 'Qori Sandioriva',
    'Raden Mas Said', 'Salsabila Aulia Rahmani', 'Taufik Hidayat Maulana', 'Utami Suci Rahmawati', 'Vina Panduwinata',
    'Wahyu Hidayat Saputra', 'Xena Aprilia Putri', 'Yusuf Mansur Alfarisi', 'Zahra Amalia Insani', 'Andi Hermawan Setiadi',
    'Bunga Citra Lestari', 'Cakra Khan Prabowo', 'Dini Aminarti Suci', 'Endah Larasati Pertiwi', 'Fajar Sadboy Pratama',
    'Galih Ginanjar Nugraha', 'Hanifah Nuraini', 'Indira Kalistha Maharani', 'Jamaluddin Syah', 'Kirana Larasati',
    'Lesti Kejora Andryani', 'Muhammad Rizky Billar', 'Nia Ramadhani Bakrie', 'Olla Ramlan Suherman', 'Prilly Latuconsina',
    'Raffi Ahmad Farid', 'Nagita Slavina Mariana', 'Sule Sutisna', 'Titi Kamal Sugiono', 'Ussy Sulistiawaty',
    'Verrell Bramasta', 'Wika Salim Septiana', 'Yuni Shara Wahyuningrum', 'Zaskia Adya Mecca', 'Arsy Hermansyah',
    'Bilqis Khumairah Razak', 'Cinta Laura Kiehl', 'Desta Mahendra', 'Enzy Storia Leovarisa', 'Gading Marten',
    'Hito Caesar Pangalila', 'Isyana Sarasvati', 'Jefri Nichol', 'Keanu Angelo', 'Laura Basuki',
    'Mikha Tambayong', 'Nicholas Saputra', 'Pevita Pearce', 'Raisa Andriana', 'Sherina Munaf',
    'Tulus Tulusan', 'Vincent Rompies', 'Yuki Kato', 'Ziva Magnolya', 'Afgan Syahreza',
    'Adipati Dolken Pratama', 'Anya Geraldine Putri', 'Baim Wong Subagja', 'Chelsea Islan Wijaya', 'Dian Sastrowardoyo',
    'Eva Celia Lesmana', 'Fedi Nuril Hidayat', 'Githa Nafeeza Rahma', 'Hamish Daud Wyllie', 'Iqbaal Ramadhan Putra',
    'Joe Taslim Wibowo', 'Kevin Julio Chandra', 'Luna Maya Sugeng', 'Maudy Ayunda Faza', 'Najwa Shihab Assegaf',
    'Oka Antara Prasetya', 'Poppy Sovia Agustina', 'Raline Shah Fitri', 'Reza Rahadian Matulessy', 'Sitha Marino Putri',
    'Tora Sudiro Kusumah', 'Unique Priscilla Maurella', 'Vino G Bastian', 'Wulan Guritno Lorraine', 'Yayan Ruhian Perkasa',
    'Zara Adhisty Sundari', 'Abimana Aryasatya', 'Bunga Zainal Anggraini', 'Chicco Jerikho Jarumillind', 'Donny Damara Prasetya',
    'Ernest Prakasa Wijaya', 'Febby Rastanty Suci', 'Ge Pamungkas Putra', 'Herjunot Ali Syafiq', 'Indah Indriana Sari',
    'Jihane Almira Chedid', 'Kimberly Rider Smith', 'Lukman Sardi Wibowo', 'Marsha Timothy Susilo', 'Nadya Arina Pramudita'
  ];

  const sdSchools = ['SD Negeri Margahayu 1', 'SD Negeri Margahayu 2', 'SDN Cibeunying 1', 'SDIT Al-Azhar'];
  const smpSchools = ['SMP Negeri 1 Bandung', 'SMP Negeri 3 Bandung', 'MTsN 1 Bandung'];
  const smaSchools = ['SMA Negeri 2 Bandung', 'SMA Negeri 3 Bandung', 'SMKN 1 Bandung'];
  const ptSchools = ['Poltekkes Kemenkes Bandung', 'Universitas Padjadjaran', 'Institut Teknologi Bandung'];

  const adultJobs: Array<'ASN/PNS/PPPK'|'PEGAWAI SWASTA'|'WIRASWASTA/WIRAUSAHA'|'PENGURUS/IBU RUMAH TANGGA'> = [
    'ASN/PNS/PPPK', 'PEGAWAI SWASTA', 'WIRASWASTA/WIRAUSAHA', 'PENGURUS/IBU RUMAH TANGGA'
  ];

  const regions = [
    'Wilayah Puskesmas Margahayu', 'Wilayah Puskesmas Cibeureum', 'Wilayah Puskesmas Soreang', 'Wilayah Puskesmas Coblong'
  ];

  const religions = ['Islam', 'Kristen Protestan', 'Katolik', 'Hindu', 'Buddha', 'Khonghucu'];
  const tribes = ['Sunda', 'Jawa', 'Betawi', 'Batak', 'Minangkabau'];

  for (let i = 0; i < count; i++) {
    const name = fullNames[i % fullNames.length] + (i >= fullNames.length ? ` (${i + 1})` : '');
    const gender: 'Laki-laki' | 'Perempuan' = i % 2 === 0 ? 'Laki-laki' : 'Perempuan';
    
    // Vary age across realistic age groups
    let age = 8;
    let ageGroup: '5-10' | '10-18' | '18-60' | '60+' = '5-10';
    let ed: 'SD' | 'SMP' | 'SMA' | 'S1/D4' | 'S2' | 'Tidak Sekolah' = 'SD';
    let jb: 'ASN/PNS/PPPK' | 'PEGAWAI SWASTA' | 'WIRASWASTA/WIRAUSAHA' | 'PELAJAR/MAHASISWA' | 'PENGURUS/IBU RUMAH TANGGA' | 'TIDAK BEKERJA' = 'PELAJAR/MAHASISWA';
    let schoolName = '';
    let weight = 20;
    let height = 120;

    if (i % 4 === 0) {
      // Usia Anak SD (5-10 tahun)
      age = 6 + (i % 5); // 6, 7, 8, 9, 10
      ageGroup = '5-10';
      ed = 'SD';
      jb = 'PELAJAR/MAHASISWA';
      schoolName = sdSchools[i % sdSchools.length];
      weight = 18 + (i % 12); // 18 - 30 kg
      height = 110 + (i % 25); // 110 - 135 cm
    } else if (i % 4 === 1) {
      // Usia Remaja (11-17 tahun)
      age = 11 + (i % 7); // 11 to 17
      ageGroup = '10-18';
      if (age <= 12) {
        ed = 'SD';
        schoolName = sdSchools[i % sdSchools.length];
      } else if (age <= 15) {
        ed = 'SMP';
        schoolName = smpSchools[i % smpSchools.length];
      } else {
        ed = 'SMA';
        schoolName = smaSchools[i % smaSchools.length];
      }
      jb = 'PELAJAR/MAHASISWA';
      weight = 35 + (i % 25); // 35 - 60 kg
      height = 140 + (i % 30); // 140 - 170 cm
    } else if (i % 4 === 2) {
      // Usia Dewasa (18-59 tahun)
      age = 18 + ((i * 3) % 40); // 18 to 58
      ageGroup = '18-60';
      if (age <= 22) {
        ed = 'S1/D4';
        jb = 'PELAJAR/MAHASISWA';
        schoolName = ptSchools[i % ptSchools.length];
      } else {
        ed = i % 3 === 0 ? 'S2' : i % 2 === 0 ? 'S1/D4' : 'SMA';
        jb = adultJobs[i % adultJobs.length];
        schoolName = '- (Masyarakat Umum / Bekerja)';
      }
      weight = 52 + (i % 28); // 52 - 80 kg
      height = 155 + (i % 23); // 155 - 178 cm
    } else {
      // Usia Lansia (60+ tahun)
      age = 60 + (i % 16); // 60 to 75
      ageGroup = '60+';
      ed = i % 5 === 0 ? 'Tidak Sekolah' : i % 4 === 0 ? 'SD' : i % 3 === 0 ? 'SMP' : 'SMA';
      jb = gender === 'Perempuan' ? 'PENGURUS/IBU RUMAH TANGGA' : (i % 2 === 0 ? 'WIRASWASTA/WIRAUSAHA' : 'TIDAK BEKERJA');
      schoolName = '- (Posyandu Lansia / Umum)';
      weight = 48 + (i % 22); // 48 - 70 kg
      height = 150 + (i % 18); // 150 - 168 cm
    }

    // Gigi & Karies berdasarkan Usia (Medical Logic)
    let gsSehat = 0, gsKaries = 0, gsDicabut = 0, gsTumpat = 0;
    let gtSehat = 0, gtKaries = 0, gtDicabut = 0, gtTumpat = 0, gtLainLain = 0;

    if (ageGroup === '5-10') {
      // Gigi Sulung dominan
      gsSehat = Math.max(0, 12 - (i % 6));
      gsKaries = (i % 3 === 0) ? 3 : (i % 2 === 0) ? 2 : 1;
      gsDicabut = (i % 5 === 0) ? 1 : 0;
      gsTumpat = (i % 4 === 0) ? 1 : 0;
      // Gigi Tetap tumbuh sebagian
      gtSehat = 2 + (i % 8);
      gtKaries = 0;
      gtDicabut = 0;
      gtTumpat = 0;
    } else if (ageGroup === '10-18') {
      // Gigi Sulung tinggal sedikit atau habis
      gsSehat = age <= 12 ? Math.max(0, 4 - (i % 3)) : 0;
      gsKaries = age <= 12 && (i % 4 === 0) ? 1 : 0;
      gsDicabut = 0;
      gsTumpat = 0;
      // Gigi Tetap
      gtSehat = 24 + (i % 4);
      gtKaries = (i % 3 === 0) ? 2 : (i % 2 === 0) ? 1 : 0;
      gtDicabut = (i % 6 === 0) ? 1 : 0;
      gtTumpat = (i % 5 === 0) ? 1 : 0;
    } else if (ageGroup === '18-60') {
      // Hanya Gigi Tetap
      gsSehat = 0; gsKaries = 0; gsDicabut = 0; gsTumpat = 0;
      gtSehat = 26 + (i % 5);
      gtKaries = (i % 3 === 0) ? 2 : (i % 2 === 0) ? 1 : 0;
      gtDicabut = (i % 5 === 0) ? 1 : 0;
      gtTumpat = (i % 4 === 0) ? 1 : 0;
    } else {
      // Lansia
      gsSehat = 0; gsKaries = 0; gsDicabut = 0; gsTumpat = 0;
      gtSehat = 18 + (i % 8);
      gtKaries = (i % 2 === 0) ? 2 : 1;
      gtDicabut = 2 + (i % 6);
      gtTumpat = (i % 3 === 0) ? 1 : 0;
    }

    const deft = gsKaries + gsDicabut + gsTumpat;
    const dmft = gtKaries + gtDicabut + gtTumpat;

    const gusiBerdarah = i % 5 === 0;
    const lesiMukosa = i % 11 === 0;

    const perluPerawatanSegera = i % 8 === 0;
    const perluPerawatanTidakSegera = i % 4 === 0;
    const perluDirujuk = i % 7 === 0;
    const dirujukKe = perluDirujuk ? (i % 2 === 0 ? 'puskesmas' : 'rs_umum') : 'tidak_dirujuk';

    const debrisIndex = parseFloat((0.4 + (i % 15) * 0.1).toFixed(1));
    const calculusIndex = parseFloat((0.2 + (i % 12) * 0.1).toFixed(1));
    const ohisScore = parseFloat((debrisIndex + calculusIndex).toFixed(1));

    let ohisCategory: 'Baik' | 'Sedang' | 'Buruk' = 'Baik';
    if (ohisScore > 1.2 && ohisScore <= 3.0) ohisCategory = 'Sedang';
    else if (ohisScore > 3.0) ohisCategory = 'Buruk';

    const dBase = Math.min(3, Math.floor(debrisIndex));
    const cBase = Math.min(3, Math.floor(calculusIndex));

    const ohisSextants: OhisSextants = {
      s1: { toothCode: ageGroup === '5-10' ? '55' : '16', sextantName: 'Sextan 1 (Kanan Atas)', surface: 'Bukal', debrisScore: Math.min(3, dBase + (i % 2)), calculusScore: Math.min(3, cBase) },
      s2: { toothCode: ageGroup === '5-10' ? '51' : '11', sextantName: 'Sextan 2 (Depan Atas)', surface: 'Labial', debrisScore: dBase, calculusScore: Math.min(3, cBase) },
      s3: { toothCode: ageGroup === '5-10' ? '65' : '26', sextantName: 'Sextan 3 (Kiri Atas)', surface: 'Bukal', debrisScore: dBase, calculusScore: Math.min(3, cBase + ((i + 1) % 2)) },
      s4: { toothCode: ageGroup === '5-10' ? '75' : '36', sextantName: 'Sextan 4 (Kiri Bawah)', surface: 'Lingual', debrisScore: Math.min(3, dBase + ((i + 2) % 2)), calculusScore: Math.min(3, cBase) },
      s5: { toothCode: ageGroup === '5-10' ? '71' : '31', sextantName: 'Sextan 5 (Depan Bawah)', surface: 'Labial', debrisScore: dBase, calculusScore: Math.min(3, cBase + (i % 2)) },
      s6: { toothCode: ageGroup === '5-10' ? '85' : '46', sextantName: 'Sextan 6 (Kanan Bawah)', surface: 'Lingual', debrisScore: dBase, calculusScore: Math.min(3, cBase) },
    };

    const diagnosis = gtKaries > 0 ? 'Karies superfisialis gigi tetap' : gsKaries > 0 ? 'Karies aktif gigi sulung' : 'Kondisi gigi dan mulut sehat';
    const rencanaPerawatan = gtKaries > 0 ? 'Tumpatan resin komposit' : gsKaries > 0 ? 'Restorasi glass ionomer cement' : 'Edukasi & kontrol rutin berkala';

    respondents.push({
      nama: name,
      tanggalInput: '2026-07-' + String((i % 28) + 1).padStart(2, '0'),
      jenisKelamin: gender,
      umur: age,
      kelompokUmur: ageGroup,
      pendidikan: ed,
      pekerjaan: jb,
      
      // Identity & Body measurements
      beratBadan: weight,
      tinggiBadan: height,
      nomorHp: '0812' + Math.floor(10000000 + (i * 234567) % 89999999),
      agama: religions[i % religions.length],
      suku: tribes[i % tribes.length],
      bangsa: 'Indonesia',
      tempatLahir: 'Bandung',
      tanggalLahir: `${2026 - age}-0${(i % 9) + 1}-15`,
      alergi: i % 9 === 0 ? 'Alergi Obat Penisilin' : 'Tidak Ada',
      sekolah: schoolName,
      wilayah: regions[i % regions.length],

      debrisIndex,
      calculusIndex,
      ohisScore,
      ohisCategory,
      ohisSextants,
      cpiScore: i % 6 === 0 ? 1 : 0,
      gingivitis: i % 5 === 0,
      fluorosis: false,
      maloklusi: i % 8 === 0,
      stomatitis: i % 12 === 0,
      statusKaries: (deft > 0 || dmft > 0) ? 'Ada Karies' : 'Bebas Karies',
      keluhanUtama: i % 3 === 0 ? 'Linu pada gigi geraham saat minum es' : 'Tidak ada keluhan utama',
      diagnosis,
      rencanaPerawatan,
      catatanPemeriksaan: 'Pemeriksaan berkala DentaSync Pro',
      risikoKaries: ohisScore > 3.0 || dmft > 4 ? 'Tinggi' : ohisScore > 1.2 || dmft > 2 ? 'Sedang' : 'Rendah',
      rekomendasi: [
        'Sikat gigi 2 kali sehari (pagi setelah sarapan & malam sebelum tidur).',
        gtKaries > 0 || gsKaries > 0 ? 'Lakukan penambalan (restorasi) pada gigi berlubang.' : 'Pertahankan kebersihan rongga mulut.'
      ],

      gigiSulung: {
        sehat: gsSehat,
        karies: gsKaries,
        dicabutKaries: gsDicabut,
        tumpatanKaries: 0,
        tumpatanTanpaKaries: gsTumpat,
        dicabutSebabLain: 0,
        fissureSealant: 0,
        protesaCekat: 0,
        tidakTumbuh: 0,
        lainLain: 0
      },
      gigiTetap: {
        sehat: gtSehat || 28,
        karies: gtKaries,
        dicabutKaries: gtDicabut,
        tumpatanKaries: 0,
        tumpatanTanpaKaries: gtTumpat,
        dicabutSebabLain: 0,
        fissureSealant: 0,
        protesaCekat: 0,
        tidakTumbuh: 0,
        lainLain: gtLainLain
      },
      deft,
      dmft,
      mukosa: {
        gusiBerdarah,
        lesiMukosaOral: lesiMukosa
      },
      tindakLanjut: {
        perluPerawatanSegera,
        perluPerawatanTidakSegera,
        perluDirujuk,
        dirujukKe: dirujukKe as any
      },
      createdBy: '8093161020231006@student.poltekkesbandung.ac.id',
      createdAt: new Date().toISOString()
    });
  }

  return respondents;
}

// Full PDF export of the complete rekap & monthly report with all 40 respondents listed
export function exportToPdf(respondents: RespondentData[], sessionName: string) {
  const stats = calculateSurveyStats(respondents);
  const doc = new jsPDF();
  
  doc.setFont('Helvetica', 'normal');
  
  // Header Block
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, 210, 42, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('Helvetica', 'bold');
  doc.text('LAPORAN BULANAN & REKAPITULASI ANALISIS SURVEI GIGI', 15, 15);
  
  doc.setFontSize(9);
  doc.setFont('Helvetica', 'normal');
  doc.text(`Sesi Pengumpulan: ${sessionName}`, 15, 23);
  doc.text(`Dicetak Pada: ${new Date().toLocaleDateString('id-ID')} | Total Responden Tercatat: ${stats.totalRespondents} Orang`, 15, 29);
  doc.text('Dokumen Resmi DentaSync Pro • Terdaftar Pada Laporan Bulanan & Rekapitulasi Clinical Database', 15, 35);
  
  let y = 52;

  const sectionHeader = (title: string) => {
    doc.setFillColor(241, 245, 249);
    doc.rect(14, y - 5, 182, 8, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title, 17, y);
    y += 10;
  };

  // Section 1: Karakteristik Responden
  sectionHeader('I. DEMOGRAFI & SOSIAL EKONOMI RESPONDEN LAPORAN BULANAN');
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  
  const col1 = 15;
  const col2 = 80;
  const col3 = 140;

  doc.setFont('Helvetica', 'bold');
  doc.text('Distribusi Jenis Kelamin:', col1, y);
  doc.setFont('Helvetica', 'normal');
  doc.text(`- Laki-laki: ${stats.maleCount} org (${((stats.maleCount/stats.totalRespondents)*100).toFixed(1)}%)`, col1, y + 5);
  doc.text(`- Perempuan: ${stats.femaleCount} org (${((stats.femaleCount/stats.totalRespondents)*100).toFixed(1)}%)`, col1, y + 10);

  doc.setFont('Helvetica', 'bold');
  doc.text('Kelompok Usia:', col2, y);
  doc.setFont('Helvetica', 'normal');
  doc.text(`- Anak (5-10 th): ${stats.ageGroupBreakdown['5-10']} org`, col2, y + 5);
  doc.text(`- Remaja (10-18 th): ${stats.ageGroupBreakdown['10-18']} org`, col2, y + 10);
  doc.text(`- Produktif (18-60 th): ${stats.ageGroupBreakdown['18-60']} org`, col2, y + 15);

  doc.setFont('Helvetica', 'bold');
  doc.text('Statistik Usia Pasien:', col3, y);
  doc.setFont('Helvetica', 'normal');
  doc.text(`- Rata-rata: ${stats.usiaStats.mean.toFixed(1)} Tahun`, col3, y + 5);
  doc.text(`- Median: ${stats.usiaStats.median} Tahun`, col3, y + 10);
  doc.text(`- Standar Deviasi: ${stats.usiaStats.stdDev.toFixed(1)}`, col3, y + 15);

  y += 28;

  // Section 2: Dental indices
  sectionHeader('II. ANALISIS INDEKS KESEHATAN GIGI UTAMA (REKAP HASIL ANALISIS)');

  // Table header
  doc.setFillColor(30, 41, 59);
  doc.rect(14, y - 4, 182, 6, 'F');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('Variabel Indeks Gigi', 17, y);
  doc.text('Mean (Rata-rata)', 95, y);
  doc.text('Median', 125, y);
  doc.text('Modus', 150, y);
  doc.text('Std. Deviasi (SD)', 172, y);
  
  y += 6;
  doc.setTextColor(51, 65, 85);
  doc.setFont('Helvetica', 'normal');

  const idxRows = [
    { label: 'OHI-S (Kebersihan Mulut)', ...stats.ohisStats },
    { label: 'DMF-T (Karies Gigi Tetap)', ...stats.dmftStats },
    { label: 'def-t (Karies Gigi Sulung)', ...stats.deftStats }
  ];

  idxRows.forEach((row, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y - 4, 182, 5.5, 'F');
    }
    doc.text(row.label, 17, y);
    doc.text(row.mean.toFixed(2), 100, y);
    doc.text(row.median.toString(), 130, y);
    doc.text(row.modus.toString(), 155, y);
    doc.text(row.stdDev.toFixed(2), 175, y);
    y += 6;
  });

  y += 8;

  // Section 3: Diagnostic categories
  sectionHeader('III. DISTRIBUSI KATEGORI STATUS KESEHATAN GIGI (WHO)');
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);

  doc.setFont('Helvetica', 'bold');
  doc.text('Kategori OHI-S:', col1, y);
  doc.setFont('Helvetica', 'normal');
  doc.text(`- Baik (0-1.2): ${stats.ohisBreakdown.Baik} org (${((stats.ohisBreakdown.Baik/stats.totalRespondents)*100).toFixed(1)}%)`, col1, y + 5);
  doc.text(`- Sedang (1.3-3.0): ${stats.ohisBreakdown.Sedang} org (${((stats.ohisBreakdown.Sedang/stats.totalRespondents)*100).toFixed(1)}%)`, col1, y + 10);
  doc.text(`- Buruk (> 3.0): ${stats.ohisBreakdown.Buruk} org (${((stats.ohisBreakdown.Buruk/stats.totalRespondents)*100).toFixed(1)}%)`, col1, y + 15);

  doc.setFont('Helvetica', 'bold');
  doc.text('Kategori Karies DMF-T:', col2, y);
  doc.setFont('Helvetica', 'normal');
  doc.text(`- Bebas Karies: ${stats.dmftBreakdown['Bebas Karies']} org`, col2, y + 5);
  doc.text(`- Sangat Rendah: ${stats.dmftBreakdown['Sangat Rendah']} org`, col2, y + 10);
  doc.text(`- Rendah/Sedang: ${stats.dmftBreakdown.Rendah + stats.dmftBreakdown.Sedang} org`, col2, y + 15);
  doc.text(`- Tinggi/Sangat Tinggi: ${stats.dmftBreakdown.Tinggi + stats.dmftBreakdown['Sangat Tinggi']} org`, col2, y + 20);

  doc.setFont('Helvetica', 'bold');
  doc.text('Risiko Karies Global:', col3, y);
  doc.setFont('Helvetica', 'normal');
  doc.text(`- Risiko Rendah: ${stats.risikoBreakdown.Rendah} org`, col3, y + 5);
  doc.text(`- Risiko Sedang: ${stats.risikoBreakdown.Sedang} org`, col3, y + 10);
  doc.text(`- Risiko Tinggi: ${stats.risikoBreakdown.Tinggi} org`, col3, y + 15);

  y += 32;

  // Page 2: Pathology Analysis
  doc.addPage();
  y = 20;

  sectionHeader('IV. TEMUAN PATOLOGI KLINIS JARINGAN LUNAK & PERIODONTAL');
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  
  const patRows = [
    { name: 'Gingivitis (Radang Gusi)', pct: stats.gingivitisPct },
    { name: 'Fluorosis Gigi (Kelebihan Fluor)', pct: stats.fluorosisPct },
    { name: 'Maloklusi (Gigi Berjejal / Gingsul)', pct: stats.maloklusiPct },
    { name: 'Stomatitis (Sariawan / Luka Mukosa)', pct: stats.stomatitisPct },
    { name: 'Bleeding on Probing (Gusi Mudah Berdarah)', pct: stats.gusiBerdarahPct },
    { name: 'Lesi Mukosa Oral Lainnya', pct: stats.lesiMukosaPct }
  ];

  patRows.forEach((pat) => {
    doc.text(`• ${pat.name}`, col1, y);
    doc.setFillColor(224, 242, 254);
    doc.rect(100, y - 3, 50, 4.5, 'F');
    doc.setFillColor(14, 116, 144);
    doc.rect(100, y - 3, Math.max(1, pat.pct * 50), 4.5, 'F');
    
    doc.setFont('Helvetica', 'bold');
    doc.text(`${(pat.pct * 100).toFixed(1)}%`, 160, y);
    doc.setFont('Helvetica', 'normal');
    
    y += 8;
  });

  y += 12;

  // Section V: TABEL DAFTAR ALL RESPONDENTS (40 Orang)
  doc.addPage();
  y = 20;
  sectionHeader(`V. DAFTAR RESPONDEN LAPORAN BULANAN (TOTAL ${respondents.length} RESPONDEN TERCATAT)`);

  const printTableHeader = () => {
    doc.setFillColor(15, 23, 42);
    doc.rect(14, y - 4, 182, 6, 'F');
    doc.setFont('Helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text('No', 16, y);
    doc.text('Nama Responden', 24, y);
    doc.text('Umur/JK', 75, y);
    doc.text('Sekolah / Instansi', 98, y);
    doc.text('OHIS', 140, y);
    doc.text('def-t', 152, y);
    doc.text('DMFT', 162, y);
    doc.text('Status Karies', 172, y);
    y += 6;
  };

  printTableHeader();
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(30, 41, 59);

  respondents.forEach((resp, index) => {
    if (y > 270) {
      doc.addPage();
      y = 20;
      printTableHeader();
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(7);
      doc.setTextColor(30, 41, 59);
    }

    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y - 3.5, 182, 5, 'F');
    }

    doc.text(`${index + 1}`, 16, y);
    doc.text(resp.nama.slice(0, 24), 24, y);
    doc.text(`${resp.umur}th / ${resp.jenisKelamin === 'Laki-laki' ? 'L' : 'P'}`, 75, y);
    doc.text((resp.sekolah || '-').slice(0, 20), 98, y);
    doc.text(`${resp.ohisScore ?? '-'}`, 140, y);
    doc.text(`${resp.deft}`, 152, y);
    doc.text(`${resp.dmft}`, 162, y);
    doc.text((resp.statusKaries || 'Bebas Karies').slice(0, 12), 172, y);

    y += 5;
  });

  y += 12;
  if (y > 240) {
    doc.addPage();
    y = 20;
  }

  // Section VI: Pengesahan Dokumen Laporan Bulanan
  sectionHeader('VI. PENGESAHAN LAPORAN BULANAN & REKAP ANALISIS');
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Seluruh ${respondents.length} data responden di atas secara sah telah terverifikasi dan tercatat dalam Laporan Bulanan Survei Kesehatan Gigi DentaSync.`, col1, y);
  
  y += 22;
  doc.text('Mengetahui,', col1, y);
  doc.text('Kepala Pemeriksa DentaSync', col1, y + 5);
  doc.text('___________________________', col1, y + 20);
  doc.text('8093161020231006@student.poltekkesbandung.ac.id', col1, y + 25);
  
  doc.text('Disahkan Oleh,', col3, y);
  doc.text('Petugas Administrasi / Dinas Kesehatan', col3, y + 5);
  doc.text('___________________________', col3, y + 20);
  doc.text('NIP / ID Official: POLTEKKES-DS-2026', col3, y + 25);

  const cleanName = sessionName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  doc.save(`dentasync_laporan_bulanan_rekap_${cleanName}.pdf`);
  showExportToast('Laporan PDF Siap', `Laporan bulanan & rekapitulasi ${respondents.length} responden berhasil diunduh!`);
}
