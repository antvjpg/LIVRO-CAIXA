'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  percentile,
  summarizeDurations,
  summarizeFrames,
  summarizeHeapSamples,
  computeTbt,
  rankMeasures,
} = require('../core/metrics.cjs');

test('percentile uses nearest-rank on a sorted copy', () => {
  assert.equal(percentile([10, 20, 30, 40], 50), 20);
  assert.equal(percentile([10, 20, 30, 40], 95), 40);
  assert.equal(percentile([], 95), null);
  assert.throws(() => percentile([1], 101), RangeError);
});

test('summarizeDurations reports count, total, max, avg, median and p95', () => {
  const summary = summarizeDurations([2, 4, 6, 8]);
  assert.equal(summary.count, 4);
  assert.equal(summary.totalMs, 20);
  assert.equal(summary.maxMs, 8);
  assert.equal(summary.avgMs, 5);
  assert.equal(summary.medianMs, 4);
  assert.equal(summary.p95Ms, 8);
  assert.equal(summarizeDurations([]), null);
});

test('summarizeFrames counts dropped frames against the observed cadence', () => {
  const uniform = summarizeFrames([0, 16, 32, 48]);
  assert.equal(uniform.droppedFrames, 0);
  assert.equal(uniform.maxDroppedFrames, 0);
  assert.equal(uniform.frameCount, 4);

  const janky = summarizeFrames([0, 16, 32, 48, 100, 116]);
  assert.ok(janky.droppedFrames >= 2);
  assert.ok(janky.maxDroppedFrames >= 2);
  assert.equal(janky.maxFrameMs, 52);
});

test('summarizeHeapSamples aggregates deltas without interpreting them', () => {
  const summary = summarizeHeapSamples([
    { deltaBytes: 100 },
    { deltaBytes: -40 },
    { deltaBytes: 10 },
  ]);
  assert.deepEqual(summary, { count: 3, totalDeltaBytes: 70, maxDeltaBytes: 100, minDeltaBytes: -40 });
  assert.equal(summarizeHeapSamples([]), null);
});

test('computeTbt sums the excess over 50ms only after FCP', () => {
  const longTasks = [
    { startTime: 40, duration: 90 },
    { startTime: 100, duration: 70 },
    { startTime: 200, duration: 30 },
  ];
  const tbt = computeTbt(longTasks, 80);
  assert.equal(tbt.tbtMs, 20);
  assert.equal(tbt.taskCount, 2);
  assert.equal(tbt.fcpMs, 80);
  assert.equal(computeTbt(longTasks, null).tbtMs, 60);
});

test('rankMeasures sorts by duration descending without changing entries', () => {
  const ranked = rankMeasures([
    { name: 'a', duration: 5 },
    { name: 'b', duration: 20 },
    { name: 'c', duration: 1 },
  ]);
  assert.deepEqual(ranked.map((m) => m.name), ['b', 'a', 'c']);
});
