import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  X, 
  Camera, 
  Grid, 
  Lightbulb, 
  CheckCircle2, 
  ChevronRight, 
  ChevronLeft, 
  ArrowRight,
  ShieldCheck,
  Stethoscope,
  Info
} from 'lucide-react';

interface DataEntryOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToScanner?: () => void;
}

export interface TourStep {
  id: number;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  highlights: string[];
  tips?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 1,
    badge: 'Panduan Awal',
    title: 'Selamat Datang, Petugas Data Entry!',
    subtitle: 'Fitur Pemindai Plak Gigi Berbasis AI (AI Plaque Scanner)',
    description: 'Sebagai Petugas Data Entry, Anda dapat memanfaatkan kecerdasan buatan Gemini AI Vision untuk mendeteksi, mengukur, dan mengkalkulasi kebersihan gigi (OHI-S) pasien secara akurat dan otomatis.',
    icon: Sparkles,
    iconBg: 'bg-indigo-100 dark:bg-indigo-950/80',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    highlights: [
      'Pemeriksaan otomatis berbasis standar Indeks Kebersihan Mulut (OHI-S)',
      'Deteksi persentase area penumpukan plak lunak & kalkulus (karang gigi)',
      'Dapat menghemat waktu penginputan data rekam medis pasien hingga 80%'
    ],
    tips: 'Fitur ini sangat ideal digunakan di stan pemeriksaan gigi, Puskesmas, maupun bakti sosial.'
  },
  {
    id: 2,
    badge: 'Langkah 1 dari 4',
    title: 'Unggah / Ambil Foto Gigi Pasien',
    subtitle: 'Pilih File atau Gunakan Kamera Perangkat',
    description: 'Ambil gambar area rongga mulut pasien dengan pencahayaan yang cukup, atau unggah foto gigi dari galeri perangkat Anda.',
    icon: Camera,
    iconBg: 'bg-sky-100 dark:bg-sky-950/80',
    iconColor: 'text-sky-600 dark:text-sky-400',
    highlights: [
      'Mendukung format gambar JPEG, PNG, dan WebP',
      'Pastikan area gigi depan (anterior) dan samping (posterior) terlihat jelas',
      'Tersedia fitur live camera capture langsung dari browser web'
    ],
    tips: 'Pencahayaan terang akan meningkatkan akurasi deteksi plak oleh AI Vision.'
  },
  {
    id: 3,
    badge: 'Langkah 2 dari 4',
    title: 'Analisis AI & Rincian 6 Sextan Gigi',
    subtitle: 'Kalkulasi Otomatis DI-S, CI-S, dan OHI-S Total',
    description: 'Klik "Mulai Pemindaian AI". Dalam beberapa detik, AI akan memetakan kondisi plak pada 6 sextan gigi (S1-S6) lengkap dengan skor debris dan kalkulus.',
    icon: Grid,
    iconBg: 'bg-indigo-100 dark:bg-indigo-950/80',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    highlights: [
      'Sextan 1 s.d 3 (Rahang Atas: Gigi 16, 11, 26)',
      'Sextan 4 s.d 6 (Rahang Bawah: Gigi 36, 31, 46)',
      'Skor Debris Index (0-3), Calculus Index (0-3), dan Total OHI-S (0-6)'
    ],
    tips: 'Setiap sextan dilengkapi indikator persentase plak dan tingkat keparahan.'
  },
  {
    id: 4,
    badge: 'Langkah 3 dari 4',
    title: 'Saran Kebersihan Gigi Otomatis',
    subtitle: 'Rekomendasi Edukasi & Penyikatan Gigi Spesifik',
    description: 'AI secara otomatis memberikan petunjuk perawatan dan instruksi sikat gigi yang dipersonalisasi sesuai lokasi sextan bermasalah.',
    icon: Lightbulb,
    iconBg: 'bg-amber-100 dark:bg-amber-950/80',
    iconColor: 'text-amber-600 dark:text-amber-400',
    highlights: [
      'Contoh: "Fokus sikat gigi di area posterior kanan bawah (gigi 46)"',
      'Prioritas saran dikategorikan (Tinggi, Sedang, Rendah) berbasis tingkat plak',
      'Panduan teknik penyikatan (Bass/Roll) dan penggunaan dental floss'
    ],
    tips: 'Saran ini dapat dicetak sebagai laporan PDF atau disalin untuk edukasi pasien.'
  },
  {
    id: 5,
    badge: 'Langkah 4 dari 4',
    title: 'Terapkan Langsung ke Form Pemeriksaan',
    subtitle: 'Sinkronisasi Otomatis Tanpa Input Manual',
    description: 'Tekan tombol "Terapkan ke Form Pemeriksaan". Seluruh skor OHI-S dan rincian plak akan otomatis terisi ke form rekam medis pasien.',
    icon: CheckCircle2,
    iconBg: 'bg-emerald-100 dark:bg-emerald-950/80',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    highlights: [
      'Mengisi Debris Index, Calculus Index, dan OHI-S secara instan',
      'Data dapat langsung disimpan ke cloud Firestore atau diekspor ke Excel/PDF',
      'Menghindari kesalahan manusia (human error) saat mentranskripsikan nilai'
    ],
    tips: 'Anda dapat meninjau atau menyesuaikan skor sebelum menekan tombol simpan.'
  }
];

export default function DataEntryOnboardingModal({
  isOpen,
  onClose,
  onNavigateToScanner
}: DataEntryOnboardingModalProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  if (!isOpen) return null;

  const currentStep = TOUR_STEPS[currentStepIndex];
  const StepIcon = currentStep.icon;
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === TOUR_STEPS.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      handleComplete();
    } else {
      setCurrentStepIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (!isFirstStep) {
      setCurrentStepIndex(prev => prev - 1);
    }
  };

  const handleComplete = () => {
    if (dontShowAgain) {
      localStorage.setItem('dentasync_dataentry_tour_dismissed', 'true');
    }
    onClose();
    if (onNavigateToScanner) {
      onNavigateToScanner();
    }
  };

  const handleDismissForever = () => {
    localStorage.setItem('dentasync_dataentry_tour_dismissed', 'true');
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between px-6 py-4 bg-slate-50/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-sm">
                <Stethoscope className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Panduan Onboarding Data Entry
                </h3>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Penggunaan AI Plaque Scanner DentaSync
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors"
              title="Tutup Panduan"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Progress Bar & Indicators */}
          <div className="px-6 pt-4 pb-2 bg-slate-50/50 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
              <span className="text-indigo-600 dark:text-indigo-400 uppercase tracking-wider text-[10px]">
                {currentStep.badge}
              </span>
              <span>Langkah {currentStepIndex + 1} dari {TOUR_STEPS.length}</span>
            </div>
            
            <div className="grid grid-cols-5 gap-1.5">
              {TOUR_STEPS.map((_, idx) => (
                <div
                  key={idx}
                  onClick={() => setCurrentStepIndex(idx)}
                  className={`h-1.5 rounded-full cursor-pointer transition-all duration-300 ${
                    idx === currentStepIndex
                      ? 'bg-indigo-600 dark:bg-indigo-500'
                      : idx < currentStepIndex
                      ? 'bg-indigo-300 dark:bg-indigo-800'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Slide Content with AnimatePresence */}
          <div className="p-6 space-y-5 min-h-[320px] flex flex-col justify-between">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                {/* Step Header */}
                <div className="flex items-start gap-4">
                  <div className={`p-3.5 rounded-2xl ${currentStep.iconBg} ${currentStep.iconColor} shrink-0 shadow-xs`}>
                    <StepIcon className="w-7 h-7" />
                  </div>
                  <div>
                    <h4 className="text-lg font-black text-slate-900 dark:text-white leading-snug">
                      {currentStep.title}
                    </h4>
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                      {currentStep.subtitle}
                    </p>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                  {currentStep.description}
                </p>

                {/* Key Highlights */}
                <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800">
                  <span className="text-[11px] font-extrabold uppercase text-slate-800 dark:text-slate-200 tracking-wider block">
                    Poin Penting:
                  </span>
                  <ul className="space-y-1.5">
                    {currentStep.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Tip box if available */}
                {currentStep.tips && (
                  <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/60 text-amber-900 dark:text-amber-300 text-xs font-medium">
                    <Info className="w-4 h-4 text-amber-600 shrink-0" />
                    <span><strong>Tips Petugas:</strong> {currentStep.tips}</span>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Checkbox "Jangan Tampilkan Lagi" */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-slate-500 dark:text-slate-400 select-none">
                <input
                  type="checkbox"
                  checked={dontShowAgain}
                  onChange={(e) => setDontShowAgain(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                />
                <span>Jangan tampilkan panduan ini lagi secara otomatis</span>
              </label>

              <button
                onClick={handleDismissForever}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline text-[11px]"
              >
                Lewati Tour
              </button>
            </div>
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-between px-6 py-4 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={handlePrev}
              disabled={isFirstStep}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                isFirstStep
                  ? 'opacity-40 cursor-not-allowed text-slate-400'
                  : 'text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 hover:bg-slate-100'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handleNext}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black text-white shadow-md transition-all active:scale-95 ${
                  isLastStep
                    ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'
                    : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30'
                }`}
              >
                <span>{isLastStep ? 'Coba AI Scanner Sekarang' : 'Langkah Berikutnya'}</span>
                {isLastStep ? <ArrowRight className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
