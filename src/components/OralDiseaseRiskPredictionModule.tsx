import { useState, useMemo } from 'react';
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts';
import {
  ShieldAlert, Activity, AlertTriangle, CheckCircle2, Search,
  Users, Sparkles, Filter, FileText, ArrowUpRight, TrendingUp,
  BrainCircuit, ChevronRight, RefreshCw, Stethoscope, Zap,
  Award, Layers, Check, FileSpreadsheet, FileDown, Sliders
} from 'lucide-react';
import { RespondentData } from '../types';
import {
  analyzePopulationRisk,
  predictPatientRisk,
  PatientRiskPrediction
} from '../lib/riskPredictionEngine';
import { exportToPdf, exportToExcel } from '../lib/surveyEngine';

interface OralDiseaseRiskPredictionModuleProps {
  respondents: RespondentData[];
}

export default function OralDiseaseRiskPredictionModule({ respondents }: OralDiseaseRiskPredictionModuleProps) {
  // Active Tab View: 'overview' | 'patients' | 'simulator'
  const [subTab, setSubTab] = useState<'overview' | 'patients' | 'simulator'>('overview');

  // Selected Patient for Individual Deep-Dive
  const [selectedPatientKey, setSelectedPatientKey] = useState<string>('');
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [urgencyFilter, setUrgencyFilter] = useState<string>('all');

  // Interactive Simulator States
  const [simOhis, setSimOhis] = useState<number>(2.4);
  const [simDmft, setSimDmft] = useState<number>(3);
  const [simCalculus, setSimCalculus] = useState<number>(1.2);
  const [simGingivitis, setSimGingivitis] = useState<boolean>(true);
  const [simAge, setSimAge] = useState<number>(35);

  // Analyze Population Data
  const popSummary = useMemo(() => {
    return analyzePopulationRisk(respondents);
  }, [respondents]);

  // Default select first high-risk patient if available
  useMemo(() => {
    if (!selectedPatientKey && popSummary.priorityPatientsList.length > 0) {
      setSelectedPatientKey(popSummary.priorityPatientsList[0].patientId);
    }
  }, [popSummary, selectedPatientKey]);

  // Get currently selected patient prediction
  const activePatientPrediction = useMemo(() => {
    if (!selectedPatientKey) return popSummary.priorityPatientsList[0] || null;
    return popSummary.priorityPatientsList.find(p => p.patientId === selectedPatientKey) || popSummary.priorityPatientsList[0] || null;
  }, [selectedPatientKey, popSummary]);

  // Compute Simulated Risk for "What-If" Analysis
  const simulatedPrediction = useMemo(() => {
    const dummyPatient: RespondentData = {
      nama: 'Simulasi Pasien',
      tanggalInput: new Date().toISOString().split('T')[0],
      jenisKelamin: 'Perempuan',
      umur: simAge,
      kelompokUmur: simAge < 10 ? '5-10' : simAge < 18 ? '10-18' : simAge < 60 ? '18-60' : '60+',
      pendidikan: 'SMA',
      pekerjaan: 'PEGAWAI SWASTA',
      ohisScore: simOhis,
      debrisIndex: Math.max(0, simOhis - simCalculus),
      calculusIndex: simCalculus,
      dmft: simDmft,
      deft: 0,
      gingivitis: simGingivitis,
      statusKaries: simDmft > 0 ? 'Ada Karies' : 'Bebas Karies',
      mukosa: { gusiBerdarah: simGingivitis, lesiMukosaOral: false },
      gigiSulung: {
        sehat: 0, karies: 0, dicabutKaries: 0, tumpatanKaries: 0, tumpatanTanpaKaries: 0,
        dicabutSebabLain: 0, fissureSealant: 0, protesaCekat: 0, tidakTumbuh: 0, lainLain: 0
      },
      gigiTetap: {
        sehat: 28 - simDmft, karies: simDmft, dicabutKaries: 0, tumpatanKaries: 0, tumpatanTanpaKaries: 0,
        dicabutSebabLain: 0, fissureSealant: 0, protesaCekat: 0, tidakTumbuh: 0, lainLain: 0
      },
      tindakLanjut: {
        perluPerawatanSegera: simDmft > 0,
        perluPerawatanTidakSegera: false,
        perluDirujuk: false,
        dirujukKe: 'puskesmas'
      },
      createdBy: 'Simulator',
      createdAt: new Date().toISOString()
    };
    return predictPatientRisk(dummyPatient);
  }, [simOhis, simDmft, simCalculus, simGingivitis, simAge]);

  // Filtered Patient List for Priority Action Matrix Table
  const filteredPriorityPatients = useMemo(() => {
    return popSummary.priorityPatientsList.filter(p => {
      // Search
      if (searchFilter.trim()) {
        const q = searchFilter.toLowerCase();
        const matchNama = p.nama.toLowerCase().includes(q);
        const matchNik = p.nik?.toLowerCase().includes(q);
        if (!matchNama && !matchNik) return false;
      }
      // Urgency Filter
      if (urgencyFilter !== 'all') {
        if (urgencyFilter === 'critical' && p.compositeRiskScore < 70) return false;
        if (urgencyFilter === 'high' && (p.compositeRiskScore < 50 || p.compositeRiskScore >= 70)) return false;
        if (urgencyFilter === 'medium' && (p.compositeRiskScore < 30 || p.compositeRiskScore >= 50)) return false;
        if (urgencyFilter === 'low' && p.compositeRiskScore >= 30) return false;
      }
      return true;
    });
  }, [popSummary, searchFilter, urgencyFilter]);

  if (respondents.length === 0) {
    return (
      <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-3xl space-y-2">
        <BrainCircuit className="w-10 h-10 text-slate-400 mx-auto animate-pulse" />
        <h4 className="text-sm font-extrabold text-slate-800">Membutuhkan Data Pemeriksaan Responden</h4>
        <p className="text-xs text-slate-500">
          Silakan input data pemeriksaan pasien terlebih dahulu untuk mengaktifkan modul prediksi risiko penyakit mulut.
        </p>
      </div>
    );
  }

  // Data for Donut Chart (Distribution)
  const pieData = [
    { name: 'Rendah / Sangat Baik', value: popSummary.distribution.lowRiskCount, color: '#10b981' },
    { name: 'Risiko Sedang', value: popSummary.distribution.mediumRiskCount, color: '#f59e0b' },
    { name: 'Risiko Tinggi', value: popSummary.distribution.highRiskCount, color: '#f97316' },
    { name: 'Risiko Kritis', value: popSummary.distribution.criticalRiskCount, color: '#f43f5e' },
  ].filter(d => d.value > 0);

  // Data for Disease High Risk Bar Chart
  const diseaseBreakdownData = [
    { name: 'Karies Lanjutan', jumlah: popSummary.highRiskDiseaseBreakdown.highCariesRiskCount, fill: '#ef4444' },
    { name: 'Penyakit Periodontal', jumlah: popSummary.highRiskDiseaseBreakdown.highPeriodontalRiskCount, fill: '#f59e0b' },
    { name: 'Kehilangan Gigi', jumlah: popSummary.highRiskDiseaseBreakdown.highToothLossRiskCount, fill: '#8b5cf6' },
    { name: 'Stomatitis & Lesi', jumlah: popSummary.highRiskDiseaseBreakdown.highStomatitisRiskCount, fill: '#0284c7' },
  ];

  const handlePrintRiskPdf = () => {
    exportToPdf(respondents, 'Laporan Prediksi Risiko Penyakit Mulut Epidemiologi');
  };

  const handleExportRiskExcel = () => {
    exportToExcel(respondents, 'Rekap Prediksi Risiko Pasien');
  };

  return (
    <div className="glass-panel p-6 rounded-3xl border border-rose-100 bg-white/90 shadow-xl space-y-6 animate-fadeIn">
      {/* 1. MODULE TITLE & SUB-NAV TABS */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-rose-600 via-pink-600 to-indigo-600 text-white rounded-2xl shadow-md">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm md:text-base font-black text-slate-900 uppercase tracking-wider">
                Analisis Prediksi Risiko Penyakit Mulut (Predictive Oral Analytics)
              </h3>
              <span className="px-2.5 py-0.5 bg-rose-100 text-rose-900 border border-rose-300 rounded-full text-[10px] font-black uppercase">
                Statistical AI Model
              </span>
            </div>
            <p className="text-xs text-slate-600 font-medium">
              Model prediksi berbasis data historis untuk memetakan estimasi risiko karies, peradangan gusi, dan kehilangan gigi 12 bulan ke depan
            </p>
          </div>
        </div>

        {/* Action Controls & Navigation */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
            <button
              onClick={() => setSubTab('overview')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                subTab === 'overview' ? 'bg-white text-rose-950 shadow-xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-rose-600" /> Ringkasan Populasi
            </button>
            <button
              onClick={() => setSubTab('patients')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                subTab === 'patients' ? 'bg-white text-rose-950 shadow-xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5 text-indigo-600" /> Matriks Pasien
            </button>
            <button
              onClick={() => setSubTab('simulator')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                subTab === 'simulator' ? 'bg-white text-rose-950 shadow-xs font-black' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 text-cyan-600" /> Simulator Intervensi
            </button>
          </div>

          <button
            onClick={handlePrintRiskPdf}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-2xs transition flex items-center gap-1 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" /> Cetak PDF
          </button>
        </div>
      </div>

      {/* 2. HIGHLIGHT METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Analyzed */}
        <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-1 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">Total Pasien Teranalisis</span>
          <div className="text-2xl font-black text-slate-900 font-mono">
            {popSummary.totalPatientsAnalyzed} <span className="text-xs font-normal text-slate-500">orang</span>
          </div>
          <span className="text-[10px] text-slate-500 font-semibold block">Data pemeriksaan historis valid</span>
        </div>

        {/* Average Composite Risk */}
        <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/50 space-y-1 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 block">Indeks Risiko Komposit Populasi</span>
          <div className="text-2xl font-black text-amber-900 font-mono">
            {popSummary.avgCompositeScore} <span className="text-xs font-normal text-amber-700">/ 100</span>
          </div>
          <span className="text-[10px] text-amber-700 font-bold block">
            Kategori: {popSummary.avgCompositeScore >= 50 ? 'Risiko Tinggi' : popSummary.avgCompositeScore >= 30 ? 'Risiko Sedang' : 'Risiko Rendah'}
          </span>
        </div>

        {/* High Risk / Critical Patients */}
        <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/50 space-y-1 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-rose-800 block">Pasien Berisiko Tinggi & Kritis</span>
          <div className="text-2xl font-black text-rose-700 font-mono">
            {popSummary.distribution.highRiskCount + popSummary.distribution.criticalRiskCount} <span className="text-xs font-normal text-rose-600">
              ({(popSummary.distribution.highRiskPercent + popSummary.distribution.criticalRiskPercent).toFixed(1)}%)
            </span>
          </div>
          <span className="text-[10px] text-rose-700 font-bold flex items-center gap-1">
            <AlertTriangle className="w-3 h-3 text-rose-600" /> Membutuhkan Tindakan Segera
          </span>
        </div>

        {/* Primary Population Factor */}
        <div className="p-4 rounded-2xl border border-indigo-200 bg-indigo-50/50 space-y-1 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-800 block">Faktor Dominan Populasi</span>
          <div className="text-xs font-black text-indigo-950 truncate pt-1">
            {popSummary.topPopulationRiskFactors[0]?.factor || 'Tidak Ada'}
          </div>
          <span className="text-[10px] text-indigo-700 font-bold block">
            Penyebab pada {popSummary.topPopulationRiskFactors[0]?.percentage || 0}% populasi
          </span>
        </div>
      </div>

      {/* 3. SUBTAB 1: OVERVIEW & CHARTS */}
      {subTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Donut Chart: Risk Level Distribution */}
            <div className="p-5 rounded-3xl border border-slate-200 bg-white space-y-3 shadow-2xs">
              <div className="border-b border-slate-100 pb-2">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Distribusi Tingkat Risiko Penyakit Mulut Populasi
                </h4>
                <p className="text-[10px] text-slate-500">
                  Proporsi pasien berdasarkan kategori risiko kesehatan gigi 12 bulan ke depan
                </p>
              </div>

              <div className="h-64 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Bar Chart: Disease Type Breakdown */}
            <div className="p-5 rounded-3xl border border-slate-200 bg-white space-y-3 shadow-2xs">
              <div className="border-b border-slate-100 pb-2">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Prediksi Kejadian Masalah Gigi & Gusi di Masa Depan
                </h4>
                <p className="text-[10px] text-slate-500">
                  Jumlah pasien yang diprediksi mengalami risiko tinggi (&ge;50%) per kategori penyakit
                </p>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={diseaseBreakdownData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 'bold' }} stroke="#94a3b8" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#94a3b8" />
                    <Tooltip />
                    <Bar dataKey="jumlah" name="Jumlah Pasien Berisiko Tinggi" radius={[6, 6, 0, 0]}>
                      {diseaseBreakdownData.map((entry, index) => (
                        <Cell key={`bar-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Top Population Drivers List */}
          <div className="p-5 rounded-3xl border border-slate-200 bg-slate-50 space-y-3">
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-rose-600" />
              Pemicu Utama Risiko Penyakit Mulut Terbanyak di Populasi:
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {popSummary.topPopulationRiskFactors.map((tf, i) => (
                <div key={i} className="p-3 bg-white border border-slate-200 rounded-2xl space-y-1 shadow-2xs">
                  <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                    <span>Rank #{i + 1}</span>
                    <span className="text-rose-600 font-mono font-black">{tf.percentage}% Populasi</span>
                  </div>
                  <p className="font-extrabold text-slate-800 leading-snug">{tf.factor}</p>
                  <p className="text-[10px] text-slate-500">{tf.count} pasien terdampak</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. SUBTAB 2: PRIORITY PATIENT ACTION MATRIX & INDIVIDUAL RISK VIEW */}
      {(subTab === 'patients' || subTab === 'overview') && (
        <div className="space-y-6 pt-2">
          {/* Individual Deep Dive Header */}
          <div className="p-5 rounded-3xl border border-slate-200 bg-white space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-rose-600" />
                  Eksplorasi Profil & Prediksi Risiko Individu Pasien
                </h4>
                <p className="text-[10px] text-slate-500">
                  Pilih pasien untuk melihat estimasi risiko spesifik, pemicu utama, dan rencana intervensi klinis
                </p>
              </div>

              {/* Patient Selector */}
              <select
                value={selectedPatientKey}
                onChange={e => setSelectedPatientKey(e.target.value)}
                className="px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-black text-slate-800 focus:ring-2 focus:ring-rose-500 cursor-pointer max-w-xs"
              >
                {popSummary.priorityPatientsList.map(p => (
                  <option key={p.patientId} value={p.patientId}>
                    {p.nama} ({p.compositeCategory} - {p.compositeRiskScore}%)
                  </option>
                ))}
              </select>
            </div>

            {activePatientPrediction && (
              <div className="space-y-4">
                {/* Patient Header Card */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-rose-950 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-rose-300 uppercase tracking-widest block">
                      Rekam Medis & Prediksi Risiko
                    </span>
                    <h3 className="text-base font-black text-white flex items-center gap-2">
                      {activePatientPrediction.nama}
                      <span className="text-xs font-bold text-slate-300">
                        ({activePatientPrediction.umur} th, {activePatientPrediction.kelompokUmur})
                      </span>
                    </h3>
                    <p className="text-xs text-slate-300">
                      Wilayah: {activePatientPrediction.wilayah} | Tanggal Input: {activePatientPrediction.tanggalInput}
                    </p>
                  </div>

                  {/* Composite Badge */}
                  <div className="text-right">
                    <span className="text-[10px] font-black uppercase text-slate-300 block">Skor Risiko Komposit 12-Bulan</span>
                    <div className="text-3xl font-black font-mono text-amber-400">
                      {activePatientPrediction.compositeRiskScore}%
                    </div>
                    <span className="px-2.5 py-0.5 bg-rose-500/20 text-rose-200 border border-rose-400/30 rounded-full text-[10px] font-black inline-block mt-0.5">
                      {activePatientPrediction.urgencyLevel}
                    </span>
                  </div>
                </div>

                {/* 4 Disease Gauges */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Caries Risk */}
                  <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50/30 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <strong className="font-extrabold text-slate-800">Risiko Karies Gigi</strong>
                      <span className="font-mono font-black text-rose-700">{activePatientPrediction.cariesRisk.riskPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-rose-500 h-full transition-all"
                        style={{ width: `${activePatientPrediction.cariesRisk.riskPercent}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-rose-800 block">
                      Kategori: {activePatientPrediction.cariesRisk.category}
                    </span>
                  </div>

                  {/* Periodontal Risk */}
                  <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/30 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <strong className="font-extrabold text-slate-800">Risiko Periodontal/Gusi</strong>
                      <span className="font-mono font-black text-amber-700">{activePatientPrediction.periodontalRisk.riskPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-amber-500 h-full transition-all"
                        style={{ width: `${activePatientPrediction.periodontalRisk.riskPercent}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-amber-800 block">
                      Kategori: {activePatientPrediction.periodontalRisk.category}
                    </span>
                  </div>

                  {/* Tooth Loss Risk */}
                  <div className="p-4 rounded-2xl border border-purple-200 bg-purple-50/30 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <strong className="font-extrabold text-slate-800">Kehilangan Gigi</strong>
                      <span className="font-mono font-black text-purple-700">{activePatientPrediction.toothLossRisk.riskPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-purple-500 h-full transition-all"
                        style={{ width: `${activePatientPrediction.toothLossRisk.riskPercent}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-purple-800 block">
                      Kategori: {activePatientPrediction.toothLossRisk.category}
                    </span>
                  </div>

                  {/* Stomatitis Risk */}
                  <div className="p-4 rounded-2xl border border-cyan-200 bg-cyan-50/30 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <strong className="font-extrabold text-slate-800">Stomatitis & Lesi</strong>
                      <span className="font-mono font-black text-cyan-700">{activePatientPrediction.stomatitisRisk.riskPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-cyan-500 h-full transition-all"
                        style={{ width: `${activePatientPrediction.stomatitisRisk.riskPercent}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-cyan-800 block">
                      Kategori: {activePatientPrediction.stomatitisRisk.category}
                    </span>
                  </div>
                </div>

                {/* Key Drivers & Recommended Plan */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Drivers */}
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-2">
                    <strong className="text-[11px] font-black uppercase text-slate-700 block flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      Faktor Pemicu Risiko Utama Pasien Ini:
                    </strong>
                    <ul className="space-y-1.5 text-slate-700">
                      {activePatientPrediction.topDrivers.map((d, i) => (
                        <li key={i} className="flex items-start gap-1.5 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 mt-1 shrink-0" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Plan */}
                  <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl space-y-2">
                    <strong className="text-[11px] font-black uppercase text-emerald-900 block flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Rencana Intervensi Preventif Terjadwal:
                    </strong>
                    <ul className="space-y-1.5 text-slate-700">
                      {activePatientPrediction.recommendedActionPlan.map((ap, i) => (
                        <li key={i} className="flex items-start gap-1.5 font-medium">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{ap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Priority Patient Matrix Table */}
          <div className="p-5 rounded-3xl border border-slate-200 bg-white space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Matriks Prioritas Tindakan Pasien (Sorted by Highest Risk)
                </h4>
                <p className="text-[10px] text-slate-500">
                  Daftar seluruh pasien terurut dari risiko tertinggi untuk prioritas pemanggilan kembali (recall)
                </p>
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Cari pasien..."
                  value={searchFilter}
                  onChange={e => setSearchFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-500"
                />
                <select
                  value={urgencyFilter}
                  onChange={e => setUrgencyFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-rose-500 cursor-pointer"
                >
                  <option value="all">Semua Urgensi</option>
                  <option value="critical">Risiko Kritis (&ge;70%)</option>
                  <option value="high">Risiko Tinggi (50-69%)</option>
                  <option value="medium">Risiko Sedang (30-49%)</option>
                  <option value="low">Risiko Rendah (&lt;30%)</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <th className="py-2.5 px-3 font-bold text-[10px] uppercase">Nama Pasien / NIK</th>
                    <th className="py-2.5 px-3 font-bold text-[10px] uppercase">Usia / Wilayah</th>
                    <th className="py-2.5 px-3 text-center font-bold text-[10px] uppercase font-mono">Skor Komposit</th>
                    <th className="py-2.5 px-3 text-center font-bold text-[10px] uppercase font-mono">Risiko Karies</th>
                    <th className="py-2.5 px-3 text-center font-bold text-[10px] uppercase font-mono">Risiko Perio</th>
                    <th className="py-2.5 px-3 font-bold text-[10px] uppercase">Tingkat Urgensi</th>
                    <th className="py-2.5 px-3 text-right font-bold text-[10px] uppercase">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredPriorityPatients.map(p => (
                    <tr key={p.patientId} className="hover:bg-slate-50/80 transition">
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {p.nama}
                        {p.nik && <span className="block text-[10px] text-slate-400 font-mono font-normal">NIK: {p.nik}</span>}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {p.umur} th
                        <span className="block text-[10px] text-slate-400">{p.wilayah}</span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-black text-rose-700">
                        {p.compositeRiskScore}%
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700">
                        {p.cariesRisk.riskPercent}%
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-700">
                        {p.periodontalRisk.riskPercent}%
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black inline-block ${
                          p.compositeRiskScore >= 70
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : p.compositeRiskScore >= 50
                            ? 'bg-amber-100 text-amber-800 border border-amber-300'
                            : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        }`}>
                          {p.urgencyLevel}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => {
                            setSelectedPatientKey(p.patientId);
                            setSubTab('patients');
                          }}
                          className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold text-[10px] rounded-lg border border-indigo-200 transition cursor-pointer"
                        >
                          Lihat Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 5. SUBTAB 3: INTERACTIVE WHAT-IF INTERVENTION SIMULATOR */}
      {subTab === 'simulator' && (
        <div className="p-6 rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50/40 via-purple-50/30 to-white space-y-6">
          <div className="border-b border-indigo-200 pb-3">
            <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-600" />
              Simulator Intervensi Klinis ("What-If" Disease Risk Simulator)
            </h4>
            <p className="text-xs text-slate-600 font-medium">
              Geser nilai parameter pemeriksaan di bawah ini untuk mensimulasikan sejauh mana tindakan medis (misal: scaling, penambalan karies) dapat menurunkan prediksi risiko penyakit pasien.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Sliders Control Panel */}
            <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-indigo-100 space-y-4 shadow-2xs">
              <span className="text-[10px] font-black text-indigo-900 uppercase tracking-widest block border-b pb-2">
                Parameter Hasil Pemeriksaan Pasien Simulasi:
              </span>

              {/* Age */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>Usia Pasien:</span>
                  <span className="font-mono text-indigo-600">{simAge} Tahun</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="80"
                  value={simAge}
                  onChange={e => setSimAge(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              {/* OHI-S Score */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>Skor OHI-S (Kebersihan Mulut):</span>
                  <span className="font-mono text-indigo-600">{simOhis.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="6.0"
                  step="0.1"
                  value={simOhis}
                  onChange={e => setSimOhis(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              {/* Calculus Index */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>Indeks Karang Gigi / Kalkulus (CI-S):</span>
                  <span className="font-mono text-indigo-600">{simCalculus.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="3.0"
                  step="0.1"
                  value={simCalculus}
                  onChange={e => setSimCalculus(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              {/* DMF-T Score */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>Indeks Gigi Berlubang (DMF-T):</span>
                  <span className="font-mono text-indigo-600">{simDmft} Gigi</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="15"
                  value={simDmft}
                  onChange={e => setSimDmft(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              {/* Gingivitis Checkbox */}
              <div className="pt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="simGingivitis"
                  checked={simGingivitis}
                  onChange={e => setSimGingivitis(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                />
                <label htmlFor="simGingivitis" className="text-xs font-bold text-slate-800 cursor-pointer">
                  Terdapat Peradangan Gusi / BOP (+ Bleeding)
                </label>
              </div>
            </div>

            {/* Live Simulated Result Output */}
            <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-indigo-100 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between border-b pb-2">
                <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest">
                  Hasil Prediksi Real-Time Model Statistical AI:
                </span>
                <span className="text-2xl font-black font-mono text-indigo-950">
                  Risiko Komposit: {simulatedPrediction.compositeRiskScore}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-rose-50 rounded-xl border border-rose-200">
                  <span className="text-[10px] font-bold text-rose-800 uppercase block">Prediksi Risiko Karies</span>
                  <div className="text-xl font-black text-rose-700 font-mono mt-0.5">
                    {simulatedPrediction.cariesRisk.riskPercent}%
                  </div>
                  <span className="text-[10px] font-semibold text-rose-600">{simulatedPrediction.cariesRisk.category}</span>
                </div>

                <div className="p-3 bg-amber-50 rounded-xl border border-amber-200">
                  <span className="text-[10px] font-bold text-amber-800 uppercase block">Prediksi Penyakit Periodontal</span>
                  <div className="text-xl font-black text-amber-700 font-mono mt-0.5">
                    {simulatedPrediction.periodontalRisk.riskPercent}%
                  </div>
                  <span className="text-[10px] font-semibold text-amber-600">{simulatedPrediction.periodontalRisk.category}</span>
                </div>
              </div>

              {/* Action Plan Guidance */}
              <div className="p-3.5 bg-indigo-50/60 rounded-xl border border-indigo-200 text-xs text-indigo-950 space-y-1">
                <strong className="block font-black uppercase text-[10px] text-indigo-900">
                  Edukasi Dokter Gigi ke Pasien:
                </strong>
                <p className="text-slate-700 leading-relaxed font-medium">
                  {simulatedPrediction.recommendedActionPlan.join(' ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
