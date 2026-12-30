import { X } from 'lucide-react';
import { SLIDES } from '../data/slides';

interface SlideOverviewProps {
  open: boolean;
  currentIndex: number;
  onSelect: (index: number) => void;
  onClose: () => void;
}

export function SlideOverview({ open, currentIndex, onSelect, onClose }: SlideOverviewProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Slide index"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#040814]/88 p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[82vh] overflow-y-auto rounded-2xl border border-white/15 bg-[#081226] p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
          <div>
            <h2 className="font-display text-xl font-bold text-white">All 16 Slides</h2>
            <p className="text-xs text-slate-400 mt-1">
              Click any slide to fly Planet Earth directly to that scene.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close slide index"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SLIDES.map((slide) => {
            const active = slide.index === currentIndex;
            return (
              <button
                key={slide.id}
                type="button"
                onClick={() => {
                  onSelect(slide.index);
                  onClose();
                }}
                className={`text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-white'
                    : 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-white/30 hover:bg-white/[0.07]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400 mb-1.5">
                  <span>{String(slide.index + 1).padStart(2, '0')}</span>
                  <span className="capitalize">Earth: {slide.earthPosition}</span>
                </div>
                <div className="font-display text-sm font-semibold leading-snug line-clamp-2">
                  {slide.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
