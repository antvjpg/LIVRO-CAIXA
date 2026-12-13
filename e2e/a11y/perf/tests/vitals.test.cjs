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
  computeInpEstimate,
  interactionKey,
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

test('inp does not merge distinct interactions that lack an interactionId', () => {
  /* Mesmo tipo, janelas temporais diferentes: chaves de interação distintas. */
  assert.notEqual(
    interactionKey({ name: 'click', startTime: 100, duration: 60, interactionId: null }),
    interactionKey({ name: 'click', startTime: 900, duration: 200, interactionId: null })
  );
  /* Mesmo id confiável: uma única interação. */
  assert.equal(
    interactionKey({ name: 'click', startTime: 100, interactionId: 5 }),
    interactionKey({ name: 'pointerdown', startTime: 130, interactionId: 5 })
  );
  /* interactionId 0 do navegador significa "sem identidade", nunca id 0. */
  assert.notEqual(
    interactionKey({ name: 'click', startTime: 100, interactionId: 0 }),
    interactionKey({ name: 'keydown', startTime: 100, interactionId: 0 })
  );

  /* O p98 continua sendo o máximo entre as interações observadas. */
  assert.equal(computeInp([
    { name: 'click', startTime: 100, duration: 60, interactionId: 1 },
    { name: 'click', startTime: 101, duration: 300, interactionId: 2 },
  ]), 300);
});

test('summary marks inp as approximate without reliable interaction ids', () => {
  const exact = summarizeVitals({ events: [{ name: 'click', duration: 60, interactionId: 1 }] });
  assert.equal(exact.inpQuality, 'exact');
  assert.equal(exact.inpMs, 60);
  assert.equal(exact.inpEstimatedMs, null);

  const approximate = summarizeVitals({ events: [{ name: 'click', startTime: 10, duration: 60, interactionId: null }] });
  assert.equal(approximate.inpQuality, 'approximate');
  assert.equal(approximate.inpMs, null);
  assert.equal(approximate.inpEstimatedMs, 60);

  const unavailable = summarizeVitals({ events: [] });
  assert.equal(unavailable.inpMs, null);
  assert.equal(unavailable.inpEstimatedMs, null);
  assert.equal(unavailable.inpQuality, 'unavailable');
});

test('exact and estimated inp are never merged into the same interaction', () => {
  /* O evento sem id é mais lento, mas não pode inflar o INP exato nem ser
     fundido na interação de id 1. */
  const mixed = summarizeVitals({
    events: [
      { name: 'click', startTime: 100, duration: 40, interactionId: 1 },
      { name: 'click', startTime: 110, duration: 500, interactionId: null },
    ],
  });
  assert.equal(mixed.inpMs, 40);
  assert.equal(mixed.inpEstimatedMs, 500);
  assert.equal(mixed.inpQuality, 'mixed');

  /* Sem nenhum id confiável, computeInp devolve indisponibilidade (null) e a
     estimativa só aparece pela função de nome próprio computeInpEstimate. */
  assert.equal(computeInp([{ name: 'click', startTime: 10, duration: 60, interactionId: 0 }]), null);
  assert.equal(computeInpEstimate([{ name: 'click', startTime: 10, duration: 60, interactionId: 0 }]), 60);
});

test('computeInp never returns an estimate as the official INP', () => {
  const withoutIds = [
    { name: 'click', startTime: 10, duration: 60, interactionId: null },
    { name: 'click', startTime: 520, duration: 90, interactionId: 0 },
  ];
  assert.equal(computeInp(withoutIds), null);
  assert.equal(computeInpEstimate(withoutIds), 90);

  const withIds = [
    { name: 'click', startTime: 10, duration: 40, interactionId: 3 },
    { name: 'click', startTime: 20, duration: 500, interactionId: null },
  ];
  assert.equal(computeInp(withIds), 40);
  assert.equal(computeInpEstimate(withIds), 500);

  assert.equal(computeInp([]), null);
  assert.equal(computeInpEstimate([]), null);

  /* Fronteira da janela de 500 ms: eventos sem id em janelas distintas são
     interações estimadas separadas (a maior prevalece). */
  assert.equal(computeInpEstimate([
    { name: 'click', startTime: 499, duration: 30 },
    { name: 'click', startTime: 500, duration: 70 },
  ]), 70);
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
