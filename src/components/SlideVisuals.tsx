import { useEffect, useState } from 'react';
import { EARTH_LAYERS_DATA, OCEANS_DATA, type SlideData } from '../data/slides';
import { ContinentsMap, CountriesMap, PopulationDotsMap } from './WorldMaps';

interface ResilientImageProps {
  src?: string;
  alt?: string;
  fallbackTitle: string;
  accentColor: string;
  aspectClass?: string;
  children?: React.ReactNode;
}

export function ResilientImage({
  src,
  alt,
  fallbackTitle,
  accentColor,
  aspectClass = 'aspect-[16/9]',
  children,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative w-full ${aspectClass} rounded-xl overflow-hidden border border-white/15 flex items-center justify-center p-6 text-center`}
        style={{
          background: `radial-gradient(circle at 30% 30%, ${accentColor}33, #0B1220 75%)`,
        }}
      >
        <div className="space-y-1">
          <p className="text-sm font-medium text-white/90">{fallbackTitle}</p>
          <p className="text-xs text-white/60">Visual illustration</p>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className={`relative w-full ${aspectClass} rounded-xl overflow-hidden border border-black/10 shadow-lg bg-slate-900`}>
      <img
        src={src}
        alt={alt ?? fallbackTitle}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
      {children}
    </div>
  );
}

export function LandWaterVisual({ active }: { active: boolean }) {
  const [filled, setFilled] = useState(false);

  useEffect(() => {
    if (!active) {
      setFilled(false);
      return;
    }
    const timer = window.setTimeout(() => setFilled(true), 120);
    return () => window.clearTimeout(timer);
  }, [active]);

  return (
    <div className="space-y-5 pt-2">
      <div className="flex items-end justify-between gap-4 font-mono tabular-nums">
        <div>
          <div className="text-4xl lg:text-5xl font-semibold text-sky-400 tracking-tight">71%</div>
          <div className="text-xs text-slate-300 mt-1">Water · Five Oceans</div>
        </div>
        <div className="text-right">
          <div className="text-4xl lg:text-5xl font-semibold text-emerald-400 tracking-tight">29%</div>
          <div className="text-xs text-slate-300 mt-1">Land · Seven Continents</div>
        </div>
      </div>

      {/* Animated percentage bar filling smoothly from 0 */}
      <div
        className="relative h-7 w-full rounded-lg overflow-hidden bg-white/10 flex"
        role="img"
        aria-label="Bar chart showing Earth is 71 percent water and 29 percent land"
      >
        <div
          className="h-full bg-gradient-to-r from-sky-600 to-cyan-400 transition-transform duration-[1400ms] ease-out origin-left"
          style={{
            width: '71%',
            transform: `scaleX(${filled ? 1 : 0})`,
          }}
        />
        <div
          className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-transform duration-[1400ms] delay-200 ease-out origin-left"
          style={{
            width: '29%',
            transform: `scaleX(${filled ? 1 : 0})`,
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/10 text-sm">
        <div>
          <div className="font-semibold text-white">Five Oceans</div>
          <div className="text-slate-300 text-xs mt-1 leading-relaxed">
            Pacific · Atlantic · Indian · Southern · Arctic
          </div>
        </div>
        <div>
          <div className="font-semibold text-white">Seven Continents</div>
          <div className="text-slate-300 text-xs mt-1 leading-relaxed">
            Asia · Africa · N. America · S. America · Antarctica · Europe · Australia
          </div>
        </div>
      </div>
    </div>
  );
}

export function OceansVisual() {
  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        {OCEANS_DATA.map((ocean) => {
          const isLargest = ocean.highlight === 'largest';
          const isSmallest = ocean.highlight === 'smallest';
          return (
            <div
              key={ocean.name}
              className={`rounded-lg border px-4 py-3 transition-colors ${
                isLargest
                  ? 'border-sky-400/50 bg-sky-500/12'
                  : isSmallest
                  ? 'border-cyan-300/40 bg-cyan-200/8'
                  : 'border-white/10 bg-white/[0.03]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold text-white text-[15px]">{ocean.name}</span>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isLargest ? 'text-sky-300' : isSmallest ? 'text-cyan-200' : 'text-slate-400'
                  }`}
                >
                  {ocean.badge}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 mt-2 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${ocean.depthPct}%`, backgroundColor: ocean.color }}
                />
              </div>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{ocean.detail}</p>
            </div>
          );
        })}
      </div>

      {/* Gentle animated ocean wave ribbon */}
      <div className="relative h-8 w-full overflow-hidden rounded-md opacity-60" aria-hidden="true">
        <svg className="animate-wave-drift h-full w-[200%]" viewBox="0 0 800 32" preserveAspectRatio="none">
          <path
            d="M0,18 Q50,6 100,18 T200,18 T300,18 T400,18 T500,18 T600,18 T700,18 T800,18 L800,32 L0,32 Z"
            fill="rgba(56,189,248,0.28)"
          />
          <path
            d="M0,22 Q50,12 100,22 T200,22 T300,22 T400,22 T500,22 T600,22 T700,22 T800,22 L800,32 L0,32 Z"
            fill="rgba(14,165,233,0.45)"
          />
        </svg>
      </div>
    </div>
  );
}

export function EarthInteriorVisual({ slide }: { slide: SlideData }) {
  const [selectedLayerId, setSelectedLayerId] = useState<string>('inner-core');
  const activeLayer = EARTH_LAYERS_DATA.find((l) => l.id === selectedLayerId) ?? EARTH_LAYERS_DATA[0];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-5 items-center pt-1">
      <div className="mx-auto w-[200px] sm:w-full">
        <ResilientImage
          src={slide.imagePath}
          alt={slide.imageAlt}
          fallbackTitle="Earth's Interior Layers"
          accentColor={slide.accentColor}
          aspectClass="aspect-square"
        />
      </div>

      <div className="space-y-2">
        {EARTH_LAYERS_DATA.map((layer) => {
          const active = layer.id === selectedLayerId;
          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => setSelectedLayerId(layer.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'border-amber-400/60 bg-white/10'
                  : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2.5 font-semibold text-white text-sm">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: layer.color }}
                    aria-hidden="true"
                  />
                  {layer.name}
                </span>
                <span className="text-[11px] font-mono text-slate-400">{layer.depth}</span>
              </div>
              {active && (
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{layer.description}</p>
              )}
            </button>
          );
        })}
        <p className="text-[11px] text-slate-400 pt-1">
          Selected: <span className="text-amber-300">{activeLayer.name}</span> — click any layer to inspect.
        </p>
      </div>
    </div>
  );
}

export function VolcanoVisual({ slide }: { slide: SlideData }) {
  return (
    <ResilientImage
      src={slide.imagePath}
      alt={slide.imageAlt}
      fallbackTitle="Erupting Volcano"
      accentColor={slide.accentColor}
      aspectClass="aspect-[16/9]"
    >
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
      {/* Subtle rising glowing ember particles */}
      {[18, 34, 48, 56, 63, 72].map((leftPct, i) => (
        <span
          key={leftPct}
          className="animate-ember-rise pointer-events-none absolute bottom-10 w-1.5 h-1.5 rounded-full bg-orange-400"
          style={{
            left: `${leftPct}%`,
            animationDelay: `${i * 0.55}s`,
            boxShadow: '0 0 8px rgba(251,146,60,0.9)',
          }}
          aria-hidden="true"
        />
      ))}
    </ResilientImage>
  );
}

export function RiversVisual({ slide }: { slide: SlideData }) {
  return (
    <ResilientImage
      src={slide.imagePath}
      alt={slide.imageAlt}
      fallbackTitle="Rivers and Lakes"
      accentColor={slide.accentColor}
      aspectClass="aspect-[16/9]"
    >
      <svg
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-14 w-full opacity-70"
        viewBox="0 0 400 50"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,38 C80,20 140,46 220,28 C300,10 350,36 400,22"
          fill="none"
          stroke="#E0F2FE"
          strokeWidth="2"
          strokeDasharray="16 16"
          className="animate-water-flow"
        />
      </svg>
    </ResilientImage>
  );
}

export function EarthquakesVisual({ slide }: { slide: SlideData }) {
  return (
    <div className="space-y-3">
      <ResilientImage
        src={slide.imagePath}
        alt={slide.imageAlt}
        fallbackTitle="Himalayan Mountain Range"
        accentColor={slide.accentColor}
        aspectClass="aspect-[16/9]"
      />
      {/* Clean tectonic plate convergence schematic */}
      <div className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3 flex items-center justify-between gap-4">
        <div className="animate-tectonic-left flex-1 h-2.5 rounded-sm bg-slate-500/70 relative flex items-center justify-end pr-2">
          <span className="text-[10px] font-mono text-white/90">→</span>
        </div>
        <svg className="w-16 h-7 shrink-0" viewBox="0 0 64 28" aria-hidden="true">
          <path d="M4,26 L20,8 L32,16 L44,4 L60,26 Z" fill="#94A3B8" fillOpacity="0.85" />
          <path d="M38,13 L44,4 L50,13 Z" fill="#F8FAFC" />
        </svg>
        <div className="animate-tectonic-right flex-1 h-2.5 rounded-sm bg-slate-500/70 relative flex items-center justify-start pl-2">
          <span className="text-[10px] font-mono text-white/90">←</span>
        </div>
      </div>
    </div>
  );
}

export function DinosaursVisual({ slide }: { slide: SlideData }) {
  return (
    <div className="space-y-3">
      <ResilientImage
        src={slide.imagePath}
        alt={slide.imageAlt}
        fallbackTitle="Mesozoic Era Dinosaurs"
        accentColor={slide.accentColor}
        aspectClass="aspect-[16/9]"
      />
      <div className="flex items-center justify-between gap-3 text-xs font-mono tabular-nums text-amber-200/90 border-t border-white/10 pt-2.5">
        <span>230 million years ago</span>
        <span className="flex-1 h-px bg-amber-400/35" aria-hidden="true" />
        <span>Mesozoic Era</span>
        <span className="flex-1 h-px bg-amber-400/35" aria-hidden="true" />
        <span>66 million years ago</span>
      </div>
    </div>
  );
}

export function EarthAgeTimeline() {
  const milestones = [
    {
      label: 'Earth Formed',
      time: '4.54 billion years ago',
      desc: 'Swirling cosmic dust and rock came together to form our planet.',
      pct: 4,
      color: '#F59E0B',
    },
    {
      label: 'First Simple Life',
      time: '~3.5–3.8 billion years ago',
      desc: 'Tiny microscopic organisms first appeared in Earth’s ancient oceans.',
      pct: 24,
      color: '#38BDF8',
    },
    {
      label: 'Humans Appeared',
      time: '~300,000 years ago',
      desc: 'In the final tiny blink of deep time, modern humans walked the Earth.',
      pct: 96,
      color: '#10B981',
    },
  ];

  return (
    <div className="space-y-5 pt-2">
      <div className="relative py-2">
        <div className="h-1.5 w-full rounded-full bg-white/12" />
        <div
          className="h-1.5 rounded-full bg-gradient-to-r from-amber-400 via-sky-400 to-emerald-400 absolute top-2 left-0 right-0"
          aria-hidden="true"
        />
        <div className="relative h-5">
          {milestones.map((m) => (
            <span
              key={m.label}
              className="absolute top-0 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[#050814]"
              style={{ left: `${m.pct}%`, backgroundColor: m.color }}
              aria-hidden="true"
            />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {milestones.map((m) => (
          <div
            key={m.label}
            className="flex items-start justify-between gap-4 border-b border-white/10 pb-3 last:border-b-0"
          >
            <div>
              <div className="font-semibold text-white text-sm flex items-center gap-2">
                <span
                  className="inline-block w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: m.color }}
                  aria-hidden="true"
                />
                {m.label}
              </div>
              <p className="text-xs text-slate-300 mt-1">{m.desc}</p>
            </div>
            <div className="font-mono text-xs text-amber-300 tabular-nums shrink-0 text-right">
              {m.time}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DayNightDiagram() {
  return (
    <div className="rounded-xl border border-white/12 bg-white/[0.03] p-4 flex items-center gap-5">
      <svg className="w-28 h-28 shrink-0" viewBox="0 0 120 120" role="img" aria-label="Diagram of Earth’s 23.5 degree tilted axis and sunlit day side">
        {/* Sun rays from right */}
        <line x1="94" y1="30" x2="116" y2="30" stroke="#FBBF24" strokeWidth="2" />
        <line x1="98" y1="60" x2="116" y2="60" stroke="#FBBF24" strokeWidth="2" />
        <line x1="94" y1="90" x2="116" y2="90" stroke="#FBBF24" strokeWidth="2" />

        {/* Night & Day halves */}
        <circle cx="54" cy="60" r="32" fill="#0F172A" stroke="#38BDF8" strokeWidth="1" />
        <path d="M54,28 A32,32 0 0,1 54,92 Z" fill="#38BDF8" opacity="0.88" />
        {/* Tilted 23.5° axis */}
        <line x1="36" y1="16" x2="72" y2="104" stroke="#FEF08A" strokeWidth="1.6" strokeDasharray="3 3" />
        <text x="20" y="16" fill="#FDE68A" fontSize="9" fontFamily="IBM Plex Mono, monospace">23.5°</text>
      </svg>

      <div className="grid grid-cols-2 gap-x-5 gap-y-2 text-xs">
        <div>
          <div className="font-mono text-amber-300 text-lg font-semibold tabular-nums">24 hrs</div>
          <div className="text-slate-300">One full rotation (day &amp; night)</div>
        </div>
        <div>
          <div className="font-mono text-sky-300 text-lg font-semibold tabular-nums">365¼ d</div>
          <div className="text-slate-300">One full orbit around the Sun</div>
        </div>
      </div>
    </div>
  );
}

export function SlideVisual({ slide, isActive }: { slide: SlideData; isActive: boolean }) {
  switch (slide.visualType) {
    case 'land-water':
      return <LandWaterVisual active={isActive} />;
    case 'continents':
      return <ContinentsMap />;
    case 'oceans':
      return <OceansVisual />;
    case 'population':
      return <PopulationDotsMap />;
    case 'countries':
      return <CountriesMap />;
    case 'interior':
      return <EarthInteriorVisual slide={slide} />;
    case 'volcanoes':
      return <VolcanoVisual slide={slide} />;
    case 'rivers':
      return <RiversVisual slide={slide} />;
    case 'earthquakes':
      return <EarthquakesVisual slide={slide} />;
    case 'dinosaurs':
      return <DinosaursVisual slide={slide} />;
    case 'age':
      return <EarthAgeTimeline />;
    case 'day-night':
      return <DayNightDiagram />;
    case 'protect':
      return (
        <ResilientImage
          src={slide.imagePath}
          alt={slide.imageAlt}
          fallbackTitle="Protecting Our Planet"
          accentColor={slide.accentColor}
          aspectClass="aspect-[16/9]"
        />
      );
    default:
      return null;
  }
}
