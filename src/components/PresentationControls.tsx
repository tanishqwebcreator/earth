import { useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Maximize2,
  Minimize2,
  Upload,
} from 'lucide-react';
import { TOTAL_SLIDES, type SlideTheme } from '../data/slides';

interface PresentationControlsProps {
  currentIndex: number;
  theme: SlideTheme;
  isFullscreen: boolean;
  isTransitioning: boolean;
  fastMode: boolean;
  customModelName: string | null;
  onPrev: () => void;
  onNext: () => void;
  onJump: (index: number) => void;
  onToggleOverview: () => void;
  onToggleFullscreen: () => void;
  onToggleSpeed: () => void;
  onLoadGlb: (file: File) => void;
  onResetModel: () => void;
}

export function PresentationControls({
  currentIndex,
  theme,
  isFullscreen,
  isTransitioning,
  fastMode,
  customModelName,
  onPrev,
  onNext,
  onJump,
  onToggleOverview,
  onToggleFullscreen,
  onToggleSpeed,
  onLoadGlb,
  onResetModel,
}: PresentationControlsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const progressPct = ((currentIndex + 1) / TOTAL_SLIDES) * 100;

  const isLight = theme === 'light';
  // Solid/translucent rgba surfaces (NO backdrop-blur over WebGL!)
  const dockBg = isLight
    ? 'bg-white/95 border-slate-300/80 text-slate-900 shadow-lg'
    : 'bg-[#081020]/92 border-white/15 text-white shadow-2xl';
  const btnHover = isLight ? 'hover:bg-slate-100' : 'hover:bg-white/10';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-300';
  const trackBg = isLight ? 'bg-slate-200' : 'bg-white/15';

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onLoadGlb(file);
      e.target.value = '';
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(920px,94vw)] pointer-events-auto">
      <div
        className={`flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 rounded-xl border transition-colors duration-500 ${dockBg}`}
      >
        {/* Previous */}
        <button
          type="button"
          onClick={onPrev}
          disabled={currentIndex === 0}
          aria-label="Previous slide"
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${btnHover}`}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Next */}
        <button
          type="button"
          onClick={onNext}
          disabled={currentIndex === TOTAL_SLIDES - 1}
          aria-label="Next slide"
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${btnHover}`}
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Slide Progress Bar (interactive scrubber) */}
        <div className="flex-1 flex items-center gap-3 min-w-[80px] px-1">
          <button
            type="button"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.max(0, Math.min(0.999, (e.clientX - rect.left) / Math.max(1, rect.width)));
              onJump(Math.floor(ratio * TOTAL_SLIDES));
            }}
            className="relative flex-1 h-6 flex items-center cursor-pointer group"
            aria-label="Jump to slide along presentation progress bar"
          >
            <div
              className={`relative w-full h-1.5 rounded-full overflow-hidden ${trackBg}`}
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={TOTAL_SLIDES}
              aria-valuenow={currentIndex + 1}
              aria-label="Presentation progress"
            >
              <div
                className="h-full bg-sky-500 transition-transform duration-500 ease-out origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </button>
          <span
            data-testid="slide-counter"
            className={`font-mono text-xs tabular-nums whitespace-nowrap shrink-0 ${mutedText}`}
          >
            {String(currentIndex + 1).padStart(2, '0')} / {String(TOTAL_SLIDES).padStart(2, '0')}
          </span>
        </div>

        {/* Transition duration toggle */}
        <button
          type="button"
          onClick={onToggleSpeed}
          aria-label={fastMode ? 'Switch to 5.5s cinematic transitions' : 'Switch to 1.2s fast transitions'}
          className={`hidden sm:inline-flex items-center px-2.5 h-8 rounded-md text-xs font-mono tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer ${btnHover} ${mutedText}`}
        >
          {fastMode ? '1.2s' : '5.5s'}
        </button>

        {/* Optional local .glb loader */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf"
          className="hidden"
          onChange={handleFileChange}
          aria-label="Upload custom Earth GLB model"
        />
        {customModelName ? (
          <button
            type="button"
            onClick={onResetModel}
            aria-label="Switch back to built-in 3D Earth model"
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${btnHover} text-sky-400`}
          >
            Reset Earth
          </button>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Load custom Earth GLB file"
            className={`hidden md:inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${btnHover} ${mutedText}`}
          >
            <Upload className="w-3.5 h-3.5" />
            Load .glb
          </button>
        )}

        {/* Overview index drawer */}
        <button
          type="button"
          onClick={onToggleOverview}
          aria-label="Open slide index"
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${btnHover}`}
        >
          <Grid2x2 className="w-4 h-4" />
        </button>

        {/* Fullscreen toggle */}
        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${btnHover}`}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {/* Invisible accessibility state for transition testing */}
        <span className="sr-only" data-testid="transition-state">
          {isTransitioning ? 'transitioning' : 'idle'}
        </span>
      </div>
    </div>
  );
}
