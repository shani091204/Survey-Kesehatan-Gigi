import React, { useState, useMemo } from 'react';
import {
  ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine, AreaChart, Area
} from 'recharts';
import {
  TrendingUp, TrendingDown, Activity, Calendar, User, Search,
  Award, Sparkles, Filter, CheckCircle2, AlertTriangle, ArrowRight,
  ShieldCheck, RefreshCw, BarChart2, Zap, Clock, Info
} from 'lucide-react';
import { RespondentData } from '../types';

interface OralHygieneTrendModuleProps {
  respondents: RespondentData[];
}

export default function OralHygieneTrendModule({ respondents }: OralHygieneTrendModuleProps) {
  // Filters State
  const [timeRange, setTimeRange] = useState<'all' | '30d' | '90d' | '365d'>('all');
  const [selectedPatientId, setSelectedPatientId] = useState<string>('all');
  const [selectedWilayah, setSelectedWilayah] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Extract unique regions for filter
  const uniqueWilayahs = useMemo(() => {
    const set = new Set<string>();
    respondents.forEach(r => {
      if (r.wilayah) set.add(r.wilayah);
    });
    return Array.from(set).sort();
  }, [respondents]);

  // Extract patients with multiple visits or search query
  const patientOptions = useMemo(() => {
    const patientMap = new Map<string, { id: string; nama: string; nik?: string; visitCount: number }>();
    respondents.forEach(r => {
      const key = r.nik || r.nama;
      if (!patientMap.has(key)) {
        patientMap.set(key, { id: key, nama: r.nama, nik: r.nik, visitCount: 1 });
      } else {
        const item = patientMap.get(key)!;
        item.visitCount += 1;
      }
    });
    return Array.from(patientMap.values()).sort((a, b) => b.visitCount - a.visitCount);
  }, [respondents]);

  // Filtered respondents dataset based on selections
  const filteredData = useMemo(() => {
    return respondents.filter(r => {
      // Patient Filter
      if (selectedPatientId !== 'all') {
        const pKey = r.nik || r.nama;
        if (pKey !== selectedPatientId) return false;
      }

      // Wilayah Filter
      if (selectedWilayah !== 'all' && r.wilayah !== selectedWilayah) return false;

      // Search Query Filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNama = r.nama?.toLowerCase().includes(q);
        const matchNik = r.nik?.toLowerCase().includes(q);
        if (!matchNama && !matchNik) return false;
      }

      // Time Range Filter
      if (timeRange !== 'all') {
        const dateObj = new Date(r.tanggalInput || Date.now());
        const now = new Date();
        const diffDays = (now.getTime() - dateObj.getTime()) / (1000 * 3600 * 24);
        if (timeRange === '30d' && diffDays > 30) return false;
        if (timeRange === '90d' && diffDays > 90) return false;
        if (timeRange === '365d' && diffDays > 365) return false;
      }

      return true;
    });
  }, [respondents, selectedPatientId, selectedWilayah, searchQuery, timeRange]);

  // Group data over time (Longitudinal Aggregation)
  const timeSeriesData = useMemo(() => {
    if (filteredData.length === 0) return [];

    // Map by date string formatted YYYY-MM-DD or YYYY-MM
    const dateMap = new Map<string, {
      dateStr: string;
      displayDate: string;
      count: number;
      sumPlaque: number;
      sumOhis: number;
      sumCalculus: number;
      records: RespondentData[];
    }>();

    // Sort respondents chronologically
    const sorted = [...filteredData].sort((a, b) => {
      const dA = new Date(a.tanggalInput || 0).getTime();
      const dB = new Date(b.tanggalInput || 0).getTime();
      return dA - dB;
    });

    sorted.forEach(r => {
      let rawDate = r.tanggalInput;
      if (!rawDate) rawDate = new Date().toISOString().split('T')[0];
      const dObj = new Date(rawDate);
      const dateKey = !isNaN(dObj.getTime()) ? dObj.toISOString().split('T')[0] : rawDate;

      // Extract Plaque (Debris) and OHI-S score
      const plaqueScore = r.debrisIndex ?? (r.ohisScore != null ? Math.max(0, r.ohisScore - (r.calculusIndex || 0)) : 0);
      const calculusScore = r.calculusIndex ?? 0;
      const ohis = r.ohisScore ?? (plaqueScore + calculusScore);

      if (!dateMap.has(dateKey)) {
        const formattedDate = !isNaN(dObj.getTime()) 
          ? dObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: '2-digit' })
          : dateKey;

        dateMap.set(dateKey, {
          dateStr: dateKey,
          displayDate: formattedDate,
          count: 1,
          sumPlaque: plaqueScore,
          sumOhis: ohis,
          sumCalculus: calculusScore,
          records: [r]
        });
      } else {
        const item = dateMap.get(dateKey)!;
        item.count += 1;
        item.sumPlaque += plaqueScore;
        item.sumOhis += ohis;
        item.sumCalculus += calculusScore;
        item.records.push(r);
      }
    });

    return Array.from(dateMap.values()).map(item => {
      const avgPlaque = item.count > 0 ? item.sumPlaque / item.count : 0;
      const avgOhis = item.count > 0 ? item.sumOhis / item.count : 0;
      const avgCalculus = item.count > 0 ? item.sumCalculus / item.count : 0;

      // Categorize average OHI-S
      let category = 'Baik';
      if (avgOhis > 3.0) category = 'Buruk';
      else if (avgOhis > 1.2) category = 'Sedang';

      return {
        date: item.displayDate,
        dateKey: item.dateStr,
        jumlahPemeriksaan: item.count,
        avgPlaque: Number(avgPlaque.toFixed(2)),
        avgOhis: Number(avgOhis.toFixed(2)),
        avgCalculus: Number(avgCalculus.toFixed(2)),
        category
      };
    });
  }, [filteredData]);

  // Overall Progression Delta & Summary Stats
  const trendSummary = useMemo(() => {
    if (timeSeriesData.length === 0) {
      return {
        totalInspections: 0,
        avgPlaqueCurrent: 0,
        avgOhisCurrent: 0,
        plaqueChange: 0,
        ohisChange: 0,
        progressDirection: 'stable' as 'improving' | 'worsening' | 'stable',
        statusLabel: 'Tidak ada data'
      };
    }

    const firstPoint = timeSeriesData[0];
    const lastPoint = timeSeriesData[timeSeriesData.length - 1];

    const plaqueChange = lastPoint.avgPlaque - firstPoint.avgPlaque;
    const ohisChange = lastPoint.avgOhis - firstPoint.avgOhis;

    let progressDirection: 'improving' | 'worsening' | 'stable' = 'stable';
    if (ohisChange < -0.1) progressDirection = 'improving'; // Lower OHI-S means better oral hygiene
    else if (ohisChange > 0.1) progressDirection = 'worsening';

    const overallPlaqueAvg = timeSeriesData.reduce((acc, curr) => acc + curr.avgPlaque, 0) / timeSeriesData.length;
    const overallOhisAvg = timeSeriesData.reduce((acc, curr) => acc + curr.avgOhis, 0) / timeSeriesData.length;

    let statusLabel = 'Kebersihan Mulut Baik';
    if (overallOhisAvg > 3.0) statusLabel = 'Kebersihan Mulut Buruk (Butuh Intervensi)';
    else if (overallOhisAvg > 1.2) statusLabel = 'Kebersihan Mulut Sedang (Perlu Edukasi)';

    return {
      totalInspections: filteredData.length,
      avgPlaqueCurrent: Number(overallPlaqueAvg.toFixed(2)),
      avgOhisCurrent: Number(overallOhisAvg.toFixed(2)),
      plaqueChange: Number(plaqueChange.toFixed(2)),
      ohisChange: Number(ohisChange.toFixed(2)),
      progressDirection,
      statusLabel
    };
  }, [timeSeriesData, filteredData]);

  return (
    <div className="glass-panel p-6 rounded-3xl border border-indigo-100 bg-white/80 shadow-lg space-y-6 animate-fadeIn">
      {/* 1. MODULE TITLE & FILTER BAR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-indigo-950/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-indigo-600 to-cyan-600 text-white rounded-2xl shadow-md">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm md:text-base font-black text-indigo-950 uppercase tracking-wider">
                Analisis Visual Tren Progres Kesehatan Gigi & OHI-S
              </h3>
              <span className="px-2.5 py-0.5 bg-cyan-100 text-cyan-900 border border-cyan-300 rounded-full text-[10px] font-extrabold uppercase">
                Longitudinal Time-Series
              </span>
            </div>
            <p className="text-xs text-slate-600 font-medium">
              Monitoring perbandingan skor rata-rata plak (DI-S) dan OHI-S dari waktu ke waktu berdasarkan riwayat pemeriksaan pasien
            </p>
          </div>
        </div>

        {/* Quick Range Switches */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-200">
          {(['all', '365d', '90d', '30d'] as const).map(range => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                timeRange === range
                  ? 'bg-white text-indigo-950 shadow-xs border border-indigo-100'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {range === 'all' && 'Semua Waktu'}
              {range === '365d' && '1 Tahun'}
              {range === '90d' && '3 Bulan'}
              {range === '30d' && '30 Hari'}
            </button>
          ))}
        </div>
      </div>

      {/* 2. ADVANCED FILTERS (PATIENT & WILAYAH) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80 text-xs">
        {/* Patient Selector */}
        <div className="space-y-1">
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
            <User className="w-3 h-3 text-indigo-600" /> Filter Pasien Spesifik
          </label>
          <select
            value={selectedPatientId}
            onChange={e => setSelectedPatientId(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 shadow-2xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
          >
            <option value="all">Semua Pasien (Agregat Populasi)</option>
            {patientOptions.map(p => (
              <option key={p.id} value={p.id}>
                {p.nama} {p.nik ? `(NIK: ${p.nik})` : ''} - {p.visitCount}x Pemeriksaan
              </option>
            ))}
          </select>
        </div>

        {/* Wilayah Selector */}
        <div className="space-y-1">
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
            <Filter className="w-3 h-3 text-indigo-600" /> Filter Wilayah / Lokasi
          </label>
          <select
            value={selectedWilayah}
            onChange={e => setSelectedWilayah(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-800 shadow-2xs focus:ring-2 focus:ring-cyan-500 focus:outline-none cursor-pointer"
          >
            <option value="all">Semua Wilayah Kerja</option>
            {uniqueWilayahs.map(w => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

        {/* Search Query */}
        <div className="space-y-1">
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
            <Search className="w-3 h-3 text-indigo-600" /> Cari Nama / NIK Pasien
          </label>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Ketik nama atau NIK..."
            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-cyan-500 focus:outline-none"
          />
        </div>
      </div>

      {/* 3. KEY HIGHLIGHT METRICS SUMMARY */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Inspections */}
        <div className="p-4 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/50 to-white space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-indigo-900">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Total Pemeriksaan</span>
            <Activity className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-indigo-950 font-mono">
            {trendSummary.totalInspections} <span className="text-xs font-normal text-slate-500">pemeriksaan</span>
          </div>
          <span className="text-[10px] text-slate-500 font-bold block">
            {timeSeriesData.length} Titik Waktu Riwayat
          </span>
        </div>

        {/* Average Plaque Score */}
        <div className="p-4 rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50/50 to-white space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-amber-900">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Rata-rata Skor Plak (DI-S)</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-700 font-mono">
            {trendSummary.avgPlaqueCurrent}
          </div>
          <span className="text-[10px] text-slate-600 font-bold flex items-center gap-1">
            {trendSummary.plaqueChange <= 0 ? (
              <span className="text-emerald-600 font-black flex items-center">
                <TrendingDown className="w-3 h-3 mr-0.5" /> {Math.abs(trendSummary.plaqueChange)} (Membaik)
              </span>
            ) : (
              <span className="text-rose-600 font-black flex items-center">
                <TrendingUp className="w-3 h-3 mr-0.5" /> +{trendSummary.plaqueChange} (Meningkat)
              </span>
            )}
            <span className="text-slate-400">vs Awal</span>
          </span>
        </div>

        {/* Average OHI-S Score */}
        <div className="p-4 rounded-2xl border border-cyan-100 bg-gradient-to-br from-cyan-50/50 to-white space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-cyan-900">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Rata-rata Skor OHI-S</span>
            <Award className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="text-2xl font-black text-cyan-900 font-mono">
            {trendSummary.avgOhisCurrent}
          </div>
          <span className="text-[10px] text-slate-600 font-bold flex items-center gap-1">
            {trendSummary.ohisChange <= 0 ? (
              <span className="text-emerald-600 font-black flex items-center">
                <TrendingDown className="w-3 h-3 mr-0.5" /> {Math.abs(trendSummary.ohisChange)} (Membaik)
              </span>
            ) : (
              <span className="text-rose-600 font-black flex items-center">
                <TrendingUp className="w-3 h-3 mr-0.5" /> +{trendSummary.ohisChange} (Meningkat)
              </span>
            )}
            <span className="text-slate-400">vs Awal</span>
          </span>
        </div>

        {/* Status Progresif Clinical Status */}
        <div className="p-4 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/50 to-white space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-emerald-900">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Progresifitas Klinis</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xs font-black text-emerald-900 flex items-center gap-1 mt-1">
            {trendSummary.progressDirection === 'improving' && (
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-lg text-[11px] font-black flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5" /> Progres Membaik (Positif)
              </span>
            )}
            {trendSummary.progressDirection === 'worsening' && (
              <span className="px-2 py-0.5 bg-rose-100 text-rose-800 border border-rose-300 rounded-lg text-[11px] font-black flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> Butuh Perhatian (Meningkat)
              </span>
            )}
            {trendSummary.progressDirection === 'stable' && (
              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-[11px] font-black">
                Relatif Stabil
              </span>
            )}
          </div>
          <span className="text-[10px] text-slate-500 font-bold block pt-1">
            {trendSummary.statusLabel}
          </span>
        </div>
      </div>

      {/* 4. MAIN COMPARATIVE TIME-SERIES CHART */}
      <div className="p-5 rounded-3xl border border-slate-200 bg-white space-y-3 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div>
            <h4 className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-cyan-600" />
              Grafik Perbandingan Rata-Rata Skor Plak (DI-S) & OHI-S Dari Waktu ke Waktu
            </h4>
            <p className="text-[10px] text-slate-500">
              Garis tren longitudinal menunjukkan perubahan rata-rata kebersihan mulut secara kronologis
            </p>
          </div>

          {/* Reference threshold legend */}
          <div className="flex items-center gap-3 text-[10px] font-bold text-slate-600">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Baik (≤1.2)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Sedang (1.3 - 3.0)
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Buruk (&gt;3.0)
            </span>
          </div>
        </div>

        {timeSeriesData.length > 0 ? (
          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={timeSeriesData} margin={{ top: 15, right: 15, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#94a3b8" />
                <YAxis domain={[0, 6]} tick={{ fontSize: 10, fontWeight: 'bold' }} stroke="#94a3b8" />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900/95 text-white p-3 rounded-2xl text-xs space-y-1.5 shadow-xl border border-slate-700 font-sans">
                          <p className="font-black text-cyan-300 border-b border-slate-700 pb-1 flex justify-between gap-4">
                            <span>{label}</span>
                            <span className="text-[10px] text-slate-400">{data.jumlahPemeriksaan} Pemeriksaan</span>
                          </p>
                          <div className="space-y-1 text-[11px] font-mono">
                            <p className="text-amber-300 flex justify-between gap-4">
                              <span>Skor Rata-Rata Plak (DI-S):</span>
                              <strong className="font-black">{data.avgPlaque}</strong>
                            </p>
                            <p className="text-cyan-300 flex justify-between gap-4">
                              <span>Skor Rata-Rata OHI-S:</span>
                              <strong className="font-black">{data.avgOhis}</strong>
                            </p>
                            <p className="text-indigo-300 flex justify-between gap-4">
                              <span>Skor Rata-Rata Kalkulus (CI-S):</span>
                              <strong className="font-black">{data.avgCalculus}</strong>
                            </p>
                          </div>
                          <div className="pt-1 border-t border-slate-700 text-[10px] font-bold flex justify-between">
                            <span className="text-slate-400">Kategori Kebersihan:</span>
                            <span className={data.category === 'Baik' ? 'text-emerald-400' : data.category === 'Sedang' ? 'text-amber-400' : 'text-rose-400'}>
                              {data.category}
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />

                {/* Clinical Reference Threshold Lines */}
                <ReferenceLine y={1.2} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'Batas Baik (1.2)', fill: '#10b981', fontSize: 9, position: 'right' }} />
                <ReferenceLine y={3.0} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: 'Batas Sedang (3.0)', fill: '#f59e0b', fontSize: 9, position: 'right' }} />

                {/* Bars for Number of Inspections */}
                <Bar dataKey="jumlahPemeriksaan" name="Jumlah Pemeriksaan Pasien" fill="#e2e8f0" radius={[4, 4, 0, 0]} yAxisId={0} opacity={0.5} />

                {/* Line 1: Plaque Score (DI-S) */}
                <Line
                  type="monotone"
                  dataKey="avgPlaque"
                  name="Skor Plak Rata-Rata (DI-S)"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#f59e0b', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6 }}
                />

                {/* Line 2: OHI-S Score */}
                <Line
                  type="monotone"
                  dataKey="avgOhis"
                  name="Skor OHI-S Rata-Rata"
                  stroke="#0284c7"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#0284c7', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 6 }}
                />

                {/* Line 3: Calculus Score */}
                <Line
                  type="monotone"
                  dataKey="avgCalculus"
                  name="Skor Kalkulus (CI-S)"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={{ r: 3, fill: '#8b5cf6' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="py-12 text-center text-slate-500 text-xs font-medium space-y-1">
            <Info className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="font-bold">Tidak ada data pemeriksaan yang cocok dengan filter saat ini.</p>
            <p className="text-[11px] text-slate-400">Coba atur ulang rentang waktu atau pilihan nama pasien.</p>
          </div>
        )}
      </div>

      {/* 5. CLINICAL TAKEAWAY & DOCTOR ADVISORY NOTE */}
      <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80 text-xs text-indigo-950 space-y-1.5 flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <strong className="block font-black uppercase text-[11px] tracking-wider text-indigo-900">
            Catatan Klinis Dokter Gigi & Evaluasi Longitudinal:
          </strong>
          <p className="text-slate-700 leading-relaxed font-medium">
            Pengurangan skor plak (Debris Index) merupakan indikator utama keberhasilan instruksi kontrol plak (Toothbrushing Instruction & Scaling). Evaluasi berkala setiap 3-6 bulan direkomendasikan untuk mempertahankan indeks OHI-S pada kategori <strong>Baik (≤ 1.2)</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
