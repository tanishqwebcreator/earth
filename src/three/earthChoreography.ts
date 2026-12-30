import type { EarthSide } from '../data/slides';

export interface EarthPose {
  x: number;
  y: number;
  z: number;
  scale: number;
  camX: number;
  camY: number;
  camZ: number;
  spinOffsetY: number;
  tiltX: number;
}

export interface TransitionPhases {
  /** 0..1 overall normalized progress */
  progress: number;
  /** Outgoing HTML opacity — reaches strictly 0 before incoming begins */
  outgoingOpacity: number;
  /** Outgoing HTML vertical offset in pixels */
  outgoingOffsetY: number;
  /** Incoming HTML opacity — stays strictly 0 until outgoing is fully gone */
  incomingOpacity: number;
  /** Incoming HTML vertical offset in pixels */
  incomingOffsetY: number;
  /** 0..1 smooth progress for the 3D Earth's arc flight */
  earthFlightT: number;
  /** 0..1 smooth progress for background & lighting crossfade */
  environmentT: number;
  /** True when the transition is still mid-flight */
  isActive: boolean;
}

export const OUTGOING_END = 0.18;
export const FLIGHT_START = 0.12;
export const FLIGHT_END = 0.84;
export const INCOMING_START = 0.72;

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInCubic(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

export function easeInOutQuint(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

/**
 * Computes synchronized non-overlapping HTML and 3D Earth phases.
 * Guarantees outgoing text reaches opacity 0 at t = 0.18, while incoming text
 * remains strictly 0 until t = 0.72 so text NEVER overlaps messily.
 */
export function computeTransitionPhases(rawProgress: number): TransitionPhases {
  const p = clamp01(rawProgress);

  // Outgoing text fades out completely during [0, OUTGOING_END]
  const outRaw = clamp01(p / OUTGOING_END);
  const outgoingOpacity = p >= OUTGOING_END ? 0 : 1 - easeInCubic(outRaw);
  const outgoingOffsetY = -28 * easeOutCubic(outRaw);

  // Incoming text begins fading in strictly during [INCOMING_START, 1]
  const inRaw = clamp01((p - INCOMING_START) / (1 - INCOMING_START));
  const incomingOpacity = p <= INCOMING_START ? 0 : easeOutCubic(inRaw);
  const incomingOffsetY = 30 * (1 - easeOutCubic(inRaw));

  // Earth sweeps smoothly across space during [FLIGHT_START, FLIGHT_END]
  const flightRaw = clamp01((p - FLIGHT_START) / (FLIGHT_END - FLIGHT_START));
  const earthFlightT = easeInOutQuint(flightRaw);

  // Environment background & lighting interpolate gracefully across the flight
  const envRaw = clamp01((p - 0.1) / 0.78);
  const environmentT = easeInOutCubic(envRaw);

  return {
    progress: p,
    outgoingOpacity,
    outgoingOffsetY,
    incomingOpacity,
    incomingOffsetY,
    earthFlightT,
    environmentT,
    isActive: p > 0 && p < 1,
  };
}

/**
 * Computes the world-space resting pose of the persistent 3D Earth for a slide,
 * accounting for viewport aspect ratio so the Earth never obstructs text or clips.
 */
export function getEarthTargetPose(
  side: EarthSide,
  baseScale: number,
  aspect: number,
  isCenterClosing = false
): EarthPose {
  // Clamp aspect so ultra-wide or narrow mobile frames keep Earth framed cleanly
  const safeAspect = Math.max(0.55, Math.min(2.2, aspect));
  const isNarrow = safeAspect < 1.0;

  if (side === 'center') {
    return {
      x: 0,
      y: isCenterClosing ? (isNarrow ? 0.85 : 0.0) : 0,
      z: isNarrow ? -1.4 : -0.35,
      scale: baseScale * (isNarrow ? 0.6 : 0.88),
      camX: 0,
      camY: 0,
      camZ: isNarrow ? 8.2 : 7.4,
      spinOffsetY: 0,
      tiltX: 0.16,
    };
  }

  const horizontalSpan = isNarrow ? 0 : Math.min(2.12, 1.54 * Math.sqrt(safeAspect));
  const sign = side === 'right' ? 1 : -1;

  return {
    x: sign * horizontalSpan,
    y: isNarrow ? 1.65 : 0.04,
    z: isNarrow ? -1.6 : -0.15,
    scale: baseScale * (isNarrow ? 0.5 : Math.min(0.92, 0.7 * Math.sqrt(safeAspect))),
    camX: sign * (isNarrow ? 0 : 0.12),
    camY: 0,
    camZ: isNarrow ? 8.4 : 7.35,
    spinOffsetY: 0,
    tiltX: 0.14,
  };
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Interpolates between two Earth resting poses along a curved 3D cinematic arc,
 * pulling back slightly on Z at mid-flight and adding a smooth rotational flourish.
 */
export function interpolateEarthPose(
  from: EarthPose,
  to: EarthPose,
  flightT: number,
  direction: 1 | -1
): EarthPose {
  const t = clamp01(flightT);
  // Subtle bell curve (0 -> 1 -> 0) for cinematic depth pullback & arc lift
  const arcBell = Math.sin(t * Math.PI);
  const lateralDelta = Math.abs(to.x - from.x);
  const depthPullback = (lateralDelta > 1 ? 1.35 : 0.75) * arcBell;
  const verticalLift = (lateralDelta > 1 ? 0.34 : 0.2) * arcBell;

  // Extra dramatic physical spin while travelling through space
  const extraSpin = direction * Math.PI * 0.92 * t;

  return {
    x: lerp(from.x, to.x, t),
    y: lerp(from.y, to.y, t) + verticalLift,
    z: lerp(from.z, to.z, t) - depthPullback,
    scale: lerp(from.scale, to.scale, t) * (1 - 0.06 * arcBell),
    camX: lerp(from.camX, to.camX, t),
    camY: lerp(from.camY, to.camY, t) + 0.08 * arcBell,
    camZ: lerp(from.camZ, to.camZ, t) + 0.35 * arcBell,
    spinOffsetY: extraSpin,
    tiltX: lerp(from.tiltX, to.tiltX, t) + 0.09 * arcBell * direction,
  };
}

/**
 * Converts geographic longitude/latitude degrees into a Three.js Y/X Euler hint
 * so a target region faces toward the camera.
 */
export function lonLatToEarthRotation(lonDeg: number, latDeg: number): {
  yRad: number;
  xRad: number;
} {
  // Three.js SphereGeometry places lon=0 at +X; offset by -PI/2 to bring prime meridian to +Z
  const yRad = (-lonDeg - 90) * (Math.PI / 180);
  const xRad = latDeg * (Math.PI / 180) * 0.65;
  return { yRad, xRad };
}

/** Shortest signed angular delta in [-PI, PI] for smooth rotation without spinning backwards. */
export function shortestAngleDelta(fromRad: number, toRad: number): number {
  let diff = (toRad - fromRad) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Returns a clean directional step (+1 forward, -1 backward) for Earth spin flourishes.
 */
export function transitionDirection(fromIndex: number, toIndex: number): 1 | -1 {
  return toIndex >= fromIndex ? 1 : -1;
}
