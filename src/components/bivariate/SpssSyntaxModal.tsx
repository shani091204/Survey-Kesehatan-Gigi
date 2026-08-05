import React, { useState } from 'react';
import { Terminal, Copy, Check, X, Sparkles } from 'lucide-react';

interface SpssSyntaxModalProps {
  isOpen: boolean;
  onClose: () => void;
  syntax: string;
  testTitle: string;
}

export default function SpssSyntaxModal({ isOpen, onClose, syntax, testTitle }: SpssSyntaxModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(syntax);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-slate-900 text-slate-100 rounded-2xl max-w-xl w-full border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
              <Terminal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5 font-mono">
                IBM SPSS Statistics Syntax
              </h3>
              <p className="text-[11px] text-slate-400 font-sans">{testTitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-xs text-slate-300 font-sans">
            Anda dapat langsung menyalin (Copy) sintaks resmi IBM SPSS berikut dan menjalankannya di jendela <strong>SPSS Syntax Editor</strong> untuk mereproduksi hasil penelitian yang 100% identik:
          </p>

          <div className="relative">
            <pre className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-emerald-400 overflow-x-auto selection:bg-indigo-500 selection:text-white">
              {syntax}
            </pre>
            <button
              onClick={handleCopy}
              className="absolute top-2.5 right-2.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-lg cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Sintaks Tersalin!' : 'Salin Syntax'}</span>
            </button>
          </div>

          <div className="p-3 bg-indigo-950/40 rounded-xl border border-indigo-900/60 text-[11px] text-indigo-200 font-sans flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
            <span>
              <strong>Tips Skripsi / Publikasi Jurnal:</strong> Sintaks ini kompatibel dengan IBM SPSS v20 hingga v29+ dan siap dilampirkan pada bab metodologi statistik riset Anda.
            </span>
          </div>
        </div>

        <div className="p-3 bg-slate-950/80 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
