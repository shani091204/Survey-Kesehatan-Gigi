import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Mail, Key, Shield, Check, X, Copy, Save, Sparkles, Clock } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile } from '../types';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  onUpdateProfile?: (updated: UserProfile) => void;
}

export default function UserProfileModal({
  isOpen,
  onClose,
  userProfile,
  onUpdateProfile
}: UserProfileModalProps) {
  const [displayName, setDisplayName] = useState(userProfile?.displayName || '');
  const [isSaving, setIsSaving] = useState(false);
  const [copySuccess, setCopySuccess] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  if (!isOpen || !userProfile) return null;

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopySuccess(label);
    setTimeout(() => setCopySuccess(null), 2000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;

    setIsSaving(true);
    setStatusMsg('');

    try {
      if (userProfile.uid) {
        const userRef = doc(db, 'users', userProfile.uid);
        await updateDoc(userRef, {
          displayName: displayName.trim()
        });
      }

      const updatedProfile: UserProfile = {
        ...userProfile,
        displayName: displayName.trim()
      };

      if (onUpdateProfile) {
        onUpdateProfile(updatedProfile);
      }

      // Also update saved local session if present
      const savedSession = localStorage.getItem('dentasync_saved_session');
      if (savedSession) {
        try {
          const parsed = JSON.parse(savedSession);
          parsed.displayName = displayName.trim();
          localStorage.setItem('dentasync_saved_session', JSON.stringify(parsed));
        } catch (e) {
          console.warn("Gagal memperbarui session lokal", e);
        }
      }

      setStatusMsg('Profil berhasil diperbarui!');
      setTimeout(() => {
        setStatusMsg('');
        onClose();
      }, 1200);
    } catch (err) {
      console.error("Gagal memperbarui profil:", err);
      // Fallback: update local state anyway
      if (onUpdateProfile) {
        onUpdateProfile({ ...userProfile, displayName: displayName.trim() });
      }
      setStatusMsg('Profil diperbarui di sesi lokal.');
      setTimeout(() => {
        setStatusMsg('');
        onClose();
      }, 1200);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden"
        >
          {/* Header */}
          <div className="px-6 py-5 bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-700 text-white flex items-center justify-between relative">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-white/20 text-white font-black text-lg">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-black tracking-tight font-display">Pengaturan & Profil Pengguna</h3>
                <p className="text-xs text-indigo-100 font-medium">Kelola data akun DentaSync Pro Anda</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSave} className="p-6 space-y-5">
            {statusMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-2xl text-xs font-bold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}

            {/* Display Name Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Nama Tampilan Profil
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Masukkan nama lengkap Anda"
                  required
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Read-Only Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Email */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Mail className="w-3 h-3 text-indigo-500" /> Email Terdaftar
                </span>
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{userProfile.email}</p>
                  <button
                    type="button"
                    onClick={() => handleCopy(userProfile.email, 'Email')}
                    className="p-1 text-slate-400 hover:text-indigo-600 transition cursor-pointer shrink-0"
                    title="Salin Email"
                  >
                    {copySuccess === 'Email' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Role */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Shield className="w-3 h-3 text-indigo-500" /> Peran / Role Akses
                </span>
                <p className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">
                  {userProfile.role === 'admin' ? 'Administrator System' : userProfile.role === 'data_entry' ? 'Operator Data Entry' : userProfile.role === 'analyst' ? 'Analis Data' : 'Responden Pasien'}
                </p>
              </div>

              {/* User ID */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Key className="w-3 h-3 text-indigo-500" /> Unique User ID
                </span>
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 truncate">{userProfile.uid || 'N/A'}</p>
                  <button
                    type="button"
                    onClick={() => handleCopy(userProfile.uid || '', 'UID')}
                    className="p-1 text-slate-400 hover:text-indigo-600 transition cursor-pointer shrink-0"
                    title="Salin User ID"
                  >
                    {copySuccess === 'UID' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Last Login */}
              <div className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-1">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider flex items-center gap-1">
                  <Clock className="w-3 h-3 text-indigo-500" /> Terakhir Aktif
                </span>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  {userProfile.lastLoginAt ? new Date(userProfile.lastLoginAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB' : 'Baru saja'}
                </p>
              </div>
            </div>

            {/* Action Footer */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-extrabold rounded-xl transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold rounded-xl shadow-md transition cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
