import type { SlideData } from '../data/slides';
import { SlideVisual } from './SlideVisuals';

interface SlideContentProps {
  slide: SlideData;
  opacity: number;
  offsetY: number;
  isActive: boolean;
  layerRole: 'active' | 'outgoing' | 'incoming';
}

export function SlideContent({
  slide,
  opacity,
  offsetY,
  isActive,
  layerRole,
}: SlideContentProps) {
  if (opacity <= 0.005) return null;

  const isLight = slide.theme === 'light';
  const headingCls = isLight ? 'text-slate-900' : 'text-white';
  const bodyCls = isLight ? 'text-slate-700' : 'text-slate-300';
  const kickerCls = isLight ? 'text-slate-500' : 'text-slate-400';
  const dividerCls = isLight ? 'border-slate-200' : 'border-white/12';

  const alignClass =
    slide.earthPosition === 'right'
      ? 'lg:items-start lg:text-left lg:mr-auto lg:ml-[6vw]'
      : slide.earthPosition === 'left'
      ? 'lg:items-start lg:text-left lg:ml-auto lg:mr-[6vw]'
      : 'items-center text-center mx-auto';

  const maxWidthClass =
    slide.visualType === 'opening'
      ? 'max-w-xl'
      : slide.visualType === 'thank-you'
      ? 'max-w-2xl'
      : slide.visualType === 'continents' ||
        slide.visualType === 'countries' ||
        slide.visualType === 'interior' ||
        slide.visualType === 'oceans'
      ? 'max-w-[540px]'
      : 'max-w-[520px]';

  const isInteractiveVisual =
    slide.visualType === 'continents' ||
    slide.visualType === 'countries' ||
    slide.visualType === 'interior';

  return (
    <section
      data-testid={`slide-${slide.index}`}
      data-slide-role={layerRole}
      data-earth-side={slide.earthPosition}
      aria-label={slide.title}
      className={`fixed inset-0 z-10 flex flex-col justify-end lg:justify-center px-6 md:px-10 pb-24 lg:pb-16 pt-10 pointer-events-none`}
      style={{
        opacity,
        transform: `translate3d(0, ${offsetY.toFixed(1)}px, 0)`,
        willChange: 'opacity, transform',
      }}
    >
      <div
        className={`w-full ${maxWidthClass} ${alignClass} ${
          isInteractiveVisual || slide.visualType === 'thank-you' ? '' : ''
        } flex flex-col gap-4 pointer-events-auto max-h-[82vh] overflow-y-auto pr-1`}
        style={{ scrollbarWidth: 'none' }}
      >
        {/* Opening Hero Slide */}
        {slide.visualType === 'opening' && (
          <div className="space-y-5">
            <p className={`font-mono text-xs tracking-[0.22em] font-medium ${kickerCls}`}>
              {slide.kicker}
            </p>
            <h1
              className={`font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold leading-[1.06] tracking-tight ${headingCls}`}
            >
              {slide.title}
            </h1>
            <p className={`text-lg sm:text-xl leading-relaxed ${bodyCls}`}>
              {slide.subtitle}
            </p>
            <div className={`pt-4 border-t ${dividerCls}`}>
              <p className={`font-mono text-sm tracking-wide ${isLight ? 'text-slate-600' : 'text-sky-200/90'}`}>
                {slide.presenterLine}
              </p>
            </div>
          </div>
        )}

        {/* Closing Thank You Slide */}
        {slide.visualType === 'thank-you' && (
          <div className="space-y-4 rounded-2xl border border-white/12 bg-[#040916]/76 px-8 py-8 sm:px-10 sm:py-9 shadow-2xl">
            <p className="font-mono text-xs tracking-[0.22em] text-sky-300/90 uppercase">
              {slide.kicker}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight">
              {slide.title}
            </h1>
            <p className="text-xl sm:text-2xl font-medium text-sky-200">
              {slide.subtitle}
            </p>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-xl mx-auto">
              {slide.closingNote}
            </p>
          </div>
        )}

        {/* Standard Educational Slides */}
        {slide.visualType !== 'opening' && slide.visualType !== 'thank-you' && (
          <>
            <div className="space-y-2">
              <p className={`font-mono text-xs tracking-[0.08em] ${kickerCls}`}>
                {slide.kicker}
              </p>
              <h2
                className={`font-display text-3xl sm:text-4xl font-bold leading-[1.12] tracking-tight ${headingCls}`}
              >
                {slide.title}
              </h2>
              {slide.subtitle && (
                <p className={`text-sm sm:text-[15px] leading-relaxed ${bodyCls}`}>
                  {slide.subtitle}
                </p>
              )}
            </div>

            {/* Dominant Hero Stat (Population 8.3B, Countries 195, Age 4.54B) */}
            {slide.heroStat &&
              slide.visualType !== 'land-water' && (
                <div className={`border-b ${dividerCls} pb-3`}>
                  <div
                    className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums tracking-tight"
                    style={{ color: slide.accentColor }}
                  >
                    {slide.heroStat.value}
                  </div>
                  <div className={`text-xs font-mono mt-1 ${kickerCls}`}>
                    {slide.heroStat.label}
                  </div>
                </div>
              )}

            {/* Educational Visual Panel */}
            <SlideVisual slide={slide} isActive={isActive} />

            {/* Preserved Educational Statements */}
            {slide.bullets.length > 0 &&
              slide.visualType !== 'interior' &&
              slide.visualType !== 'age' &&
              slide.visualType !== 'land-water' && (
                <ul className="space-y-2.5 pt-1">
                  {slide.bullets.map((bullet, idx) => (
                    <li
                      key={idx}
                      className={`text-sm sm:text-[15px] leading-relaxed flex items-start gap-3 ${bodyCls}`}
                    >
                      <span
                        className="mt-2 w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: slide.accentColor }}
                        aria-hidden="true"
                      />
                      <span>
                        {bullet.title && (
                          <strong className={`font-semibold mr-1.5 ${headingCls}`}>
                            {bullet.title}:
                          </strong>
                        )}
                        {bullet.text}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
          </>
        )}
      </div>
    </section>
  );
}
