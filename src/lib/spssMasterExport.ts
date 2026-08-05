import { RespondentData } from '../types';
import * as XLSX from 'xlsx';

// ============================================================================
// SPSS MASTER DATA DEFINITIONS & METADATA
// ============================================================================

export interface SpssVariableMeta {
  name: string;
  label: string;
  type: 'Numeric' | 'String';
  width: number;
  decimals: number;
  values: string; // e.g. "1 = Laki-laki, 2 = Perempuan"
  missing: string;
  columns: number;
  align: 'Left' | 'Right' | 'Center';
  measure: 'Scale' | 'Nominal' | 'Ordinal';
  role: 'Input' | 'Target' | 'Both' | 'None';
  categoryGroup: 'Demografi' | 'OHI-S' | 'DMF-T' | 'def-t' | 'Jaringan Lunak' | 'Antropometri' | 'Pemeriksaan';
}

export const SPSS_VARIABLE_METADATA: SpssVariableMeta[] = [
  {
    name: 'NO_RESPONDEN',
    label: 'Nomor Urut Responden',
    type: 'Numeric',
    width: 8,
    decimals: 0,
    values: 'None',
    missing: 'None',
    columns: 10,
    align: 'Right',
    measure: 'Nominal',
    role: 'None',
    categoryGroup: 'Demografi'
  },
  {
    name: 'ID_PASIEN',
    label: 'ID / NIK Pasien',
    type: 'String',
    width: 25,
    decimals: 0,
    values: 'None',
    missing: 'None',
    columns: 18,
    align: 'Left',
    measure: 'Nominal',
    role: 'None',
    categoryGroup: 'Demografi'
  },
  {
    name: 'NAMA_SUBJEK',
    label: 'Nama Lengkap Responden/Pasien',
    type: 'String',
    width: 40,
    decimals: 0,
    values: 'None',
    missing: 'None',
    columns: 25,
    align: 'Left',
    measure: 'Nominal',
    role: 'None',
    categoryGroup: 'Demografi'
  },
  {
    name: 'USIA',
    label: 'Usia Responden (Tahun)',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '999',
    columns: 8,
    align: 'Right',
    measure: 'Scale',
    role: 'Input',
    categoryGroup: 'Demografi'
  },
  {
    name: 'KELOMPOK_USIA',
    label: 'Kelompok Usia Responden',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '1 = 5-10 Tahun, 2 = 10-18 Tahun, 3 = 18-60 Tahun, 4 = >60 Tahun',
    missing: '99',
    columns: 12,
    align: 'Right',
    measure: 'Ordinal',
    role: 'Input',
    categoryGroup: 'Demografi'
  },
  {
    name: 'JK_KODE',
    label: 'Jenis Kelamin (Kode Numerik SPSS)',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '1 = Laki-laki, 2 = Perempuan',
    missing: '9',
    columns: 10,
    align: 'Right',
    measure: 'Nominal',
    role: 'Input',
    categoryGroup: 'Demografi'
  },
  {
    name: 'PENDIDIKAN_KODE',
    label: 'Tingkat Pendidikan Terakhir',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Tidak Sekolah, 1 = SD, 2 = SMP, 3 = SMA, 4 = Diploma, 5 = S1/D4, 6 = S2/S3',
    missing: '99',
    columns: 14,
    align: 'Right',
    measure: 'Ordinal',
    role: 'Input',
    categoryGroup: 'Demografi'
  },
  {
    name: 'PEKERJAAN_KODE',
    label: 'Status Pekerjaan / Profesi',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '1 = ASN/PNS/TNI/POLRI, 2 = Pegawai BUMN/Swasta, 3 = Wiraswasta/Usaha, 4 = Pelajar/Mhs, 5 = Ibu Rumah Tangga, 6 = Lainnya / Tidak Bekerja',
    missing: '99',
    columns: 14,
    align: 'Right',
    measure: 'Nominal',
    role: 'Input',
    categoryGroup: 'Demografi'
  },
  {
    name: 'WILAYAH_KERJA',
    label: 'Wilayah / Lokasi Puskesmas',
    type: 'String',
    width: 30,
    decimals: 0,
    values: 'None',
    missing: 'None',
    columns: 18,
    align: 'Left',
    measure: 'Nominal',
    role: 'Input',
    categoryGroup: 'Demografi'
  },
  {
    name: 'SEKOLAH_INSTANSI',
    label: 'Nama Sekolah / Instansi',
    type: 'String',
    width: 30,
    decimals: 0,
    values: 'None',
    missing: 'None',
    columns: 18,
    align: 'Left',
    measure: 'Nominal',
    role: 'Input',
    categoryGroup: 'Demografi'
  },
  {
    name: 'DI_S',
    label: 'Debris Index Simplified (DI-S)',
    type: 'Numeric',
    width: 6,
    decimals: 2,
    values: 'None',
    missing: '999',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'OHI-S'
  },
  {
    name: 'CI_S',
    label: 'Calculus Index Simplified (CI-S)',
    type: 'Numeric',
    width: 6,
    decimals: 2,
    values: 'None',
    missing: '999',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'OHI-S'
  },
  {
    name: 'OHIS_SCORE',
    label: 'Oral Hygiene Index Simplified (OHI-S Total)',
    type: 'Numeric',
    width: 6,
    decimals: 2,
    values: 'None',
    missing: '999',
    columns: 12,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'OHI-S'
  },
  {
    name: 'OHIS_KODE',
    label: 'Kategori Kebersihan Mulut OHI-S (Kode)',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '1 = Baik (0.0 - 1.2), 2 = Sedang (1.3 - 3.0), 3 = Buruk (3.1 - 6.0)',
    missing: '9',
    columns: 12,
    align: 'Right',
    measure: 'Ordinal',
    role: 'Target',
    categoryGroup: 'OHI-S'
  },
  {
    name: 'CPI_SCORE',
    label: 'Community Periodontal Index (CPI Score)',
    type: 'Numeric',
    width: 5,
    decimals: 1,
    values: '0 = Sehat, 1 = Perdarahan, 2 = Kalkulus, 3 = Poket Dangkal (4-5mm), 4 = Poket Dalam (6mm+)',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Ordinal',
    role: 'Target',
    categoryGroup: 'OHI-S'
  },
  {
    name: 'DMFT_TOTAL',
    label: 'Indeks DMF-T Gigi Tetap Total (D+M+F)',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'DMF-T'
  },
  {
    name: 'D_KARIES',
    label: 'Decay (D) - Gigi Tetap Berlubang',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'DMF-T'
  },
  {
    name: 'M_CABUT',
    label: 'Missing (M) - Gigi Tetap Dicabut Karies',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'DMF-T'
  },
  {
    name: 'F_TUMPAT',
    label: 'Filled (F) - Gigi Tetap Ditumpat Baik',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'DMF-T'
  },
  {
    name: 'GIGI_TETAP_SEHAT',
    label: 'Jumlah Gigi Tetap Sehat (Sound)',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'DMF-T'
  },
  {
    name: 'DMFT_WHO_KODE',
    label: 'Kategori Keparahan Karies WHO DMF-T',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Bebas Karies (0), 1 = Sangat Rendah (0.1-1.1), 2 = Rendah (1.2-2.6), 3 = Sedang (2.7-4.4), 4 = Tinggi (4.5-6.5), 5 = Sangat Tinggi (>6.5)',
    missing: '9',
    columns: 14,
    align: 'Right',
    measure: 'Ordinal',
    role: 'Target',
    categoryGroup: 'DMF-T'
  },
  {
    name: 'DEFT_TOTAL',
    label: 'Indeks def-t Gigi Sulung Total (d+e+f)',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'def-t'
  },
  {
    name: 'd_KARIES',
    label: 'decay (d) - Gigi Sulung Berlubang',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'def-t'
  },
  {
    name: 'e_CABUT',
    label: 'extracted (e) - Gigi Sulung Dicabut Karies',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'def-t'
  },
  {
    name: 'f_TUMPAT',
    label: 'filled (f) - Gigi Sulung Ditumpat Baik',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'def-t'
  },
  {
    name: 'GIGI_SULUNG_SEHAT',
    label: 'Jumlah Gigi Sulung Sehat',
    type: 'Numeric',
    width: 5,
    decimals: 0,
    values: 'None',
    missing: '99',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Target',
    categoryGroup: 'def-t'
  },
  {
    name: 'STATUS_BEBAS_KARIES',
    label: 'Status Karies Responden (Bebas vs Ada Karies)',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Bebas Karies (Caries Free), 1 = Ada Karies Aktif',
    missing: '9',
    columns: 12,
    align: 'Right',
    measure: 'Nominal',
    role: 'Target',
    categoryGroup: 'DMF-T'
  },
  {
    name: 'RISIKO_KARIES_KODE',
    label: 'Tingkat Risiko Karies (Caries Risk Assessment)',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '1 = Rendah, 2 = Sedang, 3 = Tinggi',
    missing: '9',
    columns: 12,
    align: 'Right',
    measure: 'Ordinal',
    role: 'Target',
    categoryGroup: 'DMF-T'
  },
  {
    name: 'GINGIVITIS_KODE',
    label: 'Pemeriksaan Gingivitis / Radang Gusi',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Normal / Sehat, 1 = Mengalami Gingivitis',
    missing: '9',
    columns: 10,
    align: 'Right',
    measure: 'Nominal',
    role: 'Target',
    categoryGroup: 'Jaringan Lunak'
  },
  {
    name: 'GUSI_BERDARAH_KODE',
    label: 'Gusi Berdarah Saat Pemeriksaan (BOP)',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Normal (BOP -), 1 = Berdarah (BOP +)',
    missing: '9',
    columns: 10,
    align: 'Right',
    measure: 'Nominal',
    role: 'Target',
    categoryGroup: 'Jaringan Lunak'
  },
  {
    name: 'MALOKLUSI_KODE',
    label: 'Status Oklusi / Maloklusi Gigi',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Oklusi Normal, 1 = Mengalami Maloklusi',
    missing: '9',
    columns: 10,
    align: 'Right',
    measure: 'Nominal',
    role: 'Target',
    categoryGroup: 'Jaringan Lunak'
  },
  {
    name: 'FLUOROSIS_KODE',
    label: 'Tanda Fluorosis Email Gigi',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Negatif, 1 = Positif Fluorosis',
    missing: '9',
    columns: 10,
    align: 'Right',
    measure: 'Nominal',
    role: 'Target',
    categoryGroup: 'Jaringan Lunak'
  },
  {
    name: 'STOMATITIS_KODE',
    label: 'Stomatitis Aphtosa / Sariawan',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Negatif, 1 = Positif Stomatitis',
    missing: '9',
    columns: 10,
    align: 'Right',
    measure: 'Nominal',
    role: 'Target',
    categoryGroup: 'Jaringan Lunak'
  },
  {
    name: 'LESI_MUKOSA_KODE',
    label: 'Lesi Jaringan Lunak / Mukosa Oral',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Negatif / Normal, 1 = Ada Lesi Mukosa',
    missing: '9',
    columns: 10,
    align: 'Right',
    measure: 'Nominal',
    role: 'Target',
    categoryGroup: 'Jaringan Lunak'
  },
  {
    name: 'BERAT_BADAN_KG',
    label: 'Berat Badan Responden (kg)',
    type: 'Numeric',
    width: 6,
    decimals: 1,
    values: 'None',
    missing: '999',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Input',
    categoryGroup: 'Antropometri'
  },
  {
    name: 'TINGGI_BADAN_CM',
    label: 'Tinggi Badan Responden (cm)',
    type: 'Numeric',
    width: 6,
    decimals: 1,
    values: 'None',
    missing: '999',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Input',
    categoryGroup: 'Antropometri'
  },
  {
    name: 'IMT_BMI',
    label: 'Indeks Massa Tubuh (BMI / IMT)',
    type: 'Numeric',
    width: 6,
    decimals: 2,
    values: 'None',
    missing: '999',
    columns: 10,
    align: 'Right',
    measure: 'Scale',
    role: 'Input',
    categoryGroup: 'Antropometri'
  },
  {
    name: 'PERLU_PERAWATAN_KODE',
    label: 'Kebutuhan Tindak Lanjut Perawatan',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Tidak Perlu, 1 = Perlu Perawatan Tidak Segera, 2 = Perlu Perawatan Segera',
    missing: '9',
    columns: 12,
    align: 'Right',
    measure: 'Ordinal',
    role: 'Target',
    categoryGroup: 'Pemeriksaan'
  },
  {
    name: 'DIRUJUK_KODE',
    label: 'Rujukan Pelayanan Kesehatan Gigi',
    type: 'Numeric',
    width: 3,
    decimals: 0,
    values: '0 = Tidak Dirujuk, 1 = Puskesmas, 2 = RS Umum, 3 = RSGM/RSKGM, 4 = Klinik Pratama, 5 = Klinik Utama',
    missing: '99',
    columns: 12,
    align: 'Right',
    measure: 'Nominal',
    role: 'Target',
    categoryGroup: 'Pemeriksaan'
  },
  {
    name: 'TANGGAL_PERIKSA',
    label: 'Tanggal Input Pemeriksaan',
    type: 'String',
    width: 15,
    decimals: 0,
    values: 'None',
    missing: 'None',
    columns: 14,
    align: 'Center',
    measure: 'Nominal',
    role: 'None',
    categoryGroup: 'Pemeriksaan'
  },
  {
    name: 'PETUGAS_PEMERIKSA',
    label: 'Nama / Email Petugas Pemeriksa',
    type: 'String',
    width: 30,
    decimals: 0,
    values: 'None',
    missing: 'None',
    columns: 20,
    align: 'Left',
    measure: 'Nominal',
    role: 'None',
    categoryGroup: 'Pemeriksaan'
  }
];

// ============================================================================
// DATA TRANSFORMATION FOR SPSS
// ============================================================================

export interface SpssRespondentRow {
  NO_RESPONDEN: number;
  ID_PASIEN: string;
  NAMA_SUBJEK: string;
  USIA: number | '';
  KELOMPOK_USIA: number;
  JK_KODE: number;
  JK_LABEL: string;
  PENDIDIKAN_KODE: number;
  PENDIDIKAN_LABEL: string;
  PEKERJAAN_KODE: number;
  PEKERJAAN_LABEL: string;
  WILAYAH_KERJA: string;
  SEKOLAH_INSTANSI: string;
  DI_S: number | '';
  CI_S: number | '';
  OHIS_SCORE: number | '';
  OHIS_KODE: number;
  OHIS_KAT_LABEL: string;
  CPI_SCORE: number | '';
  DMFT_TOTAL: number;
  D_KARIES: number;
  M_CABUT: number;
  F_TUMPAT: number;
  GIGI_TETAP_SEHAT: number;
  DMFT_WHO_KODE: number;
  DMFT_WHO_LABEL: string;
  DEFT_TOTAL: number;
  d_KARIES: number;
  e_CABUT: number;
  f_TUMPAT: number;
  GIGI_SULUNG_SEHAT: number;
  STATUS_BEBAS_KARIES: number;
  STATUS_BEBAS_KARIES_LABEL: string;
  RISIKO_KARIES_KODE: number;
  RISIKO_KARIES_LABEL: string;
  GINGIVITIS_KODE: number;
  GUSI_BERDARAH_KODE: number;
  MALOKLUSI_KODE: number;
  FLUOROSIS_KODE: number;
  STOMATITIS_KODE: number;
  LESI_MUKOSA_KODE: number;
  BERAT_BADAN_KG: number | '';
  TINGGI_BADAN_CM: number | '';
  IMT_BMI: number | '';
  PERLU_PERAWATAN_KODE: number;
  DIRUJUK_KODE: number;
  DIRUJUK_LABEL: string;
  TANGGAL_PERIKSA: string;
  PETUGAS_PEMERIKSA: string;
}

export function transformRespondentsToSpssRows(respondents: RespondentData[]): SpssRespondentRow[] {
  return respondents.map((r, index) => {
    // Usia & Kelompok
    const usia = typeof r.umur === 'number' && !isNaN(r.umur) ? r.umur : '';
    let kelompokUsia = 3; // 18-60
    if (typeof r.umur === 'number') {
      if (r.umur <= 10) kelompokUsia = 1;
      else if (r.umur <= 18) kelompokUsia = 2;
      else if (r.umur <= 60) kelompokUsia = 3;
      else kelompokUsia = 4;
    }

    // Jenis Kelamin
    const jkKode = r.jenisKelamin === 'Perempuan' ? 2 : 1;
    const jkLabel = r.jenisKelamin || 'Laki-laki';

    // Pendidikan
    let pendidikanKode = 1;
    const pStr = (r.pendidikan || '').toUpperCase();
    if (pStr.includes('TIDAK')) pendidikanKode = 0;
    else if (pStr.includes('SD')) pendidikanKode = 1;
    else if (pStr.includes('SMP')) pendidikanKode = 2;
    else if (pStr.includes('SMA') || pStr.includes('SMK')) pendidikanKode = 3;
    else if (pStr.includes('DIPLOMA') || pStr.includes('D3')) pendidikanKode = 4;
    else if (pStr.includes('S1') || pStr.includes('D4')) pendidikanKode = 5;
    else if (pStr.includes('S2') || pStr.includes('S3')) pendidikanKode = 6;

    // Pekerjaan
    let pekerjaanKode = 6;
    const job = (r.pekerjaan || '').toUpperCase();
    if (job.includes('ASN') || job.includes('PNS') || job.includes('TNI') || job.includes('POLRI')) pekerjaanKode = 1;
    else if (job.includes('BUMN') || job.includes('SWASTA')) pekerjaanKode = 2;
    else if (job.includes('WIRA') || job.includes('DAGANG')) pekerjaanKode = 3;
    else if (job.includes('PELAJAR') || job.includes('MAHASISWA')) pekerjaanKode = 4;
    else if (job.includes('RUMAH TANGGA') || job.includes('IRT')) pekerjaanKode = 5;
    else pekerjaanKode = 6;

    // OHI-S
    const dis = typeof r.debrisIndex === 'number' && !isNaN(r.debrisIndex) ? Number(r.debrisIndex.toFixed(2)) : '';
    const cis = typeof r.calculusIndex === 'number' && !isNaN(r.calculusIndex) ? Number(r.calculusIndex.toFixed(2)) : '';
    let ohisScore: number | '' = '';
    if (typeof r.ohisScore === 'number' && !isNaN(r.ohisScore)) {
      ohisScore = Number(r.ohisScore.toFixed(2));
    } else if (typeof dis === 'number' && typeof cis === 'number') {
      ohisScore = Number((dis + cis).toFixed(2));
    }

    let ohisKode = 2; // Sedang
    let ohisKatLabel = 'Sedang (1.3 - 3.0)';
    if (typeof ohisScore === 'number') {
      if (ohisScore <= 1.2) {
        ohisKode = 1;
        ohisKatLabel = 'Baik (0.0 - 1.2)';
      } else if (ohisScore <= 3.0) {
        ohisKode = 2;
        ohisKatLabel = 'Sedang (1.3 - 3.0)';
      } else {
        ohisKode = 3;
        ohisKatLabel = 'Buruk (3.1 - 6.0)';
      }
    }

    const cpiScore = typeof r.cpiScore === 'number' && !isNaN(r.cpiScore) ? r.cpiScore : '';

    // DMF-T
    const dmftTotal = typeof r.dmft === 'number' ? r.dmft : ((r.gigiTetap?.karies || 0) + (r.gigiTetap?.dicabutKaries || 0) + (r.gigiTetap?.tumpatanTanpaKaries || 0));
    const dKaries = r.gigiTetap?.karies || 0;
    const mCabut = r.gigiTetap?.dicabutKaries || 0;
    const fTumpat = r.gigiTetap?.tumpatanTanpaKaries || 0;
    const gigiTetapSehat = r.gigiTetap?.sehat || 0;

    let dmftWhoKode = 0;
    let dmftWhoLabel = 'Bebas Karies (0)';
    if (dmftTotal === 0) {
      dmftWhoKode = 0;
      dmftWhoLabel = 'Bebas Karies (0)';
    } else if (dmftTotal <= 1.1) {
      dmftWhoKode = 1;
      dmftWhoLabel = 'Sangat Rendah (0.1 - 1.1)';
    } else if (dmftTotal <= 2.6) {
      dmftWhoKode = 2;
      dmftWhoLabel = 'Rendah (1.2 - 2.6)';
    } else if (dmftTotal <= 4.4) {
      dmftWhoKode = 3;
      dmftWhoLabel = 'Sedang (2.7 - 4.4)';
    } else if (dmftTotal <= 6.5) {
      dmftWhoKode = 4;
      dmftWhoLabel = 'Tinggi (4.5 - 6.5)';
    } else {
      dmftWhoKode = 5;
      dmftWhoLabel = 'Sangat Tinggi (>6.5)';
    }

    // def-t
    const deftTotal = typeof r.deft === 'number' ? r.deft : ((r.gigiSulung?.karies || 0) + (r.gigiSulung?.dicabutKaries || 0) + (r.gigiSulung?.tumpatanTanpaKaries || 0));
    const dKariesSulung = r.gigiSulung?.karies || 0;
    const eCabutSulung = r.gigiSulung?.dicabutKaries || 0;
    const fTumpatSulung = r.gigiSulung?.tumpatanTanpaKaries || 0;
    const gigiSulungSehat = r.gigiSulung?.sehat || 0;

    // Status Bebas Karies
    const hasCaries = (dKaries + dKariesSulung) > 0 || (r.statusKaries === 'Ada Karies');
    const statusBebasKaries = hasCaries ? 1 : 0;
    const statusBebasKariesLabel = hasCaries ? 'Ada Karies Aktif' : 'Bebas Karies (Caries Free)';

    // Risiko Karies
    let risikoKode = 2; // Sedang
    let risikoLabel = 'Sedang';
    if (r.risikoKaries === 'Rendah') {
      risikoKode = 1;
      risikoLabel = 'Rendah';
    } else if (r.risikoKaries === 'Tinggi') {
      risikoKode = 3;
      risikoLabel = 'Tinggi';
    }

    // Jaringan Lunak
    const gingivitisKode = r.gingivitis ? 1 : 0;
    const gusiBerdarahKode = r.mukosa?.gusiBerdarah ? 1 : 0;
    const maloklusiKode = r.maloklusi ? 1 : 0;
    const fluorosisKode = r.fluorosis ? 1 : 0;
    const stomatitisKode = r.stomatitis ? 1 : 0;
    const lesiMukosaKode = r.mukosa?.lesiMukosaOral ? 1 : 0;

    // Antropometri
    const bb = typeof r.beratBadan === 'number' && !isNaN(r.beratBadan) && r.beratBadan > 0 ? r.beratBadan : '';
    const tb = typeof r.tinggiBadan === 'number' && !isNaN(r.tinggiBadan) && r.tinggiBadan > 0 ? r.tinggiBadan : '';
    let bmi: number | '' = '';
    if (typeof bb === 'number' && typeof tb === 'number' && tb > 0) {
      const tbMeter = tb / 100;
      bmi = Number((bb / (tbMeter * tbMeter)).toFixed(2));
    }

    // Tindak Lanjut & Rujukan
    let perluRawatKode = 0;
    if (r.tindakLanjut?.perluPerawatanSegera) perluRawatKode = 2;
    else if (r.tindakLanjut?.perluPerawatanTidakSegera) perluRawatKode = 1;

    let dirujukKode = 0;
    let dirujukLabel = 'Tidak Dirujuk';
    const ref = r.tindakLanjut?.dirujukKe;
    if (ref === 'puskesmas') { dirujukKode = 1; dirujukLabel = 'Puskesmas'; }
    else if (ref === 'rs_umum') { dirujukKode = 2; dirujukLabel = 'RS Umum'; }
    else if (ref === 'rsgm_rskgm') { dirujukKode = 3; dirujukLabel = 'RSGM / RSKGM'; }
    else if (ref === 'klinik_pratama') { dirujukKode = 4; dirujukLabel = 'Klinik Pratama'; }
    else if (ref === 'klinik_utama') { dirujukKode = 5; dirujukLabel = 'Klinik Utama'; }

    // Format tanggal
    let tgl = r.tanggalInput || '';
    if (tgl.includes('T')) tgl = tgl.split('T')[0];

    return {
      NO_RESPONDEN: index + 1,
      ID_PASIEN: r.nik || r.id || `SUBJ-${(index + 1).toString().padStart(4, '0')}`,
      NAMA_SUBJEK: r.nama || `Responden ${index + 1}`,
      USIA: usia,
      KELOMPOK_USIA: kelompokUsia,
      JK_KODE: jkKode,
      JK_LABEL: jkLabel,
      PENDIDIKAN_KODE: pendidikanKode,
      PENDIDIKAN_LABEL: r.pendidikan || 'SD',
      PEKERJAAN_KODE: pekerjaanKode,
      PEKERJAAN_LABEL: r.pekerjaan || 'Pelajar/Mahasiswa',
      WILAYAH_KERJA: r.wilayah?.trim() || 'Puskesmas Utama',
      SEKOLAH_INSTANSI: r.sekolah?.trim() || 'Umum / Mandiri',
      DI_S: dis,
      CI_S: cis,
      OHIS_SCORE: ohisScore,
      OHIS_KODE: ohisKode,
      OHIS_KAT_LABEL: ohisKatLabel,
      CPI_SCORE: cpiScore,
      DMFT_TOTAL: dmftTotal,
      D_KARIES: dKaries,
      M_CABUT: mCabut,
      F_TUMPAT: fTumpat,
      GIGI_TETAP_SEHAT: gigiTetapSehat,
      DMFT_WHO_KODE: dmftWhoKode,
      DMFT_WHO_LABEL: dmftWhoLabel,
      DEFT_TOTAL: deftTotal,
      d_KARIES: dKariesSulung,
      e_CABUT: eCabutSulung,
      f_TUMPAT: fTumpatSulung,
      GIGI_SULUNG_SEHAT: gigiSulungSehat,
      STATUS_BEBAS_KARIES: statusBebasKaries,
      STATUS_BEBAS_KARIES_LABEL: statusBebasKariesLabel,
      RISIKO_KARIES_KODE: risikoKode,
      RISIKO_KARIES_LABEL: risikoLabel,
      GINGIVITIS_KODE: gingivitisKode,
      GUSI_BERDARAH_KODE: gusiBerdarahKode,
      MALOKLUSI_KODE: maloklusiKode,
      FLUOROSIS_KODE: fluorosisKode,
      STOMATITIS_KODE: stomatitisKode,
      LESI_MUKOSA_KODE: lesiMukosaKode,
      BERAT_BADAN_KG: bb,
      TINGGI_BADAN_CM: tb,
      IMT_BMI: bmi,
      PERLU_PERAWATAN_KODE: perluRawatKode,
      DIRUJUK_KODE: dirujukKode,
      DIRUJUK_LABEL: dirujukLabel,
      TANGGAL_PERIKSA: tgl,
      PETUGAS_PEMERIKSA: r.createdBy || 'Petugas Kesehatan Gigi'
    };
  });
}

// ============================================================================
// EXPORT FORMAT 1: EXCEL WORKBOOK (SPSS DATA VIEW + VARIABLE VIEW + PANDUAN)
// ============================================================================

export function exportMasterDataToSpssExcel(
  respondents: RespondentData[],
  filename = 'SPSS_Master_Data_Epidemiologi.xlsx'
): void {
  const rows = transformRespondentsToSpssRows(respondents);
  const wb = XLSX.utils.book_new();

  // Sheet 1: DATA_VIEW (Raw Matrix with SPSS Numeric Codes & Clean Columns)
  const dataViewSheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, dataViewSheet, 'DATA_VIEW');

  // Sheet 2: VARIABLE_VIEW (Standard SPSS Variable Dictionary / Codebook)
  const variableViewData = SPSS_VARIABLE_METADATA.map(meta => ({
    'Name': meta.name,
    'Type': meta.type,
    'Width': meta.width,
    'Decimals': meta.decimals,
    'Label': meta.label,
    'Values': meta.values,
    'Missing': meta.missing,
    'Columns': meta.columns,
    'Align': meta.align,
    'Measure': meta.measure,
    'Role': meta.role,
    'Category Group': meta.categoryGroup
  }));
  const varViewSheet = XLSX.utils.json_to_sheet(variableViewData);
  XLSX.utils.book_append_sheet(wb, varViewSheet, 'VARIABLE_VIEW');

  // Sheet 3: PANDUAN_IMPORT_SPSS
  const guideData = [
    { 'Langkah': 1, 'Prosedur': 'Buka aplikasi IBM SPSS Statistics di komputer Anda.' },
    { 'Langkah': 2, 'Prosedur': 'Pilih menu File > Open > Data (atau File > Import Data > Excel).' },
    { 'Langkah': 3, 'Prosedur': `Pilih file "${filename}" ini, lalu pilih worksheet "DATA_VIEW".` },
    { 'Langkah': 4, 'Prosedur': 'Centang pilihan "Read variable names from first row of data", lalu klik OK.' },
    { 'Langkah': 5, 'Prosedur': 'Semua data numerik dan label otomatis terisi. Buka tab Variable View di SPSS untuk menyesuaikan label nilai (Value Labels) sesuai sheet "VARIABLE_VIEW".' },
    { 'Langkah': 6, 'Prosedur': 'Atau, unduh file Syntax (.sps) dari sistem DentaSync Pro untuk menerapkan seluruh Variable Labels, Value Labels, dan Measurement Levels dalam 1 kali klik (Run All)!' }
  ];
  const guideSheet = XLSX.utils.json_to_sheet(guideData);
  XLSX.utils.book_append_sheet(wb, guideSheet, 'PANDUAN_IMPORT_SPSS');

  // Write and trigger download
  XLSX.writeFile(wb, filename);
}

// ============================================================================
// EXPORT FORMAT 2: CSV MASTER DATA (SPSS IMPORT WIZARD READY)
// ============================================================================

export function exportMasterDataToSpssCsv(
  respondents: RespondentData[],
  filename = 'SPSS_Master_Data_Epidemiologi.csv'
): void {
  const rows = transformRespondentsToSpssRows(respondents);
  if (rows.length === 0) return;

  const headers = Object.keys(rows[0]);
  const lines: string[] = [];

  // Header row
  lines.push(headers.join(','));

  // Data rows
  rows.forEach(row => {
    const formattedCells = headers.map(header => {
      const val = (row as any)[header];
      if (val === null || val === undefined || val === '') return '';
      if (typeof val === 'number') return val.toString();
      // String with quotes escaping
      const strVal = String(val).replace(/"/g, '""');
      return `"${strVal}"`;
    });
    lines.push(formattedCells.join(','));
  });

  // UTF-8 BOM for Microsoft Excel & SPSS encoding recognition
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ============================================================================
// EXPORT FORMAT 3: SPSS SYNTAX SCRIPT (.sps) FOR 1-CLICK METADATA DEFINITION
// ============================================================================

export function generateSpssMasterSyntax(
  csvFileName = 'SPSS_Master_Data_Epidemiologi.csv'
): string {
  return `* =========================================================================.
* SKRIP SINTAKS IBM SPSS STATISTICS - DENTASYNC PRO EPIDEMIOLOGI
* Dihasilkan otomatis untuk master data pemeriksaan kesehatan gigi & mulut.
* Petunjuk: Buka di SPSS (File > Open > Syntax), lalu pilih menu Run > All.
* =========================================================================.

* 1. MEMBACA FILE MASTER DATA CSV.
GET DATA
  /TYPE=TXT
  /FILE="${csvFileName}"
  /DELCASE=LINE
  /DELIMITERS=","
  /QUALIFIER='"'
  /ARRANGEMENT=DELIMITED
  /FIRSTCASE=2
  /IMPORTCASE=ALL
  /VARIABLES=
  NO_RESPONDEN F8.0
  ID_PASIEN A25
  NAMA_SUBJEK A40
  USIA F5.0
  KELOMPOK_USIA F3.0
  JK_KODE F3.0
  JK_LABEL A15
  PENDIDIKAN_KODE F3.0
  PENDIDIKAN_LABEL A20
  PEKERJAAN_KODE F3.0
  PEKERJAAN_LABEL A30
  WILAYAH_KERJA A30
  SEKOLAH_INSTANSI A30
  DI_S F6.2
  CI_S F6.2
  OHIS_SCORE F6.2
  OHIS_KODE F3.0
  OHIS_KAT_LABEL A25
  CPI_SCORE F5.1
  DMFT_TOTAL F5.0
  D_KARIES F5.0
  M_CABUT F5.0
  F_TUMPAT F5.0
  GIGI_TETAP_SEHAT F5.0
  DMFT_WHO_KODE F3.0
  DMFT_WHO_LABEL A30
  DEFT_TOTAL F5.0
  d_KARIES F5.0
  e_CABUT F5.0
  f_TUMPAT F5.0
  GIGI_SULUNG_SEHAT F5.0
  STATUS_BEBAS_KARIES F3.0
  STATUS_BEBAS_KARIES_LABEL A30
  RISIKO_KARIES_KODE F3.0
  RISIKO_KARIES_LABEL A15
  GINGIVITIS_KODE F3.0
  GUSI_BERDARAH_KODE F3.0
  MALOKLUSI_KODE F3.0
  FLUOROSIS_KODE F3.0
  STOMATITIS_KODE F3.0
  LESI_MUKOSA_KODE F3.0
  BERAT_BADAN_KG F6.1
  TINGGI_BADAN_CM F6.1
  IMT_BMI F6.2
  PERLU_PERAWATAN_KODE F3.0
  DIRUJUK_KODE F3.0
  DIRUJUK_LABEL A25
  TANGGAL_PERIKSA A15
  PETUGAS_PEMERIKSA A30.
CACHE.
EXECUTE.

* 2. MEMBERIKAN LABEL VARIABEL (VARIABLE LABELS).
VARIABLE LABELS
  NO_RESPONDEN 'Nomor Urut Responden'
  ID_PASIEN 'ID / NIK Pasien'
  NAMA_SUBJEK 'Nama Lengkap Responden'
  USIA 'Usia Responden (Tahun)'
  KELOMPOK_USIA 'Kelompok Usia Responden'
  JK_KODE 'Jenis Kelamin (Kode SPSS)'
  JK_LABEL 'Jenis Kelamin (Teks)'
  PENDIDIKAN_KODE 'Tingkat Pendidikan Terakhir'
  PEKERJAAN_KODE 'Status Pekerjaan'
  WILAYAH_KERJA 'Wilayah Kerja Puskesmas'
  SEKOLAH_INSTANSI 'Nama Sekolah / Instansi'
  DI_S 'Debris Index Simplified (DI-S)'
  CI_S 'Calculus Index Simplified (CI-S)'
  OHIS_SCORE 'Oral Hygiene Index Simplified (OHI-S Total)'
  OHIS_KODE 'Kategori Kebersihan Mulut OHI-S'
  CPI_SCORE 'Community Periodontal Index (CPI)'
  DMFT_TOTAL 'Skor DMF-T Gigi Tetap Total'
  D_KARIES 'Decay (D) - Gigi Tetap Karies'
  M_CABUT 'Missing (M) - Gigi Tetap Dicabut'
  F_TUMPAT 'Filled (F) - Gigi Tetap Ditumpat'
  GIGI_TETAP_SEHAT 'Jumlah Gigi Tetap Sehat'
  DMFT_WHO_KODE 'Kategori Keparahan Karies WHO DMF-T'
  DEFT_TOTAL 'Skor def-t Gigi Sulung Total'
  d_KARIES 'decay (d) - Gigi Sulung Karies'
  e_CABUT 'extracted (e) - Gigi Sulung Dicabut'
  f_TUMPAT 'filled (f) - Gigi Sulung Ditumpat'
  GIGI_SULUNG_SEHAT 'Jumlah Gigi Sulung Sehat'
  STATUS_BEBAS_KARIES 'Status Bebas Karies'
  RISIKO_KARIES_KODE 'Tingkat Risiko Karies'
  GINGIVITIS_KODE 'Pemeriksaan Radang Gusi (Gingivitis)'
  GUSI_BERDARAH_KODE 'Gusi Berdarah Saat Pemeriksaan (BOP)'
  MALOKLUSI_KODE 'Status Maloklusi Gigi'
  FLUOROSIS_KODE 'Tanda Fluorosis Gigi'
  STOMATITIS_KODE 'Stomatitis / Sariawan'
  LESI_MUKOSA_KODE 'Lesi Mukosa Oral'
  BERAT_BADAN_KG 'Berat Badan (kg)'
  TINGGI_BADAN_CM 'Tinggi Badan (cm)'
  IMT_BMI 'Indeks Massa Tubuh (BMI / IMT)'
  PERLU_PERAWATAN_KODE 'Kebutuhan Perawatan Gigi'
  DIRUJUK_KODE 'Rujukan Layanan Kesehatan Gigi'
  TANGGAL_PERIKSA 'Tanggal Input Pemeriksaan'
  PETUGAS_PEMERIKSA 'Petugas Pemeriksa'.

* 3. MEMBERIKAN LABEL NILAI KATEGORIK (VALUE LABELS).
VALUE LABELS
  KELOMPOK_USIA
    1 '5 - 10 Tahun'
    2 '10 - 18 Tahun'
    3 '18 - 60 Tahun'
    4 '> 60 Tahun'
  /JK_KODE
    1 'Laki-laki'
    2 'Perempuan'
  /PENDIDIKAN_KODE
    0 'Tidak Sekolah'
    1 'SD'
    2 'SMP'
    3 'SMA / SMK'
    4 'Diploma (D3)'
    5 'Sarjana (S1 / D4)'
    6 'Pascasarjana (S2 / S3)'
  /PEKERJAAN_KODE
    1 'ASN / PNS / TNI / POLRI'
    2 'Pegawai BUMN / Swasta'
    3 'Wiraswasta / Usaha'
    4 'Pelajar / Mahasiswa'
    5 'Ibu Rumah Tangga'
    6 'Lainnya / Tidak Bekerja'
  /OHIS_KODE
    1 'Baik (0.0 - 1.2)'
    2 'Sedang (1.3 - 3.0)'
    3 'Buruk (3.1 - 6.0)'
  /DMFT_WHO_KODE
    0 'Bebas Karies (0)'
    1 'Sangat Rendah (0.1 - 1.1)'
    2 'Rendah (1.2 - 2.6)'
    3 'Sedang (2.7 - 4.4)'
    4 'Tinggi (4.5 - 6.5)'
    5 'Sangat Tinggi (>6.5)'
  /STATUS_BEBAS_KARIES
    0 'Bebas Karies (Caries Free)'
    1 'Ada Karies Aktif'
  /RISIKO_KARIES_KODE
    1 'Rendah'
    2 'Sedang'
    3 'Tinggi'
  /GINGIVITIS_KODE
    0 'Normal / Sehat'
    1 'Mengalami Gingivitis'
  /GUSI_BERDARAH_KODE
    0 'Normal (BOP -)'
    1 'Berdarah (BOP +)'
  /MALOKLUSI_KODE
    0 'Oklusi Normal'
    1 'Mengalami Maloklusi'
  /FLUOROSIS_KODE
    0 'Negatif'
    1 'Positif Fluorosis'
  /STOMATITIS_KODE
    0 'Negatif'
    1 'Positif Stomatitis'
  /LESI_MUKOSA_KODE
    0 'Negatif / Normal'
    1 'Ada Lesi Mukosa'
  /PERLU_PERAWATAN_KODE
    0 'Tidak Perlu'
    1 'Perlu Perawatan Tidak Segera'
    2 'Perlu Perawatan Segera'
  /DIRUJUK_KODE
    0 'Tidak Dirujuk'
    1 'Puskesmas'
    2 'RS Umum'
    3 'RSGM / RSKGM'
    4 'Klinik Pratama'
    5 'Klinik Utama'.

* 4. MENGATUR LEVEL PENGUKURAN (VARIABLE LEVEL).
VARIABLE LEVEL
  USIA, DI_S, CI_S, OHIS_SCORE, DMFT_TOTAL, D_KARIES, M_CABUT, F_TUMPAT,
  GIGI_TETAP_SEHAT, DEFT_TOTAL, d_KARIES, e_CABUT, f_TUMPAT, GIGI_SULUNG_SEHAT,
  BERAT_BADAN_KG, TINGGI_BADAN_CM, IMT_BMI (SCALE)
  /KELOMPOK_USIA, PENDIDIKAN_KODE, OHIS_KODE, CPI_SCORE, DMFT_WHO_KODE,
   RISIKO_KARIES_KODE, PERLU_PERAWATAN_KODE (ORDINAL)
  /NO_RESPONDEN, JK_KODE, PEKERJAAN_KODE, STATUS_BEBAS_KARIES, GINGIVITIS_KODE,
   GUSI_BERDARAH_KODE, MALOKLUSI_KODE, FLUOROSIS_KODE, STOMATITIS_KODE,
   LESI_MUKOSA_KODE, DIRUJUK_KODE (NOMINAL).

EXECUTE.

* =========================================================================.
* CONTOH PROSEDUR ANALISIS STATISTIK OTOMATIS (DESKRIPTIF & BIVARIAT)
* =========================================================================.

* A. STATISTIK DESKRIPTIF VARIABEL NUMERIK KONTINU.
DESCRIPTIVES VARIABLES=USIA DI_S CI_S OHIS_SCORE DMFT_TOTAL D_KARIES M_CABUT F_TUMPAT DEFT_TOTAL d_KARIES e_CABUT f_TUMPAT BERAT_BADAN_KG TINGGI_BADAN_CM IMT_BMI
  /STATISTICS=MEAN STDDEV MIN MAX SEMEAN VARIANCE KURTOSIS SKEWNESS.

* B. TABEL FREKUENSI VARIABEL KATEGORIK.
FREQUENCIES VARIABLES=JK_KODE KELOMPOK_USIA PENDIDIKAN_KODE PEKERJAAN_KODE OHIS_KODE DMFT_WHO_KODE STATUS_BEBAS_KARIES RISIKO_KARIES_KODE GINGIVITIS_KODE GUSI_BERDARAH_KODE MALOKLUSI_KODE FLUOROSIS_KODE
  /ORDER=ANALYSIS.

* C. UJI NORMALITAS (KOLMOGOROV-SMIRNOV & SHAPIRO-WILK).
EXAMINE VARIABLES=OHIS_SCORE DMFT_TOTAL DEFT_TOTAL BY JK_KODE
  /PLOT NPPLOT
  /STATISTICS DESCRIPTIVES
  /CINTERVAL 95
  /NOTOTAL.

* D. UJI TABULASI SILANG & CHI-SQUARE (BIVARIAT KATEGORIK).
CROSSTABS
  /TABLES=JK_KODE BY OHIS_KODE STATUS_BEBAS_KARIES GINGIVITIS_KODE
  /FORMAT=AVALUE TABLES
  /STATISTICS=CHISQ RISK
  /CELLS=COUNT EXPECTED ROW COLUMN TOTAL
  /COUNT ROUND CELL.

* E. UJI INDEPENDENT SAMPLES T-TEST & MANN-WHITNEY (BIVARIAT NUMERIK VS KATEGORIK).
T-TEST GROUPS=JK_KODE(1 2)
  /VARIABLES=OHIS_SCORE DMFT_TOTAL DEFT_TOTAL
  /CRITERIA=CI(.95).

NPAR TESTS
  /M-W= OHIS_SCORE DMFT_TOTAL DEFT_TOTAL BY JK_KODE(1 2)
  /STATISTICS=DESCRIPTIVES
  /MISSING ANALYSIS.

* F. UJI KORELASI PEARSON & SPEARMAN (BIVARIAT NUMERIK VS NUMERIK).
CORRELATIONS
  /VARIABLES=USIA OHIS_SCORE DMFT_TOTAL DEFT_TOTAL
  /PRINT=TWOTAIL NOSIG
  /STATISTICS DESCRIPTIVES
  /MISSING=PAIRWISE.

NONPAR CORR
  /VARIABLES=USIA OHIS_SCORE DMFT_TOTAL DEFT_TOTAL
  /PRINT=SPEARMAN TWOTAIL NOSIG
  /MISSING=PAIRWISE.
`;
}

export function exportMasterDataToSpssSyntax(
  filename = 'SPSS_Master_Setup_Syntax.sps',
  csvFileName = 'SPSS_Master_Data_Epidemiologi.csv'
): void {
  const content = generateSpssMasterSyntax(csvFileName);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ============================================================================
// EXPORT FORMAT 4: TAB-SEPARATED VALUES FOR DIRECT CLIPBOARD PASTE TO SPSS
// ============================================================================

export function generateSpssTabDelimitedData(respondents: RespondentData[]): string {
  const rows = transformRespondentsToSpssRows(respondents);
  if (rows.length === 0) return '';

  const headers = Object.keys(rows[0]);
  const lines: string[] = [];

  // Header row
  lines.push(headers.join('\t'));

  // Data rows
  rows.forEach(row => {
    const cells = headers.map(header => {
      const val = (row as any)[header];
      if (val === null || val === undefined) return '';
      return String(val).replace(/\t|\r|\n/g, ' ');
    });
    lines.push(cells.join('\t'));
  });

  return lines.join('\n');
}
