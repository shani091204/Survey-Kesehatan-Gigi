import React, { useState, useMemo, useRef } from 'react';
import { Search, Trash2, Eye, ShieldAlert, CheckCircle2, User, ChevronLeft, ChevronRight, X, Heart, AlertCircle, Sparkles, Calendar, MapPin, BookOpen, HeartPulse, ListChecks, FileDown, UploadCloud, FileSpreadsheet, RefreshCw, Award } from 'lucide-react';
import { RespondentData } from '../types';
import Odontogram from './Odontogram';
import { exportToExcel, exportToPdf, generateExcelTemplate, parseImportExcel, exportIndividualPdf, generateMockRespondents } from '../lib/surveyEngine';
import DentalHygieneCard from './DentalHygieneCard';

interface RespondentsListProps {
  respondents: RespondentData[];
  onDeleteRespondent: (id: string) => Promise<void>;
  onImportRespondents?: (data: RespondentData[]) => Promise<void>;
  userRole?: string;
  onUpdateRespondent?: (data: RespondentData) => void;
}

export default function RespondentsList({ respondents, onDeleteRespondent, onImportRespondents, userRole, onUpdateRespondent }: RespondentsListProps) {
  // Advanced search states
  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState('all');
  const [ageGroupFilter, setAgeGroupFilter] = useState('all');
  const [referralFilter, setReferralFilter] = useState('all');
  
  // New specific filters (Requirement 2)
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [exactAgeFilter, setExactAgeFilter] = useState('');
  const [examDateFilter, setExamDateFilter] = useState('');

  const [selectedRespondent, setSelectedRespondent] = useState<RespondentData | null>(null);
  const [cardRespondentId, setCardRespondentId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const parsedData = await parseImportExcel(file);
      if (parsedData.length === 0) {
        alert("Template kosong atau tidak mengandung baris data responden valid!");
        return;
      }
      if (onImportRespondents) {
        await onImportRespondents(parsedData);
      }
    } catch (err: any) {
      alert(err.message || "Gagal mengimpor file Excel!");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Dynamic filter lists from dataset
  const uniqueSchools = useMemo(() => {
    const set = new Set<string>();
    respondents.forEach(r => { if (r.sekolah) set.add(r.sekolah.trim()); });
    return Array.from(set).sort();
  }, [respondents]);

  const uniqueRegions = useMemo(() => {
    const set = new Set<string>();
    respondents.forEach(r => { if (r.wilayah) set.add(r.wilayah.trim()); });
    return Array.from(set).sort();
  }, [respondents]);

  // Handle Filtering
  const filtered = useMemo(() => {
    return respondents.filter(r => {
      // 1. Search based on: Name, ID, School, and Region (Requirement 2)
      const matchesSearch = 
        r.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.id && r.id.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (r.sekolah && r.sekolah.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (r.wilayah && r.wilayah.toLowerCase().includes(searchTerm.toLowerCase()));

      // 2. Filter criteria (Requirement 2)
      const matchesGender = genderFilter === 'all' || r.jenisKelamin === genderFilter;
      const matchesAgeGroup = ageGroupFilter === 'all' || r.kelompokUmur === ageGroupFilter;
      const matchesSchool = schoolFilter === 'all' || r.sekolah === schoolFilter;
      const matchesRegion = regionFilter === 'all' || r.wilayah === regionFilter;
      const matchesExactAge = !exactAgeFilter || r.umur === parseInt(exactAgeFilter);
      const matchesExamDate = !examDateFilter || r.tanggalInput === examDateFilter;
      
      let matchesReferral = true;
      if (referralFilter === 'rujuk') matchesReferral = r.tindakLanjut.perluDirujuk;
      else if (referralFilter === 'tidak') matchesReferral = !r.tindakLanjut.perluDirujuk;
      
      return matchesSearch && matchesGender && matchesAgeGroup && matchesSchool && matchesRegion && matchesExactAge && matchesExamDate && matchesReferral;
    });
  }, [respondents, searchTerm, genderFilter, ageGroupFilter, schoolFilter, regionFilter, exactAgeFilter, examDateFilter, referralFilter]);

  // Reset all filters
  const handleClearFilters = () => {
    setSearchTerm('');
    setGenderFilter('all');
    setAgeGroupFilter('all');
    setReferralFilter('all');
    setSchoolFilter('all');
    setRegionFilter('all');
    setExactAgeFilter('');
    setExamDateFilter('');
    setCurrentPage(1);
  };

  // Pagination
  const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedItems = filtered.slice(startIndex, startIndex + itemsPerPage);

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus data responden "${name}"? Tindakan ini akan menghapusnya dari cloud secara permanen.`)) {
      try {
        await onDeleteRespondent(id);
      } catch (err) {
        console.error("Gagal menghapus:", err);
        alert("Gagal menghapus responden dari Cloud Firestore.");
      }
    }
  };

  // Render index badges with conditional styling
  const renderIndexBadge = (val: number, limit: number) => {
    let color = 'bg-slate-50 text-slate-700 border-slate-200';
    if (val > 0 && val < limit) color = 'bg-amber-50 text-amber-700 border-amber-200';
    else if (val >= limit) color = 'bg-rose-50 text-rose-700 border-rose-200';
    return <span className={`text-xs font-bold font-mono px-2.5 py-0.5 rounded-full border ${color}`}>{val}</span>;
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto p-2" id="respondents-list-root">
      
      {/* Search & Dynamic Filter Controls */}
      <div className="glass-panel p-5 rounded-3xl shadow-sm border border-white/45 space-y-4" id="filters-container">
        
        {/* Row 1: Search, School, and Region */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Multi-field search */}
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4.5 h-4.5 text-indigo-600/70" />
            <input
              type="text"
              placeholder="Cari nama, ID, sekolah, wilayah..."
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full pl-10 pr-4 py-2.5 bg-white/45 border border-white/50 rounded-xl text-slate-800 text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white/80 transition-all font-semibold shadow-xs"
            />
          </div>

          {/* School Select */}
          <select
            value={schoolFilter}
            onChange={e => { setSchoolFilter(e.target.value); setCurrentPage(1); }}
            className="px-3.5 py-2.5 bg-white/45 border border-white/50 rounded-xl text-slate-700 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all cursor-pointer truncate"
          >
            <option value="all">Semua Sekolah / Instansi</option>
            {uniqueSchools.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          {/* Region Select */}
          <select
            value={regionFilter}
            onChange={e => { setRegionFilter(e.target.value); setCurrentPage(1); }}
            className="px-3.5 py-2.5 bg-white/45 border border-white/50 rounded-xl text-slate-700 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all cursor-pointer truncate"
          >
            <option value="all">Semua Wilayah Puskesmas</option>
            {uniqueRegions.map(r => <option key={r} value={r}>{r}</option>)}
          </select>

          {/* Examination Date Picker */}
          <div className="relative">
            <input
              type="date"
              value={examDateFilter}
              onChange={e => { setExamDateFilter(e.target.value); setCurrentPage(1); }}
              className="w-full px-3.5 py-2.5 bg-white/45 border border-white/50 rounded-xl text-slate-700 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all cursor-pointer"
            />
          </div>
        </div>

        {/* Row 2: Exact Age, Age Group, Gender, Referral */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-1 border-t border-indigo-950/5">
          {/* Exact Age Filter */}
          <input
            type="number"
            min="1"
            placeholder="Filter umur tepat..."
            value={exactAgeFilter}
            onChange={e => { setExactAgeFilter(e.target.value); setCurrentPage(1); }}
            className="w-full px-3.5 py-2.5 bg-white/45 border border-white/50 rounded-xl text-slate-800 text-xs placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all font-semibold shadow-xs"
          />

          {/* Age Group */}
          <select
            value={ageGroupFilter}
            onChange={e => { setAgeGroupFilter(e.target.value); setCurrentPage(1); }}
            className="px-3.5 py-2.5 bg-white/45 border border-white/50 rounded-xl text-slate-700 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all cursor-pointer"
          >
            <option value="all">Semua Kelompok Umur</option>
            <option value="5-10">Anak-anak (5-10 th)</option>
            <option value="10-18">Remaja (10-18 th)</option>
            <option value="18-60">Produktif (18-60 th)</option>
            <option value="60+">Lansia (60+ th)</option>
          </select>

          {/* Gender */}
          <select
            value={genderFilter}
            onChange={e => { setGenderFilter(e.target.value); setCurrentPage(1); }}
            className="px-3.5 py-2.5 bg-white/45 border border-white/50 rounded-xl text-slate-700 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all cursor-pointer"
          >
            <option value="all">Semua Jenis Kelamin</option>
            <option value="Laki-laki">Laki-laki</option>
            <option value="Perempuan">Perempuan</option>
          </select>

          {/* Referral Status */}
          <select
            value={referralFilter}
            onChange={e => { setReferralFilter(e.target.value); setCurrentPage(1); }}
            className="px-3.5 py-2.5 bg-white/45 border border-white/50 rounded-xl text-slate-700 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all cursor-pointer"
          >
            <option value="all">Semua Rujukan</option>
            <option value="rujuk">Memerlukan Rujukan</option>
            <option value="tidak">Tidak Perlu Rujukan</option>
          </select>

          {/* Clear Filters Button */}
          <button
            onClick={handleClearFilters}
            className="col-span-2 md:col-span-1 px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-700 text-xs font-black rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 uppercase tracking-wider"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Bersihkan Filter
          </button>
        </div>

        {/* Live Filter Counter */}
        <div className="text-[10px] text-slate-500 font-semibold flex justify-between items-center px-1">
          <span>Menampilkan <strong>{filtered.length}</strong> responden.</span>
          {examDateFilter && <span>Pemeriksaan Tanggal: <strong>{examDateFilter}</strong></span>}
        </div>
      </div>

      {/* Import / Export / Report Actions Panel (Requirement 5) */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4.5 bg-white/45 backdrop-blur-xl border border-white/50 rounded-2xl shadow-xs" id="data-actions-panel">
        
        {/* Left Side: Summary and PDF/Excel Exports */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[10px] font-black text-indigo-950 uppercase tracking-widest mr-1 flex items-center gap-1">
            <FileDown className="w-4 h-4 text-indigo-600" /> Ekspor Hasil Sesi:
          </span>
          
          <button
            onClick={() => exportToPdf(respondents, "Laporan Bulanan & Rekap Analisis")}
            disabled={respondents.length === 0}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-xs cursor-pointer transition flex items-center gap-1.5"
            title="Ekspor Laporan Bulanan & Rekapitulasi Epidemiologi Seluruh Responden (PDF)"
          >
            <FileDown className="w-3.5 h-3.5" /> PDF Laporan Bulanan & Rekap
          </button>

          <button
            onClick={() => exportToExcel(respondents, "Laporan Bulanan & Rekap Analisis")}
            disabled={respondents.length === 0}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-xs cursor-pointer transition flex items-center gap-1.5"
            title="Ekspor Seluruh Responden ke Format Excel Laporan Bulanan (XLSX)"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel Laporan Bulanan ({respondents.length} Data)
          </button>
        </div>

        {/* Right Side: Excel Template and Mass Upload Uploader */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-end">
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mr-1 flex items-center gap-1">
            <UploadCloud className="w-4 h-4 text-emerald-600" /> Impor Massal:
          </span>

          <button
            onClick={() => generateExcelTemplate()}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[10px] font-black uppercase tracking-wider rounded-xl cursor-pointer transition flex items-center gap-1.5"
            title="Unduh Template Excel Pengisian Massal Baku"
          >
            <FileDown className="w-3.5 h-3.5" /> Unduh Template Excel
          </button>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".xlsx, .xls"
            className="hidden"
          />

          <button
            onClick={handleImportClick}
            disabled={importing || !onImportRespondents}
            className="px-3.5 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-40 text-white text-[10px] font-black uppercase tracking-wider rounded-xl shadow-md cursor-pointer transition flex items-center gap-1.5"
            title="Unggah File Excel Berisi Data Responden"
          >
            <UploadCloud className="w-3.5 h-3.5" /> {importing ? 'Mengimpor...' : 'Unggah Massal (XLSX)'}
          </button>
        </div>

      </div>

      {/* Main Table */}
      <div className="glass-panel rounded-3xl shadow-lg border border-white/30 overflow-hidden animate-fadeIn" id="respondents-table-wrapper">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-white/30 text-slate-600 border-b border-white/30 font-bold uppercase tracking-wider">
                <th className="py-4 px-4 text-[10px]">Identitas Responden</th>
                <th className="py-4 px-3 text-[10px]">Umur / Gender</th>
                <th className="py-4 px-3 text-[10px]">Sekolah / Wilayah</th>
                <th className="py-4 px-3 text-[10px] text-center">Indeks def-t</th>
                <th className="py-4 px-3 text-[10px] text-center">Indeks DMF-T</th>
                <th className="py-4 px-3 text-[10px] text-center">OHI-S</th>
                <th className="py-4 px-3 text-[10px]">Temuan Klinis</th>
                <th className="py-4 px-4 text-[10px] text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/20 text-slate-700">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 font-bold bg-white/25">
                    Tidak ada responden yang cocok dengan kriteria pencarian atau filter.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((r) => {
                  const di = r.debrisIndex ?? 0;
                  const ci = r.calculusIndex ?? 0;
                  const score = r.ohisScore ?? parseFloat((di + ci).toFixed(1));
                  return (
                    <tr key={r.id} className="hover:bg-white/30 transition-colors">
                      <td className="py-3.5 px-4 font-extrabold text-indigo-950 max-w-[150px] truncate" title={r.nama}>
                        <span className="block">{r.nama}</span>
                        <span className="block text-[9px] font-mono text-slate-400 mt-0.5 font-bold truncate">ID: {r.id?.slice(0, 8)}...</span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="block font-bold font-mono text-slate-800 text-xs">{r.umur} Tahun</span>
                        <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold ${r.jenisKelamin === 'Laki-laki' ? 'bg-indigo-100/40 text-indigo-800' : 'bg-pink-100/40 text-pink-800'}`}>
                          {r.jenisKelamin}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 max-w-[160px] truncate">
                        <span className="block font-bold text-slate-700 truncate" title={r.sekolah}>{r.sekolah || '-'}</span>
                        <span className="block text-[9px] font-bold text-slate-500 truncate" title={r.wilayah}>{r.wilayah || '-'}</span>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {renderIndexBadge(r.deft, 3)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        {renderIndexBadge(r.dmft, 2)}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <div className="flex flex-col items-center">
                          <span className="font-mono text-xs font-black text-indigo-950">{score.toFixed(1)}</span>
                          <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-md mt-0.5 ${
                            score <= 1.2 ? 'bg-emerald-100 text-emerald-800' : score <= 3.0 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                          }`}>
                            {score <= 1.2 ? 'BAIK' : score <= 3.0 ? 'SEDANG' : 'BURUK'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex flex-wrap gap-1 max-w-[180px]">
                          {r.gingivitis && <span className="bg-rose-100/50 text-rose-800 border border-rose-200/10 text-[9px] font-bold px-1.5 py-0.5 rounded">Gingivitis</span>}
                          {r.fluorosis && <span className="bg-sky-100/50 text-sky-800 border border-sky-200/10 text-[9px] font-bold px-1.5 py-0.5 rounded">Fluorosis</span>}
                          {r.maloklusi && <span className="bg-amber-100/50 text-amber-800 border border-amber-200/10 text-[9px] font-bold px-1.5 py-0.5 rounded">Maloklusi</span>}
                          {r.stomatitis && <span className="bg-yellow-100/50 text-yellow-800 border border-yellow-200/10 text-[9px] font-bold px-1.5 py-0.5 rounded">Stomatitis</span>}
                          {r.mukosa.gusiBerdarah && <span className="bg-rose-100/40 text-rose-700 text-[9px] font-bold px-1.5 py-0.5 rounded">BOP</span>}
                          {!r.gingivitis && !r.fluorosis && !r.maloklusi && !r.stomatitis && !r.mukosa.gusiBerdarah && <span className="text-slate-400 font-medium">Sehat</span>}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedRespondent(r)}
                            className="p-1.5 bg-white/50 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-white/50 rounded-xl transition-all hover:scale-105 cursor-pointer"
                            title="Lihat Detail Pemeriksaan"
                            id={`btn-view-${r.id}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setCardRespondentId(r.id)}
                            className="p-1.5 bg-white/50 hover:bg-amber-600 text-amber-600 hover:text-white border border-white/50 rounded-xl transition-all hover:scale-105 cursor-pointer"
                            title="Kartu Pemeriksaan Kebersihan Gigi (OHI-S & Plak)"
                            id={`btn-card-${r.id}`}
                          >
                            <Award className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => exportIndividualPdf(r)}
                            className="p-1.5 bg-white/50 hover:bg-emerald-600 text-emerald-600 hover:text-white border border-white/50 rounded-xl transition-all hover:scale-105 cursor-pointer"
                            title="Unduh Kartu Periksa Individu (PDF)"
                          >
                            <FileDown className="w-4 h-4" />
                          </button>
                          {userRole === 'admin' && (
                            <button
                              onClick={() => handleDelete(r.id!, r.nama)}
                              className="p-1.5 bg-white/50 hover:bg-rose-600 text-rose-600 hover:text-white border border-white/50 rounded-xl transition-all hover:scale-105 cursor-pointer"
                              title="Hapus Responden"
                              id={`btn-delete-${r.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Dynamic Pagination Footer */}
        <div className="bg-white/20 border-t border-white/25 px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3" id="pagination-controls">
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-600 font-semibold">
              Menampilkan <strong>{startIndex + 1}</strong> - <strong>{Math.min(startIndex + itemsPerPage, filtered.length)}</strong> dari <strong>{filtered.length}</strong> responden
            </span>
            
            {/* Page Size Selector */}
            <select
              value={itemsPerPage}
              onChange={e => { setItemsPerPage(parseInt(e.target.value)); setCurrentPage(1); }}
              className="px-2 py-1 text-xs bg-white/55 border border-white/50 rounded-lg text-slate-700 font-bold focus:outline-none"
            >
              <option value="5">5 baris</option>
              <option value="10">10 baris</option>
              <option value="25">25 baris</option>
              <option value="50">50 baris</option>
            </select>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="p-1.5 bg-white/50 border border-white/60 rounded-xl text-slate-700 hover:bg-white/90 disabled:opacity-30 transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-indigo-950 px-2 font-mono">Halaman {currentPage} / {totalPages}</span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="p-1.5 bg-white/50 border border-white/60 rounded-xl text-slate-700 hover:bg-white/90 disabled:opacity-30 transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Inspect Detail Modal (Dental Record Map) */}
      {selectedRespondent && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn" id="respondent-detail-modal">
          <div className="glass-panel-heavy rounded-3xl border border-white/50 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative animate-scaleIn">
            
            {/* Modal Header */}
            <div className="bg-indigo-950/95 backdrop-blur-md text-white px-6 py-4 rounded-t-3xl flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-300 shadow-inner shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight">{selectedRespondent.nama}</h3>
                  <p className="text-[10px] text-indigo-200 font-bold font-mono tracking-wide mt-0.5">Umur: {selectedRespondent.umur} th | Gender: {selectedRespondent.jenisKelamin} | Tanggal Periksa: {selectedRespondent.tanggalInput}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedRespondent(null)}
                className="p-1.5 hover:bg-white/10 rounded-xl transition text-indigo-200 cursor-pointer"
                id="btn-close-modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 text-sm text-slate-700">
              
              {/* Patient Meta Characteristics Block */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white/40 p-4 rounded-2xl border border-white/50 shadow-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Pendidikan</span>
                  <span className="text-xs font-bold text-indigo-950">{selectedRespondent.pendidikan || 'Tidak Sekolah'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Pekerjaan</span>
                  <span className="text-xs font-bold text-indigo-950">{selectedRespondent.pekerjaan || 'Tidak Bekerja'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Sekolah</span>
                  <span className="text-xs font-bold text-indigo-950 truncate block" title={selectedRespondent.sekolah}>{selectedRespondent.sekolah || '-'}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Wilayah Kerja</span>
                  <span className="text-xs font-bold text-indigo-950 truncate block" title={selectedRespondent.wilayah}>{selectedRespondent.wilayah || '-'}</span>
                </div>
              </div>

              {/* Additional Patient Identity Info Grid */}
              <div className="bg-indigo-50/30 p-4.5 rounded-2xl border border-indigo-100/40 space-y-3">
                <span className="text-[10px] font-black text-indigo-900 uppercase tracking-widest block border-b border-indigo-100/60 pb-1.5">Informasi Pasien Tambahan</span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-4 text-xs">
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Tempat/Tgl Lahir</span>
                    <span className="font-extrabold text-slate-800">
                      {selectedRespondent.tempatLahir || '-'}{selectedRespondent.tanggalLahir ? `, ${selectedRespondent.tanggalLahir}` : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Berat / Tinggi Badan</span>
                    <span className="font-extrabold text-slate-800 font-mono">
                      {selectedRespondent.beratBadan ? `${selectedRespondent.beratBadan} Kg` : '-'}{' / '}{selectedRespondent.tinggiBadan ? `${selectedRespondent.tinggiBadan} Cm` : '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">No. HP</span>
                    <span className="font-extrabold text-slate-800 font-mono">{selectedRespondent.nomorHp || '-'}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Agama</span>
                    <span className="font-extrabold text-slate-800">{selectedRespondent.agama || '-'}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Suku / Bangsa</span>
                    <span className="font-extrabold text-slate-800">{selectedRespondent.suku || '-'}{' / '}{selectedRespondent.bangsa || 'Indonesia'}</span>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block text-rose-600">Alergi Pasien</span>
                    <span className={`font-extrabold ${selectedRespondent.alergi ? 'text-rose-600' : 'text-slate-800'}`}>{selectedRespondent.alergi || 'Tidak Ada'}</span>
                  </div>
                </div>
              </div>

              {/* Comparative Tooth Chart Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Primary Teeth */}
                <div className="border border-emerald-200/30 bg-emerald-50/20 p-4 rounded-2xl space-y-3 shadow-xs">
                  <div className="flex justify-between items-center border-b border-emerald-200/20 pb-2">
                    <span className="font-extrabold text-emerald-900 text-xs uppercase tracking-wider">Gigi Sulung (def-t)</span>
                    <span className="bg-emerald-100 text-emerald-800 font-mono text-[10px] font-black px-2.5 py-0.5 rounded-full border border-emerald-200/20">def-t: {selectedRespondent.deft}</span>
                  </div>
                  <div className="space-y-1.5 text-xs font-semibold">
                    <div className="flex justify-between text-slate-600">
                      <span>Sehat</span>
                      <strong className="font-mono text-slate-900 font-black">{selectedRespondent.gigiSulung.sehat}</strong>
                    </div>
                    <div className="flex justify-between text-rose-600">
                      <span>Berlubang / Karies (d)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiSulung.karies}</strong>
                    </div>
                    <div className="flex justify-between text-amber-600">
                      <span>Dicabut karies (e)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiSulung.dicabutKaries}</strong>
                    </div>
                    <div className="flex justify-between text-indigo-600">
                      <span>Tumpatan tanpa karies (f)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiSulung.tumpatanTanpaKaries}</strong>
                    </div>
                  </div>
                </div>

                {/* Permanent Teeth */}
                <div className="border border-indigo-200/30 bg-indigo-50/20 p-4 rounded-2xl space-y-3 shadow-xs">
                  <div className="flex justify-between items-center border-b border-indigo-200/20 pb-2">
                    <span className="font-extrabold text-indigo-900 text-xs uppercase tracking-wider">Gigi Tetap (DMF-T)</span>
                    <span className="bg-indigo-100 text-indigo-800 font-mono text-[10px] font-black px-2.5 py-0.5 rounded-full border border-indigo-200/20">DMF-T: {selectedRespondent.dmft}</span>
                  </div>
                  <div className="space-y-1.5 text-xs font-semibold">
                    <div className="flex justify-between text-slate-600">
                      <span>Sehat</span>
                      <strong className="font-mono text-slate-900 font-black">{selectedRespondent.gigiTetap.sehat}</strong>
                    </div>
                    <div className="flex justify-between text-rose-600">
                      <span>Berlubang / Karies (D)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiTetap.karies}</strong>
                    </div>
                    <div className="flex justify-between text-amber-600">
                      <span>Dicabut karies (M)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiTetap.dicabutKaries}</strong>
                    </div>
                    <div className="flex justify-between text-indigo-600">
                      <span>Tumpatan tanpa karies (F)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiTetap.tumpatanTanpaKaries}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Advanced Dental Clinical indexes (Requirement 3 & 4) */}
              <div className="bg-indigo-50/20 border border-white p-5 rounded-2xl shadow-xs space-y-3">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block border-b border-indigo-950/5 pb-1.5 flex items-center gap-1">
                  <HeartPulse className="w-4 h-4 text-indigo-600 animate-pulse" /> Hasil Pemeriksaan & Indeks Otomatis
                </span>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {/* Debris Index */}
                  <div className="bg-white/50 border border-white/60 p-2.5 rounded-xl text-center">
                    <span className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider">Debris Index (DI)</span>
                    <strong className="block text-sm font-mono font-black mt-0.5 text-indigo-950">{(selectedRespondent.debrisIndex ?? 0).toFixed(1)}</strong>
                  </div>

                  {/* Calculus Index */}
                  <div className="bg-white/50 border border-white/60 p-2.5 rounded-xl text-center">
                    <span className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider">Calculus Index (CI)</span>
                    <strong className="block text-sm font-mono font-black mt-0.5 text-indigo-950">{(selectedRespondent.calculusIndex ?? 0).toFixed(1)}</strong>
                  </div>

                  {/* OHI-S Score & Category */}
                  <div className="bg-indigo-100/30 border border-indigo-100/50 p-2.5 rounded-xl text-center col-span-2">
                    <span className="block text-[8px] font-bold text-indigo-900 uppercase tracking-wider">OHI-S Score & Kategori</span>
                    <div className="flex items-center justify-center gap-2 mt-0.5">
                      <strong className="text-sm font-mono font-black text-indigo-950">
                        {selectedRespondent.ohisScore ?? ((selectedRespondent.debrisIndex ?? 0) + (selectedRespondent.calculusIndex ?? 0)).toFixed(1)}
                      </strong>
                      <span className={`text-[8px] font-black px-2 py-0.5 rounded-md border ${
                        (selectedRespondent.ohisCategory === 'Baik' || !selectedRespondent.ohisCategory)
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                          : selectedRespondent.ohisCategory === 'Sedang' 
                            ? 'bg-amber-50 text-amber-800 border-amber-200' 
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}>
                        {selectedRespondent.ohisCategory?.toUpperCase() || 'BAIK'}
                      </span>
                    </div>
                  </div>

                  {/* CPI Score */}
                  <div className="bg-white/50 border border-white/60 p-2.5 rounded-xl text-center">
                    <span className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider">CPI Score</span>
                    <strong className="block text-sm font-mono font-black mt-0.5 text-indigo-950">{selectedRespondent.cpiScore ?? 0}</strong>
                  </div>

                  {/* Status Karies */}
                  <div className="bg-white/50 border border-white/60 p-2.5 rounded-xl text-center">
                    <span className="block text-[8px] font-bold text-slate-500 uppercase tracking-wider">Status Karies</span>
                    <strong className="block text-xs font-black mt-0.5 text-indigo-950">{selectedRespondent.statusKaries || 'Bebas Karies'}</strong>
                  </div>

                  {/* Risiko Karies */}
                  <div className="bg-indigo-100/30 border border-indigo-100/50 p-2.5 rounded-xl text-center col-span-2">
                    <span className="block text-[8px] font-bold text-indigo-900 uppercase tracking-wider">Tingkat Risiko Karies</span>
                    <span className={`inline-block text-[9px] font-black px-3 py-0.5 rounded-xl mt-1.5 border ${
                      selectedRespondent.risikoKaries === 'Tinggi' 
                        ? 'bg-rose-50 text-rose-800 border-rose-200' 
                        : selectedRespondent.risikoKaries === 'Sedang' 
                          ? 'bg-amber-50 text-amber-800 border-amber-200' 
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}>
                      {selectedRespondent.risikoKaries?.toUpperCase() || 'RENDAH'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Textual Clinical Examination Notes */}
              <div className="bg-white/40 border border-white/50 rounded-2xl p-4.5 space-y-3 shadow-xs">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block border-b border-indigo-950/5 pb-1">Catatan Diagnostik & Perawatan</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Keluhan Utama</span>
                    <p className="font-semibold text-indigo-950 italic mt-0.5">"{selectedRespondent.keluhanUtama || 'Tidak ada keluhan aktif.'}"</p>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Diagnosis Klinis</span>
                    <p className="font-semibold text-slate-800 mt-0.5">{selectedRespondent.diagnosis || '-'}</p>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Rencana Perawatan (RTL)</span>
                    <p className="font-semibold text-slate-800 mt-0.5">{selectedRespondent.rencanaPerawatan || '-'}</p>
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">Catatan Tambahan Pemeriksaan</span>
                    <p className="font-semibold text-slate-800 mt-0.5">{selectedRespondent.catatanPemeriksaan || '-'}</p>
                  </div>
                </div>
              </div>

              {/* Automatic Dental Recommendations Checklist (Requirement 5) */}
              <div className="bg-emerald-50/20 border border-emerald-100/35 rounded-2xl p-4.5 space-y-3">
                <span className="text-[10px] font-black text-emerald-900 uppercase tracking-widest block border-b border-emerald-200/25 pb-1 flex items-center gap-1">
                  <ListChecks className="w-4 h-4 text-emerald-600" /> Rekomendasi Medis Otomatis (Rencana Edukasi)
                </span>
                <ul className="space-y-1.5 text-xs font-semibold text-slate-700 list-none pl-0">
                  {(!selectedRespondent.rekomendasi || selectedRespondent.rekomendasi.length === 0) ? (
                    <li className="flex items-start gap-2 text-slate-500 italic">
                      • Menjaga kebersihan gigi dengan menyikat gigi 2 kali sehari secara rutin.
                    </li>
                  ) : (
                    selectedRespondent.rekomendasi.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-slate-600">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              {/* Visual Odontogram Record (Read-Only) */}
              <div className="border border-white/30 rounded-3xl overflow-hidden shadow-xs">
                <Odontogram 
                  teethStatus={selectedRespondent.teethStatus || {}} 
                  readOnly={true} 
                />
              </div>

              {/* Mukosa Detail & Follow Up Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-t border-white/20 pt-5">
                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Kondisi Jaringan Lunak</span>
                  <div className="flex flex-col gap-1.5">
                    <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl font-bold border ${selectedRespondent.mukosa.gusiBerdarah ? 'text-rose-700 bg-rose-100/40 border-rose-200/20' : 'text-slate-600 bg-white/40 border-white/50'}`}>
                      {selectedRespondent.mukosa.gusiBerdarah ? '● Gusi Berdarah (BOP)' : '○ Gusi Sehat (Tanpa Berdarah)'}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl font-bold border ${selectedRespondent.mukosa.lesiMukosaOral ? 'text-amber-700 bg-amber-100/40 border-amber-200/20' : 'text-slate-600 bg-white/40 border-white/50'}`}>
                      {selectedRespondent.mukosa.lesiMukosaOral ? '● Ada Lesi Mukosa Oral' : '○ Mukosa Oral Normal'}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Rencana Tindak Lanjut</span>
                  <div className="space-y-1.5 text-xs font-semibold">
                    {selectedRespondent.tindakLanjut.perluPerawatanSegera && (
                      <div className="flex items-center gap-2 text-rose-700 bg-rose-100/40 border border-rose-200/20 px-3 py-1.5 rounded-xl">
                        <AlertCircle className="w-4 h-4 text-rose-500 animate-bounce" /> Perlu Perawatan Segera
                      </div>
                    )}
                    {selectedRespondent.tindakLanjut.perluPerawatanTidakSegera && (
                      <div className="flex items-center gap-2 text-amber-700 bg-amber-100/40 border border-amber-200/20 px-3 py-1.5 rounded-xl">
                        <CheckCircle2 className="w-4 h-4 text-amber-500" /> Perlu Perawatan Rutin
                      </div>
                    )}
                    <div className={`p-3 rounded-2xl border ${selectedRespondent.tindakLanjut.perluDirujuk ? 'bg-rose-100/20 border-rose-200/20' : 'bg-emerald-100/20 border-emerald-200/20'}`}>
                      <strong className="block text-[9px] uppercase tracking-widest text-slate-400 mb-0.5">Rujukan Faskes</strong>
                      <span className="font-extrabold text-indigo-950 text-xs">
                        {selectedRespondent.tindakLanjut.perluDirujuk 
                          ? `Dirujuk ke ${selectedRespondent.tindakLanjut.dirujukKe.toUpperCase().replace('_', ' ')}` 
                          : 'Tidak memerlukan rujukan lanjutan'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-white/30 backdrop-blur-md px-6 py-4 rounded-b-3xl border-t border-white/20 flex justify-end">
              <button
                onClick={() => setSelectedRespondent(null)}
                className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/10 cursor-pointer transition"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DENTAL HYGIENE OHI-S CARD MODAL */}
      {cardRespondentId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-5xl my-8 bg-white/95 backdrop-blur-2xl rounded-3xl p-6 border border-white shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Award className="w-6 h-6 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900">
                  Kartu Pemeriksaan Kebersihan Gigi
                </h3>
              </div>
              <button
                onClick={() => setCardRespondentId(null)}
                className="p-2 text-slate-400 hover:text-slate-800 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <DentalHygieneCard
              respondents={respondents}
              initialSelectedId={cardRespondentId}
              onClose={() => setCardRespondentId(null)}
              userRole={userRole as any}
              onUpdateRespondent={onUpdateRespondent}
            />
          </div>
        </div>
      )}
    </div>
  );
}
