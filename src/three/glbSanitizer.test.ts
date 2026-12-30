import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyGlbMeshRole,
  sanitizeEmissiveIntensity,
  sanitizePbrValues,
  shouldSoftenPureWhiteMaterial,
} from './glbSanitizer';

test('single-mesh untextured GLB always stays visible as primary', () => {
  const role = classifyGlbMeshRole(
    {
      name: 'Atmosphere_Or_Anything',
      materialName: 'WhiteMat',
      radius: 1.0,
      hasColorMap: false,
      hasVertexColors: false,
      isTransparent: false,
      opacity: 1,
      isBrightUntextured: true,
      hasWhiteEmissiveWithoutMap: true,
    },
    0,
    false,
    1
  );
  assert.equal(role, 'primary');
});

test('multi-mesh GLB hides named atmosphere shell when inner mesh exists', () => {
  const role = classifyGlbMeshRole(
    {
      name: 'Atmosphere_Glow',
      materialName: 'FresnelMat',
      radius: 1.05,
      hasColorMap: false,
      hasVertexColors: false,
      isTransparent: false,
      opacity: 1,
      isBrightUntextured: true,
      hasWhiteEmissiveWithoutMap: true,
    },
    1.0,
    true,
    2
  );
  assert.equal(role, 'atmosphere');
});

test('multi-mesh untextured object keeps all solid parts visible', () => {
  const role = classifyGlbMeshRole(
    {
      name: 'Rocket_Body',
      materialName: 'HullMat',
      radius: 1.2,
      hasColorMap: false,
      hasVertexColors: false,
      isTransparent: false,
      opacity: 1,
      isBrightUntextured: true,
      hasWhiteEmissiveWithoutMap: false,
    },
    0,
    false,
    3
  );
  assert.equal(role, 'primary');
});

test('softens pure-white untextured materials so 3D form remains visible', () => {
  assert.equal(shouldSoftenPureWhiteMaterial(false, false, 0.96), true);
  assert.equal(shouldSoftenPureWhiteMaterial(true, false, 1.0), false);
  assert.equal(shouldSoftenPureWhiteMaterial(false, true, 1.0), false);
  assert.equal(shouldSoftenPureWhiteMaterial(false, false, 0.4), false);
});

test('zeroes out blinding white emissive glow when no emissiveMap exists', () => {
  assert.equal(sanitizeEmissiveIntensity(false, 0.95, 1.5), 0);
  assert.equal(sanitizeEmissiveIntensity(true, 1.0, 2.5), 1.0);
});

test('clamps over-reflective PBR settings for crisp lighting', () => {
  const safe = sanitizePbrValues(false, false, 0.05, 1.0);
  assert.ok(safe.roughness >= 0.42);
  assert.ok(safe.metalness <= 0.22);
  assert.equal(safe.envMapIntensity, 0.22);
});
