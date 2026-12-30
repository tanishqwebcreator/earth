import { useMemo, useState } from 'react';
import { feature } from 'topojson-client';
import countries110m from 'world-atlas/countries-110m.json';
import { CONTINENTS_DATA } from '../data/slides';

interface GeoRing {
  [index: number]: number[];
  length: number;
}

interface CountryFeature {
  id?: string | number;
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  } | null;
}

const VIEW_W = 680;
const VIEW_H = 340;

function projectLonLat(lon: number, lat: number): [number, number] {
  const x = ((lon + 180) / 360) * VIEW_W;
  const y = ((90 - lat) / 180) * VIEW_H;
  return [x, y];
}

function ringToPath(ring: GeoRing): string {
  if (ring.length < 2) return '';
  let [prevX, prevY] = projectLonLat(ring[0][0], ring[0][1]);
  let d = `M${prevX.toFixed(1)},${prevY.toFixed(1)}`;
  for (let i = 1; i < ring.length; i++) {
    const [x, y] = projectLonLat(ring[i][0], ring[i][1]);
    if (Math.abs(x - prevX) > VIEW_W * 0.45) {
      d += `M${x.toFixed(1)},${y.toFixed(1)}`;
    } else {
      d += `L${x.toFixed(1)},${y.toFixed(1)}`;
    }
    prevX = x;
    prevY = y;
  }
  return d + 'Z';
}

function featureToPath(feat: CountryFeature): string {
  const geom = feat.geometry;
  if (!geom) return '';
  if (geom.type === 'Polygon') {
    return (geom.coordinates as number[][][]).map((ring) => ringToPath(ring)).join('');
  }
  if (geom.type === 'MultiPolygon') {
    return (geom.coordinates as number[][][][])
      .map((poly) => poly.map((ring) => ringToPath(ring)).join(''))
      .join('');
  }
  return '';
}

function getContinentById(rawId: string | number | undefined): string {
  const id = String(rawId ?? '').padStart(3, '0');
  // Antarctica
  if (id === '010') return 'Antarctica';
  // North America
  if (
    ['124', '840', '484', '304', '084', '188', '222', '320', '340', '558', '591', '044', '192', '214', '332', '388', '630', '780'].includes(id)
  ) {
    return 'North America';
  }
  // South America
  if (
    ['032', '068', '076', '152', '170', '218', '238', '328', '600', '604', '740', '858', '862'].includes(id)
  ) {
    return 'South America';
  }
  // Australia / Oceania
  if (['036', '554', '598', '242', '090', '540', '548'].includes(id)) {
    return 'Australia';
  }
  // Europe
  if (
    ['008', '040', '056', '070', '100', '112', '191', '203', '208', '233', '246', '250', '276', '300', '348', '352', '372', '380', '428', '440', '442', '498', '499', '528', '578', '616', '620', '642', '688', '703', '705', '724', '752', '756', '804', '807', '826'].includes(id)
  ) {
    return 'Europe';
  }
  // Africa
  if (
    ['012', '024', '072', '108', '120', '140', '148', '174', '178', '180', '204', '226', '231', '232', '262', '266', '270', '288', '324', '384', '404', '426', '430', '434', '450', '454', '466', '478', '504', '508', '516', '562', '566', '624', '646', '686', '694', '706', '710', '716', '728', '729', '732', '748', '768', '788', '800', '818', '834', '854', '894'].includes(id)
  ) {
    return 'Africa';
  }
  // Asia (includes Russia 643, India 356, China 156, Middle East, SE Asia)
  return 'Asia';
}

function useCountryPaths() {
  return useMemo(() => {
    const topo = countries110m as unknown as {
      type: 'Topology';
      objects: { countries: { type: 'GeometryCollection'; geometries: unknown[] } };
    };
    const collection = feature(topo as never, topo.objects.countries as never) as unknown as {
      features: CountryFeature[];
    };
    return collection.features.map((feat) => ({
      id: String(feat.id ?? '').padStart(3, '0'),
      continent: getContinentById(feat.id),
      d: featureToPath(feat),
    }));
  }, []);
}

export function ContinentsMap() {
  const paths = useCountryPaths();
  const [activeContinent, setActiveContinent] = useState<string>('Asia');
  const selected = CONTINENTS_DATA.find((c) => c.name === activeContinent) ?? CONTINENTS_DATA[0];

  return (
    <div className="w-full space-y-4">
      <div className="relative rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="w-full h-auto block"
          role="img"
          aria-label="Interactive world map showing the Seven Continents"
        >
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} rx="8" fill="#E6F1FA" />
          {/* Subtle latitude / longitude graticule lines */}
          {[68, 136, 204, 272].map((y) => (
            <line key={y} x1="0" y1={y} x2={VIEW_W} y2={y} stroke="#C8DDF0" strokeWidth="0.6" strokeDasharray="3 4" />
          ))}
          {[170, 340, 510].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2={VIEW_H} stroke="#C8DDF0" strokeWidth="0.6" strokeDasharray="3 4" />
          ))}
          {paths.map((item, idx) => {
            const meta = CONTINENTS_DATA.find((c) => c.name === item.continent);
            const isActive = item.continent === activeContinent;
            return (
              <path
                key={`${item.id}-${idx}`}
                d={item.d}
                fill={meta?.color ?? '#64748B'}
                fillOpacity={isActive ? 1 : 0.42}
                stroke={isActive ? '#0F172A' : '#FFFFFF'}
                strokeWidth={isActive ? 0.65 : 0.35}
                className="cursor-pointer transition-opacity duration-200"
                onMouseEnter={() => setActiveContinent(item.continent)}
                onClick={() => setActiveContinent(item.continent)}
              />
            );
          })}
        </svg>
      </div>

      {/* Interactive continent selector row */}
      <div className="flex flex-wrap gap-1.5">
        {CONTINENTS_DATA.map((c) => {
          const active = c.name === activeContinent;
          return (
            <button
              key={c.name}
              type="button"
              onClick={() => setActiveContinent(c.name)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              <span
                className="inline-block w-2 h-2 rounded-sm mr-2 align-middle"
                style={{ backgroundColor: c.color }}
                aria-hidden="true"
              />
              {c.name}
            </button>
          );
        })}
      </div>

      <div className="flex items-baseline justify-between border-t border-slate-200 pt-3 text-sm">
        <div className="text-slate-900 font-semibold">
          {selected.name}
          <span className="ml-2 font-normal text-slate-600">· {selected.note}</span>
        </div>
        <div className="font-mono text-xs text-slate-600 tabular-nums shrink-0 ml-4">
          {selected.areaShare} of land
        </div>
      </div>
    </div>
  );
}

export function CountriesMap() {
  const paths = useCountryPaths();
  const [hoverIndia, setHoverIndia] = useState(true);

  // India projected pin position (~78.9E, 22.5N)
  const [indiaX, indiaY] = projectLonLat(78.9, 22.5);

  return (
    <div className="w-full space-y-3">
      <div className="relative rounded-xl border border-white/12 bg-[#081529] p-3">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="w-full h-auto block"
          role="img"
          aria-label="World map with country boundaries highlighting India"
        >
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} rx="8" fill="#050F1E" />
          {[85, 170, 255].map((y) => (
            <line key={y} x1="0" y1={y} x2={VIEW_W} y2={y} stroke="rgba(148,163,184,0.12)" strokeWidth="0.6" />
          ))}
          {paths.map((item, idx) => {
            const isIndia = item.id === '356';
            return (
              <path
                key={`${item.id}-${idx}`}
                d={item.d}
                fill={isIndia ? '#F59E0B' : '#1E3A5F'}
                fillOpacity={isIndia ? 1 : 0.85}
                stroke={isIndia ? '#FEF08A' : 'rgba(148,197,255,0.28)'}
                strokeWidth={isIndia ? 1.1 : 0.4}
                onMouseEnter={() => isIndia && setHoverIndia(true)}
                className="transition-colors duration-200"
              />
            );
          })}
          {/* Callout marker on India */}
          <g transform={`translate(${indiaX}, ${indiaY})`}>
            <circle r="11" fill="none" stroke="#FBBF24" strokeWidth="1.2" opacity="0.65" />
            <circle r="3.5" fill="#FEF08A" />
            <line x1="8" y1="6" x2="36" y2="22" stroke="#FBBF24" strokeWidth="1" />
            <text
              x="40"
              y="26"
              fill="#FEF3C7"
              fontSize="12"
              fontWeight="600"
              fontFamily="Sora, sans-serif"
            >
              India
            </text>
          </g>
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 font-mono tabular-nums px-1">
        <span>193 UN Members · 2 Observer States</span>
        <span className={hoverIndia ? 'text-amber-300' : 'text-slate-300'}>
          Highlighted: India
        </span>
      </div>
    </div>
  );
}

const POP_CLUSTERS: Array<[number, number, number]> = [
  // [lon, lat, count]
  [78, 22, 18], [116, 32, 20], [138, 36, 7], [104, 14, 9], [108, -6, 6],
  [5, 49, 12], [20, 51, 8], [37, 55, 6], [31, 30, 6], [6, 8, 9], [28, -22, 5],
  [-77, 39, 12], [-90, 35, 8], [-118, 35, 6], [-99, 19, 6], [-47, -21, 7],
  [-72, -12, 4], [149, -33, 3],
];

export function PopulationDotsMap() {
  const paths = useCountryPaths();

  const dots = useMemo(() => {
    const out: Array<{ x: number; y: number; r: number; o: number }> = [];
    POP_CLUSTERS.forEach(([lon, lat, count], ci) => {
      for (let i = 0; i < count; i++) {
        const angle = (i * 2.39996 + ci) % (Math.PI * 2);
        const radius = Math.sqrt(i + 0.5) * 3.1;
        const [bx, by] = projectLonLat(lon + Math.cos(angle) * radius * 1.4, lat + Math.sin(angle) * radius * 0.9);
        out.push({
          x: bx,
          y: by,
          r: i % 4 === 0 ? 3.2 : 2.1,
          o: i % 3 === 0 ? 0.92 : 0.65,
        });
      }
    });
    return out;
  }, []);

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm">
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="w-full h-auto block"
        role="img"
        aria-label="World map showing human population centers across Earth"
      >
        <rect x="0" y="0" width={VIEW_W} height={VIEW_H} rx="8" fill="#F1F5F9" />
        {paths.map((item, idx) => (
          <path
            key={`${item.id}-${idx}`}
            d={item.d}
            fill="#CBD5E1"
            stroke="#FFFFFF"
            strokeWidth="0.35"
          />
        ))}
        {dots.map((dot, idx) => (
          <circle
            key={idx}
            cx={dot.x}
            cy={dot.y}
            r={dot.r}
            fill="#D97706"
            opacity={dot.o}
          />
        ))}
      </svg>
    </div>
  );
}
