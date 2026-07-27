import React, { useState, useMemo, useEffect } from 'react';
import { 
  HeartPulse, 
  Activity, 
  Sparkles, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Printer, 
  Share2, 
  Search, 
  Calendar, 
  User, 
  FileText, 
  TrendingUp, 
  Info, 
  Award, 
  Check, 
  Stethoscope, 
  Edit3, 
  Sliders, 
  Save, 
  X, 
  Grid, 
  SlidersHorizontal,
  ChevronRight,
  Lightbulb,
  ArrowRight
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, AreaChart, Area } from 'recharts';
import { RespondentData, OhisSextants, OhisSextantDetail } from '../types';
import jsPDF from 'jspdf';
import { generateSextantHygieneAdvice } from '../utils/ohisAdvice';

interface DentalHygieneCardProps {
  respondents: RespondentData[];
  initialSelectedId?: string;
  onClose?: () => void;
  userRole?: 'admin' | 'data_entry' | 'analyst' | 'respondent';
  onUpdateRespondent?: (updatedData: RespondentData) => void;
}

// Helper to construct or initialize 6 Sextants OHI-S data
const getOrInitSextants = (r: RespondentData | null): OhisSextants => {
  if (!r) {
    return {
      s1: { toothCode: '16', sextantName: 'Sextan 1 (Kanan Atas)', surface: 'Bukal', debrisScore: 0, calculusScore: 0 },
      s2: { toothCode: '11', sextantName: 'Sextan 2 (Depan Atas)', surface: 'Labial', debrisScore: 0, calculusScore: 0 },
      s3: { toothCode: '26', sextantName: 'Sextan 3 (Kiri Atas)', surface: 'Bukal', debrisScore: 0, calculusScore: 0 },
      s4: { toothCode: '36', sextantName: 'Sextan 4 (Kiri Bawah)', surface: 'Lingual', debrisScore: 0, calculusScore: 0 },
      s5: { toothCode: '31', sextantName: 'Sextan 5 (Depan Bawah)', surface: 'Labial', debrisScore: 0, calculusScore: 0 },
      s6: { toothCode: '46', sextantName: 'Sextan 6 (Kanan Bawah)', surface: 'Lingual', debrisScore: 0, calculusScore: 0 },
    };
  }

  if (r.ohisSextants) return r.ohisSextants;

  const di = Math.min(3, Math.max(0, Math.round(r.debrisIndex ?? 0)));
  const ci = Math.min(3, Math.max(0, Math.round(r.calculusIndex ?? 0)));

  return {
    s1: { toothCode: '16', sextantName: 'Sextan 1 (Kanan Atas)', surface: 'Bukal', debrisScore: di, calculusScore: ci },
    s2: { toothCode: '11', sextantName: 'Sextan 2 (Depan Atas)', surface: 'Labial', debrisScore: di, calculusScore: ci },
    s3: { toothCode: '26', sextantName: 'Sextan 3 (Kiri Atas)', surface: 'Bukal', debrisScore: di, calculusScore: ci },
    s4: { toothCode: '36', sextantName: 'Sextan 4 (Kiri Bawah)', surface: 'Lingual', debrisScore: di, calculusScore: ci },
    s5: { toothCode: '31', sextantName: 'Sextan 5 (Depan Bawah)', surface: 'Labial', debrisScore: di, calculusScore: ci },
    s6: { toothCode: '46', sextantName: 'Sextan 6 (Kanan Bawah)', surface: 'Lingual', debrisScore: di, calculusScore: ci },
  };
};

export default function DentalHygieneCard({
  respondents,
  initialSelectedId,
  onClose,
  userRole,
  onUpdateRespondent
}: DentalHygieneCardProps) {
  // Search & Patient Selection State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRespondentId, setSelectedRespondentId] = useState<string>(
    initialSelectedId || (respondents.length > 0 ? respondents[0].id : '')
  );
  const [copiedToast, setCopiedToast] = useState(false);

  // Edit Mode Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editSextants, setEditSextants] = useState<OhisSextants | null>(null);
  const [editStatusKaries, setEditStatusKaries] = useState<'Bebas Karies' | 'Ada Karies'>('Bebas Karies');
  const [editGingivitis, setEditGingivitis] = useState<boolean>(false);
  const [editRisikoKaries, setEditRisikoKaries] = useState<'Rendah' | 'Sedang' | 'Tinggi'>('Rendah');
  const [editRencanaPerawatan, setEditRencanaPerawatan] = useState<string>('');
  const [editDiagnosis, setEditDiagnosis] = useState<string>('');
  const [editCatatan, setEditCatatan] = useState<string>('');
  const [editDirujuk, setEditDirujuk] = useState<boolean>(false);

  // Filtered respondents list for quick selector
  const filteredRespondents = useMemo(() => {
    if (!searchTerm.trim()) return respondents;
    const q = searchTerm.toLowerCase();
    return respondents.filter(r => 
      r.nama.toLowerCase().includes(q) || 
      (r.nik && r.nik.includes(q)) ||
      (r.sekolah && r.sekolah.toLowerCase().includes(q)) ||
      (r.wilayah && r.wilayah.toLowerCase().includes(q))
    );
  }, [respondents, searchTerm]);

  // Active selected respondent
  const activeRespondent = useMemo(() => {
    return respondents.find(r => r.id === selectedRespondentId) || respondents[0] || null;
  }, [respondents, selectedRespondentId]);

  // Sync edit form state whenever active respondent changes or edit modal opens
  useEffect(() => {
    if (activeRespondent) {
      setEditSextants(getOrInitSextants(activeRespondent));
      setEditStatusKaries(activeRespondent.statusKaries || 'Bebas Karies');
      setEditGingivitis(!!activeRespondent.gingivitis);
      setEditRisikoKaries(activeRespondent.risikoKaries || 'Rendah');
      setEditRencanaPerawatan(activeRespondent.rencanaPerawatan || '');
      setEditDiagnosis(activeRespondent.diagnosis || '');
      setEditCatatan(activeRespondent.catatanPemeriksaan || '');
      setEditDirujuk(!!activeRespondent.tindakLanjut?.perluDirujuk);
    }
  }, [activeRespondent, isEditModalOpen]);

  // Gather all historical examinations for this patient
  const patientHistory = useMemo(() => {
    if (!activeRespondent) return [];
    return respondents.filter(r => 
      (r.nik && activeRespondent.nik && r.nik === activeRespondent.nik) ||
      (r.nama.toLowerCase().trim() === activeRespondent.nama.toLowerCase().trim())
    ).sort((a, b) => {
      const dateA = new Date(a.tanggalInput || a.createdAt || 0).getTime();
      const dateB = new Date(b.tanggalInput || b.createdAt || 0).getTime();
      return dateA - dateB;
    });
  }, [respondents, activeRespondent]);

  // Active sextants breakdown
  const activeSextants = useMemo(() => {
    return getOrInitSextants(activeRespondent);
  }, [activeRespondent]);

  // Identify sextants with highest plaque / debris burden for clinician focus
  const highestSextantKeys = useMemo(() => {
    if (!activeSextants) return new Set<string>();
    const keys: ('s1' | 's2' | 's3' | 's4' | 's5' | 's6')[] = ['s1', 's2', 's3', 's4', 's5', 's6'];
    
    let maxVal = 0;
    const scores = keys.map(k => {
      const s = activeSextants[k];
      const d = s?.debrisScore ?? 0;
      const c = s?.calculusScore ?? 0;
      const p = ('plaquePercent' in s && typeof (s as any).plaquePercent === 'number') ? (s as any).plaquePercent : 0;
      const score = (d * 3) + (c * 2) + (p / 20);
      if (score > maxVal) maxVal = score;
      return { k, score };
    });

    const set = new Set<string>();
    if (maxVal > 0) {
      scores.forEach(item => {
        if (item.score === maxVal) set.add(item.k);
      });
    }
    return set;
  }, [activeSextants]);

  // Derived OHI-S Values
  const debrisIndex = activeRespondent?.debrisIndex ?? 0;
  const calculusIndex = activeRespondent?.calculusIndex ?? 0;
  const calculatedOhis = parseFloat((debrisIndex + calculusIndex).toFixed(2));
  const ohisScore = activeRespondent?.ohisScore ?? calculatedOhis;

  // WHO / Depkes RI OHI-S Category
  const getOhisCategoryInfo = (score: number) => {
    if (score <= 1.2) {
      return {
        category: 'Baik',
        color: 'emerald',
        badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        gaugeColor: '#10b981',
        description: 'Kebersihan mulut sangat baik. Pertahankan pola menyikat gigi 2 kali sehari secara rutin.',
        recommendation: 'Lakukan pemeriksaan berkala ke dokter gigi setiap 6 bulan sekali.'
      };
    } else if (score <= 3.0) {
      return {
        category: 'Sedang',
        color: 'amber',
        badgeBg: 'bg-amber-100 text-amber-900 border-amber-300',
        gaugeColor: '#f59e0b',
        description: 'Terdapat penumpukan sisa makanan dan karang gigi ringan hingga sedang.',
        recommendation: 'Perbaiki teknik menyikat gigi (metode Roll/Bass) dan lakukan pembersihan karang gigi (Scaling).'
      };
    } else {
      return {
        category: 'Buruk',
        color: 'rose',
        badgeBg: 'bg-rose-100 text-rose-900 border-rose-300',
        gaugeColor: '#f43f5e',
        description: 'Penumpukan debris dan kalkulus signifikan. Berisiko tinggi memicu radang gusi (Gingivitis/Periodontitis).',
        recommendation: 'Sangat disarankan tindakan Scaling profesional & perawatan jaringan periodontal segera.'
      };
    }
  };

  const ohisInfo = getOhisCategoryInfo(ohisScore);

  // Plaque Coverage % Estimation
  const estimatedPlaquePercent = Math.min(100, Math.round((debrisIndex / 3.0) * 100));

  // Live calculation for Modal Edit state
  const liveEditStats = useMemo(() => {
    if (!editSextants) return { di: 0, ci: 0, ohis: 0, category: 'Baik' as const };
    const { s1, s2, s3, s4, s5, s6 } = editSextants;
    const totalDebris = s1.debrisScore + s2.debrisScore + s3.debrisScore + s4.debrisScore + s5.debrisScore + s6.debrisScore;
    const totalCalculus = s1.calculusScore + s2.calculusScore + s3.calculusScore + s4.calculusScore + s5.calculusScore + s6.calculusScore;
    
    const di = parseFloat((totalDebris / 6).toFixed(2));
    const ci = parseFloat((totalCalculus / 6).toFixed(2));
    const ohis = parseFloat((di + ci).toFixed(2));
    const category = ohis <= 1.2 ? 'Baik' : ohis <= 3.0 ? 'Sedang' : 'Buruk';

    return { di, ci, ohis, category };
  }, [editSextants]);

  // Handle Save Card Changes (Admin & Operator)
  const handleSaveCardEdit = () => {
    if (!activeRespondent || !editSextants) return;

    const updatedRespondent: RespondentData = {
      ...activeRespondent,
      ohisSextants: editSextants,
      debrisIndex: liveEditStats.di,
      calculusIndex: liveEditStats.ci,
      ohisScore: liveEditStats.ohis,
      ohisCategory: liveEditStats.category,
      statusKaries: editStatusKaries,
      gingivitis: editGingivitis,
      risikoKaries: editRisikoKaries,
      rencanaPerawatan: editRencanaPerawatan,
      diagnosis: editDiagnosis,
      catatanPemeriksaan: editCatatan,
      tindakLanjut: {
        ...activeRespondent.tindakLanjut,
        perluDirujuk: editDirujuk,
        dirujukKe: editDirujuk ? (activeRespondent.tindakLanjut?.dirujukKe || 'puskesmas') : 'tidak_dirujuk'
      }
    };

    if (onUpdateRespondent) {
      onUpdateRespondent(updatedRespondent);
    }

    setIsEditModalOpen(false);
  };

  // Helper score badge UI function
  const renderScoreBadge = (label: string, score: number) => {
    const bgMap = [
      'bg-emerald-100 text-emerald-800 border-emerald-300',
      'bg-sky-100 text-sky-800 border-sky-300',
      'bg-amber-100 text-amber-900 border-amber-300',
      'bg-rose-100 text-rose-800 border-rose-300'
    ];
    return (
      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border ${bgMap[score] || bgMap[0]}`}>
        {label}: {score}
      </span>
    );
  };

  // Helper text description for score
  const getScoreDesc = (type: 'debris' | 'calculus', score: number) => {
    if (type === 'debris') {
      if (score === 0) return '0: Tidak ada debris / pewarnaan';
      if (score === 1) return '1: Debris lunak ≤ 1/3 permukaan';
      if (score === 2) return '2: Debris lunak 1/3 - 2/3 permukaan';
      return '3: Debris lunak > 2/3 permukaan gigi';
    } else {
      if (score === 0) return '0: Tidak ada karang gigi (kalkulus)';
      if (score === 1) return '1: Kalkulus supragingival ≤ 1/3';
      if (score === 2) return '2: Kalkulus supragingival 1/3 - 2/3 / subgingival';
      return '3: Kalkulus supragingival > 2/3 / melingkar subgingival pekat';
    }
  };

  // Chart data for history
  const chartData = useMemo(() => {
    return patientHistory.map((item, idx) => {
      const itemDi = item.debrisIndex ?? 0;
      const itemCi = item.calculusIndex ?? 0;
      const itemOhis = item.ohisScore ?? parseFloat((itemDi + itemCi).toFixed(2));
      return {
        session: item.tanggalInput || `Exam #${idx + 1}`,
        'OHI-S Total': itemOhis,
        'Debris (DI-S)': itemDi,
        'Kalkulus (CI-S)': itemCi,
      };
    });
  }, [patientHistory]);

  const handleCopyCard = () => {
    if (!activeRespondent) return;
    const summary = `
[DENTASYNC - KARTU KESEHATAN GIGI PASIEN]
Nama: ${activeRespondent.nama} (${activeRespondent.jenisKelamin}, ${activeRespondent.umur} TH)
NIK: ${activeRespondent.nik || '-'}
Tanggal Exam: ${activeRespondent.tanggalInput || 'Terbaru'}

[SKOR OHI-S 6 SEXTAN]
- S1 (16 Bukal): Debris ${activeSextants.s1.debrisScore}, Kalkulus ${activeSextants.s1.calculusScore}
- S2 (11 Labial): Debris ${activeSextants.s2.debrisScore}, Kalkulus ${activeSextants.s2.calculusScore}
- S3 (26 Bukal): Debris ${activeSextants.s3.debrisScore}, Kalkulus ${activeSextants.s3.calculusScore}
- S4 (36 Lingual): Debris ${activeSextants.s4.debrisScore}, Kalkulus ${activeSextants.s4.calculusScore}
- S5 (31 Labial): Debris ${activeSextants.s5.debrisScore}, Kalkulus ${activeSextants.s5.calculusScore}
- S6 (46 Lingual): Debris ${activeSextants.s6.debrisScore}, Kalkulus ${activeSextants.s6.calculusScore}

Indeks Debris (DI-S): ${debrisIndex}
Indeks Kalkulus (CI-S): ${calculusIndex}
Total Skor OHI-S: ${ohisScore} (${ohisInfo.category})
Status Karies: ${activeRespondent.statusKaries || 'Bebas Karies'}
Gingivitis: ${activeRespondent.gingivitis ? 'Ya (Radang)' : 'Tidak (Sehat)'}
Risiko Karies: ${activeRespondent.risikoKaries || 'Rendah'}
Rencana Perawatan: ${activeRespondent.rencanaPerawatan || 'Evaluasi berkala'}
    `.trim();

    navigator.clipboard.writeText(summary);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2500);
  };

  const handleDownloadPDFCard = () => {
    if (!activeRespondent) return;
    const doc = new jsPDF();

    // Header
    doc.setFillColor(79, 70, 229); // Indigo 600
    doc.rect(0, 0, 210, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('KARTU PEMERIKSAAN KEBERSIHAN GIGI (OHI-S)', 105, 14, { align: 'center' });
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('DentaSync - Sistem Rekam Medis & Kesehatan Gigi Terintegrasi', 105, 22, { align: 'center' });

    // Patient Identity
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('IDENTITAS PASIEN', 15, 42);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Nama Lengkap   : ${activeRespondent.nama}`, 15, 50);
    doc.text(`NIK / Identity : ${activeRespondent.nik || '-'}`, 15, 56);
    doc.text(`Umur / Gender  : ${activeRespondent.umur} Tahun (${activeRespondent.jenisKelamin})`, 15, 62);
    doc.text(`Wilayah/Sekolah: ${activeRespondent.sekolah || activeRespondent.wilayah || 'Umum'}`, 15, 68);
    doc.text(`Tgl Pemeriksaan: ${activeRespondent.tanggalInput || 'Terbaru'}`, 15, 74);

    // OHI-S Scores Box
    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(120, 38, 75, 40, 3, 3, 'FD');

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('RINGKASAN SKOR OHI-S', 125, 46);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Debris Index (DI-S)  : ${debrisIndex} / 3.0`, 125, 54);
    doc.text(`Calculus Index (CI-S): ${calculusIndex} / 3.0`, 125, 60);
    doc.setFont('helvetica', 'bold');
    doc.text(`SKOR TOTAL OHI-S    : ${ohisScore} / 6.0`, 125, 67);
    doc.text(`KATEGORI            : ${ohisInfo.category.toUpperCase()}`, 125, 73);

    // 6 Sextants Breakdown
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('SKOR DEBRIS & KALKULUS PER 6 SEXTAN GIGI INDEKS', 15, 88);

    doc.setFillColor(241, 245, 249);
    doc.rect(15, 93, 180, 42, 'F');
    doc.setDrawColor(203, 213, 225);
    doc.rect(15, 93, 180, 42, 'S');

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('RAHANG ATAS (Upper Arch)', 20, 100);
    doc.setFont('helvetica', 'normal');
    doc.text(`Sextan 1 (Gigi 16 - Bukal)  : Debris = ${activeSextants.s1.debrisScore} | Kalkulus = ${activeSextants.s1.calculusScore}`, 20, 106);
    doc.text(`Sextan 2 (Gigi 11 - Labial) : Debris = ${activeSextants.s2.debrisScore} | Kalkulus = ${activeSextants.s2.calculusScore}`, 20, 112);
    doc.text(`Sextan 3 (Gigi 26 - Bukal)  : Debris = ${activeSextants.s3.debrisScore} | Kalkulus = ${activeSextants.s3.calculusScore}`, 20, 118);

    doc.setFont('helvetica', 'bold');
    doc.text('RAHANG BAWAH (Lower Arch)', 110, 100);
    doc.setFont('helvetica', 'normal');
    doc.text(`Sextan 6 (Gigi 46 - Lingual): Debris = ${activeSextants.s6.debrisScore} | Kalkulus = ${activeSextants.s6.calculusScore}`, 110, 106);
    doc.text(`Sextan 5 (Gigi 31 - Labial) : Debris = ${activeSextants.s5.debrisScore} | Kalkulus = ${activeSextants.s5.calculusScore}`, 110, 112);
    doc.text(`Sextan 4 (Gigi 36 - Lingual): Debris = ${activeSextants.s4.debrisScore} | Kalkulus = ${activeSextants.s4.calculusScore}`, 110, 118);

    // Clinical Indicators
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('INDIKATOR KLINIS & REKOMENDASI PERAWATAN', 15, 145);

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`• Status Karies Gigi    : ${activeRespondent.statusKaries || 'Bebas Karies'}`, 15, 153);
    doc.text(`• Gingivitis (Radang)  : ${activeRespondent.gingivitis ? 'Ya (Berdarah)' : 'Tidak (Sehat)'}`, 15, 160);
    doc.text(`• Tingkat Risiko Karies: ${activeRespondent.risikoKaries || 'Rendah'}`, 15, 167);
    doc.text(`• Rencana Perawatan    : ${activeRespondent.rencanaPerawatan || 'Evaluasi rutin 6 bulan sekali'}`, 15, 174);
    if (activeRespondent.catatanPemeriksaan) {
      doc.text(`• Catatan Operator     : ${activeRespondent.catatanPemeriksaan}`, 15, 181);
    }

    // Recommendation Note
    doc.setFillColor(238, 242, 255);
    doc.roundedRect(15, 192, 180, 20, 2, 2, 'F');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(49, 46, 129);
    doc.text(`Rekomendasi: ${ohisInfo.recommendation}`, 20, 204);

    // Footer
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Dicetak otomatis via DentaSync pada ${new Date().toLocaleDateString('id-ID')}`, 105, 280, { align: 'center' });

    doc.save(`Kartu_OHIS_${activeRespondent.nama.replace(/\s+/g, '_')}.pdf`);
  };

  const isOperatorOrAdmin = userRole === 'admin' || userRole === 'data_entry' || userRole === 'analyst' || !userRole;

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Title */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-indigo-700/50">
        <div className="flex items-center gap-3.5">
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-md border border-white/20 shrink-0">
            <Award className="w-7 h-7 text-amber-300 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950">
                Standar OHI-S & 6 Sextan
              </span>
              <span className="text-xs text-indigo-200 font-medium">
                Sistem Rekam Medis Kebersihan Gigi
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black mt-1 tracking-tight">
              Kartu Pemeriksaan Kebersihan Gigi Pasien
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isOperatorOrAdmin && activeRespondent && (
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-black transition cursor-pointer flex items-center gap-2 shadow-lg hover:scale-105"
              id="btn-edit-ohis-card"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Sextan & Indikator</span>
            </button>
          )}

          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition cursor-pointer border border-white/20"
            >
              Tutup Kartu
            </button>
          )}
        </div>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Sidebar: Quick Patient Selector */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-5 rounded-3xl bg-white/80 border border-white shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <User className="w-4 h-4 text-indigo-600" />
                <span>Pilih Pasien Responden ({filteredRespondents.length})</span>
              </h3>
            </div>

            {/* Search Box */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama, NIK, atau lokasi..."
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            {/* Patient List */}
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {filteredRespondents.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 font-medium">
                  Tidak ada data responden ditemukan.
                </div>
              ) : (
                filteredRespondents.map((r) => {
                  const isSelected = r.id === selectedRespondentId;
                  const rScore = r.ohisScore ?? ((r.debrisIndex ?? 0) + (r.calculusIndex ?? 0));
                  const rCat = getOhisCategoryInfo(rScore);

                  return (
                    <button
                      key={r.id}
                      onClick={() => setSelectedRespondentId(r.id!)}
                      className={`w-full text-left p-3 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected 
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' 
                          : 'bg-slate-50/80 hover:bg-white text-slate-800 border-slate-200/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className={`text-xs font-extrabold truncate ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                          {r.nama}
                        </p>
                        <p className={`text-[10px] mt-0.5 truncate ${isSelected ? 'text-indigo-200' : 'text-slate-500'}`}>
                          {r.umur} TH • {r.jenisKelamin} • {r.sekolah || r.wilayah || 'Umum'}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border ${
                          isSelected 
                            ? 'bg-white/20 text-white border-white/30' 
                            : rCat.badgeBg
                        }`}>
                          {rCat.category}
                        </span>
                        <p className={`text-[10px] font-mono mt-1 ${isSelected ? 'text-indigo-100' : 'text-slate-600'}`}>
                          OHI-S: {rScore}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Main Panel: Digital Health Card & 6 Sextants Detail */}
        <div className="lg:col-span-8 space-y-6">
          {activeRespondent ? (
            <>
              {/* DIGITAL HEALTH CARD CONTAINER */}
              <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-white via-slate-50/50 to-indigo-50/30 border-2 border-indigo-100 shadow-xl space-y-6 relative overflow-hidden">
                
                {/* Background Watermark/Badge */}
                <div className="absolute -right-8 -top-8 w-40 h-40 bg-indigo-500/5 rounded-full pointer-events-none"></div>

                {/* Card Header & Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-indigo-600 text-white rounded-2xl shadow-md">
                      <Stethoscope className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase text-indigo-700 tracking-wider">
                          Kartu Kesehatan Gigi Pasien
                        </span>
                        <span className="text-xs text-slate-400 font-mono">
                          ID: {activeRespondent.id?.substring(0, 8) || 'N/A'}
                        </span>
                      </div>
                      <h3 className="text-xl font-black text-slate-900 mt-0.5">
                        {activeRespondent.nama}
                      </h3>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isOperatorOrAdmin && (
                      <button
                        onClick={() => setIsEditModalOpen(true)}
                        className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer transition shadow-sm"
                        title="Edit Data Sextan & Indikator"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Kartu</span>
                      </button>
                    )}

                    <button
                      onClick={handleCopyCard}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition border border-slate-300"
                      title="Salin Ringkasan"
                    >
                      {copiedToast ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                      <span>{copiedToast ? 'Tersalin!' : 'Salin'}</span>
                    </button>

                    <button
                      onClick={handleDownloadPDFCard}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center gap-1.5 cursor-pointer transition shadow-md"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Cetak PDF</span>
                    </button>
                  </div>
                </div>

                {/* Patient Profile Sub-bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-white/80 border border-slate-200/80 shadow-xs text-xs">
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase">NIK / No. ID</span>
                    <p className="font-extrabold text-slate-800 mt-0.5">{activeRespondent.nik || '-'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase">Umur / Gender</span>
                    <p className="font-extrabold text-slate-800 mt-0.5">{activeRespondent.umur} TH ({activeRespondent.jenisKelamin})</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase">Lokasi / Wilayah</span>
                    <p className="font-extrabold text-slate-800 mt-0.5 line-clamp-1">{activeRespondent.sekolah || activeRespondent.wilayah || 'Umum'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase">Tgl Pemeriksaan</span>
                    <p className="font-extrabold text-slate-800 mt-0.5">{activeRespondent.tanggalInput || 'Terbaru'}</p>
                  </div>
                </div>

                {/* 6 SEXTANTS SPREAD DIAGRAM SECTION */}
                <div className="space-y-3 p-5 rounded-2xl bg-white border border-indigo-100 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-indigo-950 flex items-center gap-2">
                      <Grid className="w-4 h-4 text-indigo-600" />
                      <span>Hasil Pemeriksaan 6 Sextan Gigi Indeks (OHI-S)</span>
                    </h4>
                    {isOperatorOrAdmin && (
                      <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                        Editable oleh Admin & Operator
                      </span>
                    )}
                  </div>

                  {/* Highest Plaque Alert Banner for Clinicians */}
                  {highestSextantKeys.size > 0 && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 text-[11px] font-medium shadow-2xs">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        <strong>Sorotan Klinis Dokter:</strong> Sextan berbingkai merah menandakan area dengan akumulasi plak/kalkulus paling tinggi yang menjadi fokus instruksi edukasi.
                      </span>
                    </div>
                  )}

                  {/* Helper for rendering individual sextant card with conditional highlight */}
                  {(() => {
                    const renderCard = (key: 's1' | 's2' | 's3' | 's4' | 's5' | 's6', title: string, tooth: string, surface: string) => {
                      const detail = activeSextants[key];
                      const isHighest = highestSextantKeys.has(key);
                      const dScore = detail?.debrisScore ?? 0;
                      const cScore = detail?.calculusScore ?? 0;
                      const pPercent = ('plaquePercent' in detail && typeof (detail as any).plaquePercent === 'number') ? (detail as any).plaquePercent : undefined;

                      return (
                        <div 
                          key={key}
                          className={`p-3 rounded-xl transition-all relative space-y-1.5 ${
                            isHighest 
                              ? 'bg-rose-50/90 border-2 border-rose-400 shadow-md ring-2 ring-rose-300/40' 
                              : 'bg-slate-50 border border-slate-200'
                          }`}
                        >
                          {isHighest && (
                            <div className="flex items-center gap-1 bg-rose-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full w-max shadow-xs">
                              <AlertTriangle className="w-2.5 h-2.5" />
                              <span>Plak / Debris Kritis</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between text-[10px] font-extrabold text-slate-700">
                            <span className={isHighest ? 'text-rose-950 font-black' : ''}>
                              {title}: Gigi {tooth}
                            </span>
                            <span className={isHighest ? 'text-rose-700 font-bold' : 'text-slate-400'}>
                              {surface}
                            </span>
                          </div>
                          <div className="flex flex-col gap-1">
                            {renderScoreBadge('Debris', dScore)}
                            {renderScoreBadge('Kalkulus', cScore)}
                            {pPercent !== undefined && (
                              <span className={`px-2 py-0.5 rounded-lg text-[9px] font-extrabold border ${
                                pPercent >= 45 
                                  ? 'bg-rose-100 text-rose-900 border-rose-300' 
                                  : pPercent >= 20 
                                  ? 'bg-amber-100 text-amber-900 border-amber-300' 
                                  : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              }`}>
                                Plak: {pPercent}%
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    };

                    return (
                      <>
                        {/* Upper Arch (Rahang Atas: S1, S2, S3) */}
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">
                            RAHANG ATAS (Upper Arch)
                          </p>
                          <div className="grid grid-cols-3 gap-3">
                            {renderCard('s1', 'S1', '16', 'Bukal')}
                            {renderCard('s2', 'S2', '11', 'Labial')}
                            {renderCard('s3', 'S3', '26', 'Bukal')}
                          </div>
                        </div>

                        {/* Lower Arch (Rahang Bawah: S6, S5, S4) */}
                        <div className="space-y-1.5 pt-2">
                          <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">
                            RAHANG BAWAH (Lower Arch)
                          </p>
                          <div className="grid grid-cols-3 gap-3">
                            {renderCard('s6', 'S6', '46', 'Lingual')}
                            {renderCard('s5', 'S5', '31', 'Labial')}
                            {renderCard('s4', 'S4', '36', 'Lingual')}
                          </div>
                        </div>
                      </>
                    );
                  })()}

                </div>

                {/* AUTOMATED HYGIENE ADVICE PER SEXTANT */}
                {(() => {
                  const adviceData = generateSextantHygieneAdvice(activeSextants);
                  return (
                    <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3 shadow-xs">
                      <div className="flex items-center justify-between pb-2 border-b border-amber-200/60">
                        <h4 className="text-xs font-black uppercase tracking-wider text-amber-950 flex items-center gap-2">
                          <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>Saran Kebersihan Gigi Otomatis (Berbasis Sextan)</span>
                        </h4>
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-100/80 px-2.5 py-0.5 rounded-full border border-amber-200">
                          Rekomendasi Terfokus
                        </span>
                      </div>

                      <p className="text-xs font-medium text-amber-900 leading-relaxed italic">
                        "{adviceData.overallSummary}"
                      </p>

                      <div className="space-y-2 pt-1">
                        {adviceData.sextantAdvices.map((sa, idx) => (
                          <div 
                            key={idx} 
                            className={`p-2.5 rounded-xl border text-xs font-medium flex items-start gap-2.5 ${
                              sa.priority === 'tinggi' 
                                ? 'bg-rose-50/80 border-rose-200 text-rose-950 font-semibold' 
                                : sa.priority === 'sedang' 
                                ? 'bg-amber-50 border-amber-200 text-amber-900' 
                                : 'bg-white/80 border-slate-200 text-slate-700'
                            }`}
                          >
                            <ArrowRight className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                              sa.priority === 'tinggi' ? 'text-rose-600' : sa.priority === 'sedang' ? 'text-amber-600' : 'text-slate-400'
                            }`} />
                            <div className="space-y-0.5">
                              <span className="font-extrabold text-[11px] block">{sa.sextantName}</span>
                              <p className="text-[11px] leading-snug">{sa.advice}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* MAIN OHI-S & PLAQUE INDICATOR METRICS */}
                <div className="space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-indigo-600" />
                    <span>Total Indikator OHI-S & Ringkasan Klinis</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    
                    {/* Gauge 1: Total OHI-S Score */}
                    <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-slate-500">
                          Skor OHI-S Total
                        </span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase border ${ohisInfo.badgeBg}`}>
                          {ohisInfo.category}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black text-slate-900 font-mono">
                          {ohisScore}
                        </span>
                        <span className="text-xs font-bold text-slate-400">/ 6.0</span>
                      </div>

                      {/* Visual Range Indicator Bar */}
                      <div className="space-y-1">
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden flex">
                          <div className="h-full bg-emerald-500" style={{ width: '20%' }} title="Baik (0.0-1.2)"></div>
                          <div className="h-full bg-amber-400" style={{ width: '30%' }} title="Sedang (1.3-3.0)"></div>
                          <div className="h-full bg-rose-500" style={{ width: '50%' }} title="Buruk (3.1-6.0)"></div>
                        </div>
                        <div className="flex justify-between text-[9px] font-bold text-slate-400">
                          <span>0.0 (Baik)</span>
                          <span>3.0</span>
                          <span>6.0 (Buruk)</span>
                        </div>
                      </div>
                    </div>

                    {/* Gauge 2: Debris Index (DI-S) */}
                    <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-sky-700">
                          Debris Index (DI-S)
                        </span>
                        <span className="text-[10px] font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
                          Rata-Rata Debris
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black text-sky-950 font-mono">
                          {debrisIndex}
                        </span>
                        <span className="text-xs font-bold text-slate-400">/ 3.0</span>
                      </div>

                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div 
                          className="h-full bg-sky-500 transition-all duration-500"
                          style={{ width: `${(debrisIndex / 3) * 100}%` }}
                        ></div>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium">
                        {debrisIndex === 0 ? 'Bebas debris' : debrisIndex <= 1 ? 'Debris ≤ 1/3 permukaan' : debrisIndex <= 2 ? 'Debris 1/3 - 2/3' : 'Debris > 2/3 permukaan'}
                      </p>
                    </div>

                    {/* Gauge 3: Calculus Index (CI-S) */}
                    <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-amber-700">
                          Calculus Index (CI-S)
                        </span>
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                          Karang Gigi
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black text-amber-950 font-mono">
                          {calculusIndex}
                        </span>
                        <span className="text-xs font-bold text-slate-400">/ 3.0</span>
                      </div>

                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div 
                          className="h-full bg-amber-500 transition-all duration-500"
                          style={{ width: `${(calculusIndex / 3) * 100}%` }}
                        ></div>
                      </div>
                      <p className="text-[10px] text-slate-500 font-medium">
                        {calculusIndex === 0 ? 'Bebas kalkulus' : calculusIndex <= 1 ? 'Supragingival ≤ 1/3' : calculusIndex <= 2 ? 'Supragingival 1/3 - 2/3 / subgingival' : 'Supragingival > 2/3 / subgingival pekat'}
                      </p>
                    </div>

                  </div>
                </div>

                {/* CLINICAL INDICATORS BADGES & SUMMARY */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-white border border-slate-200 shadow-xs text-xs">
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase">Status Karies</span>
                    <p className={`font-extrabold mt-0.5 ${activeRespondent.statusKaries === 'Ada Karies' ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {activeRespondent.statusKaries || 'Bebas Karies'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase">Gingivitis (Radang Gusi)</span>
                    <p className={`font-extrabold mt-0.5 ${activeRespondent.gingivitis ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {activeRespondent.gingivitis ? 'Ya (Gusi Berdarah)' : 'Tidak (Gusi Sehat)'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase">Tingkat Risiko Karies</span>
                    <p className="font-extrabold text-slate-800 mt-0.5">{activeRespondent.risikoKaries || 'Rendah'}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase">Status Rujukan</span>
                    <p className={`font-extrabold mt-0.5 ${activeRespondent.tindakLanjut?.perluDirujuk ? 'text-amber-600' : 'text-slate-600'}`}>
                      {activeRespondent.tindakLanjut?.perluDirujuk ? 'Perlu Dirujuk' : 'Tidak Perlu Rujukan'}
                    </p>
                  </div>
                </div>

                {/* RECOMMENDATIONS & CARE PLAN */}
                <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-100 space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                    <span>Rekomendasi Perawatan & Catatan Operator</span>
                  </h4>
                  <p className="text-xs text-indigo-900 font-semibold">
                    • {ohisInfo.recommendation}
                  </p>
                  {activeRespondent.rencanaPerawatan && (
                    <p className="text-xs text-indigo-900 font-medium">
                      • Rencana Perawatan Tambahan: <strong className="text-slate-900">{activeRespondent.rencanaPerawatan}</strong>
                    </p>
                  )}
                  {activeRespondent.catatanPemeriksaan && (
                    <p className="text-xs text-indigo-900 font-medium">
                      • Catatan Operator: <span className="text-slate-800 italic">{activeRespondent.catatanPemeriksaan}</span>
                    </p>
                  )}
                </div>

              </div>

              {/* HISTORICAL EXAMINATION TRACKING & TREND GRAPH */}
              <div className="p-6 rounded-3xl bg-white/90 border border-white shadow-lg space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-100 text-indigo-800">
                        Rekam Medis Kebersihan Gigi
                      </span>
                      <span className="text-xs text-slate-500 font-semibold">
                        Total {patientHistory.length} Pemeriksaan
                      </span>
                    </div>
                    <h3 className="text-base font-black text-slate-900 mt-1 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-indigo-600" />
                      <span>Tren & Riwayat Pemeriksaan OHI-S Pasien</span>
                    </h3>
                  </div>
                </div>

                {/* Historical Trend Chart */}
                {patientHistory.length > 1 ? (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-xs font-bold text-slate-700">Grafik Perkembangan Skor OHI-S & Indeks Plak:</p>
                    <div className="h-64 w-full pt-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="session" tick={{ fontSize: 11 }} />
                          <YAxis domain={[0, 6]} tick={{ fontSize: 11 }} />
                          <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                          <Legend wrapperStyle={{ fontSize: '12px' }} />
                          <Area type="monotone" dataKey="OHI-S Total" stroke="#6366f1" fill="#818cf8" fillOpacity={0.2} strokeWidth={3} />
                          <Line type="monotone" dataKey="Debris (DI-S)" stroke="#0284c7" strokeWidth={2} />
                          <Line type="monotone" dataKey="Kalkulus (CI-S)" stroke="#d97706" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium flex items-center gap-2">
                    <Info className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Hanya terdapat 1 kali data pemeriksaan. Grafik tren akan muncul secara otomatis saat pasien melakukan kontrol/pemeriksaan ulang berikutnya.</span>
                  </div>
                )}

                {/* Examination History Table */}
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                        <th className="p-3">Tanggal Exam</th>
                        <th className="p-3">Debris (DI-S)</th>
                        <th className="p-3">Calculus (CI-S)</th>
                        <th className="p-3">Total OHI-S</th>
                        <th className="p-3">Kategori</th>
                        <th className="p-3">Status Karies</th>
                        <th className="p-3">Operator</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                      {patientHistory.map((item, idx) => {
                        const itemDi = item.debrisIndex ?? 0;
                        const itemCi = item.calculusIndex ?? 0;
                        const itemScore = item.ohisScore ?? parseFloat((itemDi + itemCi).toFixed(2));
                        const itemCat = getOhisCategoryInfo(itemScore);

                        return (
                          <tr key={item.id || idx} className="hover:bg-slate-50 transition">
                            <td className="p-3 font-bold text-indigo-950">
                              {item.tanggalInput || 'Terbaru'}
                            </td>
                            <td className="p-3 font-mono">{itemDi}</td>
                            <td className="p-3 font-mono">{itemCi}</td>
                            <td className="p-3 font-mono font-bold text-slate-900">{itemScore}</td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${itemCat.badgeBg}`}>
                                {itemCat.category}
                              </span>
                            </td>
                            <td className="p-3">
                              {item.statusKaries || 'Bebas Karies'}
                            </td>
                            <td className="p-3 text-slate-500">
                              {item.createdBy ? item.createdBy.split('@')[0] : 'Operator'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

              </div>
            </>
          ) : (
            <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
              <User className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-700">Tidak ada pasien terpilih</p>
              <p className="text-xs text-slate-500">Pilih salah satu nama pasien di panel sebelah kiri untuk menampilkan Kartu Pemeriksaan Kebersihan Gigi.</p>
            </div>
          )}
        </div>

      </div>

      {/* EDIT MODAL FOR ADMIN & OPERATOR: 6 SEXTANTS & INDICATOR SELECTIONS */}
      {isEditModalOpen && activeRespondent && editSextants && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-4xl my-8 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-amber-500 text-slate-950 rounded-2xl shadow-md">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    Edit Kartu Pemeriksaan & 6 Sextan Gigi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pasien: <strong className="text-indigo-900">{activeRespondent.nama}</strong> ({activeRespondent.nik || 'No NIK'})
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* LIVE SCORE CALCULATION SUMMARY PREVIEW */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-900 to-slate-900 text-white flex flex-wrap items-center justify-between gap-4 shadow-md">
              <div>
                <span className="text-[10px] font-black uppercase text-amber-300 tracking-wider">
                  Hasil Kalkulasi Otomatis (Real-time OHI-S)
                </span>
                <div className="flex items-baseline gap-3 mt-0.5">
                  <span className="text-2xl font-black font-mono">
                    OHI-S: {liveEditStats.ohis}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-black uppercase ${
                    liveEditStats.category === 'Baik' ? 'bg-emerald-400 text-slate-950' : liveEditStats.category === 'Sedang' ? 'bg-amber-400 text-slate-950' : 'bg-rose-500 text-white'
                  }`}>
                    {liveEditStats.category}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono font-bold text-slate-300">
                <p>DI-S (Debris): <span className="text-sky-400">{liveEditStats.di}</span></p>
                <p>CI-S (Kalkulus): <span className="text-amber-400">{liveEditStats.ci}</span></p>
              </div>
            </div>

            {/* SECTION 1: 6 SEXTANTS DEBRIS & CALCULUS SELECTIONS */}
            <div className="space-y-4">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5 border-b border-slate-200 pb-2">
                <Grid className="w-4 h-4 text-indigo-600" />
                <span>1. Pilih Skor Per Indikator 6 Sextan (Greene & Vermillion)</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(['s1', 's2', 's3', 's6', 's5', 's4'] as Array<keyof OhisSextants>).map((key) => {
                  const s = editSextants[key];
                  return (
                    <div key={key} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">
                          {s.sextantName} (Gigi #{s.toothCode})
                        </span>
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                          Permukaan {s.surface}
                        </span>
                      </div>

                      {/* Debris Score Selector */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-sky-800">
                          Skor Debris (DI): {s.debrisScore}
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[0, 1, 2, 3].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => {
                                setEditSextants(prev => prev ? {
                                  ...prev,
                                  [key]: { ...prev[key], debrisScore: val }
                                } : null);
                              }}
                              className={`py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                                s.debrisScore === val
                                  ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                                  : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                              }`}
                              title={getScoreDesc('debris', val)}
                            >
                              Skor {val}
                            </button>
                          ))}
                        </div>
                        <p className="text-[9px] text-slate-500 italic">
                          {getScoreDesc('debris', s.debrisScore)}
                        </p>
                      </div>

                      {/* Calculus Score Selector */}
                      <div className="space-y-1 pt-1">
                        <label className="text-[10px] font-black uppercase text-amber-800">
                          Skor Kalkulus (CI): {s.calculusScore}
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[0, 1, 2, 3].map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => {
                                setEditSextants(prev => prev ? {
                                  ...prev,
                                  [key]: { ...prev[key], calculusScore: val }
                                } : null);
                              }}
                              className={`py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                                s.calculusScore === val
                                  ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                                  : 'bg-white text-slate-700 hover:bg-slate-100 border-slate-200'
                              }`}
                              title={getScoreDesc('calculus', val)}
                            >
                              Skor {val}
                            </button>
                          ))}
                        </div>
                        <p className="text-[9px] text-slate-500 italic">
                          {getScoreDesc('calculus', s.calculusScore)}
                        </p>
                      </div>

                    </div>
                  );
                })}
              </div>
            </div>

            {/* SECTION 2: CLINICAL INDICATORS & DIAGNOSIS SELECTION */}
            <div className="space-y-4 pt-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5 border-b border-slate-200 pb-2">
                <Sliders className="w-4 h-4 text-indigo-600" />
                <span>2. Pilih Pilihan Indikator Klinis & Diagnosis</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Status Karies */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Status Karies Gigi:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditStatusKaries('Bebas Karies')}
                      className={`p-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                        editStatusKaries === 'Bebas Karies'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                      }`}
                    >
                      Bebas Karies
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditStatusKaries('Ada Karies')}
                      className={`p-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                        editStatusKaries === 'Ada Karies'
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                      }`}
                    >
                      Ada Karies
                    </button>
                  </div>
                </div>

                {/* Gingivitis */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Gingivitis (Radang Gusi):</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditGingivitis(false)}
                      className={`p-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                        !editGingivitis
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                      }`}
                    >
                      Tidak (Gusi Sehat)
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditGingivitis(true)}
                      className={`p-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                        editGingivitis
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                      }`}
                    >
                      Ya (Radang Gusi)
                    </button>
                  </div>
                </div>

                {/* Tingkat Risiko Karies */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Tingkat Risiko Karies:</label>
                  <select
                    value={editRisikoKaries}
                    onChange={(e) => setEditRisikoKaries(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Rendah">Rendah (Low Risk)</option>
                    <option value="Sedang">Sedang (Moderate Risk)</option>
                    <option value="Tinggi">Tinggi (High Risk)</option>
                  </select>
                </div>

                {/* Perlu Dirujuk */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Tindak Lanjut Rujukan:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditDirujuk(false)}
                      className={`p-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                        !editDirujuk
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                      }`}
                    >
                      Tidak Dirujuk
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditDirujuk(true)}
                      className={`p-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                        editDirujuk
                          ? 'bg-amber-500 text-slate-950 border-amber-500'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                      }`}
                    >
                      Perlu Dirujuk
                    </button>
                  </div>
                </div>

              </div>

              {/* Rencana Perawatan */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Rencana Perawatan Operator:</label>
                <input
                  type="text"
                  value={editRencanaPerawatan}
                  onChange={(e) => setEditRencanaPerawatan(e.target.value)}
                  placeholder="Contoh: Pembersihan karang gigi (Scaling), Aplikasi Topical Fluoride, dll."
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Catatan Operator */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700">Catatan & Diagnosis Pemeriksaan:</label>
                <textarea
                  value={editCatatan}
                  onChange={(e) => setEditCatatan(e.target.value)}
                  rows={2}
                  placeholder="Catatan tambahan operator medis..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-800 bg-white focus:ring-2 focus:ring-indigo-500"
                />
              </div>

            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveCardEdit}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs transition cursor-pointer flex items-center gap-2 shadow-lg hover:scale-105"
                id="btn-save-ohis-card"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Perubahan Kartu</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
