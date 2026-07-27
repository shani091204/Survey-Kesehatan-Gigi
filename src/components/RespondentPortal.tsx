import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Heart, 
  Send, 
  CheckCircle2, 
  Smile, 
  HelpCircle, 
  Sparkles, 
  AlertCircle,
  FileText,
  User,
  Camera,
  Award
} from 'lucide-react';
import { UserProfile, RespondentData } from '../types';
import AIPlaqueScanner from './AIPlaqueScanner';
import DentalHygieneCard from './DentalHygieneCard';

interface RespondentPortalProps {
  userProfile: UserProfile;
  respondents?: RespondentData[];
}

export default function RespondentPortal({ userProfile, respondents = [] }: RespondentPortalProps) {
  const [brushingFrequency, setBrushingFrequency] = useState('2x');
  const [complaint, setComplaint] = useState('');
  const [hasPain, setHasPain] = useState('tidak');
  const [submitted, setSubmitted] = useState(false);
  const [activePortalTab, setActivePortalTab] = useState<'survey' | 'ai-plaque' | 'card'>('survey');

  const handleSubmitSelfReport = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-2 animate-fadeIn" id="respondent-portal-root">
      
      {/* Welcome Banner */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl shadow-lg border border-white/40 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="space-y-2 z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-600/10 border border-indigo-600/20 text-indigo-800 rounded-full text-xs font-bold">
            <User className="w-3.5 h-3.5 text-indigo-600" />
            <span>Portal Responden / Pasien Mandiri</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-indigo-950 font-display">
            Halo, {userProfile.displayName}!
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 font-semibold max-w-xl leading-relaxed">
            Terima kasih telah berpartisipasi dalam Survey Kesehatan Gigi & Mulut DentaSync Pro. Hak privasi dan kerahasiaan data kesehatan Anda terlindungi dengan aman.
          </p>
        </div>

        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-indigo-500 to-teal-500 rounded-2xl flex items-center justify-center text-white shadow-xl shrink-0">
          <Smile className="w-10 h-10 sm:w-12 sm:h-12" />
        </div>
      </div>

      {/* Navigation Switcher for Patient */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white/40 backdrop-blur-md rounded-2xl border border-white/50 w-full sm:w-auto">
        <button
          onClick={() => setActivePortalTab('survey')}
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
            activePortalTab === 'survey' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Formulir Keluhan Mandiri</span>
        </button>

        <button
          onClick={() => setActivePortalTab('ai-plaque')}
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
            activePortalTab === 'ai-plaque' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>AI Smart Plaque Camera</span>
        </button>

        <button
          onClick={() => setActivePortalTab('card')}
          className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition cursor-pointer ${
            activePortalTab === 'card' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Award className="w-4 h-4 text-amber-400" />
          <span>Kartu Kebersihan Gigi</span>
        </button>
      </div>

      {activePortalTab === 'card' ? (
        <DentalHygieneCard respondents={respondents} />
      ) : activePortalTab === 'ai-plaque' ? (
        <AIPlaqueScanner patientName={userProfile.displayName} />
      ) : (
        <>

      {/* Strict Privacy Protection Card */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 rounded-2xl shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-black text-white flex items-center gap-2">
              Proteksi Data Medis & Kerahasiaan Terisolasi
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-semibold">
              Sesuai standar etika kedokteran dan Perlindungan Data Pribadi (PDP), akun dengan peran <strong className="text-indigo-300">Responden / Pasien</strong> secara ketat dipisahkan dari akses data publik. Anda tidak dapat melihat rekam medis, hasil survey, atau statistik pasien lain.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
            <span className="text-emerald-400 font-extrabold block">✓ Kerahasiaan Rekam Gigi</span>
            <p className="text-slate-400 text-[11px]">Data survey Anda hanya dapat diakses oleh dokter & operator medis pemeriksa.</p>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
            <span className="text-emerald-400 font-extrabold block">✓ Terisolasi dari Publik</span>
            <p className="text-slate-400 text-[11px]">Tidak ada akses melihat data pasien lain atau melakukan modifikasi database.</p>
          </div>
          <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1">
            <span className="text-emerald-400 font-extrabold block">✓ Enkripsi Cloud Firebase</span>
            <p className="text-slate-400 text-[11px]">Sesi login Anda tersimpan dengan aman dengan otentikasi terenkripsi.</p>
          </div>
        </div>
      </div>

      {/* Interactive Self-Assessment Form */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl shadow-lg border border-white/40 space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-md">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-indigo-950 font-display">Formulir Keluhan & Kebiasaan Gigi Mandiri</h3>
            <p className="text-xs text-slate-500 font-bold">Kirimkan catatan mandiri sebelum pemeriksaan langsung oleh tim dokter.</p>
          </div>
        </div>

        {submitted ? (
          <div className="p-6 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl space-y-3 text-center animate-fadeIn">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h4 className="text-base font-black">Laporan Keluhan Mandiri Terikirim!</h4>
            <p className="text-xs text-emerald-700 font-semibold max-w-md mx-auto leading-relaxed">
              Terima kasih, catatan Anda telah tersimpan. Dokter atau petugas kesehatan gigi di stan survey akan memverifikasi riwayat kesehatan gigi Anda saat giliran pemeriksaan.
            </p>
            <button
              onClick={() => setSubmitted(false)}
              className="mt-2 text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
            >
              Ubah atau kirim ulang formulir
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmitSelfReport} className="space-y-4">
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700">Berapa Kali Anda Menyikat Gigi Sehari?</label>
                <select
                  value={brushingFrequency}
                  onChange={(e) => setBrushingFrequency(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white/60 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="1x">1 Kali Sehari</option>
                  <option value="2x">2 Kali Sehari (Pagi & Sebelum Tidur)</option>
                  <option value="3x">3 Kali atau Lebih</option>
                  <option value="jarang">Jarang / Kadang-kadang</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-slate-700">Apakah Saat Ini Ada Rasa Ngilu / Sakit Gigi?</label>
                <select
                  value={hasPain}
                  onChange={(e) => setHasPain(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white/60 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="tidak">Tidak ada rasa sakit saat ini</option>
                  <option value="ngilu">Kadang ngilu jika minum dingin/manis</option>
                  <option value="sakit">Gigi berlubang & sering sakit/berdarah</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-extrabold text-slate-700">Keluhan Gigi Utama atau Catatan Khusus:</label>
              <textarea
                rows={3}
                placeholder="Tuliskan jika ada gigi berlubang, gusi berdarah, atau riwayat alergi obat..."
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                className="w-full p-3.5 bg-white/60 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs py-3 px-4 rounded-xl transition shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01]"
            >
              <Send className="w-4 h-4" /> Simpan Catatan Keluhan Mandiri
            </button>
          </form>
        )}
      </div>

      {/* Educational Guidelines WHO */}
      <div className="glass-panel p-6 rounded-3xl shadow-sm border border-white/40 space-y-4">
        <h4 className="text-sm font-black text-indigo-950 flex items-center gap-2 font-display">
          <Sparkles className="w-4 h-4 text-indigo-600" /> Tips Perawatan Gigi Sehat (Standar WHO)
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 bg-white/40 rounded-2xl border border-white/60 space-y-1">
            <span className="font-extrabold text-indigo-900 block">1. Waktu Sikat Gigi Tepat</span>
            <p className="text-slate-600 font-medium leading-relaxed">
              Sikat gigi minimal 2 kali sehari, yaitu pagi setelah sarapan dan malam hari sebelum tidur malam.
            </p>
          </div>

          <div className="p-3.5 bg-white/40 rounded-2xl border border-white/60 space-y-1">
            <span className="font-extrabold text-indigo-900 block">2. Pasta Gigi Fluoride</span>
            <p className="text-slate-600 font-medium leading-relaxed">
              Gunakan pasta gigi mengandung fluoride untuk memperkuat lapisan email dan mencegah karies gigi.
            </p>
          </div>

          <div className="p-3.5 bg-white/40 rounded-2xl border border-white/60 space-y-1">
            <span className="font-extrabold text-indigo-900 block">3. Batasi Konsumsi Gula</span>
            <p className="text-slate-600 font-medium leading-relaxed">
              Kurangi makanan dan minuman manis kental berlebihan yang memicu bakteri pembentuk asam karies.
            </p>
          </div>

          <div className="p-3.5 bg-white/40 rounded-2xl border border-white/60 space-y-1">
            <span className="font-extrabold text-indigo-900 block">4. Kontrol Rutin 6 Bulan</span>
            <p className="text-slate-600 font-medium leading-relaxed">
              Periksakan kesehatan gigi secara berkala ke dokter gigi atau fasilitas pelayanan kesehatan terdekat.
            </p>
          </div>
        </div>
      </div>
        </>
      )}

    </div>
  );
}

