'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateThresholds } = require('../core/thresholds.cjs');

test('ceiling thresholds are exceeded only above the limit', () => {
  const result = evaluateThresholds(
    { maxComponentMs: 50, maxLongTaskMs: 100, maxDroppedFrames: 2, maxFrameMs: 33 },
    { maxComponentMs: 50, maxLongTaskMs: 120, maxDroppedFrames: 1, maxFrameMs: 40 }
  );
  assert.deepEqual(result.maxComponentMs, { limit: 50, observed: 50, available: true, exceeded: false });
  assert.equal(result.maxLongTaskMs.exceeded, true);
  assert.equal(result.maxDroppedFrames.exceeded, false);
  assert.equal(result.maxFrameMs.exceeded, true);
});

test('minFps is a floor: lower than the limit is exceeded', () => {
  assert.equal(evaluateThresholds({ minFps: 30 }, { minFps: 30 }).minFps.exceeded, false);
  assert.equal(evaluateThresholds({ minFps: 30 }, { minFps: 24 }).minFps.exceeded, true);
});

test('missing or non-finite metrics are unavailable, never invented', () => {
  const result = evaluateThresholds({ maxComponentMs: 10, minFps: 30 }, { maxComponentMs: null, minFps: Infinity });
  assert.deepEqual(result.maxComponentMs, { limit: 10, observed: null, available: false, exceeded: null });
  assert.deepEqual(result.minFps, { limit: 30, observed: null, available: false, exceeded: null });
});

test('no thresholds means no evaluation', () => {
  assert.deepEqual(evaluateThresholds(undefined, { maxComponentMs: 10 }), {});
  assert.deepEqual(evaluateThresholds({}, { maxComponentMs: 10 }), {});
});
