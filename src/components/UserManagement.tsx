import React, { useState, useEffect } from 'react';
import { Users, Shield, UserCheck, Trash2, Search, Award, ShieldAlert, BadgeCheck, MessageSquare, LifeBuoy, CheckCircle2, Clock, Send, RefreshCw, AlertTriangle } from 'lucide-react';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, orderBy, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { UserProfile, SupportTicket } from '../types';

interface UserManagementProps {
  currentUser: UserProfile | null;
}

export default function UserManagement({ currentUser }: UserManagementProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Support Tickets State for Admin
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(true);
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

  // Synchronize users from Firestore in real-time
  useEffect(() => {
    setLoading(true);
    const usersCol = collection(db, 'users');
    
    const unsubscribe = onSnapshot(usersCol, (snapshot) => {
      const list: UserProfile[] = [];
      snapshot.forEach((doc) => {
        list.push({
          uid: doc.id,
          ...doc.data()
        } as UserProfile);
      });
      setUsers(list);
      setLoading(false);
    }, (error) => {
      console.error("Gagal mendengarkan data user:", error);
      try {
        handleFirestoreError(error, OperationType.LIST, 'users');
      } catch (err: any) {
        setErrorMsg("Anda tidak memiliki izin Administrator untuk melihat daftar pengguna.");
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Synchronize all support tickets for Admin in real-time
  useEffect(() => {
    setLoadingTickets(true);
    const ticketsCol = collection(db, 'support_tickets');
    const q = query(ticketsCol, orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: SupportTicket[] = [];
      snapshot.forEach((doc) => {
        list.push({
          id: doc.id,
          ...doc.data()
        } as SupportTicket);
      });
      setTickets(list);
      setLoadingTickets(false);
    }, (err) => {
      console.warn("Gagal mengambil tiket admin:", err);
      setLoadingTickets(false);
    });

    return () => unsubscribe();
  }, []);

  const handleReplyTicket = async (ticketId: string, newStatus: SupportTicket['status']) => {
    const replyText = replyTextMap[ticketId] || '';
    setReplyingId(ticketId);

    try {
      const ticketRef = doc(db, 'support_tickets', ticketId);
      const updateData: any = {
        status: newStatus,
        repliedAt: new Date().toISOString(),
        repliedBy: currentUser?.displayName || currentUser?.email || 'Admin DentaSync'
      };

      if (replyText.trim()) {
        updateData.adminReply = replyText.trim();
      }

      await updateDoc(ticketRef, updateData);
      setSuccessMsg(`Tanggapan berhasil dikirim & status diubah menjadi "${newStatus}"!`);
      setReplyTextMap(prev => ({ ...prev, [ticketId]: '' }));
      setReplyingId(null);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error("Gagal merespon tiket:", err);
      alert("Gagal merespon tiket. Pastikan terhubung ke jaringan cloud.");
      setReplyingId(null);
    }
  };


  const handleUpdateRole = async (userId: string, newRole: 'admin' | 'data_entry' | 'analyst' | 'respondent') => {
    if (userId === currentUser?.uid) {
      alert("Anda tidak bisa mengubah peran Anda sendiri demi keamanan!");
      return;
    }

    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { role: newRole });
      setSuccessMsg("Peran pengguna berhasil diperbarui!");
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error("Gagal memperbarui peran:", err);
      try {
        handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
      } catch (e: any) {
        alert("Gagal mengubah peran. Anda harus masuk sebagai Administrator.");
      }
    }
  };

  const handleDeleteUser = async (userId: string, name: string) => {
    if (userId === currentUser?.uid) {
      alert("Anda tidak bisa menghapus akun Anda sendiri!");
      return;
    }

    if (confirm(`Apakah Anda yakin ingin menghapus pengguna "${name}"? Tindakan ini permanen.`)) {
      try {
        const userRef = doc(db, 'users', userId);
        await deleteDoc(userRef);
        setSuccessMsg("Pengguna berhasil dihapus!");
        setTimeout(() => setSuccessMsg(''), 3000);
      } catch (err) {
        console.error("Gagal menghapus pengguna:", err);
        try {
          handleFirestoreError(err, OperationType.DELETE, `users/${userId}`);
        } catch (e: any) {
          alert("Gagal menghapus pengguna. Anda harus masuk sebagai Administrator.");
        }
      }
    }
  };

  const filteredUsers = users.filter(user => 
    (user.displayName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (user.email?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  );

  const getRoleBadge = (role: 'admin' | 'data_entry' | 'analyst' | 'respondent') => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-100 text-indigo-800 text-xs font-black rounded-full border border-indigo-200">
            <Shield className="w-3.5 h-3.5" /> Administrator
          </span>
        );
      case 'data_entry':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-full border border-emerald-200">
            <UserCheck className="w-3.5 h-3.5" /> Data Entry
          </span>
        );
      case 'analyst':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 text-amber-800 text-xs font-black rounded-full border border-amber-200">
            <Award className="w-3.5 h-3.5" /> Analyst (Read-Only)
          </span>
        );
      case 'respondent':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-200 text-slate-800 text-xs font-black rounded-full border border-slate-300">
            <Users className="w-3.5 h-3.5" /> Responden / Pasien
          </span>
        );
      default:
        return <span className="text-xs text-slate-500 font-bold">{role}</span>;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-2 animate-fadeIn" id="user-management-root">
      
      {/* Hero Header */}
      <div className="glass-panel p-6 rounded-3xl shadow-md border border-white/45 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-950/90 rounded-2xl flex items-center justify-center text-white shadow-lg">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black text-indigo-950 tracking-tight font-display">Manajemen Peran & Pengguna</h2>
            <p className="text-xs text-slate-500 font-bold leading-relaxed">
              Otorisasi hak akses pengguna klinis untuk keamanan rekam medis dan data survey gigi.
            </p>
          </div>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-indigo-600/70" />
          <input
            type="text"
            placeholder="Cari pengguna berdasarkan nama/email..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white/40 border border-white/50 rounded-xl text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white/80 transition-all font-semibold shadow-xs"
          />
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-500/15 border border-emerald-500/25 text-emerald-200 rounded-xl text-xs font-bold shadow-xs animate-fadeIn">
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-500/15 border border-rose-500/25 text-rose-200 rounded-xl text-xs font-bold shadow-xs animate-fadeIn flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 shrink-0 text-rose-500" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Users Table */}
      <div className="glass-panel rounded-3xl shadow-lg border border-white/30 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
            <p className="text-slate-600 text-xs mt-3 font-bold">Memuat daftar pengguna...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-white/30 text-slate-600 border-b border-white/30 font-bold uppercase tracking-wider">
                  <th className="py-4 px-4 text-[10px]">Nama Pengguna</th>
                  <th className="py-4 px-3 text-[10px]">Email</th>
                  <th className="py-4 px-3 text-[10px]">Peran Saat Ini</th>
                  <th className="py-4 px-3 text-[10px]">Ganti Otoritas Peran</th>
                  <th className="py-4 px-4 text-[10px] text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/20 text-slate-700">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-500 font-bold bg-white/25">
                      Tidak ada pengguna yang terdaftar atau cocok dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.uid} className={`hover:bg-white/30 transition-colors ${user.uid === currentUser?.uid ? 'bg-indigo-50/20' : ''}`}>
                      <td className="py-3.5 px-4 font-extrabold text-indigo-950 flex items-center gap-2">
                        {user.displayName}
                        {user.uid === currentUser?.uid && (
                          <span className="text-[9px] bg-indigo-600 text-white font-black px-1.5 py-0.5 rounded-md uppercase tracking-wider">Anda</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 font-bold font-mono text-slate-600">{user.email}</td>
                      <td className="py-3.5 px-3">{getRoleBadge(user.role)}</td>
                      <td className="py-3.5 px-3">
                        <select
                          value={user.role}
                          disabled={user.uid === currentUser?.uid}
                          onChange={(e) => handleUpdateRole(user.uid, e.target.value as any)}
                          className="px-3 py-1.5 bg-white/50 hover:bg-white/85 border border-white/60 text-slate-700 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
                        >
                          <option value="admin">Administrator (Akses Penuh)</option>
                          <option value="data_entry">Data Entry (Dokter & Operator)</option>
                          <option value="analyst">Analyst (Peninjau / Read-Only)</option>
                          <option value="respondent">Responden / Pasien (Klien Terisolasi)</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          disabled={user.uid === currentUser?.uid}
                          onClick={() => handleDeleteUser(user.uid, user.displayName)}
                          className="p-1.5 bg-white/50 hover:bg-rose-600 text-rose-600 hover:text-white border border-white/50 rounded-xl transition-all hover:scale-105 disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-rose-600 cursor-pointer"
                          title="Hapus Pengguna"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Admin Support Tickets Inbox Panel */}
      <div className="glass-panel p-6 rounded-3xl shadow-lg border border-white/40 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/20 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 text-amber-700 rounded-2xl border border-amber-500/20">
              <LifeBuoy className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-indigo-950 uppercase tracking-wider">
                  Pusat Pertanyaan User & Laporan Bug Data
                </h3>
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-800 border border-amber-500/30">
                  {tickets.length} Pesan
                </span>
              </div>
              <p className="text-xs text-slate-600 font-semibold mt-0.5">
                Kelola laporan bug, kendala input pemeriksaan, dan pertanyaan dari dokter/operator secara real-time.
              </p>
            </div>
          </div>
        </div>

        {loadingTickets ? (
          <div className="p-8 text-center text-slate-500 text-xs font-bold flex flex-col items-center gap-2">
            <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
            <span>Memuat pesan & laporan bug masuk...</span>
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center bg-white/40 rounded-2xl border border-dashed border-slate-300">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-700">Tidak ada pertanyaan atau laporan bug masuk saat ini.</p>
            <p className="text-[11px] text-slate-500">Sistem berjalan normal tanpa masalah yang dilaporkan pengguna.</p>
          </div>
        ) : (
          <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-1">
            {tickets.map((t) => (
              <div key={t.id} className="p-4 rounded-2xl border border-white/60 bg-white/70 hover:bg-white shadow-2xs space-y-3 transition">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 border border-indigo-200">
                      {t.category}
                    </span>
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${
                      t.priority === 'Darurat / Kritis' ? 'bg-rose-500/15 text-rose-800 border-rose-500/30' :
                      t.priority === 'Penting' ? 'bg-amber-500/15 text-amber-800 border-amber-500/30' :
                      'bg-slate-200 text-slate-700 border-slate-300'
                    }`}>
                      {t.priority}
                    </span>
                    <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                      t.status === 'Selesai' ? 'bg-emerald-500/15 text-emerald-800 border-emerald-500/30' :
                      t.status === 'Sedang Diproses' ? 'bg-sky-500/15 text-sky-800 border-sky-500/30' :
                      'bg-amber-500/15 text-amber-800 border-amber-500/30'
                    }`}>
                      {t.status}
                    </span>
                  </div>

                  <span className="text-[10px] text-slate-400 font-mono font-bold">
                    {new Date(t.createdAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-indigo-950">{t.subject}</h4>
                    <span className="text-[11px] font-bold text-slate-600">
                      Pengirim: <strong>{t.userName}</strong> ({t.userEmail}) • <span className="uppercase text-[10px] text-indigo-700 font-extrabold">{t.userRole}</span>
                    </span>
                  </div>
                  <p className="text-xs text-slate-800 font-medium bg-slate-50 p-3 rounded-xl border border-slate-200/70 whitespace-pre-wrap">
                    {t.message}
                  </p>
                </div>

                {/* Existing Admin Reply if any */}
                {t.adminReply && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1">
                    <div className="text-[10px] font-black text-emerald-800 flex items-center justify-between uppercase">
                      <span>Tanggapan Anda Sebelumnya ({t.repliedBy || 'Admin'}):</span>
                      {t.repliedAt && <span>{new Date(t.repliedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>}
                    </div>
                    <p className="text-emerald-950 font-semibold">{t.adminReply}</p>
                  </div>
                )}

                {/* Admin Response Box */}
                <div className="pt-2 border-t border-slate-200/60 space-y-2">
                  <label className="block text-[10px] font-extrabold text-slate-600 uppercase tracking-wider">
                    Beri Balasan & Tanggapan Admin:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ketik balasan solusi / instruksi untuk pengguna..."
                      value={replyTextMap[t.id] || ''}
                      onChange={(e) => setReplyTextMap({ ...replyTextMap, [t.id]: e.target.value })}
                      className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:border-indigo-600"
                    />
                    <button
                      disabled={replyingId === t.id}
                      onClick={() => handleReplyTicket(t.id, 'Sedang Diproses')}
                      className="px-3 py-2 bg-sky-600 text-white rounded-xl text-xs font-bold hover:bg-sky-700 transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      title="Proses Tiket Ini"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Proses</span>
                    </button>
                    <button
                      disabled={replyingId === t.id}
                      onClick={() => handleReplyTicket(t.id, 'Selesai')}
                      className="px-3.5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-black hover:bg-emerald-700 transition flex items-center gap-1 cursor-pointer disabled:opacity-50 shadow-xs"
                      title="Tandai Selesai"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Kirim & Selesai</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Informative Security Panel */}
      <div className="bg-indigo-950 text-indigo-100 rounded-3xl p-5 border border-white/10 space-y-3.5 shadow-xl">
        <h4 className="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wider">
          <BadgeCheck className="w-5 h-5 text-indigo-300" /> Matriks Hak Akses Klinis DentaSync Pro
        </h4>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div className="bg-slate-900/40 p-4 rounded-2xl border border-white/10 space-y-1">
            <span className="font-extrabold text-indigo-300 block">👑 Administrator</span>
            <p className="text-slate-300 leading-relaxed text-[11px] font-semibold">
              Otoritas tertinggi dengan kontrol mutlak. Memiliki hak penuh membuat/menggabungkan sesi, menghapus data survey, mengimpor data, dan mengelola otoritas peran staf medis.
            </p>
          </div>
          
          <div className="bg-slate-900/40 p-4 rounded-2xl border border-white/10 space-y-1">
            <span className="font-extrabold text-emerald-300 block">✍️ Operator (Dokter/Perawat)</span>
            <p className="text-slate-300 leading-relaxed text-[11px] font-semibold">
              Memiliki hak untuk menginput pemeriksaan gigi, mengoreksi data survey, dan bergabung ke sesi kolaborasi. Tidak diperkenankan menghapus rekam medis ataupun mengubah hak akses.
            </p>
          </div>

          <div className="bg-slate-900/40 p-4 rounded-2xl border border-white/10 space-y-1">
            <span className="font-extrabold text-amber-300 block">📊 Analyst (Dinas Kesehatan)</span>
            <p className="text-slate-300 leading-relaxed text-[11px] font-semibold">
              Akses khusus untuk evaluasi dan analisis. Hanya diperkenankan melihat dashboard real-time, meninjau rekam odontogram pasien, dan mengekspor laporan PDF/Excel. Modifikasi diblokir.
            </p>
          </div>

          <div className="bg-slate-900/40 p-4 rounded-2xl border border-white/10 space-y-1">
            <span className="font-extrabold text-slate-200 block">👤 Responden / Pasien</span>
            <p className="text-slate-300 leading-relaxed text-[11px] font-semibold">
              Dilarang keras melihat data survey publik atau rekam medis pasien lain. Hanya memiliki portal terisolasi untuk mengisi kuesioner mandiri dan melihat rekomendasi pribadi.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
