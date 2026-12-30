import * as THREE from 'three';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import land50m from 'world-atlas/land-50m.json';

export interface EarthTextureBundle {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  nightLightsMap: THREE.CanvasTexture;
  cloudMap: THREE.CanvasTexture;
  dispose: () => void;
}

// Fast deterministic hash noise for organic biomes, elevation relief, and wispy clouds
function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x * freq, y * freq) * amp;
    freq *= 2.04;
    amp *= 0.5;
  }
  return sum;
}

function wrapFbm(u: number, v: number, scaleX: number, scaleY: number, octaves = 4): number {
  const angle = u * Math.PI * 2;
  const cx = Math.cos(angle) * (scaleX / (Math.PI * 2));
  const cy = Math.sin(angle) * (scaleX / (Math.PI * 2));
  const n1 = fbm(cx + 12.3, v * scaleY + cy * 0.65, octaves);
  const n2 = fbm(cy + 27.1, v * scaleY - cx * 0.55, octaves);
  return (n1 + n2) * 0.5;
}

function gaussianBlob(
  lon: number,
  lat: number,
  cLon: number,
  cLat: number,
  rLon: number,
  rLat: number
): number {
  const dx = (lon - cLon) / rLon;
  const dy = (lat - cLat) / rLat;
  const d2 = dx * dx + dy * dy;
  return d2 > 6 ? 0 : Math.exp(-d2);
}

function traceRing(ctx: CanvasRenderingContext2D, ring: Position[], w: number, h: number) {
  if (ring.length < 2) return;
  let prevX = ((ring[0][0] + 180) / 360) * w;
  let prevY = ((90 - ring[0][1]) / 180) * h;
  ctx.moveTo(prevX, prevY);

  for (let i = 1; i < ring.length; i++) {
    const x = ((ring[i][0] + 180) / 360) * w;
    const y = ((90 - ring[i][1]) / 180) * h;
    if (Math.abs(x - prevX) > w * 0.45) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    prevX = x;
    prevY = y;
  }
  ctx.closePath();
}

function drawLandPaths(
  ctx: CanvasRenderingContext2D,
  geo: FeatureCollection<Polygon | MultiPolygon>,
  w: number,
  h: number
) {
  ctx.beginPath();
  for (const feat of geo.features) {
    const geom = feat.geometry;
    if (!geom) continue;
    if (geom.type === 'Polygon') {
      for (const ring of geom.coordinates) {
        traceRing(ctx, ring, w, h);
      }
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        for (const ring of poly) {
          traceRing(ctx, ring, w, h);
        }
      }
    }
  }
}

const CITY_HUBS: Array<[number, number, number, number]> = [
  [2.3, 48.8, 7, 0.95], [12.5, 41.9, 6, 0.85], [-0.1, 51.5, 6, 0.9], [10.0, 51.0, 8, 0.9],
  [-3.7, 40.4, 5, 0.75], [37.6, 55.7, 7, 0.85], [29.0, 41.0, 5, 0.75], [21.0, 52.2, 6, 0.7],
  [77.2, 28.6, 9, 1.0], [72.8, 19.0, 8, 0.95], [80.2, 13.0, 7, 0.85], [88.3, 22.5, 7, 0.9],
  [74.3, 31.5, 6, 0.8], [78.4, 17.4, 7, 0.85],
  [121.4, 31.2, 10, 1.0], [116.4, 39.9, 9, 0.95], [114.1, 22.3, 8, 0.95], [139.7, 35.7, 7, 1.0],
  [127.0, 37.5, 5, 0.9], [103.8, 1.3, 4, 0.8], [106.8, -6.2, 6, 0.75], [100.5, 13.7, 5, 0.7],
  [31.2, 30.0, 5, 0.9], [55.3, 25.2, 5, 0.85], [46.7, 24.7, 5, 0.7], [3.4, 6.5, 5, 0.65],
  [28.0, -26.2, 5, 0.7],
  [-74.0, 40.7, 9, 1.0], [-87.6, 41.8, 9, 0.95], [-118.2, 34.0, 8, 0.95], [-122.4, 37.7, 6, 0.85],
  [-95.4, 29.7, 7, 0.85], [-80.2, 25.8, 6, 0.8], [-99.1, 19.4, 6, 0.8], [-79.3, 43.6, 6, 0.8],
  [-46.6, -23.5, 7, 0.9], [-58.4, -34.6, 6, 0.8], [-70.6, -33.4, 4, 0.65], [-74.1, 4.7, 5, 0.65],
  [151.2, -33.8, 5, 0.85], [144.9, -37.8, 4, 0.75],
];

function lerpRGB(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    c1[0] + (c2[0] - c1[0]) * k,
    c1[1] + (c2[1] - c1[1]) * k,
    c1[2] + (c2[2] - c1[2]) * k,
  ];
}

function buildOrganicBiomeColor(
  lon: number,
  lat: number,
  n1: number,
  n2: number,
  detail: number
): [number, number, number] {
  const absLat = Math.abs(lat);

  // Base vegetated palette from lush rainforest green -> temperate olive -> boreal pine
  const rainforest: [number, number, number] = [24, 72, 34];
  const temperate: [number, number, number] = [48, 92, 42];
  const boreal: [number, number, number] = [56, 76, 52];
  const savanna: [number, number, number] = [104, 108, 56];
  const desertSand: [number, number, number] = [158, 134, 96];
  const desertRock: [number, number, number] = [126, 99, 68];
  const mountain: [number, number, number] = [110, 106, 102];
  const snow: [number, number, number] = [214, 224, 234];

  let color = lerpRGB(rainforest, temperate, Math.min(1, Math.max(0, (absLat - 12) / 26)));
  color = lerpRGB(color, boreal, Math.min(1, Math.max(0, (absLat - 46) / 20)));

  // Organic rainforest darkening in Amazon, Congo, and Maritime SE Asia
  const forestWeight = Math.min(
    1,
    gaussianBlob(lon, lat, -62, -5, 18, 14) +
      gaussianBlob(lon, lat, 20, 1, 14, 11) +
      gaussianBlob(lon, lat, 114, 2, 18, 11)
  );
  color = lerpRGB(color, rainforest, forestWeight * 0.85);

  // Smooth elliptical desert regions warped heavily by multi-octave noise
  const sahara = gaussianBlob(lon, lat, 12, 23, 27, 9.5) * 1.02;
  const arabia = gaussianBlob(lon, lat, 46, 23, 13, 8.5) * 0.95;
  const gobi = gaussianBlob(lon, lat, 96, 41, 19, 7.5) * 0.72;
  const centralAsia = gaussianBlob(lon, lat, 62, 41, 15, 7.5) * 0.65;
  const outback = gaussianBlob(lon, lat, 132, -24, 16, 8) * 0.88;
  const southwestUs = gaussianBlob(lon, lat, -111, 32, 9.5, 7.5) * 0.68;
  const kalahari = gaussianBlob(lon, lat, 20, -24, 8.5, 7.5) * 0.62;
  const atacama = gaussianBlob(lon, lat, -69, -23, 4.5, 10) * 0.65;

  const rawArid = Math.min(
    1,
    Math.max(sahara, arabia, gobi, centralAsia, outback, southwestUs, kalahari, atacama)
  );
  const aridFactor = Math.max(0, Math.min(1, rawArid + (n1 - 0.5) * 0.45 + (detail - 0.5) * 0.25));

  if (aridFactor > 0.28) {
    const sBlend = Math.min(1, (aridFactor - 0.28) / 0.3);
    color = lerpRGB(color, savanna, sBlend * 0.78);
  }
  if (aridFactor > 0.48) {
    const dBlend = Math.min(1, (aridFactor - 0.48) / 0.38);
    const duneShade = lerpRGB(desertRock, desertSand, Math.max(0, Math.min(1, n2 * 0.9 + detail * 0.25)));
    color = lerpRGB(color, duneShade, dBlend * 0.82);
  }

  // Smooth elliptical mountain ranges (Himalayas, Andes, Rockies, Alps)
  const mtWeight = Math.min(
    1,
    gaussianBlob(lon, lat, 85, 31, 14, 5.5) +
      gaussianBlob(lon, lat, -71, -18, 4.5, 22) +
      gaussianBlob(lon, lat, -112, 43, 6.5, 15) +
      gaussianBlob(lon, lat, 10, 46, 7, 3)
  );
  if (mtWeight > 0.15) {
    const mT = Math.min(1, (mtWeight + (detail - 0.5) * 0.4) * 0.85);
    color = lerpRGB(color, mountain, mT * 0.75);
    if (mtWeight > 0.52 && detail > 0.46) {
      color = lerpRGB(color, snow, Math.min(1, (mtWeight - 0.48) * 1.9));
    }
  }

  // Natural micro-variation across continents
  const tint = (detail - 0.5) * 26 + (n1 - 0.5) * 18;
  color = [color[0] + tint, color[1] + tint * 0.95, color[2] + tint * 0.72];

  // Smooth polar snow & Greenland ice cap (no harsh lines)
  const antarctica = Math.max(0, Math.min(1, (-lat - 60 + (n1 - 0.5) * 9) / 10));
  const arctic = Math.max(0, Math.min(1, (lat - 70 + (n1 - 0.5) * 8) / 12));
  const greenland = gaussianBlob(lon, lat, -42, 72, 16, 11) * 1.15;
  const iceBlend = Math.min(1, Math.max(antarctica, arctic, greenland + (n2 - 0.5) * 0.2));
  if (iceBlend > 0.05) {
    color = lerpRGB(color, snow, Math.pow(iceBlend, 0.75));
  }

  return [
    Math.max(12, Math.min(238, Math.round(color[0]))),
    Math.max(18, Math.min(242, Math.round(color[1]))),
    Math.max(14, Math.min(244, Math.round(color[2]))),
  ];
}

export function generateEarthTextures(maxAnisotropy = 4): EarthTextureBundle {
  const width = 1024;
  const height = 512;

  const topo = land50m as unknown as Topology<{ land: GeometryCollection }>;
  const landGeo = feature(topo, topo.objects.land) as FeatureCollection<Polygon | MultiPolygon>;

  // 1. Crisp Land Mask
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const maskCtx = maskCanvas.getContext('2d')!;
  maskCtx.fillStyle = '#000000';
  maskCtx.fillRect(0, 0, width, height);
  maskCtx.fillStyle = '#ffffff';
  drawLandPaths(maskCtx, landGeo, width, height);
  maskCtx.fill('evenodd');

  // Soft coastal shelf mask for realistic turquoise shallows
  const shelfCanvas = document.createElement('canvas');
  shelfCanvas.width = width;
  shelfCanvas.height = height;
  const shelfCtx = shelfCanvas.getContext('2d')!;
  shelfCtx.fillStyle = '#000000';
  shelfCtx.fillRect(0, 0, width, height);
  shelfCtx.strokeStyle = 'rgba(255,255,255,0.28)';
  shelfCtx.lineWidth = 14;
  shelfCtx.lineJoin = 'round';
  drawLandPaths(shelfCtx, landGeo, width, height);
  shelfCtx.stroke();
  shelfCtx.strokeStyle = 'rgba(255,255,255,0.52)';
  shelfCtx.lineWidth = 5;
  shelfCtx.stroke();

  const maskData = maskCtx.getImageData(0, 0, width, height).data;
  const shelfData = shelfCtx.getImageData(0, 0, width, height).data;

  // 2. Albedo, Bump, Roughness
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = width;
  albedoCanvas.height = height;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(width, height);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(width, height);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const lat = 90 - v * 180;
    const absLat = Math.abs(lat);

    for (let x = 0; x < width; x++) {
      const u = x / width;
      const lon = u * 360 - 180;
      const idx = (y * width + x) * 4;
      const isLand = maskData[idx] > 120;
      const shelf = shelfData[idx] / 255;

      if (isLand) {
        const n1 = wrapFbm(u, v, 10, 5, 4);
        const n2 = wrapFbm(u + 0.31, v + 0.17, 22, 11, 3);
        const detail = wrapFbm(u + 0.62, v + 0.43, 44, 22, 3);
        const [r, g, b] = buildOrganicBiomeColor(lon, lat, n1, n2, detail);

        albedoImg.data[idx] = r;
        albedoImg.data[idx + 1] = g;
        albedoImg.data[idx + 2] = b;
        albedoImg.data[idx + 3] = 255;

        const elev = Math.min(255, Math.round(96 + n1 * 72 + detail * 80));
        bumpImg.data[idx] = elev;
        bumpImg.data[idx + 1] = elev;
        bumpImg.data[idx + 2] = elev;
        bumpImg.data[idx + 3] = 255;

        const isIce = lat < -64 || lat > 74;
        const rough = isIce ? 165 : Math.round(220 + n2 * 28);
        roughImg.data[idx] = rough;
        roughImg.data[idx + 1] = rough;
        roughImg.data[idx + 2] = rough;
        roughImg.data[idx + 3] = 255;
      } else {
        const oceanNoise = wrapFbm(u, v, 14, 7, 3);
        const ridge = wrapFbm(u + 0.45, v + 0.23, 28, 14, 2);
        const eqWarm = Math.max(0, 1 - absLat / 80);

        // Rich deep NASA-style sapphire ocean with subtle bathymetry
        let r = 6 + eqWarm * 5 + oceanNoise * 8;
        let g = 25 + eqWarm * 20 + oceanNoise * 13 + ridge * 6;
        let b = 68 + eqWarm * 34 + oceanNoise * 18 + ridge * 8;

        if (shelf > 0.02) {
          r += (24 - r) * shelf * 0.62;
          g += (104 - g) * shelf * 0.68;
          b += (148 - b) * shelf * 0.56;
        }

        // Soft Arctic sea ice cap near North Pole
        const seaIce = Math.max(0, Math.min(1, (lat - 80 + (oceanNoise - 0.5) * 6) / 6));
        if (seaIce > 0.05) {
          r += (202 - r) * seaIce;
          g += (216 - g) * seaIce;
          b += (228 - b) * seaIce;
        }

        albedoImg.data[idx] = Math.round(r);
        albedoImg.data[idx + 1] = Math.round(g);
        albedoImg.data[idx + 2] = Math.round(b);
        albedoImg.data[idx + 3] = 255;

        bumpImg.data[idx] = 20;
        bumpImg.data[idx + 1] = 20;
        bumpImg.data[idx + 2] = 20;
        bumpImg.data[idx + 3] = 255;

        // Realistic satin ocean roughness (avoids glossy plastic hotspot!)
        const rough = Math.round(138 + oceanNoise * 24);
        roughImg.data[idx] = rough;
        roughImg.data[idx + 1] = rough;
        roughImg.data[idx + 2] = rough;
        roughImg.data[idx + 3] = 255;
      }
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // 3. Night-side city lights masked strictly to land
  const nightCanvas = document.createElement('canvas');
  nightCanvas.width = width;
  nightCanvas.height = height;
  const nightCtx = nightCanvas.getContext('2d')!;
  nightCtx.fillStyle = '#000000';
  nightCtx.fillRect(0, 0, width, height);

  for (const [lon, lat, radiusDeg, intensity] of CITY_HUBS) {
    const cx = ((lon + 180) / 360) * width;
    const cy = ((90 - lat) / 180) * height;
    const pxR = (radiusDeg / 360) * width;

    const grad = nightCtx.createRadialGradient(cx, cy, 0, cx, cy, pxR);
    grad.addColorStop(0, `rgba(255, 208, 120, ${0.42 * intensity})`);
    grad.addColorStop(0.5, `rgba(255, 166, 68, ${0.18 * intensity})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    nightCtx.fillStyle = grad;
    nightCtx.beginPath();
    nightCtx.arc(cx, cy, pxR, 0, Math.PI * 2);
    nightCtx.fill();

    const dotCount = Math.round(28 * intensity);
    for (let i = 0; i < dotCount; i++) {
      const a = hash2(lon + i * 1.7, lat + i * 2.3) * Math.PI * 2;
      const d = Math.pow(hash2(lat + i * 3.1, lon + i * 0.9), 0.7) * pxR;
      const dx = cx + Math.cos(a) * d;
      const dy = cy + Math.sin(a) * d * 0.8;
      const ix = Math.max(0, Math.min(width - 1, Math.round(dx)));
      const iy = Math.max(0, Math.min(height - 1, Math.round(dy)));
      if (maskData[(iy * width + ix) * 4] > 120) {
        const s = 0.7 + hash2(i, lon) * 1.25;
        nightCtx.fillStyle = `rgba(255, 228, 162, ${0.52 + hash2(lat, i) * 0.44})`;
        nightCtx.fillRect(dx, dy, s, s);
      }
    }
  }

  const nightImg = nightCtx.getImageData(0, 0, width, height);
  for (let i = 0; i < nightImg.data.length; i += 4) {
    if (maskData[i] < 100) {
      nightImg.data[i] = 0;
      nightImg.data[i + 1] = 0;
      nightImg.data[i + 2] = 0;
    }
  }
  nightCtx.putImageData(nightImg, 0, 0);

  // 4. Sweeping wispy satellite-style cloud layer
  const cloudCanvas = document.createElement('canvas');
  cloudCanvas.width = 768;
  cloudCanvas.height = 384;
  const cloudCtx = cloudCanvas.getContext('2d')!;
  const cloudImg = cloudCtx.createImageData(768, 384);

  for (let y = 0; y < 384; y++) {
    const v = y / 384;
    const midBand = Math.exp(-Math.pow((v - 0.5) / 0.14, 2)) * 0.08; // ITCZ equatorial clouds
    const stormBelt =
      (Math.exp(-Math.pow((v - 0.22) / 0.09, 2)) + Math.exp(-Math.pow((v - 0.78) / 0.09, 2))) *
      0.1;
    for (let x = 0; x < 768; x++) {
      const u = x / 768;
      const swirl = wrapFbm(u + Math.sin(v * Math.PI * 4) * 0.045, v, 8, 5, 4);
      const wisp = wrapFbm(u * 1.6 + swirl * 0.35, v + 0.12, 18, 11, 3);
      const density = Math.max(0, (swirl * 0.6 + wisp * 0.4 + midBand + stormBelt - 0.5) * 2.9);
      const alpha = Math.min(240, Math.round(Math.pow(density, 1.25) * 205));
      const idx = (y * 768 + x) * 4;
      cloudImg.data[idx] = 248;
      cloudImg.data[idx + 1] = 252;
      cloudImg.data[idx + 2] = 255;
      cloudImg.data[idx + 3] = alpha;
    }
  }
  cloudCtx.putImageData(cloudImg, 0, 0);

  const configure = (canvas: HTMLCanvasElement, isSrgb: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    tex.needsUpdate = true;
    return tex;
  };

  const albedoMap = configure(albedoCanvas, true);
  const bumpMap = configure(bumpCanvas, false);
  const roughnessMap = configure(roughCanvas, false);
  const nightLightsMap = configure(nightCanvas, true);
  const cloudMap = configure(cloudCanvas, true);

  return {
    albedoMap,
    bumpMap,
    roughnessMap,
    nightLightsMap,
    cloudMap,
    dispose: () => {
      albedoMap.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      nightLightsMap.dispose();
      cloudMap.dispose();
    },
  };
}
