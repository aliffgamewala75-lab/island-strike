import React from 'react';
import { Clock, ShieldCheck, X } from 'lucide-react';

/** Glossy faceted blue SVG Diamond icon reused across the top bar, store & modals */
export function DiamondIcon({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="is_dia_top" x1="4" y1="3" x2="24" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="45%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
        <linearGradient id="is_dia_bot" x1="2" y1="11" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0ea5e9" />
          <stop offset="55%" stopColor="#0369a1" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id="is_dia_shine" x1="8" y1="4" x2="18" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <polygon points="7,4 21,4 26,11 2,11" fill="url(#is_dia_top)" />
      <polygon points="2,11 26,11 14,25" fill="url(#is_dia_bot)" />
      <polygon points="7,4 14,4 10,11 2,11" fill="url(#is_dia_shine)" />
      <polygon points="10,11 18,11 14,25" fill="#7dd3fc" fillOpacity="0.45" />
      <polygon
        points="7,4 21,4 26,11 14,25 2,11"
        stroke="#bae6fd"
        strokeWidth="1.2"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

interface DiamondStoreModalProps {
  open: boolean;
  onClose: () => void;
}

export const DiamondStoreModal: React.FC<DiamondStoreModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md border border-sky-400/50 bg-[#0b1320] text-slate-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top metallic cyan accent bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-sky-500 via-cyan-300 to-blue-600" />

        <button
          onClick={onClose}
          aria-label="Close Diamond Store"
          className="absolute right-3 top-4 p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
        >
          <X size={18} />
        </button>

        <div className="px-6 py-7 flex flex-col items-center text-center">
          <div className="relative mb-4 flex h-20 w-20 items-center justify-center border border-sky-400/40 bg-sky-500/10">
            <DiamondIcon size={48} />
          </div>

          <h2 className="font-display text-3xl font-bold uppercase tracking-wider text-white">
            DIAMOND STORE
          </h2>

          <div className="mt-2 inline-flex items-center gap-1.5 border border-sky-400/50 bg-sky-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-sky-300">
            <Clock size={12} />
            COMING SOON
          </div>

          <p className="mt-4 text-sm font-medium text-sky-100">
            Diamond purchases are coming soon!
          </p>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-slate-400">
            Our Diamond Store is currently under development. Stay tuned for exciting offers and
            packages.
          </p>

          <div className="mt-5 w-full border border-slate-700/80 bg-slate-900/70 px-3.5 py-2.5 flex items-center gap-2.5 text-left text-[11px] text-slate-300">
            <ShieldCheck size={16} className="shrink-0 text-sky-400" />
            <span>
              Your Diamond balance stays safely at <strong className="text-white font-mono-hud">0</strong>.
              No payments are active in this offline build.
            </span>
          </div>

          <button
            onClick={onClose}
            className="mt-6 w-full bg-sky-500 hover:bg-sky-400 text-slate-950 font-display text-lg font-bold uppercase tracking-wider py-2.5 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
