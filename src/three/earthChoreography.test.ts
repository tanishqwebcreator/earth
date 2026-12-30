import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INCOMING_START,
  OUTGOING_END,
  computeTransitionPhases,
  getEarthTargetPose,
  interpolateEarthPose,
  shortestAngleDelta,
  transitionDirection,
} from './earthChoreography';

test('outgoing text fully disappears before incoming text begins', () => {
  assert.ok(OUTGOING_END < INCOMING_START);

  for (let i = 0; i <= 100; i++) {
    const p = i / 100;
    const phase = computeTransitionPhases(p);

    // Non-overlap invariant: never both visible at the same time
    assert.ok(
      !(phase.outgoingOpacity > 0 && phase.incomingOpacity > 0),
      `Overlap detected at progress ${p}: out=${phase.outgoingOpacity}, in=${phase.incomingOpacity}`
    );

    assert.ok(phase.outgoingOpacity >= 0 && phase.outgoingOpacity <= 1);
    assert.ok(phase.incomingOpacity >= 0 && phase.incomingOpacity <= 1);
    assert.ok(phase.earthFlightT >= 0 && phase.earthFlightT <= 1);
  }
});

test('transition endpoints settle cleanly', () => {
  const start = computeTransitionPhases(0);
  assert.equal(start.outgoingOpacity, 1);
  assert.equal(start.incomingOpacity, 0);
  assert.equal(start.earthFlightT, 0);

  const mid = computeTransitionPhases(0.5);
  assert.equal(mid.outgoingOpacity, 0);
  assert.equal(mid.incomingOpacity, 0);
  assert.ok(mid.earthFlightT > 0.3 && mid.earthFlightT < 0.7);

  const end = computeTransitionPhases(1);
  assert.equal(end.outgoingOpacity, 0);
  assert.equal(end.incomingOpacity, 1);
  assert.equal(end.earthFlightT, 1);
});

test('Earth target pose alternates symmetrically on desktop aspect ratios', () => {
  const right = getEarthTargetPose('right', 1, 16 / 9);
  const left = getEarthTargetPose('left', 1, 16 / 9);
  const center = getEarthTargetPose('center', 1.24, 16 / 9, true);

  assert.ok(right.x > 1.5);
  assert.ok(left.x < -1.5);
  assert.equal(right.x, -left.x);
  assert.equal(center.x, 0);
  assert.ok(center.scale > right.scale);
});

test('Earth flight arcs backward in depth and spins smoothly between endpoints', () => {
  const from = getEarthTargetPose('right', 1, 16 / 9);
  const to = getEarthTargetPose('left', 1, 16 / 9);

  const mid = interpolateEarthPose(from, to, 0.5, 1);
  assert.equal(Math.round(mid.x * 100), 0);
  assert.ok(mid.z < from.z, 'Mid-flight should pull back in Z for depth');
  assert.ok(mid.y > from.y, 'Mid-flight should arc gently upward');
  assert.ok(mid.spinOffsetY > 0.5, 'Forward flight adds smooth spin offset');

  const end = interpolateEarthPose(from, to, 1, 1);
  assert.ok(Math.abs(end.x - to.x) < 1e-9);
  assert.ok(Math.abs(end.z - to.z) < 1e-9);
});

test('shortestAngleDelta always returns values in [-PI, PI]', () => {
  const delta = shortestAngleDelta(0.1, Math.PI * 2 - 0.1);
  assert.ok(Math.abs(delta - -0.2) < 1e-6);
  assert.equal(transitionDirection(2, 3), 1);
  assert.equal(transitionDirection(5, 4), -1);
});
