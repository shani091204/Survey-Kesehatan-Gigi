import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Calendar, 
  Clock, 
  UserPlus, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Search, 
  Plus, 
  Trash2, 
  Send, 
  Share2, 
  Copy, 
  Stethoscope, 
  MapPin, 
  UserCheck, 
  Sparkles, 
  RefreshCw, 
  Filter, 
  FileText,
  CalendarCheck2,
  ChevronRight,
  ShieldCheck,
  Check,
  Bell
} from 'lucide-react';
import { collection, addDoc, onSnapshot, query, where, orderBy, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { RespondentData, UserProfile, DentalSchedule } from '../types';
import { showExportToast } from '../lib/surveyEngine';

interface InspectionScheduleModuleProps {
  respondents: RespondentData[];
  currentUser?: UserProfile | null;
  currentSessionId?: string;
}

export default function InspectionScheduleModule({
  respondents,
  currentUser,
  currentSessionId
}: InspectionScheduleModuleProps) {
  const [schedules, setSchedules] = useState<DentalSchedule[]>([]);
  const [loading, setLoading] = useState(false);

  // Form State
  const [selectedRespondentId, setSelectedRespondentId] = useState<string>('');
  const [customName, setCustomName] = useState('');
  const [customNik, setCustomNik] = useState('');
  const [customAge, setCustomAge] = useState<number | ''>('');
  const [scheduledDate, setScheduledDate] = useState<string>(() => {
    // Default to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  });
  const [scheduledTime, setScheduledTime] = useState<string>('09:00');
  const [treatmentType, setTreatmentType] = useState<DentalSchedule['treatmentType']>('Pembersihan Karang Gigi (Scaling)');
  const [doctorOrOperator, setDoctorOrOperator] = useState('Drg. Tim Medis DentaSync');
  const [location, setLocation] = useState('Klinik Keperawatan Gigi Poltekkes Bandung');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Hari Ini' | 'Terjadwal' | 'Selesai' | 'Batal' | 'Ditunda'>('Semua');
  const [showFormModal, setShowFormModal] = useState(false);

  // Today's date string calculation (YYYY-MM-DD)
  const todayString = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  // Today's due schedules & Overdue schedules
  const todaySchedules = useMemo(() => {
    return schedules.filter(s => s.scheduledDate === todayString && s.status === 'Terjadwal');
  }, [schedules, todayString]);

  const overdueSchedules = useMemo(() => {
    return schedules.filter(s => s.scheduledDate < todayString && s.status === 'Terjadwal');
  }, [schedules, todayString]);

  // Today's completion stats for progress bar
  const todayProgress = useMemo(() => {
    const todayAll = schedules.filter(s => s.scheduledDate === todayString);
    const completed = todayAll.filter(s => s.status === 'Selesai').length;
    const pending = todayAll.filter(s => s.status === 'Terjadwal').length;
    const cancelledOrPostponed = todayAll.filter(s => s.status === 'Batal' || s.status === 'Ditunda').length;
    const total = todayAll.length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      total,
      completed,
      pending,
      cancelledOrPostponed,
      percentage
    };
  }, [schedules, todayString]);

  // Overall completion stats
  const overallProgress = useMemo(() => {
    const completed = schedules.filter(s => s.status === 'Selesai').length;
    const pending = schedules.filter(s => s.status === 'Terjadwal').length;
    const cancelled = schedules.filter(s => s.status === 'Batal' || s.status === 'Ditunda').length;
    const total = schedules.length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
      total,
      completed,
      pending,
      cancelled,
      percentage
    };
  }, [schedules]);

  // Automatic toast alert when schedules load if there are appointments due today
  const hasNotifiedRef = useRef(false);
  useEffect(() => {
    if (!loading && schedules.length > 0 && !hasNotifiedRef.current) {
      if (todaySchedules.length > 0) {
        showExportToast(
          '🔔 Peringatan Jadwal Hari Ini',
          `Ada ${todaySchedules.length} pasien memiliki jadwal pemeriksaan gigi yang jatuh tempo hari ini (${todayString})!`
        );
        hasNotifiedRef.current = true;
      } else if (overdueSchedules.length > 0) {
        showExportToast(
          '⚠️ Jadwal Terlewat',
          `Ada ${overdueSchedules.length} jadwal pemeriksaan yang sudah melebihi tanggal target.`
        );
        hasNotifiedRef.current = true;
      }
    }
  }, [loading, schedules, todaySchedules, overdueSchedules, todayString]);

  // Load schedules from Firestore (or fallback local)
  useEffect(() => {
    setLoading(true);
    const schedulesCol = collection(db, 'schedules');
    let q = query(schedulesCol, orderBy('scheduledDate', 'asc'));

    if (currentSessionId && currentSessionId !== 'default') {
      q = query(schedulesCol, where('sessionId', '==', currentSessionId), orderBy('scheduledDate', 'asc'));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: DentalSchedule[] = [];
      snapshot.forEach((doc) => {
        list.push({
          id: doc.id,
          ...doc.data()
        } as DentalSchedule);
      });
      setSchedules(list);
      setLoading(false);
    }, (err) => {
      console.warn("Firestore schedule listener warning:", err);
      // Fallback local state
      try {
        const local = JSON.parse(localStorage.getItem('dentasync_schedules') || '[]');
        setSchedules(local);
      } catch (e) {
        setSchedules([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentSessionId]);

  // Selected Respondent Metadata Auto-fill
  const selectedRespondent = useMemo(() => {
    return respondents.find(r => r.id === selectedRespondentId);
  }, [respondents, selectedRespondentId]);

  // Smart Recommendations: Respondents who need follow-up care
  const recommendedPatients = useMemo(() => {
    return respondents.filter(r => {
      const needsFollowUp = r.tindakLanjut?.perluPerawatanSegera || r.tindakLanjut?.perluPerawatanTidakSegera || r.tindakLanjut?.perluDirujuk || false;
      const highDmft = (r.dmft || 0) > 0 || (r.deft || 0) > 0;
      const poorHygiene = r.ohisCategory === 'Buruk' || r.ohisCategory === 'Sedang' || (r.ohisScore && r.ohisScore > 1.2);
      const hasPathology = r.mukosa?.gusiBerdarah || r.mukosa?.lesiMukosaOral || r.gingivitis || r.stomatitis;
      
      // Check if already scheduled in 'Terjadwal' status
      const alreadyScheduled = schedules.some(s => s.respondentId === r.id && s.status === 'Terjadwal');

      return (needsFollowUp || highDmft || poorHygiene || hasPathology) && !alreadyScheduled;
    }).slice(0, 5); // top 5 recommendations
  }, [respondents, schedules]);

  // When respondent is selected, auto-suggest treatment
  const handleRespondentChange = (id: string) => {
    setSelectedRespondentId(id);
    if (!id) return;

    const resp = respondents.find(r => r.id === id);
    if (resp) {
      setCustomName(resp.nama);
      setCustomNik(resp.nomorHp || '-');
      setCustomAge(resp.umur || '');

      // Auto-suggest treatment based on diagnosis
      if (resp.calculusIndex && resp.calculusIndex > 0) {
        setTreatmentType('Pembersihan Karang Gigi (Scaling)');
      } else if (resp.gigiTetap?.karies && resp.gigiTetap.karies > 0) {
        setTreatmentType('Penambalan Gigi');
      } else if (resp.gigiTetap?.dicabutKaries && resp.gigiTetap.dicabutKaries > 0) {
        setTreatmentType('Pencabutan Gigi');
      } else if (resp.gigiSulung?.karies && resp.gigiSulung.karies > 0) {
        setTreatmentType('Pencegahan / Topical Fluoride');
      } else {
        setTreatmentType('Kontrol Ulang / Evaluasi');
      }

      setNotes(`Hasil Rekam Medis: DMF-T = ${resp.dmft || 0}, def-t = ${resp.deft || 0}, Status OHI-S = ${resp.ohisCategory || 'Baik'}. ${resp.diagnosis ? 'Diagnosis: ' + resp.diagnosis : ''}`);
    }
  };

  const handleQuickScheduleRecommendation = (resp: RespondentData) => {
    if (resp.id) {
      handleRespondentChange(resp.id);
    }
    setShowFormModal(true);
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = selectedRespondent ? selectedRespondent.nama : customName.trim();
    if (!finalName) {
      setFormError('Mohon pilih atau masukkan nama pasien / responden!');
      return;
    }

    if (!scheduledDate || !scheduledTime) {
      setFormError('Mohon tentukan tanggal dan jam kunjungan!');
      return;
    }

    setSubmitting(true);
    setFormError('');

    const newScheduleData = {
      respondentId: selectedRespondentId || ('custom-' + Date.now()),
      respondentName: finalName,
      respondentNik: selectedRespondent?.nomorHp || customNik || '-',
      respondentAge: selectedRespondent?.umur || (typeof customAge === 'number' ? customAge : 0),
      scheduledDate,
      scheduledTime,
      treatmentType,
      doctorOrOperator: doctorOrOperator.trim(),
      location: location.trim(),
      notes: notes.trim(),
      status: 'Terjadwal' as const,
      createdAt: new Date().toISOString(),
      createdBy: currentUser?.displayName || currentUser?.email || 'Petugas Medis',
      sessionId: currentSessionId || 'default'
    };

    try {
      await addDoc(collection(db, 'schedules'), newScheduleData);
      showExportToast('Jadwal Dibuat', `Pemeriksaan untuk ${finalName} berhasil dijadwalkan!`);
      
      // Reset
      setSelectedRespondentId('');
      setCustomName('');
      setCustomNik('');
      setCustomAge('');
      setNotes('');
      setSubmitting(false);
      setShowFormModal(false);

    } catch (err) {
      console.warn("Gagal menyimpan ke cloud, menyimpan ke local storage:", err);
      // Fallback local storage
      const local = JSON.parse(localStorage.getItem('dentasync_schedules') || '[]');
      const localItem = { id: 'local-' + Date.now(), ...newScheduleData };
      const updated = [localItem, ...local];
      localStorage.setItem('dentasync_schedules', JSON.stringify(updated));
      setSchedules(updated);
      showExportToast('Jadwal Dibuat (Lokal)', `Pemeriksaan untuk ${finalName} tersimpan di memori perangkat.`);
      setSubmitting(false);
      setShowFormModal(false);
    }
  };

  const handleUpdateStatus = async (scheduleId: string, newStatus: DentalSchedule['status']) => {
    try {
      const scheduleRef = doc(db, 'schedules', scheduleId);
      await updateDoc(scheduleRef, { status: newStatus });
      showExportToast('Status Diperbarui', `Status jadwal diubah menjadi ${newStatus}.`);
    } catch (err) {
      // Local fallback
      const updated = schedules.map(s => s.id === scheduleId ? { ...s, status: newStatus } : s);
      setSchedules(updated);
      localStorage.setItem('dentasync_schedules', JSON.stringify(updated));
      showExportToast('Status Diperbarui (Lokal)', `Status jadwal diubah menjadi ${newStatus}.`);
    }
  };

  const handleDeleteSchedule = async (scheduleId: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus jadwal kunjungan ini?")) return;

    try {
      await deleteDoc(doc(db, 'schedules', scheduleId));
      showExportToast('Jadwal Dihapus', 'Data jadwal pemeriksaan berhasil dihapus.');
    } catch (err) {
      const updated = schedules.filter(s => s.id !== scheduleId);
      setSchedules(updated);
      localStorage.setItem('dentasync_schedules', JSON.stringify(updated));
      showExportToast('Jadwal Dihapus', 'Data jadwal berhasil dihapus dari memori.');
    }
  };

  const handleCopyAppointmentCard = (s: DentalSchedule) => {
    const text = `🏥 KARTU JANJI TEMU PEMERIKSAAN GIGI DENTASYNC\n\nNama Pasien: ${s.respondentName}\nTanggal: ${s.scheduledDate}\nJam: ${s.scheduledTime} WIB\nTindakan: ${s.treatmentType}\nDokter/Operator: ${s.doctorOrOperator}\nLokasi: ${s.location}\n\nCatatan: ${s.notes || '-'}\n\nHarap hadir 15 menit sebelum waktu kunjungan. Terima kasih!`;
    navigator.clipboard.writeText(text);
    setCopiedId(s.id);
    showExportToast('Janji Temu Disalin', 'Detail janji temu disalin, siap dikirim ke pasien via WhatsApp.');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filtered schedules list
  const filteredSchedules = useMemo(() => {
    return schedules.filter(s => {
      if (statusFilter === 'Hari Ini') {
        if (s.scheduledDate !== todayString) return false;
      } else if (statusFilter !== 'Semua' && s.status !== statusFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = s.respondentName.toLowerCase().includes(q);
        const matchTreatment = s.treatmentType.toLowerCase().includes(q);
        const matchDoctor = s.doctorOrOperator.toLowerCase().includes(q);
        return matchName || matchTreatment || matchDoctor;
      }
      return true;
    });
  }, [schedules, statusFilter, searchQuery, todayString]);

  return (
    <div className="glass-panel p-6 rounded-3xl border border-white/50 shadow-lg space-y-6 mt-6 animate-fadeIn" id="inspection-schedule-module">
      
      {/* Module Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/30 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-indigo-600/10 text-indigo-700 rounded-2xl border border-indigo-500/20 shadow-2xs">
            <CalendarCheck2 className="w-7 h-7 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black text-indigo-950 uppercase tracking-wider">
                Modul Jadwal Pemeriksaan & Kunjungan Ulang
              </h2>
              {todaySchedules.length > 0 && (
                <span className="text-[10px] font-black uppercase tracking-widest bg-rose-600 text-white border border-rose-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                  <Bell className="w-3 h-3" />
                  <span>{todaySchedules.length} Hari Ini</span>
                </span>
              )}
              <span className="text-[10px] font-black uppercase tracking-widest bg-emerald-500/15 text-emerald-800 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                Sistem Penjadwalan Medis
              </span>
            </div>
            <p className="text-xs text-slate-600 font-semibold mt-0.5">
              Atur dan pantau jadwal tindakan lanjutan pasien berdasarkan temuan rekam medis & indeks karies (DMF-T).
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setSelectedRespondentId('');
            setShowFormModal(true);
          }}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black shadow-md hover:shadow-indigo-600/25 transition flex items-center gap-2 cursor-pointer self-start sm:self-auto"
          id="btn-add-schedule"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Jadwal Baru</span>
        </button>
      </div>

      {/* VISUAL PROGRESS BAR & STATS MODULE */}
      <div className="p-5 rounded-3xl bg-white/80 border border-white/90 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/60 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-indigo-600/10 text-indigo-700 border border-indigo-500/20">
              <CheckCircle2 className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-indigo-950 uppercase tracking-wider">
                Kemajuan Kunjungan Hari Ini ({todayString})
              </h3>
              <p className="text-[11px] text-slate-500 font-semibold">
                Rasio penyelesaian jadwal pasien terselesaikan vs. tertunda
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xl sm:text-2xl font-black text-indigo-950 font-mono">
              {todayProgress.percentage}%
            </span>
            <span className="text-[10px] font-black uppercase px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-800 border border-emerald-500/30">
              Selesai ({todayProgress.completed}/{todayProgress.total || 0})
            </span>
          </div>
        </div>

        {/* Progress bar visual bar */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-emerald-700 font-black">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block shadow-2xs"></span>
                Selesai: {todayProgress.completed}
              </span>
              <span className="flex items-center gap-1.5 text-sky-700 font-black">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500 inline-block animate-pulse shadow-2xs"></span>
                Tertunda: {todayProgress.pending}
              </span>
              {todayProgress.cancelledOrPostponed > 0 && (
                <span className="flex items-center gap-1.5 text-slate-500 font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block"></span>
                  Batal/Ditunda: {todayProgress.cancelledOrPostponed}
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono font-bold text-slate-500">
              {todayProgress.total > 0 ? `${todayProgress.completed} dari ${todayProgress.total} Pasien Selesai Hari Ini` : 'Belum ada antrean jadwal hari ini'}
            </span>
          </div>

          {/* Segmented / Multi-color Progress Track */}
          <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden p-0.5 flex items-center border border-slate-200/80 shadow-inner">
            {todayProgress.total > 0 ? (
              <>
                <div
                  style={{ width: `${(todayProgress.completed / todayProgress.total) * 100}%` }}
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-l-full transition-all duration-500 relative"
                  title={`Selesai: ${todayProgress.completed}`}
                />
                <div
                  style={{ width: `${(todayProgress.pending / todayProgress.total) * 100}%` }}
                  className="h-full bg-gradient-to-r from-sky-400 to-indigo-500 transition-all duration-500"
                  title={`Tertunda: ${todayProgress.pending}`}
                />
                <div
                  style={{ width: `${(todayProgress.cancelledOrPostponed / todayProgress.total) * 100}%` }}
                  className="h-full bg-slate-400 rounded-r-full transition-all duration-500"
                  title={`Batal/Ditunda: ${todayProgress.cancelledOrPostponed}`}
                />
              </>
            ) : (
              <div className="w-full text-center text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">
                0 Pasien Terdaftar Hari Ini
              </div>
            )}
          </div>
        </div>

        {/* Overall Total Summary Mini Bar */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-600 font-medium">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">Total Akumulasi Semua Jadwal Kunjungan:</span>
            <span className="font-extrabold text-indigo-900 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-100 font-mono">
              {overallProgress.completed} / {overallProgress.total} Selesai ({overallProgress.percentage}%)
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="w-full sm:w-48 bg-slate-200/80 rounded-full h-2 overflow-hidden border border-slate-300/50">
              <div 
                className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${overallProgress.percentage}%` }}
              />
            </div>
            <span className="text-[10px] font-mono font-bold text-slate-500 shrink-0">{overallProgress.percentage}%</span>
          </div>
        </div>
      </div>

      {/* TODAY DUE NOTIFICATION BANNER */}
      {todaySchedules.length > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-500/15 via-amber-500/10 to-transparent border-2 border-rose-500/40 shadow-md space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-rose-200/60 pb-2.5">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <div className="p-2.5 bg-rose-600 text-white rounded-2xl shadow-xs">
                  <Bell className="w-5 h-5 animate-bounce" />
                </div>
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-amber-400 border-2 border-white rounded-full animate-ping" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xs sm:text-sm font-black text-rose-950 uppercase tracking-wide">
                    Peringatan Jadwal Pemeriksaan Hari Ini ({todayString})
                  </h3>
                  <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-rose-600 text-white shadow-2xs">
                    {todaySchedules.length} Pasien
                  </span>
                </div>
                <p className="text-[11px] text-rose-800 font-semibold mt-0.5">
                  Petugas medis / admin: pasien berikut memiliki jadwal kunjungan gigi yang jatuh tempo hari ini:
                </p>
              </div>
            </div>

            <button
              onClick={() => setStatusFilter('Hari Ini')}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow-2xs transition flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <span>Tampilkan Filter Hari Ini</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {todaySchedules.map((s) => (
              <div 
                key={s.id}
                className="p-3 bg-white/95 rounded-xl border border-rose-300 shadow-xs flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-indigo-950 truncate">{s.respondentName}</span>
                    <span className="text-[10px] font-black text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md font-mono shrink-0">
                      {s.scheduledTime} WIB
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-800 font-bold mt-1 flex items-center gap-1">
                    <Stethoscope className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="truncate">{s.treatmentType}</span>
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                    Dokter/Operator: {s.doctorOrOperator}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100 gap-1">
                  <button
                    onClick={() => handleCopyAppointmentCard(s)}
                    className="text-[10px] font-bold text-slate-700 hover:text-indigo-600 flex items-center gap-1 px-2 py-1 bg-slate-100 rounded-lg hover:bg-indigo-50 transition cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Salin Kartu WA</span>
                  </button>
                  <button
                    onClick={() => handleUpdateStatus(s.id, 'Selesai')}
                    className="text-[10px] font-black text-white bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 rounded-lg shadow-2xs transition cursor-pointer flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" />
                    <span>Selesai</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Smart Recommendations Section */}
      {recommendedPatients.length > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600 animate-bounce" />
              <h3 className="text-xs font-black text-amber-950 uppercase tracking-wider">
                Rekomendasi Kunjungan Ulang Otomatis ({recommendedPatients.length} Pasien Perlu Tindakan)
              </h3>
            </div>
            <span className="text-[10px] text-amber-800 font-bold">Berdasarkan Diagnosa DMF-T / OHI-S</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recommendedPatients.map((patient, pIdx) => (
              <div 
                key={patient.id || pIdx}
                className="p-3 bg-white/80 hover:bg-white border border-amber-200/80 rounded-xl shadow-2xs flex flex-col justify-between gap-2 transition"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-900">{patient.nama}</span>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                      {patient.jenisKelamin} • {patient.umur}th
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 font-medium mt-1">
                    Indeks: <strong className="text-rose-600">DMF-T {patient.dmft || 0}</strong> | OHI-S: <strong>{patient.ohisCategory || 'Baik'}</strong>
                  </p>
                </div>

                <button
                  onClick={() => handleQuickScheduleRecommendation(patient)}
                  className="w-full py-1.5 px-3 bg-amber-500/15 hover:bg-amber-500/30 text-amber-950 border border-amber-500/30 rounded-lg text-[11px] font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer mt-1"
                >
                  <Calendar className="w-3.5 h-3.5 text-amber-700" />
                  <span>Jadwalkan Kunjungan</span>
                  <ChevronRight className="w-3.5 h-3.5 text-amber-700" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Controls & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white/40 p-3 rounded-2xl border border-white/60">
        
        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Cari nama pasien, dokter, atau tindakan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-white/80 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-600"
          />
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {(['Semua', 'Hari Ini', 'Terjadwal', 'Selesai', 'Batal', 'Ditunda'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 flex items-center gap-1.5 ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white/60 text-slate-600 hover:bg-white hover:text-slate-900 border border-slate-200/60'
              }`}
            >
              <span>{st}</span>
              {st === 'Hari Ini' && todaySchedules.length > 0 && (
                <span className="text-[10px] bg-rose-500 text-white font-black px-1.5 py-0.2 rounded-full">
                  {todaySchedules.length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Schedule List Cards */}
      {loading ? (
        <div className="p-8 text-center text-slate-500 text-xs font-bold flex flex-col items-center gap-2">
          <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
          <span>Memuat daftar jadwal kunjungan...</span>
        </div>
      ) : filteredSchedules.length === 0 ? (
        <div className="p-10 text-center bg-white/40 rounded-3xl border border-dashed border-slate-300 space-y-2">
          <Calendar className="w-10 h-10 text-slate-400 mx-auto" />
          <h4 className="text-xs font-black text-slate-800 uppercase">Belum Ada Jadwal Kunjungan ({statusFilter})</h4>
          <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
            Klik tombol <strong>"Buat Jadwal Baru"</strong> di atas atau pilih rekomendasi pasien untuk menjadwalkan tindakan selanjutnya.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSchedules.map((schedule) => {
            const isCopied = copiedId === schedule.id;

            return (
              <div
                key={schedule.id}
                className="p-4 rounded-2xl border border-white/80 bg-white/80 hover:bg-white shadow-xs space-y-3 transition flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                    <div>
                      <h4 className="text-sm font-black text-indigo-950">{schedule.respondentName}</h4>
                      <span className="text-[10px] text-slate-500 font-mono font-bold">
                        Kontak/HP: {schedule.respondentNik || '-'} • Umur: {schedule.respondentAge || '-'}th
                      </span>
                    </div>

                    <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                      schedule.status === 'Selesai' ? 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30' :
                      schedule.status === 'Batal' ? 'bg-rose-500/15 text-rose-800 border-rose-500/30' :
                      schedule.status === 'Ditunda' ? 'bg-amber-500/15 text-amber-800 border-amber-500/30' :
                      'bg-sky-500/15 text-sky-800 border-sky-500/30'
                    }`}>
                      {schedule.status}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 space-y-1 text-xs">
                    <div className="flex items-center gap-2 font-black text-indigo-900">
                      <Stethoscope className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                      <span>{schedule.treatmentType}</span>
                    </div>

                    <div className="flex items-center gap-2 text-slate-700 font-medium text-[11px]">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{schedule.scheduledDate} (Pukul {schedule.scheduledTime} WIB)</span>
                    </div>

                    <div className="flex items-center gap-2 text-slate-600 font-medium text-[11px]">
                      <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{schedule.doctorOrOperator}</span>
                    </div>

                    <div className="flex items-center gap-2 text-slate-600 font-medium text-[11px]">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{schedule.location}</span>
                    </div>
                  </div>

                  {schedule.notes && (
                    <p className="text-[11px] text-slate-600 italic bg-amber-50/60 p-2 rounded-lg border border-amber-100">
                      💬 "{schedule.notes}"
                    </p>
                  )}
                </div>

                {/* Bottom Actions */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                  <button
                    onClick={() => handleCopyAppointmentCard(schedule)}
                    title="Salin Kartu Janji Temu untuk dikirim ke pasien"
                    className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 transition cursor-pointer flex items-center gap-1 text-[11px] font-bold"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? 'Disalin' : 'Kartu'}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {schedule.status === 'Terjadwal' && (
                      <>
                        <button
                          onClick={() => handleUpdateStatus(schedule.id, 'Selesai')}
                          title="Tandai Selesai Diperiksa"
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black transition cursor-pointer"
                        >
                          Selesai
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(schedule.id, 'Batal')}
                          title="Batalkan Kunjungan"
                          className="px-2.5 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 text-[10px] font-bold transition cursor-pointer"
                        >
                          Batal
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => handleDeleteSchedule(schedule.id)}
                      title="Hapus Jadwal"
                      className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE SCHEDULE MODAL */}
      {showFormModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel w-full max-w-lg rounded-3xl border border-white/60 shadow-2xl flex flex-col overflow-hidden bg-white/95">
            
            <div className="p-4 sm:p-5 border-b border-slate-200/80 flex items-center justify-between bg-gradient-to-r from-indigo-900 to-slate-900 text-white">
              <div className="flex items-center gap-2.5">
                <CalendarCheck2 className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-black tracking-wide text-white">Jadwalkan Kunjungan Pemeriksaan</h3>
              </div>
              <button
                onClick={() => setShowFormModal(false)}
                className="p-1.5 rounded-xl text-indigo-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSchedule} className="p-4 sm:p-5 space-y-3.5 overflow-y-auto max-h-[75vh]">
              
              {formError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-800 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Pilih Pasien dari Data Rekam Medis
                </label>
                <select
                  value={selectedRespondentId}
                  onChange={(e) => handleRespondentChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-bold focus:outline-none focus:border-indigo-600 cursor-pointer bg-white"
                >
                  <option value="">-- Manual / Pasien Umum --</option>
                  {respondents.map((r, rIdx) => (
                    <option key={r.id || rIdx} value={r.id || ''}>
                      {r.nama} ({r.jenisKelamin}, {r.umur}th) - HP: {r.nomorHp || '-'}
                    </option>
                  ))}
                </select>
              </div>

              {!selectedRespondentId && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-2xl bg-slate-100 border border-slate-200">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Nama Pasien Baru</label>
                    <input
                      type="text"
                      placeholder="Nama Lengkap"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Umur (Thn)</label>
                    <input
                      type="number"
                      placeholder="Umur"
                      value={customAge}
                      onChange={(e) => setCustomAge(e.target.value ? parseInt(e.target.value) : '')}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Tanggal Kunjungan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-xs font-bold bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Jam Kunjungan <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="time"
                    required
                    value={scheduledTime}
                    onChange={(e) => setScheduledTime(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-xs font-bold bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Jenis Perawatan / Tindakan <span className="text-rose-500">*</span>
                </label>
                <select
                  value={treatmentType}
                  onChange={(e) => setTreatmentType(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-bold bg-white cursor-pointer"
                >
                  <option value="Pembersihan Karang Gigi (Scaling)">✨ Pembersihan Karang Gigi (Scaling)</option>
                  <option value="Penambalan Gigi">🩹 Penambalan Gigi (Restorasi)</option>
                  <option value="Pencabutan Gigi">🦷 Pencabutan Gigi (Ekstraksi)</option>
                  <option value="Kontrol Ulang / Evaluasi">📋 Kontrol Ulang / Evaluasi Plak</option>
                  <option value="Perawatan Saluran Akar">🔬 Perawatan Saluran Akar (Endodontik)</option>
                  <option value="Pencegahan / Topical Fluoride">🛡️ Aplikasi Topical Fluoride (Pencegahan)</option>
                  <option value="Lainnya">💬 Tindakan Lainnya</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Dokter / Operator
                  </label>
                  <input
                    type="text"
                    value={doctorOrOperator}
                    onChange={(e) => setDoctorOrOperator(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Lokasi / Klinik
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Catatan Medis / Instruksi Pasien
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan tambahan e.g., Puasa 1 jam sebelum aplikasi fluoride..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 text-xs font-medium bg-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowFormModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-black shadow-md hover:bg-indigo-700 transition cursor-pointer flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Simpan Jadwal</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
