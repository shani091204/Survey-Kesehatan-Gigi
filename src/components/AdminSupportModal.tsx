import React, { useState, useEffect } from 'react';
import { 
  HelpCircle, 
  Bug, 
  MessageSquare, 
  Send, 
  X, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ShieldCheck, 
  PhoneCall, 
  ExternalLink,
  RefreshCw,
  Sparkles,
  UserCheck,
  Headphones,
  LifeBuoy
} from 'lucide-react';
import { collection, addDoc, query, where, onSnapshot, orderBy, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { SupportTicket, UserProfile } from '../types';
import { showExportToast } from '../lib/surveyEngine';

interface AdminSupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  currentSessionId?: string;
  currentSessionName?: string;
}

export default function AdminSupportModal({
  isOpen,
  onClose,
  currentUser,
  currentSessionId,
  currentSessionName
}: AdminSupportModalProps) {
  const [activeTab, setActiveTab] = useState<'create' | 'tickets' | 'contact'>('create');
  
  // Form State
  const [category, setCategory] = useState<SupportTicket['category']>('Bug Error Data');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [priority, setPriority] = useState<SupportTicket['priority']>('Biasa');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Tickets List
  const [myTickets, setMyTickets] = useState<SupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  // Real-time listener for user tickets
  useEffect(() => {
    if (!isOpen) return;

    setLoadingTickets(true);
    const ticketsRef = collection(db, 'support_tickets');
    let q;

    if (currentUser?.role === 'admin') {
      // Admin sees all tickets
      q = query(ticketsRef, orderBy('createdAt', 'desc'));
    } else if (currentUser?.uid) {
      // Regular user sees their tickets
      q = query(ticketsRef, where('userId', '==', currentUser.uid), orderBy('createdAt', 'desc'));
    } else {
      // Anonymous user fallback by email
      q = query(ticketsRef, where('userEmail', '==', currentUser?.email || 'anonim'), orderBy('createdAt', 'desc'));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: SupportTicket[] = [];
      snapshot.forEach((doc) => {
        list.push({
          id: doc.id,
          ...doc.data()
        } as SupportTicket);
      });
      setMyTickets(list);
      setLoadingTickets(false);
    }, (err) => {
      console.warn("Gagal mengambil tiket support:", err);
      setLoadingTickets(false);
    });

    return () => unsubscribe();
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      setErrorMsg('Mohon isi subjek dan detail pertanyaan/laporan bug!');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const ticketData = {
        userId: currentUser?.uid || 'anonim',
        userEmail: currentUser?.email || 'Anonim / Petugas',
        userName: currentUser?.displayName || 'Pengguna DentaSync',
        userRole: currentUser?.role || 'data_entry',
        category,
        subject: subject.trim(),
        message: message.trim(),
        priority,
        status: 'Menunggu Tanggapan',
        createdAt: new Date().toISOString(),
        sessionId: currentSessionId || 'default'
      };

      await addDoc(collection(db, 'support_tickets'), ticketData);

      setSubmitting(false);
      setSuccessMsg('Pertanyaan / Laporan Bug berhasil dikirim ke Administrator!');
      showExportToast('Pesan Terkirim', 'Laporan Anda telah diterima oleh Admin DentaSync.');
      
      // Reset form
      setSubject('');
      setMessage('');
      setPriority('Biasa');

      // Auto switch to history after 1.5s
      setTimeout(() => {
        setSuccessMsg('');
        setActiveTab('tickets');
      }, 1500);

    } catch (err) {
      console.error('Gagal mengirim tiket:', err);
      setSubmitting(false);
      setErrorMsg('Gagal mengirim pesan. Mencoba menyimpan secara lokal...');
      
      // Fallback local save in localStorage for offline resiliency
      try {
        const localTickets = JSON.parse(localStorage.getItem('dentasync_local_tickets') || '[]');
        const newLocalTicket: SupportTicket = {
          id: 'local-' + Date.now(),
          userId: currentUser?.uid || 'anonim',
          userEmail: currentUser?.email || 'Anonim',
          userName: currentUser?.displayName || 'Pengguna DentaSync',
          userRole: currentUser?.role || 'data_entry',
          category,
          subject: subject.trim(),
          message: message.trim(),
          priority,
          status: 'Menunggu Tanggapan',
          createdAt: new Date().toISOString(),
          sessionId: currentSessionId || 'default'
        };
        localStorage.setItem('dentasync_local_tickets', JSON.stringify([newLocalTicket, ...localTickets]));
        setSuccessMsg('Tersimpan di offline draft. Akan disinkronkan saat terhubung kembali.');
        setSubject('');
        setMessage('');
        setTimeout(() => setActiveTab('tickets'), 1500);
      } catch (e) {
        setErrorMsg('Terjadi kesalahan sistem. Silakan coba kontak via WhatsApp Admin.');
      }
    }
  };

  const getStatusBadge = (status: SupportTicket['status']) => {
    switch (status) {
      case 'Selesai':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-800 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Selesai
          </span>
        );
      case 'Sedang Diproses':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-800 border border-sky-500/30">
            <RefreshCw className="w-3 h-3 text-sky-600 animate-spin" /> Diproses Admin
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-black px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 border border-amber-500/30">
            <Clock className="w-3 h-3 text-amber-600" /> Menunggu Tanggapan
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="glass-panel w-full max-w-2xl max-h-[90vh] rounded-3xl border border-white/60 shadow-2xl flex flex-col overflow-hidden bg-white/95">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200/80 flex items-center justify-between bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 rounded-2xl border border-indigo-400/30">
              <LifeBuoy className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wide text-white">
                  Bantuan & Pertanyaan Admin
                </h2>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 border border-amber-400/30">
                  Support Center
                </span>
              </div>
              <p className="text-xs text-indigo-200 font-medium">
                Laporkan bug data, kendala input pemeriksaan, atau berkonsultasi langsung dengan Administrator DentaSync.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-indigo-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Header Nav Tabs */}
        <div className="flex items-center gap-2 p-2 bg-slate-100/80 border-b border-slate-200/80 px-4">
          <button
            onClick={() => setActiveTab('create')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'create'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <Bug className="w-3.5 h-3.5" />
            <span>Kirim Pertanyaan / Bug</span>
          </button>

          <button
            onClick={() => setActiveTab('tickets')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer relative ${
              activeTab === 'tickets'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Riwayat & Tanggapan Admin</span>
            {myTickets.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-400 text-slate-950 font-black">
                {myTickets.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('contact')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === 'contact'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Kontak Langsung</span>
          </button>
        </div>

        {/* Modal Body Content */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-800 text-xs font-bold flex items-center gap-2 animate-fadeIn">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: Form Kirim Pertanyaan / Bug */}
          {activeTab === 'create' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="p-3.5 bg-indigo-50/60 rounded-2xl border border-indigo-100 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div className="text-xs text-indigo-950 font-medium">
                  <span className="font-extrabold block">Petunjuk Layanan Bantuan:</span>
                  Tim Administrator DentaSync Poltekkes Bandung akan menerima notifikasi pesan Anda secara real-time. Respon akan diberikan pada menu <strong>Riwayat & Tanggapan Admin</strong>.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Kategori Kendala / Pertanyaan <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-bold focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 cursor-pointer bg-white"
                  >
                    <option value="Bug Error Data">🐛 Bug / Error Data Pemeriksaan</option>
                    <option value="Kesulitan Input Pemeriksaan">📝 Kesulitan Input Odontogram / Form</option>
                    <option value="Koneksi Cloud / Firestore">☁️ Kendala Koneksi Cloud / Sync</option>
                    <option value="Akses & Peran">🔑 Akses Peran Pengguna / Role</option>
                    <option value="Lainnya">💬 Pertanyaan / Konsultasi Umum</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Urgensi / Tingkat Keparahan
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-bold focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 cursor-pointer bg-white"
                  >
                    <option value="Biasa">🟢 Biasa (Pertanyaan / Konsultasi)</option>
                    <option value="Penting">🟡 Penting (Membutuhkan Bantuan Segera)</option>
                    <option value="Darurat / Kritis">🔴 Darurat / Kritis (Data Rusak / Gagal Simpan)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Subjek / Judul Ringkas <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Contoh: Error nilai DMF-T tidak otomatis terhitung saat import Excel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-semibold focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Detail Pertanyaan atau Deskripsi Bug <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Jelaskan secara detail kronologi terjadinya kendala, langkah-langkah yang dilakukan sebelum error terjadi, atau pertanyaan yang ingin disampaikan..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-xs font-medium focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 bg-white"
                />
              </div>

              {/* Context metadata badge */}
              <div className="p-3 rounded-xl bg-slate-100 border border-slate-200/80 text-[11px] text-slate-600 flex flex-wrap items-center gap-3">
                <span className="font-bold text-slate-700 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" /> Context Info:
                </span>
                <span>Pengirim: <strong>{currentUser?.displayName || currentUser?.email || 'Petugas Survey'}</strong></span>
                <span>Peran: <strong className="uppercase">{currentUser?.role || 'Data Entry'}</strong></span>
                {currentSessionName && <span>Sesi: <strong>{currentSessionName}</strong></span>}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-black shadow-md hover:bg-indigo-700 transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Mengirim Pesan...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Kirim ke Administrator</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: Riwayat Pertanyaan & Tanggapan Admin */}
          {activeTab === 'tickets' && (
            <div className="space-y-3">
              {loadingTickets ? (
                <div className="p-8 text-center text-slate-500 text-xs font-bold flex flex-col items-center gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
                  <span>Memuat riwayat pertanyaan...</span>
                </div>
              ) : myTickets.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-2">
                  <HelpCircle className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Belum Ada Pertanyaan / Laporan Bug</p>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                    Jika Anda mengalami kendala teknis atau data, klik tab "Kirim Pertanyaan / Bug" di atas untuk berkonsultasi.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myTickets.map((ticket) => (
                    <div 
                      key={ticket.id} 
                      className="p-4 rounded-2xl border border-slate-200/90 bg-white/80 hover:bg-white shadow-2xs space-y-2.5 transition"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {ticket.category}
                          </span>
                          {getStatusBadge(ticket.status)}
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(ticket.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-xs font-black text-slate-900">{ticket.subject}</h4>
                        <p className="text-xs text-slate-700 font-medium mt-1 whitespace-pre-wrap bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                          {ticket.message}
                        </p>
                      </div>

                      {/* Admin Response Box */}
                      {ticket.adminReply ? (
                        <div className="mt-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1">
                          <div className="flex items-center justify-between text-emerald-900 font-black text-[11px]">
                            <span className="flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                              Tanggapan Admin DentaSync:
                            </span>
                            {ticket.repliedAt && (
                              <span className="text-[10px] text-emerald-700 font-mono font-normal">
                                {new Date(ticket.repliedAt).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })}
                              </span>
                            )}
                          </div>
                          <p className="text-emerald-950 font-semibold whitespace-pre-wrap pl-5 border-l-2 border-emerald-500">
                            {ticket.adminReply}
                          </p>
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-500 italic flex items-center gap-1.5 pt-1">
                          <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>Pesan telah diterima Admin. Tanggapan akan muncul di sini.</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: Kontak Langsung Emergency Support */}
          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-900 to-slate-900 text-white space-y-3">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-400 text-slate-950 rounded-xl font-black">
                    <Headphones className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-wider">Layanan Darurat & Konsultasi Langsung</h3>
                    <p className="text-xs text-indigo-200">
                      Jurusan Keperawatan Gigi / Kesehatan Gigi Poltekkes Kemenkes Bandung
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href="https://wa.me/6281234567890?text=Halo%20Admin%20DentaSync%20Poltekkes%20Bandung,%20saya%20mengalami%20kendala%20input%20data%20pemeriksaan."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 transition flex items-center gap-3 group cursor-pointer"
                >
                  <div className="p-2.5 bg-emerald-600 text-white rounded-xl group-hover:scale-105 transition">
                    <PhoneCall className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xs font-black text-slate-900 flex items-center justify-between">
                      <span>WhatsApp Admin</span>
                      <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                    </h4>
                    <p className="text-[11px] text-slate-600 font-medium">+62 812-3456-7890</p>
                    <span className="text-[10px] text-emerald-700 font-extrabold block mt-0.5">Fast Response (08.00 - 17.00 WIB)</span>
                  </div>
                </a>

                <a
                  href="mailto:support.dentasync@poltekkesbandung.ac.id?subject=Kendala%20Data%20DentaSync"
                  className="p-4 rounded-2xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 transition flex items-center gap-3 group cursor-pointer"
                >
                  <div className="p-2.5 bg-sky-600 text-white rounded-xl group-hover:scale-105 transition">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-xs font-black text-slate-900 flex items-center justify-between">
                      <span>Email Official</span>
                      <ExternalLink className="w-3.5 h-3.5 text-sky-600" />
                    </h4>
                    <p className="text-[11px] text-slate-600 font-medium">support.dentasync@poltekkesbandung.ac.id</p>
                    <span className="text-[10px] text-sky-700 font-extrabold block mt-0.5">Bantuan Teknis & Audit Data</span>
                  </div>
                </a>
              </div>

              <div className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-900 text-xs font-medium space-y-1">
                <p className="font-bold flex items-center gap-1.5 text-amber-950">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  Tips Penanganan Mandiri Error Data:
                </p>
                <ul className="list-disc list-inside space-y-0.5 text-[11px] text-amber-900/90 pl-1">
                  <li>Pastikan koneksi internet terhubung atau gunakan fitur <strong>Export Excel / PDF</strong> untuk mengamankan backup lokal.</li>
                  <li>Jika sesi cloud error, salin Passcode Sesi dan lakukan <strong>Ganti / Rejoin Sesi</strong> di menu Koneksi Cloud.</li>
                </ul>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-3.5 border-t border-slate-200/80 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold text-[11px]">DentaSync Support Center v3.5</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 text-slate-700 font-extrabold hover:bg-slate-300 transition cursor-pointer text-xs"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
}
