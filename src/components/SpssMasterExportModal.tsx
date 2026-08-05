import React, { useState, useMemo } from 'react';
import { RespondentData } from '../types';
import {
  SPSS_VARIABLE_METADATA,
  transformRespondentsToSpssRows,
  exportMasterDataToSpssExcel,
  exportMasterDataToSpssCsv,
  exportMasterDataToSpssSyntax,
  generateSpssMasterSyntax,
  generateSpssTabDelimitedData
} from '../lib/spssMasterExport';
import {
  FileSpreadsheet,
  Download,
  FileCode,
  Copy,
  Check,
  X,
  Database,
  BookOpen,
  Table as TableIcon,
  HelpCircle,
  Sparkles,
  Layers,
  FileText,
  Search,
  Filter
} from 'lucide-react';

interface SpssMasterExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  respondents: RespondentData[];
  sourceModuleName?: string;
}

export const SpssMasterExportModal: React.FC<SpssMasterExportModalProps> = ({
  isOpen,
  onClose,
  respondents,
  sourceModuleName = 'Analisis Statistik'
}) => {
  const [activeTab, setActiveTab] = useState<'preview_data' | 'variable_view' | 'syntax' | 'guide'>('preview_data');
  const [copiedData, setCopiedData] = useState(false);
  const [copiedSyntax, setCopiedSyntax] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const spssRows = useMemo(() => {
    return transformRespondentsToSpssRows(respondents);
  }, [respondents]);

  const syntaxString = useMemo(() => {
    return generateSpssMasterSyntax('SPSS_Master_Data_Epidemiologi.csv');
  }, []);

  const filteredMetadata = useMemo(() => {
    return SPSS_VARIABLE_METADATA.filter(meta => {
      const matchCategory = categoryFilter === 'ALL' || meta.categoryGroup === categoryFilter;
      const matchSearch =
        meta.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
        meta.label.toLowerCase().includes(searchFilter.toLowerCase()) ||
        meta.values.toLowerCase().includes(searchFilter.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [categoryFilter, searchFilter]);

  const handleCopyClipboardData = () => {
    const tsv = generateSpssTabDelimitedData(respondents);
    navigator.clipboard.writeText(tsv);
    setCopiedData(true);
    setTimeout(() => setCopiedData(false), 2500);
  };

  const handleCopySyntax = () => {
    navigator.clipboard.writeText(syntaxString);
    setCopiedSyntax(true);
    setTimeout(() => setCopiedSyntax(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-fadeIn" id="spss-master-export-modal">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-slate-100">
        
        {/* MODAL HEADER */}
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-cyan-300 shadow-inner">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white uppercase tracking-wider">
                  Ekspor Master Data ke Aplikasi IBM SPSS
                </h3>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 rounded-full font-mono">
                  SPSS Statistics Ready
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Konversi seluruh data mentah pemeriksaan ({respondents.length} responden) ke matriks variabel numerik standar SPSS lengkap dengan Kamus Variabel &amp; Sintaks Otomatis.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
            title="Tutup Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* TOP QUICK DOWNLOAD TOOLBAR */}
        <div className="px-6 py-3 bg-slate-950/60 border-b border-white/5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-semibold text-slate-400">Pilihan Unduhan Master:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 1. EXCEL WORKBOOK (RECOMMENDED) */}
            <button
              onClick={() => exportMasterDataToSpssExcel(respondents)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow-md cursor-pointer group"
              id="btn-download-spss-excel"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-200 group-hover:scale-110 transition" />
              <span>Excel SPSS (.xlsx)</span>
            </button>

            {/* 2. CSV MASTER DATA */}
            <button
              onClick={() => exportMasterDataToSpssCsv(respondents)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition shadow-md cursor-pointer group"
              id="btn-download-spss-csv"
            >
              <Download className="w-3.5 h-3.5 text-cyan-200 group-hover:scale-110 transition" />
              <span>CSV Master Data (.csv)</span>
            </button>

            {/* 3. SYNTAX SCRIPT (.SPS) */}
            <button
              onClick={() => exportMasterDataToSpssSyntax()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition shadow-md cursor-pointer group"
              id="btn-download-spss-sps"
            >
              <FileCode className="w-3.5 h-3.5 text-indigo-200 group-hover:scale-110 transition" />
              <span>Skrip Sintaks (.sps)</span>
            </button>

            {/* 4. COPY TO CLIPBOARD */}
            <button
              onClick={handleCopyClipboardData}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-md cursor-pointer border ${
                copiedData
                  ? 'bg-emerald-500/30 text-emerald-300 border-emerald-400'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              id="btn-copy-spss-clipboard"
            >
              {copiedData ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-300" />}
              <span>{copiedData ? 'Data Berhasil Disalin!' : 'Salin untuk Paste ke SPSS'}</span>
            </button>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="px-6 border-b border-white/10 bg-slate-900/90 flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('preview_data')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'preview_data'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <TableIcon className="w-4 h-4" />
            <span>1. Data View (Matriks Responden)</span>
            <span className="px-1.5 py-0.2 text-[10px] bg-slate-800 rounded-md text-slate-300 font-mono">
              {respondents.length} Baris
            </span>
          </button>

          <button
            onClick={() => setActiveTab('variable_view')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'variable_view'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>2. Variable View (Kamus &amp; Kode Variabel)</span>
            <span className="px-1.5 py-0.2 text-[10px] bg-slate-800 rounded-md text-slate-300 font-mono">
              {SPSS_VARIABLE_METADATA.length} Variabel
            </span>
          </button>

          <button
            onClick={() => setActiveTab('syntax')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'syntax'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCode className="w-4 h-4" />
            <span>3. Skrip Sintaks SPSS (.sps)</span>
          </button>

          <button
            onClick={() => setActiveTab('guide')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === 'guide'
                ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            <span>4. Panduan Langkah Import ke SPSS</span>
          </button>
        </div>

        {/* MODAL BODY CONTENT */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-950/40">
          
          {/* TAB 1: PREVIEW DATA VIEW */}
          {activeTab === 'preview_data' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                    <TableIcon className="w-4 h-4 text-cyan-400" />
                    Tampilan Data View (Struktur Kolom Sesuai Format IBM SPSS)
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Setiap baris mewakili 1 responden dengan variabel numerik berkode (misal: Jenis Kelamin: 1=Laki-laki, 2=Perempuan; OHI-S: 1=Baik, 2=Sedang, 3=Buruk; Karies: 0=Bebas, 1=Ada).
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400">Total Sampel:</span>{' '}
                  <span className="text-xs font-bold text-emerald-400 font-mono">{respondents.length} Pasien</span>
                </div>
              </div>

              {/* Data Table Matrix */}
              <div className="overflow-x-auto border border-slate-800 rounded-2xl bg-slate-900/60 shadow-inner max-h-96">
                <table className="w-full text-[11px] text-left border-collapse font-sans">
                  <thead className="bg-slate-800/90 sticky top-0 z-10 text-slate-200 text-[10px] font-black uppercase tracking-wider border-b border-slate-700">
                    <tr>
                      <th className="p-2.5 border-r border-slate-700 text-center font-mono">No</th>
                      <th className="p-2.5 border-r border-slate-700">ID Pasien</th>
                      <th className="p-2.5 border-r border-slate-700">Nama Subjek</th>
                      <th className="p-2.5 border-r border-slate-700 text-right font-mono">Usia</th>
                      <th className="p-2.5 border-r border-slate-700 text-center font-mono">JK Kode</th>
                      <th className="p-2.5 border-r border-slate-700">Jenis Kelamin</th>
                      <th className="p-2.5 border-r border-slate-700 text-right font-mono">DI-S</th>
                      <th className="p-2.5 border-r border-slate-700 text-right font-mono">CI-S</th>
                      <th className="p-2.5 border-r border-slate-700 text-right font-mono text-cyan-300">OHI-S</th>
                      <th className="p-2.5 border-r border-slate-700 text-center font-mono">OHIS Kode</th>
                      <th className="p-2.5 border-r border-slate-700">Kategori OHI-S</th>
                      <th className="p-2.5 border-r border-slate-700 text-right font-mono text-amber-300">DMF-T</th>
                      <th className="p-2.5 border-r border-slate-700 text-right font-mono">D</th>
                      <th className="p-2.5 border-r border-slate-700 text-right font-mono">M</th>
                      <th className="p-2.5 border-r border-slate-700 text-right font-mono">F</th>
                      <th className="p-2.5 border-r border-slate-700 text-right font-mono text-amber-300">def-t</th>
                      <th className="p-2.5 border-r border-slate-700 text-center font-mono">Bebas Karies</th>
                      <th className="p-2.5 border-r border-slate-700 text-center font-mono">Gingivitis</th>
                      <th className="p-2.5 border-r border-slate-700 text-center font-mono">BOP Berdarah</th>
                      <th className="p-2.5 border-r border-slate-700 text-center font-mono">Maloklusi</th>
                      <th className="p-2.5 border-r border-slate-700">Wilayah</th>
                      <th className="p-2.5">Sekolah / Instansi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300 font-mono text-[11px]">
                    {spssRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/50 transition">
                        <td className="p-2 border-r border-slate-800 text-center text-slate-500">{row.NO_RESPONDEN}</td>
                        <td className="p-2 border-r border-slate-800 font-medium text-slate-300 whitespace-nowrap">{row.ID_PASIEN}</td>
                        <td className="p-2 border-r border-slate-800 font-sans font-medium text-white whitespace-nowrap">{row.NAMA_SUBJEK}</td>
                        <td className="p-2 border-r border-slate-800 text-right">{row.USIA}</td>
                        <td className="p-2 border-r border-slate-800 text-center font-bold text-cyan-400">{row.JK_KODE}</td>
                        <td className="p-2 border-r border-slate-800 font-sans text-slate-300">{row.JK_LABEL}</td>
                        <td className="p-2 border-r border-slate-800 text-right text-slate-300">{row.DI_S !== '' ? row.DI_S : '-'}</td>
                        <td className="p-2 border-r border-slate-800 text-right text-slate-300">{row.CI_S !== '' ? row.CI_S : '-'}</td>
                        <td className="p-2 border-r border-slate-800 text-right font-bold text-cyan-300">{row.OHIS_SCORE !== '' ? row.OHIS_SCORE : '-'}</td>
                        <td className="p-2 border-r border-slate-800 text-center font-bold text-cyan-400">{row.OHIS_KODE}</td>
                        <td className="p-2 border-r border-slate-800 font-sans text-slate-300 whitespace-nowrap">{row.OHIS_KAT_LABEL}</td>
                        <td className="p-2 border-r border-slate-800 text-right font-bold text-amber-300">{row.DMFT_TOTAL}</td>
                        <td className="p-2 border-r border-slate-800 text-right text-slate-400">{row.D_KARIES}</td>
                        <td className="p-2 border-r border-slate-800 text-right text-slate-400">{row.M_CABUT}</td>
                        <td className="p-2 border-r border-slate-800 text-right text-slate-400">{row.F_TUMPAT}</td>
                        <td className="p-2 border-r border-slate-800 text-right font-bold text-amber-300">{row.DEFT_TOTAL}</td>
                        <td className="p-2 border-r border-slate-800 text-center">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${row.STATUS_BEBAS_KARIES === 0 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                            {row.STATUS_BEBAS_KARIES} ({row.STATUS_BEBAS_KARIES === 0 ? 'Bebas' : 'Ada'})
                          </span>
                        </td>
                        <td className="p-2 border-r border-slate-800 text-center text-slate-300">{row.GINGIVITIS_KODE}</td>
                        <td className="p-2 border-r border-slate-800 text-center text-slate-300">{row.GUSI_BERDARAH_KODE}</td>
                        <td className="p-2 border-r border-slate-800 text-center text-slate-300">{row.MALOKLUSI_KODE}</td>
                        <td className="p-2 border-r border-slate-800 font-sans text-slate-300 whitespace-nowrap">{row.WILAYAH_KERJA}</td>
                        <td className="p-2 font-sans text-slate-300 whitespace-nowrap">{row.SEKOLAH_INSTANSI}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: VARIABLE VIEW CODEBOOK */}
          {activeTab === 'variable_view' && (
            <div className="space-y-4">
              {/* Filter and Search Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Search className="w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    placeholder="Cari nama atau label variabel SPSS..."
                    className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 w-full sm:w-64"
                  />
                </div>

                {/* Category Group Filter Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
                  {['ALL', 'Demografi', 'OHI-S', 'DMF-T', 'def-t', 'Jaringan Lunak', 'Antropometri', 'Pemeriksaan'].map((grp) => (
                    <button
                      key={grp}
                      onClick={() => setCategoryFilter(grp)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                        categoryFilter === grp
                          ? 'bg-cyan-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {grp}
                    </button>
                  ))}
                </div>
              </div>

              {/* Variable View Dictionary Table */}
              <div className="overflow-x-auto border border-slate-800 rounded-2xl bg-slate-900/60 shadow-inner max-h-96">
                <table className="w-full text-[11px] text-left border-collapse font-sans">
                  <thead className="bg-slate-800/90 sticky top-0 z-10 text-slate-200 text-[10px] font-black uppercase tracking-wider border-b border-slate-700">
                    <tr>
                      <th className="p-2.5 border-r border-slate-700">Name (SPSS)</th>
                      <th className="p-2.5 border-r border-slate-700">Type</th>
                      <th className="p-2.5 border-r border-slate-700 text-center font-mono">Width</th>
                      <th className="p-2.5 border-r border-slate-700 text-center font-mono">Dec</th>
                      <th className="p-2.5 border-r border-slate-700">Label</th>
                      <th className="p-2.5 border-r border-slate-700 min-w-[200px]">Values (Coding)</th>
                      <th className="p-2.5 border-r border-slate-700 text-center">Missing</th>
                      <th className="p-2.5 border-r border-slate-700 text-center">Measure</th>
                      <th className="p-2.5">Kategori</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300 text-[11px]">
                    {filteredMetadata.map((meta, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/50 transition">
                        <td className="p-2 border-r border-slate-800 font-mono font-bold text-cyan-300">{meta.name}</td>
                        <td className="p-2 border-r border-slate-800 font-mono text-slate-400">{meta.type}</td>
                        <td className="p-2 border-r border-slate-800 text-center font-mono text-slate-400">{meta.width}</td>
                        <td className="p-2 border-r border-slate-800 text-center font-mono text-slate-400">{meta.decimals}</td>
                        <td className="p-2 border-r border-slate-800 font-medium text-white">{meta.label}</td>
                        <td className="p-2 border-r border-slate-800 text-[10px] text-amber-200/90 font-mono bg-amber-950/10">
                          {meta.values}
                        </td>
                        <td className="p-2 border-r border-slate-800 text-center font-mono text-slate-500">{meta.missing}</td>
                        <td className="p-2 border-r border-slate-800 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                              meta.measure === 'Scale'
                                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                : meta.measure === 'Ordinal'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            }`}
                          >
                            {meta.measure}
                          </span>
                        </td>
                        <td className="p-2 text-slate-400 text-[10px]">{meta.categoryGroup}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: SPSS SYNTAX SCRIPT */}
          {activeTab === 'syntax' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 bg-slate-900/80 p-4 rounded-2xl border border-slate-800">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                    <FileCode className="w-4 h-4 text-cyan-400" />
                    Skrip Sintaks Otomatis SPSS (.sps)
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Jalankan skrip ini di SPSS (Menu: <code>Run &gt; All</code>) untuk membaca file CSV, memberikan Variable Labels, Value Labels, Measurement Levels (Scale/Nominal/Ordinal), serta contoh analisis deskriptif &amp; bivariat secara instan.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopySyntax}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-md cursor-pointer border ${
                      copiedSyntax
                        ? 'bg-emerald-500/30 text-emerald-300 border-emerald-400'
                        : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400/40'
                    }`}
                  >
                    {copiedSyntax ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSyntax ? 'Tersalin!' : 'Salin Sintaks'}</span>
                  </button>

                  <button
                    onClick={() => exportMasterDataToSpssSyntax()}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold transition shadow-md cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh .sps</span>
                  </button>
                </div>
              </div>

              {/* Code display block */}
              <div className="relative rounded-2xl bg-slate-950 border border-slate-800 p-4 overflow-x-auto max-h-96 shadow-inner">
                <pre className="text-xs font-mono text-cyan-100/90 leading-relaxed whitespace-pre selection:bg-cyan-500 selection:text-black">
                  {syntaxString}
                </pre>
              </div>
            </div>
          )}

          {/* TAB 4: STEP-BY-STEP GUIDE */}
          {activeTab === 'guide' && (
            <div className="space-y-4 text-slate-200">
              <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 space-y-4">
                <h4 className="text-sm font-bold text-cyan-300 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-cyan-400" />
                  Petunjuk Praktis Memasukkan Data ke Aplikasi IBM SPSS Statistics
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Metode 1: Excel */}
                  <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-emerald-300">
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-[10px]">
                        1
                      </span>
                      <span>Metode 1: Menggunakan File Excel (.xlsx) [Direkomendasikan]</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed pl-1">
                      <li>Klik tombol <strong>Excel SPSS (.xlsx)</strong> di atas untuk mengunduh master data.</li>
                      <li>Buka aplikasi IBM SPSS Statistics di komputer / laptop Anda.</li>
                      <li>Pilih menu <code>File &gt; Open &gt; Data</code> (atau <code>File &gt; Import Data &gt; Excel</code>).</li>
                      <li>Pilih file Excel yang telah diunduh, lalu pilih worksheet <code>DATA_VIEW</code>.</li>
                      <li>Centang opsi <em>"Read variable names from first row of data"</em>, lalu klik <strong>OK</strong>.</li>
                      <li>Data langsung masuk dan siap dianalisis!</li>
                    </ol>
                  </div>

                  {/* Metode 2: CSV + Syntax */}
                  <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-cyan-300">
                      <span className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-[10px]">
                        2
                      </span>
                      <span>Metode 2: Menggunakan CSV &amp; Skrip Sintaks (.sps) [Paling Presisi]</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed pl-1">
                      <li>Unduh file <strong>CSV Master Data (.csv)</strong> dan <strong>Skrip Sintaks (.sps)</strong>.</li>
                      <li>Simpan kedua file tersebut dalam folder yang sama di komputer Anda.</li>
                      <li>Buka SPSS, pilih menu <code>File &gt; Open &gt; Syntax</code>, lalu buka file <code>.sps</code> tadi.</li>
                      <li>Di jendela Syntax Editor SPSS, klik menu <code>Run &gt; All</code> (atau tombol hijau Play ▶).</li>
                      <li>SPSS akan secara otomatis membaca data, mengatur nama variabel, label nilai (Value Labels 1=Laki-laki, 2=Perempuan, dsb.), dan level skala data (Scale/Nominal/Ordinal).</li>
                    </ol>
                  </div>

                  {/* Metode 3: Copy Paste */}
                  <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-indigo-300">
                      <span className="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-[10px]">
                        3
                      </span>
                      <span>Metode 3: Salin Langsung ke Clipboard (Ctrl+V)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed pl-1">
                      <li>Klik tombol <strong>Salin untuk Paste ke SPSS</strong> di atas.</li>
                      <li>Buka lembar kerja SPSS baru (Tab <strong>Data View</strong>).</li>
                      <li>Klik pada sel pertama (Baris 1, Kolom 1), lalu tekan <code>Ctrl + V</code> pada keyboard.</li>
                      <li>Semua data responden akan langsung tertempel ke dalam sel SPSS.</li>
                      <li>Buka tab <strong>Variable View</strong> di SPSS untuk menyesuaikan nama variabel sesuai sheet Kamus Variabel.</li>
                    </ol>
                  </div>

                  {/* Catatan untuk Skripsi & Karya Tulis Ilmiah */}
                  <div className="p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-amber-300">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Kesesuaian Standar Akademik &amp; Uji Bivariat</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      Format matriks ini dirancang khusus untuk mahasiswa, dosen, dan peneliti kesehatan gigi:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-slate-300 pl-1">
                      <li><strong>Chi-Square / Fisher Exact</strong>: Variabel berkode kategori (JK_KODE, OHIS_KODE, STATUS_BEBAS_KARIES, GINGIVITIS_KODE).</li>
                      <li><strong>T-Test &amp; Mann-Whitney</strong>: Variabel kontinu (OHIS_SCORE, DMFT_TOTAL, DEFT_TOTAL) dikelompokkan oleh JK_KODE.</li>
                      <li><strong>Korelasi Pearson &amp; Spearman</strong>: Matriks numerik (USIA, OHIS, DMFT, DEFT, IMT).</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 bg-slate-900 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-slate-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Format Ekspor Kompatibel dengan IBM SPSS Statistics v20, v22, v25, v26, v27, v28, &amp; v29.</span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition cursor-pointer"
          >
            Selesai / Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
