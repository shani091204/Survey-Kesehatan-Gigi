import React, { useState, useEffect } from 'react';
import { Keyboard, X, Sparkles, Command, Check, Info, FileDown, Save, LayoutDashboard, UserPlus, TableProperties, CloudSun, Users, LifeBuoy } from 'lucide-react';
import { showExportToast } from '../lib/surveyEngine';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isMac: boolean;
}

export interface ShortcutItem {
  keyCombo: string[];
  description: string;
  category: 'Form & Tindakan' | 'Navigasi Tab' | 'Bantuan & Dukungan';
  icon: any;
}

export function getShortcutsList(isMac: boolean): ShortcutItem[] {
  const modKey = isMac ? '⌘' : 'Ctrl';
  return [
    {
      keyCombo: [modKey, 'S'],
      description: 'Simpan Form Pemeriksaan / Responden',
      category: 'Form & Tindakan',
      icon: Save
    },
    {
      keyCombo: [modKey, 'E'],
      description: 'Ekspor Data Mentah ke file Excel (.xlsx)',
      category: 'Form & Tindakan',
      icon: FileDown
    },
    {
      keyCombo: [modKey, 'Shift', 'E'],
      description: 'Ekspor Laporan Rekam Medis PDF',
      category: 'Form & Tindakan',
      icon: FileDown
    },
    {
      keyCombo: [modKey, '1'],
      description: 'Pindah ke Tab Analisis Real-Time',
      category: 'Navigasi Tab',
      icon: LayoutDashboard
    },
    {
      keyCombo: [modKey, '2'],
      description: 'Pindah ke Tab Input Pemeriksaan',
      category: 'Navigasi Tab',
      icon: UserPlus
    },
    {
      keyCombo: [modKey, '3'],
      description: 'Pindah ke Tab Data Responden',
      category: 'Navigasi Tab',
      icon: TableProperties
    },
    {
      keyCombo: [modKey, '4'],
      description: 'Pindah ke Tab Koneksi Cloud',
      category: 'Navigasi Tab',
      icon: CloudSun
    },
    {
      keyCombo: [modKey, '5'],
      description: 'Pindah ke Tab Kelola Pengguna (Admin)',
      category: 'Navigasi Tab',
      icon: Users
    },
    {
      keyCombo: [modKey, 'K'],
      description: 'Buka Panduan Shortcut Keyboard ini',
      category: 'Bantuan & Dukungan',
      icon: Keyboard
    },
    {
      keyCombo: [modKey, 'H'],
      description: 'Buka Bantuan & Tanya Admin / Laporkan Bug',
      category: 'Bantuan & Dukungan',
      icon: LifeBuoy
    }
  ];
}

export default function KeyboardShortcutsModal({ isOpen, onClose, isMac }: KeyboardShortcutsModalProps) {
  if (!isOpen) return null;

  const shortcuts = getShortcutsList(isMac);
  const categories = ['Form & Tindakan', 'Navigasi Tab', 'Bantuan & Dukungan'] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="glass-panel w-full max-w-xl max-h-[85vh] rounded-3xl border border-white/60 shadow-2xl flex flex-col overflow-hidden bg-white/95">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200/80 flex items-center justify-between bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-500/20 rounded-2xl border border-indigo-400/30">
              <Keyboard className="w-6 h-6 text-amber-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black tracking-wide text-white">
                  Shortcut Keyboard Medis
                </h2>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 border border-amber-400/30">
                  Akses Cepat
                </span>
              </div>
              <p className="text-xs text-indigo-200 font-medium">
                Pintasan tombol keyboard untuk mempercepat proses input & ekspor surveyor di lapangan.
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

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          
          <div className="p-3 bg-indigo-50 rounded-2xl border border-indigo-100 flex items-start gap-2.5 text-xs text-indigo-950 font-medium">
            <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <span>
              Sistem secara otomatis mendeteksi tombol <strong>{isMac ? 'Command (⌘)' : 'Control (Ctrl)'}</strong> pada sistem operasi Anda.
            </span>
          </div>

          {categories.map((cat) => {
            const items = shortcuts.filter(s => s.category === cat);
            return (
              <div key={cat} className="space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5 border-b border-slate-200/80 pb-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  {cat}
                </h3>

                <div className="grid grid-cols-1 gap-2">
                  {items.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <div 
                        key={idx}
                        className="p-3 rounded-2xl bg-slate-50/80 hover:bg-white border border-slate-200/70 flex items-center justify-between gap-3 shadow-2xs transition"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg">
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-xs font-bold text-slate-800">{item.description}</span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {item.keyCombo.map((k, kIdx) => (
                            <React.Fragment key={kIdx}>
                              <kbd className="px-2.5 py-1 text-[11px] font-black font-mono bg-white text-indigo-950 rounded-lg border border-slate-300 shadow-xs">
                                {k}
                              </kbd>
                              {kIdx < item.keyCombo.length - 1 && (
                                <span className="text-slate-400 text-xs font-bold">+</span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-slate-200/80 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold text-[11px]">Tekan <kbd className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[10px] font-mono font-bold">Esc</kbd> atau klik di mana saja untuk menutup</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white font-extrabold hover:bg-indigo-700 transition cursor-pointer text-xs shadow-xs"
          >
            Mengerti
          </button>
        </div>

      </div>
    </div>
  );
}
