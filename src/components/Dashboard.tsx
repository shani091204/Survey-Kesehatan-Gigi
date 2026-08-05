import React, { useState, useMemo } from 'react';
import { Award, CheckCircle, AlertTriangle, Users, BookOpen, Briefcase, Calendar, MapPin, Filter, RefreshCw, Layers, CheckSquare, ShieldCheck, HeartPulse, FileDown, FileSpreadsheet, CheckCircle2, FileText, Calculator } from 'lucide-react';
import { RespondentData, UserProfile } from '../types';
import { calculateSurveyStats, exportToPdf, exportToExcel } from '../lib/surveyEngine';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import InspectionScheduleModule from './InspectionScheduleModule';
import DescriptiveAnalysisModule from './DescriptiveAnalysisModule';
import BivariateAnalysisModule from './BivariateAnalysisModule';
import OralHygieneTrendModule from './OralHygieneTrendModule';
import OralDiseaseRiskPredictionModule from './OralDiseaseRiskPredictionModule';

interface DashboardProps {
  respondents: RespondentData[];
  currentUser?: UserProfile | null;
  currentSessionId?: string;
}

export default function Dashboard({ respondents, currentUser, currentSessionId }: DashboardProps) {
  // Analytical Filters State
  const [filterYear, setFilterYear] = useState<string>('all');
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [filterSchool, setFilterSchool] = useState<string>('all');
  const [filterRegion, setFilterRegion] = useState<string>('all');
  const [filterAgeGroup, setFilterAgeGroup] = useState<string>('all');
  const [filterGender, setFilterGender] = useState<string>('all');

  // Collect dynamic values for filters from dataset
  const filterOptions = useMemo(() => {
    const years = new Set<string>();
    const months = new Set<string>();
    const schools = new Set<string>();
    const regions = new Set<string>();

    respondents.forEach(r => {
      if (r.tanggalInput) {
        const date = new Date(r.tanggalInput);
        if (!isNaN(date.getTime())) {
          years.add(date.getFullYear().toString());
          // Month format (01-12)
          const m = (date.getMonth() + 1).toString().padStart(2, '0');
          months.add(m);
        }
      }
      if (r.sekolah) schools.add(r.sekolah.trim());
      if (r.wilayah) regions.add(r.wilayah.trim());
    });

    return {
      years: Array.from(years).sort(),
      months: Array.from(months).sort(),
      schools: Array.from(schools).sort(),
      regions: Array.from(regions).sort()
    };
  }, [respondents]);

  // Reset all filters
  const handleResetFilters = () => {
    setFilterYear('all');
    setFilterMonth('all');
    setFilterSchool('all');
    setFilterRegion('all');
    setFilterAgeGroup('all');
    setFilterGender('all');
  };

  // Filter respondents based on active filters
  const filteredRespondents = useMemo(() => {
    return respondents.filter(r => {
      // Date filtering
      if (r.tanggalInput) {
        const date = new Date(r.tanggalInput);
        if (!isNaN(date.getTime())) {
          if (filterYear !== 'all' && date.getFullYear().toString() !== filterYear) return false;
          const m = (date.getMonth() + 1).toString().padStart(2, '0');
          if (filterMonth !== 'all' && m !== filterMonth) return false;
        }
      }

      // Clinic metadata filtering
      if (filterSchool !== 'all' && r.sekolah !== filterSchool) return false;
      if (filterRegion !== 'all' && r.wilayah !== filterRegion) return false;
      if (filterAgeGroup !== 'all' && r.kelompokUmur !== filterAgeGroup) return false;
      if (filterGender !== 'all' && r.jenisKelamin !== filterGender) return false;

      return true;
    });
  }, [respondents, filterYear, filterMonth, filterSchool, filterRegion, filterAgeGroup, filterGender]);

  // Calculate stats on filtered subset
  const stats = useMemo(() => {
    return calculateSurveyStats(filteredRespondents);
  }, [filteredRespondents]);

  if (respondents.length === 0) {
    return (
      <div className="text-center py-16 glass-panel rounded-3xl max-w-3xl mx-auto p-8 animate-fadeIn" id="dashboard-empty-state">
        <div className="w-16 h-16 bg-white/50 backdrop-blur-md text-cyan-600 border border-white/50 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-sm animate-bounce">
          <Layers className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-extrabold text-slate-900">Belum Ada Data Terkumpul</h3>
        <p className="text-slate-600 text-sm mt-2 max-w-md mx-auto leading-relaxed">
          Sesi ini masih kosong. Silakan masuk ke tab <strong>"Input Pemeriksaan"</strong> untuk merekam data responden pertama Anda, atau buka tab <strong>"Koneksi Cloud"</strong> untuk memuat data simulasi 30 Oktober 2025.
        </p>
      </div>
    );
  }

  // Month names helper
  const indonesianMonths: Record<string, string> = {
    '01': 'Januari', '02': 'Februari', '03': 'Maret', '04': 'April',
    '05': 'Mei', '06': 'Juni', '07': 'Juli', '08': 'Agustus',
    '09': 'September', '10': 'Oktober', '11': 'November', '12': 'Desember'
  };

  // Recharts Chart Colors (Mint / light blue aesthetic)
  const COLORS_GENDER = ['#0284c7', '#ec4899']; // Blue, Pink
  const COLORS_OHIS = ['#10b981', '#f59e0b', '#ef4444']; // Green, Amber, Red
  const COLORS_RISK = ['#34d399', '#fbbf24', '#f87171']; // Light green, amber, red

  // 1. Prepare data for Gender Pie Chart
  const genderData = [
    { name: 'Laki-laki', value: stats.maleCount },
    { name: 'Perempuan', value: stats.femaleCount }
  ].filter(d => d.value > 0);

  // 2. Prepare data for Age Group Bar Chart
  const ageGroupData = [
    { name: 'Anak-anak (5-10 th)', Jumlah: stats.ageGroupBreakdown['5-10'] },
    { name: 'Remaja (10-18 th)', Jumlah: stats.ageGroupBreakdown['10-18'] },
    { name: 'Produktif (18-60 th)', Jumlah: stats.ageGroupBreakdown['18-60'] },
    { name: 'Lansia (60+ th)', Jumlah: stats.ageGroupBreakdown['60+'] }
  ];

  // 3. Prepare data for OHI-S Bar Chart
  const ohisData = [
    { name: 'Baik (0-1.2)', Jumlah: stats.ohisBreakdown.Baik },
    { name: 'Sedang (1.3-3.0)', Jumlah: stats.ohisBreakdown.Sedang },
    { name: 'Buruk (>3.0)', Jumlah: stats.ohisBreakdown.Buruk }
  ];

  // 4. Prepare data for DMF-T Severity Bar Chart
  const dmftSeverityData = [
    { name: 'Bebas Karies', Jumlah: stats.dmftBreakdown['Bebas Karies'] },
    { name: 'Sangat Rendah', Jumlah: stats.dmftBreakdown['Sangat Rendah'] },
    { name: 'Rendah', Jumlah: stats.dmftBreakdown['Rendah'] },
    { name: 'Sedang', Jumlah: stats.dmftBreakdown['Sedang'] },
    { name: 'Tinggi', Jumlah: stats.dmftBreakdown['Tinggi'] },
    { name: 'Sangat Tinggi', Jumlah: stats.dmftBreakdown['Sangat Tinggi'] }
  ];

  // WHO Severity descriptor for DMF-T Average
  const getSeverityLabel = (val: number) => {
    if (val === 0) return { label: 'Bebas Karies', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    if (val <= 1.1) return { label: 'Sangat Rendah', color: 'text-green-700 bg-green-50 border-green-200' };
    if (val <= 2.6) return { label: 'Rendah', color: 'text-sky-700 bg-sky-50 border-sky-200' };
    if (val <= 4.4) return { label: 'Sedang', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    if (val <= 6.5) return { label: 'Tinggi', color: 'text-orange-700 bg-orange-50 border-orange-200' };
    return { label: 'Sangat Tinggi', color: 'text-rose-700 bg-rose-50 border-rose-200' };
  };

  const dmftSeverityInfo = getSeverityLabel(stats.dmftStats.mean);
  const ohisSeverityInfo = stats.ohisStats.mean <= 1.2 
    ? { label: 'Baik', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' }
    : stats.ohisStats.mean <= 3.0
      ? { label: 'Sedang', color: 'text-amber-700 bg-amber-50 border-amber-200' }
      : { label: 'Buruk', color: 'text-rose-700 bg-rose-50 border-rose-200' };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-2 animate-fadeIn" id="dashboard-root">
      
      {/* 1. INTERACTIVE FILTER PANEL */}
      <div className="glass-panel p-5 rounded-3xl shadow-sm border border-white/45 space-y-4" id="analytical-filters-panel">
        <div className="flex items-center justify-between border-b border-indigo-950/5 pb-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4.5 h-4.5 text-cyan-600" />
            <h3 className="text-xs font-black text-indigo-950 uppercase tracking-wider">Filter Analitis Dashboard</h3>
          </div>
          {(filterYear !== 'all' || filterMonth !== 'all' || filterSchool !== 'all' || filterRegion !== 'all' || filterAgeGroup !== 'all' || filterGender !== 'all') && (
            <button
              onClick={handleResetFilters}
              className="flex items-center gap-1 text-[10px] font-bold text-rose-600 hover:text-rose-800 transition cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 animate-spin" /> Reset Filter
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
          {/* Year Filter */}
          <div>
            <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Tahun</label>
            <select
              value={filterYear}
              onChange={e => setFilterYear(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white/45 border border-white/50 rounded-xl text-slate-700 font-bold focus:outline-none focus:bg-white cursor-pointer"
            >
              <option value="all">Semua Tahun</option>
              {filterOptions.years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          {/* Month Filter */}
          <div>
            <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Bulan</label>
            <select
              value={filterMonth}
              onChange={e => setFilterMonth(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white/45 border border-white/50 rounded-xl text-slate-700 font-bold focus:outline-none focus:bg-white cursor-pointer"
            >
              <option value="all">Semua Bulan</option>
              {filterOptions.months.map(m => <option key={m} value={m}>{indonesianMonths[m] || m}</option>)}
            </select>
          </div>

          {/* School Filter */}
          <div>
            <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Sekolah</label>
            <select
              value={filterSchool}
              onChange={e => setFilterSchool(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white/45 border border-white/50 rounded-xl text-slate-700 font-bold focus:outline-none focus:bg-white cursor-pointer truncate"
            >
              <option value="all">Semua Sekolah</option>
              {filterOptions.schools.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          {/* Region Filter */}
          <div>
            <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Wilayah Puskesmas</label>
            <select
              value={filterRegion}
              onChange={e => setFilterRegion(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white/45 border border-white/50 rounded-xl text-slate-700 font-bold focus:outline-none focus:bg-white cursor-pointer truncate"
            >
              <option value="all">Semua Wilayah</option>
              {filterOptions.regions.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>

          {/* Age Group Filter */}
          <div>
            <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Kelompok Usia</label>
            <select
              value={filterAgeGroup}
              onChange={e => setFilterAgeGroup(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white/45 border border-white/50 rounded-xl text-slate-700 font-bold focus:outline-none focus:bg-white cursor-pointer"
            >
              <option value="all">Semua Kelompok</option>
              <option value="5-10">Anak-anak (5-10 th)</option>
              <option value="10-18">Remaja (10-18 th)</option>
              <option value="18-60">Produktif (18-60 th)</option>
              <option value="60+">Lansia (60+ th)</option>
            </select>
          </div>

          {/* Gender Filter */}
          <div>
            <label className="block text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Jenis Kelamin</label>
            <select
              value={filterGender}
              onChange={e => setFilterGender(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white/45 border border-white/50 rounded-xl text-slate-700 font-bold focus:outline-none focus:bg-white cursor-pointer"
            >
              <option value="all">Semua Gender</option>
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </div>
        </div>

        {/* Live Filter Summary */}
        <div className="text-[10px] text-slate-500 font-semibold flex items-center justify-between">
          <span>Menampilkan hasil penyaringan: <strong>{filteredRespondents.length}</strong> dari <strong>{respondents.length}</strong> total responden.</span>
        </div>
      </div>

      {/* 2. DYNAMIC KPI KEY METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="kpi-cards-grid">
        {/* Card 1: Total Patients */}
        <div className="glass-panel p-5 rounded-2xl shadow-md border border-white/40 hover:scale-[1.02] hover:bg-white/60 transition-all duration-350">
          <div className="flex justify-between items-start">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Total Responden</span>
            <span className="p-1.5 bg-indigo-50/60 text-indigo-600 rounded-xl border border-indigo-100/10"><Users className="w-4 h-4" /></span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-indigo-950 font-mono tracking-tight">{stats.totalRespondents}</span>
            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50/70 border border-indigo-100 px-2 py-0.5 rounded-full uppercase">Orang</span>
          </div>
        </div>

        {/* Card 2: Average OHI-S Score */}
        <div className="glass-panel p-5 rounded-2xl shadow-md border border-white/40 hover:scale-[1.02] hover:bg-white/60 transition-all duration-350">
          <div className="flex justify-between items-start">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Mean OHI-S</span>
            <span className="p-1.5 bg-cyan-50/60 text-cyan-600 rounded-xl border border-cyan-100/10"><HeartPulse className="w-4 h-4" /></span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-cyan-950 font-mono tracking-tight">{stats.ohisStats.mean.toFixed(1)}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${ohisSeverityInfo.color}`}>
              {ohisSeverityInfo.label}
            </span>
          </div>
        </div>

        {/* Card 3: Average DMF-T Score */}
        <div className="glass-panel p-5 rounded-2xl shadow-md border border-white/40 hover:scale-[1.02] hover:bg-white/60 transition-all duration-350">
          <div className="flex justify-between items-start">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Mean DMF-T</span>
            <span className="p-1.5 bg-amber-50/60 text-amber-600 rounded-xl border border-amber-100/10"><Award className="w-4 h-4" /></span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-amber-950 font-mono tracking-tight">{stats.dmftStats.mean.toFixed(1)}</span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${dmftSeverityInfo.color}`}>
              {dmftSeverityInfo.label}
            </span>
          </div>
        </div>

        {/* Card 4: Actionable Referral Rate */}
        <div className="glass-panel p-5 rounded-2xl shadow-md border border-white/40 hover:scale-[1.02] hover:bg-white/60 transition-all duration-350">
          <div className="flex justify-between items-start">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Tingkat Rujukan</span>
            <span className="p-1.5 bg-rose-50/60 text-rose-500 rounded-xl border border-rose-100/10"><AlertTriangle className="w-4 h-4" /></span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-rose-600 font-mono tracking-tight">{(stats.gusiBerdarahPct * 100).toFixed(0)}%</span>
            <span className="text-[10px] font-bold text-rose-700 bg-rose-50/70 border border-rose-100 px-2 py-0.5 rounded-full uppercase">Gusi BOP</span>
          </div>
        </div>
      </div>

      {/* LAPORAN BULANAN & REKAP HASIL ANALISIS BANNER */}
      <div className="glass-panel p-5.5 rounded-3xl border border-indigo-100 bg-gradient-to-r from-indigo-900/90 via-slate-900/95 to-cyan-950/90 text-white shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-cyan-500/20 text-cyan-300 rounded-lg border border-cyan-400/30">
                <FileText className="w-4 h-4" />
              </span>
              <h3 className="text-sm font-black uppercase tracking-wider text-cyan-200">
                Laporan Bulanan & Rekap Hasil Analisis
              </h3>
              <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-400/30 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" /> {stats.totalRespondents} Responden Terdaftar
              </span>
            </div>
            <p className="text-xs text-slate-300 font-medium leading-relaxed">
              Seluruh <strong>{stats.totalRespondents} data responden</strong> telah diverifikasi dan tercatat secara lengkap dalam Laporan Bulanan serta Rekapitulasi Statistik Epidemiologis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => exportToPdf(filteredRespondents, "Laporan Bulanan & Rekap Analisis")}
              disabled={filteredRespondents.length === 0}
              className="px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition flex items-center gap-2"
            >
              <FileDown className="w-4 h-4" /> Unduh Laporan PDF
            </button>
            <button
              onClick={() => exportToExcel(filteredRespondents, "Laporan Bulanan & Rekap Analisis")}
              disabled={filteredRespondents.length === 0}
              className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition flex items-center gap-2"
            >
              <FileSpreadsheet className="w-4 h-4" /> Unduh Rekap Excel
            </button>
          </div>
        </div>

        {/* Quick Month & Metrics Summary Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest block">Status Pencatatan</span>
            <span className="text-xs font-black text-emerald-400 mt-0.5 block">100% Tercatat Sah</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest block">Jumlah Data Sesi</span>
            <span className="text-xs font-black text-cyan-300 mt-0.5 block">{stats.totalRespondents} Responden</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest block">Rata-Rata OHI-S</span>
            <span className="text-xs font-black text-amber-300 mt-0.5 block">{stats.ohisStats.mean.toFixed(2)} ({stats.ohisStats.mean <= 1.2 ? 'Baik' : stats.ohisStats.mean <= 3.0 ? 'Sedang' : 'Buruk'})</span>
          </div>
          <div className="bg-white/5 p-3 rounded-2xl border border-white/10">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest block">Bebas Karies</span>
            <span className="text-xs font-black text-emerald-300 mt-0.5 block">{stats.dmftBreakdown['Bebas Karies']} Pasien ({((stats.dmftBreakdown['Bebas Karies']/stats.totalRespondents)*100).toFixed(0)}%)</span>
          </div>
        </div>
      </div>

      {/* 3. CHARTS PANEL (BAR AND PIE GRAPH VISUALIZATIONS) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Gender Pie Chart & Caries Risk */}
        <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-4">
          <div className="border-b border-indigo-950/5 pb-2.5">
            <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">Proporsi Gender Responden</h4>
            <p className="text-[10px] text-slate-500 font-medium">Visualisasi diagram lingkaran pembagian responden Laki-laki dan Perempuan</p>
          </div>

          <div className="h-64 flex items-center justify-center relative">
            {genderData.length === 0 ? (
              <span className="text-xs font-bold text-slate-400">Tidak ada data visualisasi</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={genderData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {genderData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_GENDER[index % COLORS_GENDER.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} Orang`, 'Jumlah']} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Age Groups Bar Chart */}
        <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-4">
          <div className="border-b border-indigo-950/5 pb-2.5">
            <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">Penyebaran Berdasarkan Kelompok Umur</h4>
            <p className="text-[10px] text-slate-500 font-medium">Distribusi frekuensi jumlah pasien per rentang umur klinis</p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageGroupData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 'bold' }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#94a3b8" />
                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} />
                <Bar dataKey="Jumlah" fill="#0ea5e9" radius={[6, 6, 0, 0]}>
                  {ageGroupData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#38bdf8' : index === 1 ? '#0284c7' : index === 2 ? '#0369a1' : '#0f172a'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* OHI-S Categories Bar Chart */}
        <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-4">
          <div className="border-b border-indigo-950/5 pb-2.5">
            <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">Kebersihan Mulut (Indeks OHI-S)</h4>
            <p className="text-[10px] text-slate-500 font-medium">Banyaknya responden dalam masing-masing kategori kebersihan gigi</p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ohisData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 9, fontWeight: 'bold' }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#94a3b8" />
                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} />
                <Bar dataKey="Jumlah" radius={[6, 6, 0, 0]}>
                  {ohisData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS_OHIS[index % COLORS_OHIS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* DMF-T Severity Levels */}
        <div className="glass-panel p-6 rounded-3xl border border-white/40 space-y-4">
          <div className="border-b border-indigo-950/5 pb-2.5">
            <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider">Tingkat Keparahan Karies (DMF-T)</h4>
            <p className="text-[10px] text-slate-500 font-medium">Distribusi keparahan lubang gigi menurut klasifikasi epidemiologi WHO</p>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dmftSeverityData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 8, fontWeight: 'bold' }} stroke="#94a3b8" />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#94a3b8" />
                <Tooltip cursor={{ fill: 'rgba(0,0,0,0.02)' }} />
                <Bar dataKey="Jumlah" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* 4. CLINICAL RISK HIGHLIGHTS & EPIDEMIOLOGY SUMMARY */}
      <div className="glass-panel rounded-3xl p-6 border border-white/40 space-y-4" id="teeth-state-table-container">
        <div className="border-b border-indigo-950/5 pb-3 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-black text-indigo-950 uppercase tracking-wider">II. Rincian Mean Indeks & Jaringan Lunak</h3>
            <p className="text-[10px] text-slate-500 font-medium mt-0.5">Komparasi klinis mendalam dari seluruh data survei yang tersaring</p>
          </div>
          <span className="text-[9px] bg-indigo-50/60 text-indigo-700 border border-indigo-100 font-mono px-2.5 py-1 rounded-xl font-bold uppercase">Tabel Detail</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {/* Detailed table */}
          <div className="md:col-span-2 overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-500/10 text-slate-600 border-b border-indigo-950/10">
                  <th className="py-3 px-3 font-bold uppercase tracking-wider text-[9px]">Variabel Jaringan Keras (Gigi)</th>
                  <th className="py-3 px-3 text-right font-bold uppercase tracking-wider text-[9px]">Gigi Sulung (def-t)</th>
                  <th className="py-3 px-3 text-right font-bold uppercase tracking-wider text-[9px]">Gigi Tetap (DMF-T)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-950/5 text-slate-700">
                <tr className="hover:bg-white/30 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-slate-800">Sehat</td>
                  <td className="py-2.5 px-3 text-right font-mono text-emerald-700 font-black">{stats.gigiSulungAvg.sehat.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-emerald-700 font-black">{stats.gigiTetapAvg.sehat.toFixed(2)}</td>
                </tr>
                <tr className="hover:bg-white/30 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-slate-800">Gigi Berlubang (Decay)</td>
                  <td className="py-2.5 px-3 text-right font-mono text-rose-600 font-black">{stats.gigiSulungAvg.karies.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-rose-600 font-black">{stats.gigiTetapAvg.karies.toFixed(2)}</td>
                </tr>
                <tr className="hover:bg-white/30 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-slate-800">Gigi dicabut karena karies (Missing)</td>
                  <td className="py-2.5 px-3 text-right font-mono text-amber-600 font-bold">{stats.gigiSulungAvg.dicabutKaries.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-amber-600 font-bold">{stats.gigiTetapAvg.dicabutKaries.toFixed(2)}</td>
                </tr>
                <tr className="hover:bg-white/30 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-slate-800">Tumpatan dengan karies</td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600">{stats.gigiSulungAvg.tumpatanKaries.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600">{stats.gigiTetapAvg.tumpatanKaries.toFixed(2)}</td>
                </tr>
                <tr className="hover:bg-white/30 transition-colors">
                  <td className="py-2.5 px-3 font-bold text-slate-800">Tumpatan tanpa karies (Filled)</td>
                  <td className="py-2.5 px-3 text-right font-mono text-cyan-600 font-bold">{stats.gigiSulungAvg.tumpatanTanpaKaries.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-cyan-600 font-bold">{stats.gigiTetapAvg.tumpatanTanpaKaries.toFixed(2)}</td>
                </tr>
                <tr className="hover:bg-white/30 transition-colors bg-cyan-50/20 font-black text-cyan-950">
                  <td className="py-2.5 px-3 text-indigo-900 font-black uppercase tracking-wider text-[10px]">Indeks Kumulatif (def-t / DMF-T)</td>
                  <td className="py-2.5 px-3 text-right font-mono text-indigo-900 text-sm">{stats.deftStats.mean.toFixed(2)}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-indigo-900 text-sm">{stats.dmftStats.mean.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Pathology Highlights */}
          <div className="bg-slate-500/5 rounded-2xl border border-indigo-950/5 p-4.5 space-y-3.5 text-left">
            <span className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Temuan Patologi & Jaringan Lunak</span>
            
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 font-semibold flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rose-500" /> Gingivitis (Radang Gusi)
                </span>
                <span className="font-mono font-black text-rose-600">{(stats.gingivitisPct * 100).toFixed(1)}%</span>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 font-semibold flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-500" /> Gusi BOP (Berdarah)
                </span>
                <span className="font-mono font-black text-amber-600">{(stats.gusiBerdarahPct * 100).toFixed(1)}%</span>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 font-semibold flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-cyan-500" /> Maloklusi (Gigi Berjejal)
                </span>
                <span className="font-mono font-black text-cyan-600">{(stats.maloklusiPct * 100).toFixed(1)}%</span>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 font-semibold flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-yellow-500" /> Stomatitis (Sariawan)
                </span>
                <span className="font-mono font-black text-yellow-600">{(stats.stomatitisPct * 100).toFixed(1)}%</span>
              </div>

              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 font-semibold flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-teal-500" /> Lesi Mukosa Oral
                </span>
                <span className="font-mono font-black text-teal-600">{(stats.lesiMukosaPct * 100).toFixed(1)}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modul Analisis Prediksi Risiko Penyakit Mulut (Statistical AI Model) */}
      <div className="pt-4 border-t border-indigo-950/10">
        <OralDiseaseRiskPredictionModule respondents={filteredRespondents} />
      </div>

      {/* Modul Analisis Visual Tren Skor Plak & OHI-S Dari Waktu ke Waktu */}
      <div className="pt-4 border-t border-indigo-950/10">
        <OralHygieneTrendModule respondents={filteredRespondents} />
      </div>

      {/* Modul Analisis Statistik Deskriptif Standar SPSS */}
      <div className="pt-4 border-t border-indigo-950/10">
        <DescriptiveAnalysisModule respondents={filteredRespondents} />
      </div>

      {/* Modul Analisis Kuantitatif Bivariat Epidemiologi */}
      <div className="pt-4 border-t border-indigo-950/10">
        <BivariateAnalysisModule respondents={filteredRespondents} />
      </div>

      {/* Modul Jadwal Pemeriksaan & Kunjungan Ulang Pasien */}
      <InspectionScheduleModule 
        respondents={respondents}
        currentUser={currentUser}
        currentSessionId={currentSessionId}
      />
      
    </div>
  );
}
