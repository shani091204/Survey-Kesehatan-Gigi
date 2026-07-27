export interface OhisSextantDetail {
  toothCode: string; // e.g. "16", "11", "26", "36", "31", "46"
  sextantName: string; // e.g. "Sextan 1 (Kanan Atas)"
  surface: 'Bukal' | 'Labial' | 'Lingual';
  debrisScore: number; // 0, 1, 2, 3
  calculusScore: number; // 0, 1, 2, 3
}

export interface OhisSextants {
  s1: OhisSextantDetail; // 16 / 55
  s2: OhisSextantDetail; // 11 / 51
  s3: OhisSextantDetail; // 26 / 65
  s4: OhisSextantDetail; // 36 / 75
  s5: OhisSextantDetail; // 31 / 71
  s6: OhisSextantDetail; // 46 / 85
}

export interface DeciduousTeethState {
  sehat: number;                     // Sehat
  karies: number;                    // Gigi Berlubang/Karies (d)
  dicabutKaries: number;             // Gigi dicabut karena karies (e)
  tumpatanKaries: number;            // Tumpatan dengan karies
  tumpatanTanpaKaries: number;       // Tumpatan tanpa karies (f)
  dicabutSebabLain: number;          // Gigi dicabut karena sebab lain
  fissureSealant: number;            // Fissure Sealant
  protesaCekat: number;              // Protesa cekat/mahkota cekat/implan/veneer
  tidakTumbuh: number;               // Gigi tidak tumbuh
  lainLain: number;                  // Lain-lain
}

export interface PermanentTeethState {
  sehat: number;                     // Sehat
  karies: number;                    // Gigi Berlubang/Karies (D)
  dicabutKaries: number;             // Gigi dicabut karena karies (M)
  tumpatanKaries: number;            // Tumpatan dengan karies
  tumpatanTanpaKaries: number;       // Tumpatan tanpa karies (F)
  dicabutSebabLain: number;          // Gigi dicabut karena sebab lain
  fissureSealant: number;            // Fissure Sealant
  protesaCekat: number;              // Protesa cekat/mahkota cekat/implan/veneer
  tidakTumbuh: number;               // Gigi tidak tumbuh
  lainLain: number;                  // Lain-lain
}

export interface MukosaState {
  gusiBerdarah: boolean;             // Gusi berdarah
  lesiMukosaOral: boolean;           // Lesi Mukosa Oral
}

export interface TindakLanjutState {
  perluPerawatanSegera: boolean;     // Perlu perawatan segera
  perluPerawatanTidakSegera: boolean; // Perlu perawatan tidak segera
  perluDirujuk: boolean;             // Perlu dirujuk
  dirujukKe: 'puskesmas' | 'rs_umum' | 'rsgm_rskgm' | 'klinik_pratama' | 'klinik_utama' | 'tidak_dirujuk';
}

export interface LesiDetail {
  lokasiLesi: string;
  ukuran: string;
  warna: string;
  bentuk: string;
  permukaan: string;
  batasLesi: string;
  konsistensi: string;
  nyeri: 'Ya' | 'Tidak';
  lamaKeluhan: string;
  fotoLesi?: string; // base64 string
  catatan?: string;
}

export interface SoftTissueLocation {
  status: 'Normal' | 'Ulkus' | 'Stomatitis' | 'Kandidiasis' | 'Leukoplakia' | 'Eritroplakia' | 'Lichen planus' | 'Trauma' | 'Pembengkakan' | 'Massa/benjolan' | 'Pigmentasi' | 'Lesi lainnya';
  detail?: LesiDetail;
}

export interface SoftTissueExam {
  mukosaBukalKanan: SoftTissueLocation;
  mukosaBukalKiri: SoftTissueLocation;
  mukosaLabialAtas: SoftTissueLocation;
  mukosaLabialBawah: SoftTissueLocation;
  mukosaAlveolar: SoftTissueLocation;
  palatumKeras: SoftTissueLocation;
  palatumLunak: SoftTissueLocation;
  dasarMulut: SoftTissueLocation;
  lidahDorsum: SoftTissueLocation;
  lidahVentral: SoftTissueLocation;
  lidahLateralKanan: SoftTissueLocation;
  lidahLateralKiri: SoftTissueLocation;
  gingiva: SoftTissueLocation;
  frenulum: SoftTissueLocation;
  orofaring: SoftTissueLocation;
}

export interface RespondentData {
  id?: string;
  nama: string;
  tanggalInput: string; // ISO String or YYYY-MM-DD
  jenisKelamin: 'Laki-laki' | 'Perempuan';
  umur: number;
  kelompokUmur: '5-10' | '10-18' | '18-60' | '60+'; // 'Antara 5-10 tahun', 'Antara 10-18 tahun', 'Antara 18-60 tahun', '60 tahun ke atas'
  pendidikan: 'SD' | 'SMP' | 'SMA' | 'Diploma' | 'S1/D4' | 'S2' | 'S3' | 'Tidak Sekolah';
  pekerjaan: 'ASN/PNS/PPPK' | 'TNI/POLRI' | 'PEGAWAI BUMN' | 'PEGAWAI SWASTA' | 'WIRASWASTA/WIRAUSAHA' | 'PELAJAR/MAHASISWA' | 'PENGURUS/IBU RUMAH TANGGA' | 'ASISTEN RUMAH TANGGA' | 'TIDAK BEKERJA';
  
  // New patient identity fields
  nik?: string;
  beratBadan?: number | '';
  tinggiBadan?: number | '';
  nomorHp?: string;
  agama?: string;
  suku?: string;
  bangsa?: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  alergi?: string;
  
  // School & Region
  sekolah?: string;
  wilayah?: string;

  // New examination clinical fields
  debrisIndex?: number;
  calculusIndex?: number;
  ohisScore?: number;
  ohisCategory?: 'Baik' | 'Sedang' | 'Buruk';
  ohisSextants?: OhisSextants;
  cpiScore?: number;
  gingivitis?: boolean;
  fluorosis?: boolean;
  maloklusi?: boolean;
  stomatitis?: boolean;
  statusKaries?: 'Bebas Karies' | 'Ada Karies';
  keluhanUtama?: string;
  diagnosis?: string;
  rencanaPerawatan?: string;
  catatanPemeriksaan?: string;
  risikoKaries?: 'Rendah' | 'Sedang' | 'Tinggi';
  rekomendasi?: string[];

  // Soft Tissue and Extended Clinical checkups (Requirement)
  softTissueExam?: SoftTissueExam;
  bibir?: string;
  kelenjarSaliva?: string;
  tmj?: string;
  kelenjarLimfe?: string;
  kalkulusStatus?: string;
  plakStatus?: string;
  periodontitisStatus?: string;
  mobilitasGigi?: string;
  poketPeriodontal?: string;
  furkasiStatus?: string;
  abrasiStatus?: string;
  atrisiStatus?: string;
  erosiStatus?: string;
  hipoplasiaEmail?: string;
  gigiImpaksi?: string;
  gigiHilang?: string;
  gigiSupernumerary?: string;
  kelainanPerkembanganGigi?: string;

  // Dental states
  gigiSulung: DeciduousTeethState;
  gigiTetap: PermanentTeethState;
  teethStatus?: Record<string, string>;
  
  // Indices (calculated)
  deft: number; // d + e + f
  dmft: number; // D + M + F
  
  // Mukosa & RTL
  mukosa: MukosaState;
  tindakLanjut: TindakLanjutState;
  
  // Metadata
  createdBy: string; // User email or "Anonim"
  createdAt: any;    // Firestore Timestamp or Date
}

export interface SurveySession {
  id: string;
  name: string;
  passcode: string;
  createdAt: any;
  createdBy: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'admin' | 'data_entry' | 'analyst' | 'respondent';
  lastLoginAt?: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  userRole: string;
  category: 'Bug Error Data' | 'Kesulitan Input Pemeriksaan' | 'Koneksi Cloud / Firestore' | 'Akses & Peran' | 'Lainnya';
  subject: string;
  message: string;
  priority: 'Biasa' | 'Penting' | 'Darurat / Kritis';
  status: 'Menunggu Tanggapan' | 'Sedang Diproses' | 'Selesai';
  createdAt: any;
  adminReply?: string;
  repliedAt?: any;
  repliedBy?: string;
  sessionId?: string;
}

export interface DentalSchedule {
  id: string;
  respondentId: string;
  respondentName: string;
  respondentNik?: string;
  respondentAge?: number;
  scheduledDate: string; // YYYY-MM-DD
  scheduledTime: string; // HH:mm
  treatmentType: 'Pembersihan Karang Gigi (Scaling)' | 'Penambalan Gigi' | 'Pencabutan Gigi' | 'Kontrol Ulang / Evaluasi' | 'Perawatan Saluran Akar' | 'Pencegahan / Topical Fluoride' | 'Lainnya';
  notes: string;
  doctorOrOperator: string;
  location: string;
  status: 'Terjadwal' | 'Selesai' | 'Batal' | 'Ditunda';
  createdAt: any;
  createdBy: string;
  sessionId?: string;
}

export interface AISextantDetail {
  sextantId: 's1' | 's2' | 's3' | 's4' | 's5' | 's6';
  sextantName: string;
  toothCode: string;
  surface: string;
  debrisScore: number;
  calculusScore: number;
  plaquePercent: number;
  status: string;
  findings?: string;
}

export interface AIPlaqueAnalysisResult {
  scorePlaquePercent: number;
  debrisIndexEst: number;
  calculusIndexEst: number;
  ohisScoreEst: number;
  ohisCategory: 'Baik' | 'Sedang' | 'Buruk';
  severityLevel: 'Ringan' | 'Sedang' | 'Berat';
  plaqueLocations: string[];
  detectedFindings: string[];
  clinicalAnalysis: string;
  treatmentRecommendations: string[];
  urgentCareNeeded: boolean;
  sextantBreakdown?: {
    s1: AISextantDetail;
    s2: AISextantDetail;
    s3: AISextantDetail;
    s4: AISextantDetail;
    s5: AISextantDetail;
    s6: AISextantDetail;
  };
  capturedImageUrl?: string;
  timestamp?: string;
}

