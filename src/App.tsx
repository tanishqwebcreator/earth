import { useCallback, useEffect, useRef, useState } from 'react';
import { LoadingScreen } from './components/LoadingScreen';
import { PresentationControls } from './components/PresentationControls';
import { SlideContent } from './components/SlideContent';
import { SlideOverview } from './components/SlideOverview';
import { SLIDES, TOTAL_SLIDES } from './data/slides';
import type { TransitionPhases } from './three/earthChoreography';
import { PersistentEarthController } from './three/earthScene';

const CINEMATIC_MS = 5500;
const FAST_MS = 1200;

function readInitialSlideIndex(): number {
  if (typeof window === 'undefined') return 0;
  const raw = new URLSearchParams(window.location.search).get('slide');
  if (!raw) return 0;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) return 0;
  // Support 1-based URL param (?slide=1..16)
  return Math.max(0, Math.min(TOTAL_SLIDES - 1, parsed - 1));
}

export default function App() {
  const initialIndex = useRef(readInitialSlideIndex()).current;
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<PersistentEarthController | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [fromIndex, setFromIndex] = useState(initialIndex);
  const [toIndex, setToIndex] = useState(initialIndex);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [phases, setPhases] = useState<TransitionPhases>({
    progress: 1,
    outgoingOpacity: 0,
    outgoingOffsetY: 0,
    incomingOpacity: 1,
    incomingOffsetY: 0,
    earthFlightT: 1,
    environmentT: 1,
    isActive: false,
  });

  const [fastMode, setFastMode] = useState(false);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [customModelName, setCustomModelName] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const activeSlide = SLIDES[activeIndex];
  const fromSlide = SLIDES[fromIndex];
  const toSlide = SLIDES[toIndex];

  // Mount ONE persistent Three.js Earth scene for the entire lifetime of the app
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const controller = new PersistentEarthController(
      mount,
      {
        onReady: () => {
          setIsReady(true);
        },
        onTransitionTick: (nextPhases, fIdx, tIdx) => {
          setFromIndex(fIdx);
          setToIndex(tIdx);
          setPhases(nextPhases);
          setIsTransitioning(nextPhases.isActive);
        },
        onTransitionComplete: (finalIdx) => {
          setActiveIndex(finalIdx);
          setFromIndex(finalIdx);
          setToIndex(finalIdx);
          setIsTransitioning(false);
          setPhases({
            progress: 1,
            outgoingOpacity: 0,
            outgoingOffsetY: 0,
            incomingOpacity: 1,
            incomingOffsetY: 0,
            earthFlightT: 1,
            environmentT: 1,
            isActive: false,
          });
        },
        onContextLost: () => setContextLost(true),
        onContextRestored: () => setContextLost(false),
      },
      initialIndex
    );

    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [initialIndex]);

  useEffect(() => {
    controllerRef.current?.setTransitionDuration(fastMode ? FAST_MS : CINEMATIC_MS);
  }, [fastMode]);

  const goToSlide = useCallback(
    (targetIdx: number, instant = false) => {
      const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, targetIdx));
      if (!controllerRef.current) return;
      if (clamped === toIndex && isTransitioning) return;
      if (clamped === activeIndex && !isTransitioning) return;
      controllerRef.current.transitionTo(clamped, instant);
    },
    [activeIndex, toIndex, isTransitioning]
  );

  const handleNext = useCallback(() => {
    goToSlide((isTransitioning ? toIndex : activeIndex) + 1);
  }, [activeIndex, toIndex, isTransitioning, goToSlide]);

  const handlePrev = useCallback(() => {
    goToSlide((isTransitioning ? toIndex : activeIndex) - 1);
  }, [activeIndex, toIndex, isTransitioning, goToSlide]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        setToastError('Fullscreen mode is not supported in this browser window.');
      });
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (overviewOpen) {
        if (e.key === 'Escape') setOverviewOpen(false);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrev();
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, overviewOpen, toggleFullscreen]);

  // Custom .glb local file handler
  const handleLoadGlb = useCallback(async (file: File) => {
    setToastError(null);
    if (!controllerRef.current) return;
    try {
      const name = await controllerRef.current.loadCustomGlb(file);
      setCustomModelName(name);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Could not load that .glb file. Please choose a valid Earth GLB/GLTF model.';
      setToastError(msg);
    }
  }, []);

  const handleResetModel = useCallback(() => {
    controllerRef.current?.resetToProceduralEarth();
    setCustomModelName(null);
  }, []);

  // Drag-and-drop .glb onto presentation window
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      if (file.name.toLowerCase().endsWith('.glb') || file.name.toLowerCase().endsWith('.gltf')) {
        e.preventDefault();
        void handleLoadGlb(file);
      }
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [handleLoadGlb]);

  // Auto-dismiss transient error notice
  useEffect(() => {
    if (!toastError) return;
    const t = window.setTimeout(() => setToastError(null), 5000);
    return () => window.clearTimeout(t);
  }, [toastError]);

  const currentThemeSlide = isTransitioning && phases.environmentT > 0.5 ? toSlide : fromSlide;

  return (
    <main
      className="relative w-full h-full overflow-hidden select-none"
      data-current-slide={activeIndex + 1}
      data-earth-position={currentThemeSlide.earthPosition}
      data-theme={currentThemeSlide.theme}
    >
      {/* Dual-layer smooth crossfading backdrop */}
      <div
        className="fixed inset-0 z-0 transition-none"
        style={{ background: fromSlide.bgGradient }}
        aria-hidden="true"
      />
      <div
        className="fixed inset-0 z-0 transition-none"
        style={{
          background: toSlide.bgGradient,
          opacity: isTransitioning ? phases.environmentT : 1,
        }}
        aria-hidden="true"
      />

      {/* Persistent WebGL Canvas — NEVER unmounts across slide transitions */}
      <div
        ref={canvasMountRef}
        data-testid="earth-canvas-mount"
        className="fixed inset-0 z-[2] pointer-events-none"
        aria-hidden="true"
      />

      {/* Coordinated non-overlapping slide content layers */}
      {isTransitioning ? (
        <>
          <SlideContent
            key={`out-${fromSlide.id}`}
            slide={fromSlide}
            opacity={phases.outgoingOpacity}
            offsetY={phases.outgoingOffsetY}
            isActive={false}
            layerRole="outgoing"
          />
          <SlideContent
            key={`in-${toSlide.id}`}
            slide={toSlide}
            opacity={phases.incomingOpacity}
            offsetY={phases.incomingOffsetY}
            isActive={phases.incomingOpacity > 0.35}
            layerRole="incoming"
          />
        </>
      ) : (
        <SlideContent
          key={`act-${activeSlide.id}`}
          slide={activeSlide}
          opacity={1}
          offsetY={0}
          isActive={true}
          layerRole="active"
        />
      )}

      {/* Subtle top-left chapter indicator on mobile/tablet only when Earth sits high */}
      {contextLost && (
        <div
          role="alert"
          className="fixed top-5 left-1/2 -translate-x-1/2 z-40 rounded-lg border border-amber-400/40 bg-[#1A1205]/95 px-4 py-2 text-xs text-amber-200"
        >
          WebGL graphics paused temporarily — restoring 3D Earth view…
        </div>
      )}

      {toastError && (
        <div
          role="alert"
          className="fixed top-5 left-1/2 -translate-x-1/2 z-40 rounded-lg border border-rose-400/40 bg-[#1F0B0E]/95 px-4 py-2 text-xs text-rose-200"
        >
          {toastError}
        </div>
      )}

      {/* Unobtrusive bottom presentation controls */}
      <PresentationControls
        currentIndex={isTransitioning ? toIndex : activeIndex}
        theme={currentThemeSlide.theme}
        isFullscreen={isFullscreen}
        isTransitioning={isTransitioning}
        fastMode={fastMode}
        customModelName={customModelName}
        onPrev={handlePrev}
        onNext={handleNext}
        onJump={(idx) => goToSlide(idx)}
        onToggleOverview={() => setOverviewOpen((v) => !v)}
        onToggleFullscreen={toggleFullscreen}
        onToggleSpeed={() => setFastMode((v) => !v)}
        onLoadGlb={handleLoadGlb}
        onResetModel={handleResetModel}
      />

      {/* Full 16-slide overview index */}
      <SlideOverview
        open={overviewOpen}
        currentIndex={isTransitioning ? toIndex : activeIndex}
        onSelect={(idx) => goToSlide(idx)}
        onClose={() => setOverviewOpen(false)}
      />

      {/* Cosmic loading screen */}
      <LoadingScreen visible={!isReady} />
    </main>
  );
}
