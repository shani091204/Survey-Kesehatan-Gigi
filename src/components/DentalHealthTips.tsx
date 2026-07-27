import React, { useState } from 'react';
import { Sparkles, HeartPulse, ShieldCheck, Clock, Smile, ChevronDown, ChevronUp, Copy, Check, Lightbulb, Stethoscope, BookOpen } from 'lucide-react';
import { showExportToast } from '../lib/surveyEngine';

interface DentalTip {
  id: string;
  category: 'Anak & Sekolah' | 'Dewasa & Lansia' | 'Ibu Hamil & Balita' | 'Standar Pelayanan Klinis';
  title: string;
  summary: string;
  details: string[];
  recommendation: string;
  iconColor: string;
  bgColor: string;
}

const DENTAL_TIPS: DentalTip[] = [
  {
    id: 'tip-1',
    category: 'Anak & Sekolah',
    title: 'Aturan Sikat Gigi 2x Sehari Pagi & Malam',
    summary: 'Waktu paling krusial menyikat gigi adalah 30 menit setelah sarapan pagi dan tepat sebelum tidur malam.',
    details: [
      'Gunakan pasta gigi berfluoride seukuran biji jagung (pea-sized) untuk anak usia 3-6 tahun.',
      'Sikat seluruh permukaan gigi dengan gerakan melingkar lembut minimal 2 menit.',
      'Hindari membilas mulut dengan air terlalu banyak setelah menyikat agar lapisan fluoride tetap menempel melindungi email.',
      'Ganti sikat gigi anak setiap 2–3 bulan sekali atau jika bulu sikat sudah mekar.'
    ],
    recommendation: 'Edukasi UKGS: Lakukan pemeriksaan berkala di fasilitas pelayanan kesehatan terdekat setiap 6 bulan.',
    iconColor: 'text-amber-600',
    bgColor: 'bg-amber-500/10 border-amber-500/30'
  },
  {
    id: 'tip-2',
    category: 'Dewasa & Lansia',
    title: 'Pembersihan Karang Gigi (Scaling) & Kesehatan Gusi',
    summary: 'Plak yang mengeras menjadi kalkulus/karang gigi tidak dapat hilang hanya dengan sikat gigi biasa.',
    details: [
      'Scaling berkala setiap 6 bulan mencegah radang gusi (Gingivitis) dan kerusakan jaringan penyangga gigi (Periodontitis).',
      'Gunakan benang gigi (dental floss) sekali sehari untuk membersihkan sela-sela gigi yang tak terjangkau bulu sikat.',
      'Perhatikan tanda gusi berdarah saat menyikat gigi—ini indikasi awal peradangan gusi yang memerlukan perawatan.',
      'Bagi pengguna gigi tiruan, bersihkan dan lepas gigi tiruan lepasan saat tidur malam agar jaringan mukosa beristirahat.'
    ],
    recommendation: 'Anjuran Klinis: Segera rujuk ke Puskesmas/Klinik jika ditemukan poket periodontal atau mobilitas gigi.',
    iconColor: 'text-emerald-600',
    bgColor: 'bg-emerald-500/10 border-emerald-500/30'
  },
  {
    id: 'tip-3',
    category: 'Ibu Hamil & Balita',
    title: 'Pencegahan Karies Usia Dini (Early Childhood Caries)',
    summary: 'Kesehatan gigi ibu hamil berpengaruh pada tumbuh kembang janin dan mencegah karies botol pada balita.',
    details: [
      'Hindari membiasakan anak tidur sambil mengempeng botol berisi susu manis atau jus buah (mencegah Rampant Caries).',
      'Bersihkan gusi bayi sebelum tumbuh gigi dengan kain kasa bersih yang dibasahi air hangat setelah menyusu.',
      'Ibu hamil perlu menjaga kebersihan mulut ekstra karena perubahan hormon meningkatkan risiko kepekaan gusi (Gingivitis Kehamilan).',
      'Pemeriksaan gigi pada trimester kedua kehamilan aman dilakukan untuk tindakan preventif.'
    ],
    recommendation: 'Target Posyandu & KIA: Kenalkan anak pada dokter gigi/perawat gigi sejak gigi pertama tumbuh.',
    iconColor: 'text-rose-600',
    bgColor: 'bg-rose-500/10 border-rose-500/30'
  },
  {
    id: 'tip-4',
    category: 'Standar Pelayanan Klinis',
    title: 'Evaluasi Indeks Bebas Karies & Pola Makan Sehat',
    summary: 'Mengurangi frekuensi konsumsi makanan kariogenik (manis & lengket) efektif menekan laju indeks DMF-T/def-t.',
    details: [
      'Batasi camilan manis di antara waktu makan utama; ganti dengan buah serat tinggi dan air putih.',
      'Perbanyak konsumsi makanan kaya kalsium, vitamin D, dan fosfor untuk memperkuat struktur tulang rahang dan email.',
      'Pastikan intake air putih cukup (minimal 2 Liter/hari) untuk menjaga aliran saliva sebagai pembersih alami mulut (self-cleansing).',
      'Gunakan obat kumur antiseptik non-alkohol sesuai petunjuk tenaga medis jika mengalami stomatitis/sariawan berulang.'
    ],
    recommendation: 'Standar Kemenkes RI: Pertahankan skor OHI-S dalam kategori "Baik" (< 1.2) untuk kualitas hidup optimal.',
    iconColor: 'text-indigo-600',
    bgColor: 'bg-indigo-500/10 border-indigo-500/30'
  }
];

export default function DentalHealthTips() {
  const [activeCategory, setActiveCategory] = useState<string>('Semua');
  const [expandedTip, setExpandedTip] = useState<string | null>('tip-1');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = ['Semua', 'Anak & Sekolah', 'Dewasa & Lansia', 'Ibu Hamil & Balita', 'Standar Pelayanan Klinis'];

  const filteredTips = activeCategory === 'Semua' 
    ? DENTAL_TIPS 
    : DENTAL_TIPS.filter(t => t.category === activeCategory);

  const handleCopyNote = (tip: DentalTip) => {
    const textToCopy = `📌 CATATAN KESEHATAN GIGI & MULUT\nJudul: ${tip.title}\nKategori: ${tip.category}\n\nRingkasan:\n${tip.summary}\n\nPanduan & Tips:\n${tip.details.map(d => `• ${d}`).join('\n')}\n\nRekomendasi Klinis:\n${tip.recommendation}\n\n— DentaSync Pro Health Notes`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedId(tip.id);
    showExportToast('Catatan Disalin', 'Tips kesehatan gigi siap dibagikan ke responden/pasien.');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <section className="glass-panel rounded-3xl border border-white/50 p-5 sm:p-6 shadow-sm mt-8 space-y-5" id="dental-health-tips-section">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/30 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-600/10 text-indigo-700 rounded-2xl border border-indigo-500/20 shadow-2xs">
            <Lightbulb className="w-6 h-6 shrink-0 text-amber-500 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-indigo-950 uppercase tracking-wider">
                Notes & Tips Kesehatan Gigi & Mulut
              </h3>
              <span className="text-[10px] font-black uppercase tracking-widest bg-indigo-500/15 text-indigo-800 border border-indigo-500/30 px-2.5 py-0.5 rounded-full">
                Edukasi Pasien
              </span>
            </div>
            <p className="text-xs text-slate-600 font-semibold mt-0.5">
              Panduan klinis & catatan pemeliharaan kesehatan gigi terintegrasi untuk surveyor dan pasien.
            </p>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white/60 text-slate-600 hover:bg-white hover:text-slate-900 border border-slate-200/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Tips Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredTips.map((tip) => {
          const isExpanded = expandedTip === tip.id;
          const isCopied = copiedId === tip.id;

          return (
            <div 
              key={tip.id} 
              className={`rounded-2xl border transition-all duration-200 p-4 space-y-3 bg-white/50 hover:bg-white/70 shadow-2xs ${tip.bgColor}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-md border bg-white/80 ${tip.iconColor}`}>
                    {tip.category}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleCopyNote(tip)}
                    title="Salin catatan ini untuk edukasi pasien"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                  >
                    {isCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => setExpandedTip(isExpanded ? null : tip.id)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <BookOpen className={`w-4 h-4 shrink-0 ${tip.iconColor}`} />
                  {tip.title}
                </h4>
                <p className="text-xs text-slate-600 font-medium leading-relaxed mt-1">
                  {tip.summary}
                </p>
              </div>

              {isExpanded && (
                <div className="pt-3 border-t border-slate-200/60 space-y-2.5 animate-fadeIn">
                  <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Poin Penting Kebiasaan Sehat:
                  </h5>
                  <ul className="space-y-1.5 pl-1">
                    {tip.details.map((detail, idx) => (
                      <li key={idx} className="text-xs text-slate-700 font-medium flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0 mt-1.5" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="p-2.5 rounded-xl bg-white/80 border border-slate-200/80 text-xs font-semibold text-slate-800 flex items-start gap-2 mt-2">
                    <Stethoscope className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>{tip.recommendation}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Medical Disclaimer & Quick Note Footer */}
      <div className="bg-slate-900/5 border border-slate-900/10 rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 font-medium">
        <div className="flex items-center gap-2">
          <HeartPulse className="w-4 h-4 text-rose-600 shrink-0" />
          <span>
            Catatan edukasi ini disusun sebagai rujukan praktis untuk tenaga kesehatan gigi & masyarakat umum.
          </span>
        </div>
        <span className="text-[11px] font-bold text-indigo-900 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200/50 shrink-0">
          Kemenkes RI • Poltekkes Kemenkes Bandung
        </span>
      </div>
    </section>
  );
}
