'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  computeTtfb,
  computeFcp,
  computeLcp,
  computeCls,
  computeFid,
  computeInp,
  summarizeVitals,
} = require('../core/vitals.cjs');

test('ttfb and fcp come from navigation and paint entries', () => {
  assert.equal(computeTtfb({ responseStart: 42 }), 42);
  assert.equal(computeTtfb(null), null);
  assert.equal(computeFcp([
    { name: 'first-paint', startTime: 10 },
    { name: 'first-contentful-paint', startTime: 25 },
  ]), 25);
  assert.equal(computeFcp([]), null);
});

test('lcp picks the latest candidate and breaks ties by size', () => {
  const lcp = computeLcp([
    { startTime: 100, size: 10, id: 'a' },
    { startTime: 150, size: 5, id: 'b' },
    { startTime: 150, size: 50, id: 'c' },
  ]);
  assert.equal(lcp.startTime, 150);
  assert.equal(lcp.size, 50);
  assert.equal(lcp.id, 'c');
  assert.equal(computeLcp([]), null);
});

test('cls sums the largest session window and ignores recent-input shifts', () => {
  const shifts = [
    { startTime: 100, value: 0.1, hadRecentInput: false },
    { startTime: 1000, value: 0.2, hadRecentInput: false },
    { startTime: 1900, value: 0.05, hadRecentInput: false },
    { startTime: 2100, value: 0.9, hadRecentInput: true },
    { startTime: 9000, value: 0.3, hadRecentInput: false },
  ];
  /* janela 1: 0.1 + 0.2 + 0.05 = 0.35; janela 2: 0.3 */
  assert.equal(computeCls(shifts), 0.35);
  assert.equal(computeCls([]), 0);
});

test('fid is the delay before the first input handler starts', () => {
  assert.equal(computeFid({ startTime: 120, processingStart: 140 }), 20);
  assert.equal(computeFid({ startTime: 120 }), 0);
  assert.equal(computeFid(null), null);
});

test('inp uses the p98 of the max duration per interaction', () => {
  const events = [
    { name: 'click', duration: 80, interactionId: 1 },
    { name: 'click', duration: 120, interactionId: 1 },
    { name: 'keydown', duration: 60, interactionId: 2 },
    { name: 'pointerdown', duration: 40, interactionId: 3 },
  ];
  assert.equal(computeInp(events), 120);
  assert.equal(computeInp([]), null);
});

test('summarizeVitals combines all metrics without classifying', () => {
  const vitals = summarizeVitals({
    navigation: { responseStart: 20 },
    paint: [{ name: 'first-contentful-paint', startTime: 80 }],
    lcpCandidates: [{ startTime: 150, size: 1000 }],
    layoutShifts: [{ startTime: 100, value: 0.05, hadRecentInput: false }],
    events: [{ name: 'click', duration: 60, interactionId: 1 }],
    firstInput: { startTime: 120, processingStart: 140 },
  });
  assert.equal(vitals.ttfbMs, 20);
  assert.equal(vitals.fcpMs, 80);
  assert.equal(vitals.lcpMs, 150);
  assert.equal(vitals.cls, 0.05);
  assert.equal(vitals.fidMs, 20);
  assert.equal(vitals.inpMs, 60);
  assert.equal(vitals.interactionCount, 1);
  assert.equal(vitals.grade, undefined);
});
