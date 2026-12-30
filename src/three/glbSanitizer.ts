export type GlbMeshRole = 'primary' | 'clouds' | 'atmosphere';

export interface GlbMeshSummary {
  name: string;
  materialName: string;
  radius: number;
  hasColorMap: boolean;
  hasVertexColors: boolean;
  isTransparent: boolean;
  opacity: number;
  isBrightUntextured: boolean;
  hasWhiteEmissiveWithoutMap: boolean;
}

const ATMO_PATTERN = /(atmo|atmosphere|halo|glow|fresnel|scatter|rim|corona|aura|outer.?shell)/i;
const CLOUD_PATTERN = /(cloud|clouds|cloud.?layer|storm|weather|vapor|cirrus)/i;
const EARTH_PATTERN = /(earth|planet|globe|surface|world|land|ocean|continent|terrain)/i;

/**
 * Classifies meshes inside ANY user-supplied .glb file so:
 * - Textured Earth/object models keep their textures and hide blocking blank shells.
 * - Untextured models (or ANY object like a rocket, statue, low-poly globe, etc.)
 *   are ALWAYS displayed and never rejected!
 */
export function classifyGlbMeshRole(
  mesh: GlbMeshSummary,
  maxTexturedRadius: number,
  hasAnyTexturedMesh: boolean,
  totalMeshCount: number
): GlbMeshRole {
  // Single-mesh GLBs must ALWAYS remain visible regardless of name or texture!
  if (totalMeshCount <= 1) {
    return 'primary';
  }

  const combinedName = `${mesh.name} ${mesh.materialName}`.trim();

  // Only hide named atmosphere/glow shells when there are other meshes inside
  if (ATMO_PATTERN.test(combinedName)) {
    return 'atmosphere';
  }

  if (CLOUD_PATTERN.test(combinedName)) {
    return 'clouds';
  }

  // Only strip untextured outer blank shells when a textured inner mesh actually exists
  if (
    hasAnyTexturedMesh &&
    !mesh.hasColorMap &&
    !mesh.hasVertexColors &&
    maxTexturedRadius > 0 &&
    mesh.radius >= maxTexturedRadius * 0.995 &&
    !EARTH_PATTERN.test(combinedName)
  ) {
    return 'atmosphere';
  }

  if (
    hasAnyTexturedMesh &&
    !mesh.hasColorMap &&
    !mesh.hasVertexColors &&
    mesh.isBrightUntextured &&
    maxTexturedRadius > 0 &&
    mesh.radius >= maxTexturedRadius * 0.98
  ) {
    return 'atmosphere';
  }

  return 'primary';
}

/**
 * Prevents pure-white untextured materials from washing out into a blank flat circle
 * while preserving genuine colors, vertex colors, and textures intact.
 */
export function shouldSoftenPureWhiteMaterial(
  hasColorMap: boolean,
  hasVertexColors: boolean,
  colorLuminance: number
): boolean {
  return !hasColorMap && !hasVertexColors && colorLuminance > 0.88;
}

/**
 * Computes safe emissive intensity so exported materials with white emissive
 * colors and no emissiveMap never blow out to a blank white circle.
 */
export function sanitizeEmissiveIntensity(
  hasEmissiveMap: boolean,
  emissiveLuminance: number,
  originalIntensity: number
): number {
  if (!hasEmissiveMap && emissiveLuminance > 0.35) {
    return 0;
  }
  if (!Number.isFinite(originalIntensity) || originalIntensity < 0) {
    return 0;
  }
  return hasEmissiveMap ? Math.min(originalIntensity, 1.0) : Math.min(originalIntensity, 0.15);
}

/**
 * Computes safe roughness/metalness values to prevent overexposed studio reflections.
 */
export function sanitizePbrValues(
  hasRoughnessMap: boolean,
  hasMetalnessMap: boolean,
  roughness: number,
  metalness: number
): { roughness: number; metalness: number; envMapIntensity: number } {
  const safeRoughness = hasRoughnessMap
    ? roughness
    : Math.max(0.42, Math.min(0.95, Number.isFinite(roughness) ? roughness : 0.72));
  const safeMetalness = hasMetalnessMap
    ? Math.min(0.45, metalness)
    : Math.min(0.22, Number.isFinite(metalness) ? metalness : 0.08);

  return {
    roughness: safeRoughness,
    metalness: safeMetalness,
    envMapIntensity: 0.22,
  };
}
