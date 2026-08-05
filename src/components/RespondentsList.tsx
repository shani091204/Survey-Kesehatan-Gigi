import React, { useState, useMemo, useRef } from 'react';
import {
  Search,
  Trash2,
  Eye,
  ShieldAlert,
  CheckCircle2,
  User,
  ChevronLeft,
  ChevronRight,
  X,
  Heart,
  AlertCircle,
  Sparkles,
  Calendar,
  MapPin,
  BookOpen,
  HeartPulse,
  ListChecks,
  FileDown,
  UploadCloud,
  FileSpreadsheet,
  RefreshCw,
  Award,
  Filter,
  Layers,
  Users,
  Smile,
  Frown,
  CheckSquare,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Database,
  FileCode,
  Check,
  Building2,
  FolderOpen,
  Activity,
  Stethoscope
} from 'lucide-react';
import { RespondentData } from '../types';
import Odontogram from './Odontogram';
import {
  exportToExcel,
  exportToPdf,
  generateExcelTemplate,
  parseImportExcel,
  exportIndividualPdf,
  generateMockRespondents
} from '../lib/surveyEngine';
import DentalHygieneCard from './DentalHygieneCard';
import { SpssMasterExportModal } from './SpssMasterExportModal';
import {
  exportMasterDataToSpssExcel,
  exportMasterDataToSpssCsv,
  exportMasterDataToSpssSyntax
} from '../lib/spssMasterExport';

interface RespondentsListProps {
  respondents: RespondentData[];
  onDeleteRespondent: (id: string) => Promise<void>;
  onImportRespondents?: (data: RespondentData[]) => Promise<void>;
  userRole?: string;
  onUpdateRespondent?: (data: RespondentData) => void;
}

export type SidebarCategoryTab =
  | 'all'
  | 'age_children'
  | 'age_teens'
  | 'age_adults'
  | 'age_elderly'
  | 'caries_free'
  | 'has_caries'
  | 'ohis_good'
  | 'ohis_moderate'
  | 'ohis_poor'
  | 'needs_referral'
  | 'data_tools';

export default function RespondentsList({
  respondents,
  onDeleteRespondent,
  onImportRespondents,
  userRole,
  onUpdateRespondent
}: RespondentsListProps) {
  // 1. Primary Top Search Bar State
  const [searchTerm, setSearchTerm] = useState('');

  // 2. Left Sidebar Active Tab State
  const [activeCategoryTab, setActiveCategoryTab] = useState<SidebarCategoryTab>('all');

  // 3. Secondary / Advanced Filter States
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [genderFilter, setGenderFilter] = useState('all');
  const [schoolFilter, setSchoolFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [exactAgeFilter, setExactAgeFilter] = useState('');
  const [examDateFilter, setExamDateFilter] = useState('');
  const [referralFilter, setReferralFilter] = useState('all');

  // 4. Modal States
  const [selectedRespondent, setSelectedRespondent] = useState<RespondentData | null>(null);
  const [cardRespondentId, setCardRespondentId] = useState<string | null>(null);
  const [isSpssMasterModalOpen, setIsSpssMasterModalOpen] = useState(false);

  // 5. Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // 6. Excel Upload State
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

  // Tab Badge Counts Calculation
  const tabCounts = useMemo(() => {
    let children = 0;
    let teens = 0;
    let adults = 0;
    let elderly = 0;
    let cariesFree = 0;
    let hasCaries = 0;
    let ohisGood = 0;
    let ohisModerate = 0;
    let ohisPoor = 0;
    let needsReferral = 0;

    respondents.forEach(r => {
      // Age group
      if (r.umur >= 5 && r.umur <= 10) children++;
      else if (r.umur >= 11 && r.umur <= 18) teens++;
      else if (r.umur >= 19 && r.umur <= 60) adults++;
      else if (r.umur > 60) elderly++;

      // Caries
      const totalCaries = (r.deft ?? 0) + (r.dmft ?? 0);
      if (totalCaries === 0) cariesFree++;
      else hasCaries++;

      // OHI-S
      const di = r.debrisIndex ?? 0;
      const ci = r.calculusIndex ?? 0;
      const score = r.ohisScore ?? parseFloat((di + ci).toFixed(1));
      if (score <= 1.2) ohisGood++;
      else if (score <= 3.0) ohisModerate++;
      else ohisPoor++;

      // Referral
      if (r.tindakLanjut?.perluDirujuk) needsReferral++;
    });

    return {
      all: respondents.length,
      children,
      teens,
      adults,
      elderly,
      cariesFree,
      hasCaries,
      ohisGood,
      ohisModerate,
      ohisPoor,
      needsReferral
    };
  }, [respondents]);

  // Overall Statistics for Left Sidebar Widget
  const summaryStats = useMemo(() => {
    const maleCount = respondents.filter(r => r.jenisKelamin === 'Laki-laki').length;
    const femaleCount = respondents.filter(r => r.jenisKelamin === 'Perempuan').length;
    const avgDmft = respondents.length > 0
      ? (respondents.reduce((acc, r) => acc + (r.dmft ?? 0), 0) / respondents.length).toFixed(1)
      : '0.0';
    const avgDeft = respondents.length > 0
      ? (respondents.reduce((acc, r) => acc + (r.deft ?? 0), 0) / respondents.length).toFixed(1)
      : '0.0';
    return { maleCount, femaleCount, avgDmft, avgDeft };
  }, [respondents]);

  // Filtered respondents based on Top Search Bar + Left Sidebar Tab + Advanced Filters
  const filtered = useMemo(() => {
    return respondents.filter(r => {
      // 1. TOP SEARCH BAR FILTER: checks patient name OR ID (case-insensitive)
      if (searchTerm.trim() !== '') {
        const query = searchTerm.toLowerCase().trim();
        const matchesName = r.nama.toLowerCase().includes(query);
        const matchesId = (r.id && r.id.toLowerCase().includes(query));
        const matchesSchool = (r.sekolah && r.sekolah.toLowerCase().includes(query));
        const matchesRegion = (r.wilayah && r.wilayah.toLowerCase().includes(query));
        if (!matchesName && !matchesId && !matchesSchool && !matchesRegion) {
          return false;
        }
      }

      // 2. LEFT SIDEBAR CATEGORY TAB FILTER
      if (activeCategoryTab === 'age_children' && !(r.umur >= 5 && r.umur <= 10)) return false;
      if (activeCategoryTab === 'age_teens' && !(r.umur >= 11 && r.umur <= 18)) return false;
      if (activeCategoryTab === 'age_adults' && !(r.umur >= 19 && r.umur <= 60)) return false;
      if (activeCategoryTab === 'age_elderly' && !(r.umur > 60)) return false;
      
      const totalCaries = (r.deft ?? 0) + (r.dmft ?? 0);
      if (activeCategoryTab === 'caries_free' && totalCaries !== 0) return false;
      if (activeCategoryTab === 'has_caries' && totalCaries === 0) return false;

      const di = r.debrisIndex ?? 0;
      const ci = r.calculusIndex ?? 0;
      const ohisScore = r.ohisScore ?? parseFloat((di + ci).toFixed(1));
      if (activeCategoryTab === 'ohis_good' && !(ohisScore <= 1.2)) return false;
      if (activeCategoryTab === 'ohis_moderate' && !(ohisScore > 1.2 && ohisScore <= 3.0)) return false;
      if (activeCategoryTab === 'ohis_poor' && !(ohisScore > 3.0)) return false;

      if (activeCategoryTab === 'needs_referral' && !r.tindakLanjut?.perluDirujuk) return false;

      // 3. ADVANCED SECONDARY FILTERS
      if (genderFilter !== 'all' && r.jenisKelamin !== genderFilter) return false;
      if (schoolFilter !== 'all' && r.sekolah !== schoolFilter) return false;
      if (regionFilter !== 'all' && r.wilayah !== regionFilter) return false;
      if (exactAgeFilter && r.umur !== parseInt(exactAgeFilter)) return false;
      if (examDateFilter && r.tanggalInput !== examDateFilter) return false;

      if (referralFilter === 'rujuk' && !r.tindakLanjut?.perluDirujuk) return false;
      if (referralFilter === 'tidak' && r.tindakLanjut?.perluDirujuk) return false;

      return true;
    });
  }, [
    respondents,
    searchTerm,
    activeCategoryTab,
    genderFilter,
    schoolFilter,
    regionFilter,
    exactAgeFilter,
    examDateFilter,
    referralFilter
  ]);

  // Reset all filters & search
  const handleClearFilters = () => {
    setSearchTerm('');
    setActiveCategoryTab('all');
    setGenderFilter('all');
    setSchoolFilter('all');
    setRegionFilter('all');
    setExactAgeFilter('');
    setExamDateFilter('');
    setReferralFilter('all');
    setCurrentPage(1);
  };

  const hasActiveFilters = 
    searchTerm.trim() !== '' ||
    activeCategoryTab !== 'all' ||
    genderFilter !== 'all' ||
    schoolFilter !== 'all' ||
    regionFilter !== 'all' ||
    exactAgeFilter !== '' ||
    examDateFilter !== '' ||
    referralFilter !== 'all';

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

  // Sidebar Menu Items Config
  const sidebarSections = [
    {
      groupTitle: 'Pangkalan Data',
      items: [
        { id: 'all', label: 'Semua Responden', icon: Users, count: tabCounts.all, color: 'text-indigo-600' }
      ]
    },
    {
      groupTitle: 'Kelompok Usia',
      items: [
        { id: 'age_children', label: 'Anak-anak (5-10 th)', icon: Smile, count: tabCounts.children, color: 'text-emerald-600' },
        { id: 'age_teens', label: 'Remaja (11-18 th)', icon: User, count: tabCounts.teens, color: 'text-cyan-600' },
        { id: 'age_adults', label: 'Dewasa (19-60 th)', icon: Users, count: tabCounts.adults, color: 'text-indigo-600' },
        { id: 'age_elderly', label: 'Lansia (60+ th)', icon: HeartPulse, count: tabCounts.elderly, color: 'text-purple-600' }
      ]
    },
    {
      groupTitle: 'Status Karies Gigi',
      items: [
        { id: 'caries_free', label: 'Bebas Karies (Gigi Sehat)', icon: CheckCircle2, count: tabCounts.cariesFree, color: 'text-emerald-600' },
        { id: 'has_caries', label: 'Ada Karies Aktif', icon: Frown, count: tabCounts.hasCaries, color: 'text-rose-600' }
      ]
    },
    {
      groupTitle: 'Kebersihan Mulut (OHI-S)',
      items: [
        { id: 'ohis_good', label: 'OHI-S Baik (≤ 1.2)', icon: Sparkles, count: tabCounts.ohisGood, color: 'text-emerald-600' },
        { id: 'ohis_moderate', label: 'OHI-S Sedang (1.3-3.0)', icon: Activity, count: tabCounts.ohisModerate, color: 'text-amber-600' },
        { id: 'ohis_poor', label: 'OHI-S Buruk (> 3.0)', icon: AlertCircle, count: tabCounts.ohisPoor, color: 'text-rose-600' }
      ]
    },
    {
      groupTitle: 'Tindak Lanjut & Alat',
      items: [
        { id: 'needs_referral', label: 'Perlu Rujukan Faskes', icon: Stethoscope, count: tabCounts.needsReferral, color: 'text-rose-600' },
        { id: 'data_tools', label: 'Alat Impor & Ekspor Data', icon: Database, count: undefined, color: 'text-indigo-600' }
      ]
    }
  ];

  return (
    <div className="space-y-5 max-w-7xl mx-auto p-2" id="respondents-list-root">
      
      {/* ========================================================================= */}
      {/* 1. TOP HEADER & PROMINENT SEARCH BAR                                      */}
      {/* ========================================================================= */}
      <div className="glass-panel p-5 rounded-3xl shadow-md border border-white/60 space-y-3" id="top-search-header-container">
        
        {/* Title & Quick Stats Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-indigo-950/5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-indigo-950 tracking-tight">
                  Database &amp; Rekapitulasi Responden
                </h2>
                <span className="px-2.5 py-0.5 text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/60 rounded-full font-mono">
                  {respondents.length} Pasien Terdaftar
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Pencarian cepat nama subjek/ID responden serta klasifikasi kategori pada tab samping kiri.
              </p>
            </div>
          </div>

          {/* Quick Export Shortcuts */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setIsSpssMasterModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 rounded-xl text-xs font-black transition shadow-md shadow-amber-500/20 cursor-pointer group"
              title="Ekspor Master Data ke SPSS Statistics"
              id="btn-quick-spss-export-top"
            >
              <Database className="w-3.5 h-3.5 text-slate-950 group-hover:scale-110 transition" />
              <span>Ekspor Master SPSS</span>
            </button>

            <button
              onClick={() => exportToExcel(respondents, "Laporan Rekapitulasi Responden")}
              disabled={respondents.length === 0}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition shadow-md shadow-emerald-600/20 cursor-pointer"
              title="Unduh Rekap Excel"
              id="btn-quick-excel-export-top"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel (.xlsx)</span>
            </button>

            <button
              onClick={() => exportToPdf(respondents, "Laporan Rekapitulasi Responden")}
              disabled={respondents.length === 0}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold transition shadow-md shadow-indigo-600/20 cursor-pointer"
              title="Unduh Laporan PDF"
              id="btn-quick-pdf-export-top"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>PDF Rekap</span>
            </button>
          </div>
        </div>

        {/* PROMINENT TOP SEARCH BAR (Filter by Name or ID) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
          {/* Main Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-indigo-600" />
            <input
              type="text"
              id="input-search-respondents-top"
              placeholder="Ketik nama responden atau ID pasien untuk mencari (contoh: Siti, RESP-001, SD 01)..."
              value={searchTerm}
              onChange={e => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-11 pr-10 py-3 bg-white/80 hover:bg-white focus:bg-white border-2 border-indigo-200/80 focus:border-indigo-500 rounded-2xl text-slate-800 text-xs sm:text-sm font-semibold placeholder-slate-400 focus:outline-none transition shadow-sm"
              autoComplete="off"
            />
            {searchTerm && (
              <button
                onClick={() => { setSearchTerm(''); setCurrentPage(1); }}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
                title="Hapus kata kunci pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Toggle Advanced Filters Button */}
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={`flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl text-xs font-bold border transition shadow-xs cursor-pointer ${
              showAdvancedFilters || hasActiveFilters
                ? 'bg-indigo-50 text-indigo-700 border-indigo-300'
                : 'bg-white/60 text-slate-700 border-slate-200 hover:bg-white'
            }`}
            title="Filter Lanjutan (Sekolah, Wilayah, Gender, Tanggal, Umur)"
            id="btn-toggle-advanced-filters"
          >
            <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
            <span>Filter Lanjutan</span>
            {showAdvancedFilters ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {/* Reset Filters Button */}
          {hasActiveFilters && (
            <button
              onClick={handleClearFilters}
              className="flex items-center justify-center gap-1.5 px-4 py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-2xl text-xs font-black transition cursor-pointer"
              title="Reset semua filter dan pencarian"
              id="btn-reset-filters"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Realtime Search Results & Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 px-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-slate-600 font-medium">
              Menampilkan <strong className="text-indigo-950 font-black font-mono">{filtered.length}</strong> dari <strong className="text-slate-700 font-mono">{respondents.length}</strong> responden
            </span>
            {searchTerm.trim() && (
              <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                Kata kunci: "{searchTerm}"
              </span>
            )}
            {activeCategoryTab !== 'all' && (
              <span className="px-2 py-0.5 rounded-md bg-cyan-100 text-cyan-900 text-[10px] font-bold">
                Tab: {sidebarSections.flatMap(s => s.items).find(i => i.id === activeCategoryTab)?.label}
              </span>
            )}
          </div>

          <div className="text-[11px] text-slate-500 font-medium flex items-center gap-3">
            <span>L: <strong className="text-slate-800">{summaryStats.maleCount}</strong></span>
            <span>P: <strong className="text-slate-800">{summaryStats.femaleCount}</strong></span>
            <span>Rata-rata DMF-T: <strong className="text-indigo-700 font-mono">{summaryStats.avgDmft}</strong></span>
          </div>
        </div>

        {/* Collapsible Advanced Filters Panel */}
        {showAdvancedFilters && (
          <div className="mt-3 pt-3 border-t border-indigo-950/10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 animate-fadeIn">
            {/* School */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Sekolah / Instansi</label>
              <select
                value={schoolFilter}
                onChange={e => { setSchoolFilter(e.target.value); setCurrentPage(1); }}
                className="w-full px-3 py-2 bg-white/90 border border-slate-200 rounded-xl text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer truncate"
              >
                <option value="all">Semua Sekolah</option>
                {uniqueSchools.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            {/* Region */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Wilayah Puskesmas</label>
              <select
                value={regionFilter}
                onChange={e => { setRegionFilter(e.target.value); setCurrentPage(1); }}
                className="w-full px-3 py-2 bg-white/90 border border-slate-200 rounded-xl text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer truncate"
              >
                <option value="all">Semua Wilayah</option>
                {uniqueRegions.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>

            {/* Gender */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Jenis Kelamin</label>
              <select
                value={genderFilter}
                onChange={e => { setGenderFilter(e.target.value); setCurrentPage(1); }}
                className="w-full px-3 py-2 bg-white/90 border border-slate-200 rounded-xl text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="all">Semua Gender</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>

            {/* Exact Age */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Filter Umur Tepat</label>
              <input
                type="number"
                min="1"
                placeholder="Contoh: 12"
                value={exactAgeFilter}
                onChange={e => { setExactAgeFilter(e.target.value); setCurrentPage(1); }}
                className="w-full px-3 py-2 bg-white/90 border border-slate-200 rounded-xl text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Referral Status */}
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Status Rujukan</label>
              <select
                value={referralFilter}
                onChange={e => { setReferralFilter(e.target.value); setCurrentPage(1); }}
                className="w-full px-3 py-2 bg-white/90 border border-slate-200 rounded-xl text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                <option value="all">Semua Status</option>
                <option value="rujuk">Perlu Dirujuk</option>
                <option value="tidak">Tidak Perlu</option>
              </select>
            </div>
          </div>
        )}

      </div>

      {/* ========================================================================= */}
      {/* 2. MAIN WORKSPACE: LEFT SIDEBAR TABS + RIGHT CONTENT AREA                */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start" id="main-tabbed-layout">
        
        {/* ======================================================================= */}
        {/* A. LEFT SIDEBAR NAVIGATION TABS                                         */}
        {/* ======================================================================= */}
        <div className="lg:col-span-3 space-y-4" id="left-sidebar-navigation">
          
          <div className="glass-panel p-4 rounded-3xl border border-white/50 shadow-sm space-y-4">
            
            <div className="px-2 pt-1 flex items-center justify-between border-b border-indigo-950/5 pb-2">
              <span className="text-[11px] font-black text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-600" /> Kategori &amp; Tab
              </span>
              <span className="text-[10px] font-bold text-slate-400">
                12 Filter
              </span>
            </div>

            {/* Sidebar Sections */}
            <div className="space-y-4">
              {sidebarSections.map((sec, secIdx) => (
                <div key={secIdx} className="space-y-1">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2.5 block">
                    {sec.groupTitle}
                  </span>
                  
                  <div className="space-y-1">
                    {sec.items.map((item) => {
                      const IconComp = item.icon;
                      const isActive = activeCategoryTab === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveCategoryTab(item.id as SidebarCategoryTab);
                            setCurrentPage(1);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-2xl text-xs font-bold transition flex items-center justify-between gap-2 cursor-pointer ${
                            isActive
                              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                              : 'text-slate-700 hover:bg-white/60 hover:text-indigo-950'
                          }`}
                          id={`tab-btn-${item.id}`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <IconComp className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : item.color}`} />
                            <span className="truncate">{item.label}</span>
                          </div>

                          {item.count !== undefined && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Mini Summary Box inside Left Sidebar */}
            <div className="pt-2 border-t border-indigo-950/5">
              <div className="p-3 bg-indigo-50/50 rounded-2xl border border-indigo-100/60 space-y-1.5">
                <span className="text-[9px] font-black uppercase tracking-wider text-indigo-900 block flex items-center gap-1">
                  <HeartPulse className="w-3.5 h-3.5 text-indigo-600" /> Ringkasan Epidemiologi
                </span>
                <div className="grid grid-cols-2 gap-2 text-[10px] pt-1">
                  <div className="bg-white/70 p-1.5 rounded-xl border border-white">
                    <span className="text-slate-500 block">Rata def-t</span>
                    <strong className="text-slate-900 font-mono font-black text-xs">{summaryStats.avgDeft}</strong>
                  </div>
                  <div className="bg-white/70 p-1.5 rounded-xl border border-white">
                    <span className="text-slate-500 block">Rata DMF-T</span>
                    <strong className="text-slate-900 font-mono font-black text-xs">{summaryStats.avgDmft}</strong>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* ======================================================================= */}
        {/* B. RIGHT MAIN CONTENT AREA                                              */}
        {/* ======================================================================= */}
        <div className="lg:col-span-9 space-y-4" id="right-content-area">
          
          {/* TAB CONTENT 1: DATA TOOLS / ALAT IMPOR & EKSPOR */}
          {activeCategoryTab === 'data_tools' ? (
            <div className="space-y-4 animate-fadeIn">
              
              {/* Header Box */}
              <div className="glass-panel p-6 rounded-3xl border border-white/60 shadow-sm space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
                    <Database className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-indigo-950">
                      Pusat Manajemen Impor &amp; Ekspor Data
                    </h3>
                    <p className="text-xs text-slate-500">
                      Kelola transfer data secara massal, integrasi IBM SPSS Statistics, laporan epidemiologi, dan cetak massal.
                    </p>
                  </div>
                </div>
              </div>

              {/* Data Tools Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* 1. SPSS STATISTICS MASTER EXPORT */}
                <div className="glass-panel p-5 rounded-3xl border border-white/60 shadow-sm space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 text-[10px] font-black bg-amber-500/20 text-amber-800 border border-amber-400/40 rounded-full uppercase tracking-wider">
                        IBM SPSS v20 - v29 Ready
                      </span>
                      <Database className="w-5 h-5 text-amber-600" />
                    </div>
                    <h4 className="text-sm font-black text-slate-900">
                      Ekspor Master Data ke IBM SPSS
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Konversi otomatis seluruh variabel klinis (demografi, OHI-S, def-t, DMF-T, jaringan lunak, status karies) ke format matriks numerik baku dengan Kamus Variabel &amp; skrip sintaks .sps.
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap gap-2">
                    <button
                      onClick={() => setIsSpssMasterModalOpen(true)}
                      className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs rounded-xl shadow-md cursor-pointer transition flex items-center justify-center gap-2"
                      id="btn-open-spss-center-tab"
                    >
                      <Database className="w-4 h-4" />
                      <span>Buka Pusat Ekspor SPSS Statistics</span>
                    </button>
                  </div>
                </div>

                {/* 2. LAPORAN BULANAN & REKAPITULASI (EXCEL & PDF) */}
                <div className="glass-panel p-5 rounded-3xl border border-white/60 shadow-sm space-y-3 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 text-[10px] font-black bg-emerald-500/20 text-emerald-800 border border-emerald-400/40 rounded-full uppercase tracking-wider">
                        Laporan Resmi Puskesmas / Dinkes
                      </span>
                      <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                    </div>
                    <h4 className="text-sm font-black text-slate-900">
                      Ekspor Laporan Rekapitulasi Sesi
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Unduh tabel rekapitulasi data pemeriksaan dalam format lembar kerja Excel (.xlsx) atau dokumen PDF siap cetak untuk arsip dinas kesehatan.
                    </p>
                  </div>

                  <div className="pt-2 grid grid-cols-2 gap-2">
                    <button
                      onClick={() => exportToExcel(respondents, "Laporan Bulanan & Rekap Analisis")}
                      disabled={respondents.length === 0}
                      className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition flex items-center justify-center gap-1.5"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>Excel (.xlsx)</span>
                    </button>

                    <button
                      onClick={() => exportToPdf(respondents, "Laporan Bulanan & Rekap Analisis")}
                      disabled={respondents.length === 0}
                      className="py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition flex items-center justify-center gap-1.5"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>PDF Laporan</span>
                    </button>
                  </div>
                </div>

                {/* 3. IMPOR MASSAL EXCEL DARI LAPANGAN */}
                <div className="glass-panel p-5 rounded-3xl border border-white/60 shadow-sm space-y-3 flex flex-col justify-between md:col-span-2">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 text-[10px] font-black bg-cyan-500/20 text-cyan-800 border border-cyan-400/40 rounded-full uppercase tracking-wider">
                        Batch Data Entry
                      </span>
                      <UploadCloud className="w-5 h-5 text-cyan-600" />
                    </div>
                    <h4 className="text-sm font-black text-slate-900">
                      Impor Massal Data Responden dari File Excel (Batch Ingestion)
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Unduh template resmi pengisian offline, isi di lapangan atau sekolah, lalu unggah kembali file Excel untuk langsung menambahkan puluhan responden secara instan ke dalam sistem.
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => generateExcelTemplate()}
                      className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 font-bold text-xs rounded-xl cursor-pointer transition flex items-center gap-2"
                    >
                      <FileDown className="w-4 h-4 text-slate-600" />
                      <span>Unduh Template Baku Excel (.xlsx)</span>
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
                      className="py-2.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:opacity-40 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer transition flex items-center gap-2"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span>{importing ? 'Mengimpor Data...' : 'Unggah File Excel Responden'}</span>
                    </button>
                  </div>
                </div>

              </div>

            </div>
          ) : (
            /* TAB CONTENT 2: RESPONDENTS MASTER DATA TABLE */
            <div className="space-y-4 animate-fadeIn">
              
              {/* Active Tab Banner & Quick Actions */}
              <div className="glass-panel px-5 py-3.5 rounded-3xl border border-white/60 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-indigo-950">
                      {sidebarSections.flatMap(s => s.items).find(i => i.id === activeCategoryTab)?.label || 'Daftar Responden'}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Menampilkan <strong className="text-indigo-950 font-bold">{filtered.length}</strong> data pasien yang sesuai kriteria pencarian &amp; tab.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsSpssMasterModalOpen(true)}
                    className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-xl text-[11px] font-black transition flex items-center gap-1.5 cursor-pointer"
                    title="Ekspor ke SPSS"
                  >
                    <Database className="w-3.5 h-3.5 text-amber-700" />
                    <span>SPSS Format</span>
                  </button>

                  <button
                    onClick={() => exportToExcel(filtered, "Data_Responden_Filter")}
                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 rounded-xl text-[11px] font-black transition flex items-center gap-1.5 cursor-pointer"
                    title="Ekspor baris yang sedang tampil ke Excel"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Unduh Excel</span>
                  </button>
                </div>
              </div>

              {/* Main Data Table */}
              <div className="glass-panel rounded-3xl shadow-lg border border-white/40 overflow-hidden" id="respondents-table-wrapper">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-white/40 text-slate-600 border-b border-white/30 font-bold uppercase tracking-wider">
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
                          <td colSpan={8} className="py-14 text-center text-slate-500 bg-white/25">
                            <div className="max-w-md mx-auto space-y-2">
                              <Search className="w-8 h-8 text-slate-400 mx-auto opacity-60" />
                              <p className="font-bold text-slate-700 text-sm">
                                Tidak ada responden yang cocok dengan kriteria pencarian atau tab ini.
                              </p>
                              <p className="text-xs text-slate-400">
                                Coba ubah kata kunci pada kotak pencarian di bagian atas atau ganti pilihan tab di samping kiri.
                              </p>
                              {hasActiveFilters && (
                                <button
                                  onClick={handleClearFilters}
                                  className="mt-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition cursor-pointer"
                                >
                                  Bersihkan Semua Filter
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ) : (
                        paginatedItems.map((r) => {
                          const di = r.debrisIndex ?? 0;
                          const ci = r.calculusIndex ?? 0;
                          const score = r.ohisScore ?? parseFloat((di + ci).toFixed(1));
                          return (
                            <tr key={r.id} className="hover:bg-white/40 transition-colors">
                              <td className="py-3.5 px-4 font-extrabold text-indigo-950 max-w-[170px] truncate" title={r.nama}>
                                <span className="block text-xs font-black text-slate-900">{r.nama}</span>
                                <span className="block text-[9px] font-mono text-indigo-600 mt-0.5 font-bold truncate">
                                  ID: {r.id ? (r.id.length > 12 ? `${r.id.slice(0, 10)}...` : r.id) : '-'}
                                </span>
                              </td>
                              <td className="py-3.5 px-3">
                                <span className="block font-bold font-mono text-slate-800 text-xs">{r.umur} Tahun</span>
                                <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                                  r.jenisKelamin === 'Laki-laki' ? 'bg-indigo-100/60 text-indigo-800' : 'bg-pink-100/60 text-pink-800'
                                }`}>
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
                                  {r.gingivitis && <span className="bg-rose-100/60 text-rose-800 border border-rose-200/30 text-[9px] font-bold px-1.5 py-0.5 rounded">Gingivitis</span>}
                                  {r.fluorosis && <span className="bg-sky-100/60 text-sky-800 border border-sky-200/30 text-[9px] font-bold px-1.5 py-0.5 rounded">Fluorosis</span>}
                                  {r.maloklusi && <span className="bg-amber-100/60 text-amber-800 border border-amber-200/30 text-[9px] font-bold px-1.5 py-0.5 rounded">Maloklusi</span>}
                                  {r.stomatitis && <span className="bg-yellow-100/60 text-yellow-800 border border-yellow-200/30 text-[9px] font-bold px-1.5 py-0.5 rounded">Stomatitis</span>}
                                  {r.mukosa?.gusiBerdarah && <span className="bg-rose-100/50 text-rose-700 text-[9px] font-bold px-1.5 py-0.5 rounded">BOP</span>}
                                  {!r.gingivitis && !r.fluorosis && !r.maloklusi && !r.stomatitis && !r.mukosa?.gusiBerdarah && (
                                    <span className="text-slate-400 font-medium text-[10px]">Sehat</span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    onClick={() => setSelectedRespondent(r)}
                                    className="p-1.5 bg-white/60 hover:bg-indigo-600 text-indigo-600 hover:text-white border border-white/60 rounded-xl transition-all hover:scale-105 cursor-pointer shadow-xs"
                                    title="Lihat Detail Pemeriksaan"
                                    id={`btn-view-${r.id}`}
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => setCardRespondentId(r.id)}
                                    className="p-1.5 bg-white/60 hover:bg-amber-600 text-amber-600 hover:text-white border border-white/60 rounded-xl transition-all hover:scale-105 cursor-pointer shadow-xs"
                                    title="Kartu Pemeriksaan Kebersihan Gigi (OHI-S & Plak)"
                                    id={`btn-card-${r.id}`}
                                  >
                                    <Award className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => exportIndividualPdf(r)}
                                    className="p-1.5 bg-white/60 hover:bg-emerald-600 text-emerald-600 hover:text-white border border-white/60 rounded-xl transition-all hover:scale-105 cursor-pointer shadow-xs"
                                    title="Unduh Kartu Periksa Individu (PDF)"
                                    id={`btn-pdf-${r.id}`}
                                  >
                                    <FileDown className="w-4 h-4" />
                                  </button>
                                  {userRole === 'admin' && (
                                    <button
                                      onClick={() => handleDelete(r.id!, r.nama)}
                                      className="p-1.5 bg-white/60 hover:bg-rose-600 text-rose-600 hover:text-white border border-white/60 rounded-xl transition-all hover:scale-105 cursor-pointer shadow-xs"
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

                {/* Dynamic Pagination Controls */}
                <div className="bg-white/30 border-t border-white/30 px-4 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3" id="pagination-controls">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-600 font-semibold">
                      Menampilkan <strong>{filtered.length > 0 ? startIndex + 1 : 0}</strong> - <strong>{Math.min(startIndex + itemsPerPage, filtered.length)}</strong> dari <strong>{filtered.length}</strong> responden
                    </span>
                    
                    {/* Page Size Selector */}
                    <select
                      value={itemsPerPage}
                      onChange={e => { setItemsPerPage(parseInt(e.target.value)); setCurrentPage(1); }}
                      className="px-2.5 py-1 text-xs bg-white/70 border border-white/60 rounded-lg text-slate-700 font-bold focus:outline-none cursor-pointer"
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
                        className="p-1.5 bg-white/60 border border-white/70 rounded-xl text-slate-700 hover:bg-white disabled:opacity-30 transition cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-bold text-indigo-950 px-2 font-mono">Halaman {currentPage} / {totalPages}</span>
                      <button
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        className="p-1.5 bg-white/60 border border-white/70 rounded-xl text-slate-700 hover:bg-white disabled:opacity-30 transition cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 3. MODAL: DETAIL RESPONDENT (ODONTOGRAM & CLINICAL RECORD)                 */}
      {/* ========================================================================= */}
      {selectedRespondent && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn" id="respondent-detail-modal">
          <div className="glass-panel-heavy rounded-3xl border border-white/50 max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl relative animate-scaleIn">
            
            {/* Modal Header */}
            <div className="bg-indigo-950/95 backdrop-blur-md text-white px-6 py-4 rounded-t-3xl flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-300 shadow-inner shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight">{selectedRespondent.nama}</h3>
                  <p className="text-[10px] text-indigo-200 font-bold font-mono tracking-wide mt-0.5">
                    ID: {selectedRespondent.id} | Umur: {selectedRespondent.umur} th | Gender: {selectedRespondent.jenisKelamin} | Tgl: {selectedRespondent.tanggalInput}
                  </p>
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
                <span className="text-[10px] font-black text-indigo-900 uppercase tracking-widest block border-b border-indigo-100/60 pb-1.5">
                  Informasi Pasien Tambahan
                </span>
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
                      <strong className="font-mono text-slate-900 font-black">{selectedRespondent.gigiSulung?.sehat ?? 0}</strong>
                    </div>
                    <div className="flex justify-between text-rose-600">
                      <span>Berlubang / Karies (d)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiSulung?.karies ?? 0}</strong>
                    </div>
                    <div className="flex justify-between text-amber-600">
                      <span>Dicabut karies (e)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiSulung?.dicabutKaries ?? 0}</strong>
                    </div>
                    <div className="flex justify-between text-indigo-600">
                      <span>Tumpatan tanpa karies (f)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiSulung?.tumpatanTanpaKaries ?? 0}</strong>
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
                      <strong className="font-mono text-slate-900 font-black">{selectedRespondent.gigiTetap?.sehat ?? 0}</strong>
                    </div>
                    <div className="flex justify-between text-rose-600">
                      <span>Berlubang / Karies (D)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiTetap?.karies ?? 0}</strong>
                    </div>
                    <div className="flex justify-between text-amber-600">
                      <span>Dicabut karies (M)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiTetap?.dicabutKaries ?? 0}</strong>
                    </div>
                    <div className="flex justify-between text-indigo-600">
                      <span>Tumpatan tanpa karies (F)</span>
                      <strong className="font-mono font-black">{selectedRespondent.gigiTetap?.tumpatanTanpaKaries ?? 0}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clinical indexes */}
              <div className="bg-indigo-50/20 border border-white p-5 rounded-2xl shadow-xs space-y-3">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block border-b border-indigo-950/5 pb-1.5 flex items-center gap-1">
                  <HeartPulse className="w-4 h-4 text-indigo-600 animate-pulse" /> Hasil Pemeriksaan &amp; Indeks Otomatis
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
                    <span className="block text-[8px] font-bold text-indigo-900 uppercase tracking-wider">OHI-S Score &amp; Kategori</span>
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
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block border-b border-indigo-950/5 pb-1">
                  Catatan Diagnostik &amp; Perawatan
                </span>
                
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

              {/* Automatic Dental Recommendations Checklist */}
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
                    <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl font-bold border ${selectedRespondent.mukosa?.gusiBerdarah ? 'text-rose-700 bg-rose-100/40 border-rose-200/20' : 'text-slate-600 bg-white/40 border-white/50'}`}>
                      {selectedRespondent.mukosa?.gusiBerdarah ? '● Gusi Berdarah (BOP)' : '○ Gusi Sehat (Tanpa Berdarah)'}
                    </span>
                    <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl font-bold border ${selectedRespondent.mukosa?.lesiMukosaOral ? 'text-amber-700 bg-amber-100/40 border-amber-200/20' : 'text-slate-600 bg-white/40 border-white/50'}`}>
                      {selectedRespondent.mukosa?.lesiMukosaOral ? '● Ada Lesi Mukosa Oral' : '○ Mukosa Oral Normal'}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Rencana Tindak Lanjut</span>
                  <div className="space-y-1.5 text-xs font-semibold">
                    {selectedRespondent.tindakLanjut?.perluPerawatanSegera && (
                      <div className="flex items-center gap-2 text-rose-700 bg-rose-100/40 border border-rose-200/20 px-3 py-1.5 rounded-xl">
                        <AlertCircle className="w-4 h-4 text-rose-500 animate-bounce" /> Perlu Perawatan Segera
                      </div>
                    )}
                    {selectedRespondent.tindakLanjut?.perluPerawatanTidakSegera && (
                      <div className="flex items-center gap-2 text-amber-700 bg-amber-100/40 border border-amber-200/20 px-3 py-1.5 rounded-xl">
                        <CheckCircle2 className="w-4 h-4 text-amber-500" /> Perlu Perawatan Rutin
                      </div>
                    )}
                    <div className={`p-3 rounded-2xl border ${selectedRespondent.tindakLanjut?.perluDirujuk ? 'bg-rose-100/20 border-rose-200/20' : 'bg-emerald-100/20 border-emerald-200/20'}`}>
                      <strong className="block text-[9px] uppercase tracking-widest text-slate-400 mb-0.5">Rujukan Faskes</strong>
                      <span className="font-extrabold text-indigo-950 text-xs">
                        {selectedRespondent.tindakLanjut?.perluDirujuk 
                          ? `Dirujuk ke ${(selectedRespondent.tindakLanjut.dirujukKe || 'faskes').toUpperCase().replace('_', ' ')}` 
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

      {/* ========================================================================= */}
      {/* 4. MODAL: DENTAL HYGIENE OHI-S CARD                                       */}
      {/* ========================================================================= */}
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

      {/* ========================================================================= */}
      {/* 5. MODAL: SPSS MASTER DATA EXPORT CENTER                                  */}
      {/* ========================================================================= */}
      <SpssMasterExportModal
        isOpen={isSpssMasterModalOpen}
        onClose={() => setIsSpssMasterModalOpen(false)}
        respondents={respondents}
        sourceModuleName="Database Responden"
      />

    </div>
  );
}
