'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createCdpPerfAdapter } = require('../adapters/cdp-perf-adapter.cjs');
const { createFakeCdpSession, evalResult, evalError } = require('./support/fake-cdp-session.cjs');
const { validRequest } = require('./support/valid-request.cjs');

function cdpRequest(overrides = {}) {
  return validRequest({ capability: { id: 'cdp' }, ...overrides });
}

function evaluateExpressions(session) {
  return session.calls
    .filter((call) => call.method === 'Runtime.evaluate')
    .map((call) => call.params.expression);
}

test('cdp adapter collects requested dimensions and restores instrumentation', async () => {
  let counterCall = 0;
  const session = createFakeCdpSession({
    'Runtime.evaluate': (params, fallback) => {
      if (!params.expression.includes('PERF:counters')) return fallback(params);
      counterCall += 1;
      const after = counterCall % 2 === 0;
      return evalResult({
        at: after ? 250 : 100,
        renders: after ? 5 : 0,
        longTasks: after ? 1 : 0,
        longTaskMs: after ? 60 : 0,
        layoutShift: after ? 0.1 : 0,
      });
    },
  });
  const adapter = createCdpPerfAdapter({ session });
  assert.equal(adapter.id, 'cdp');

  const output = await adapter.collect(cdpRequest({
    performanceScope: { dimensions: ['component', 'animation', 'longtask', 'paint', 'memory'] },
  }));
  assert.equal(output.operationError, null);

  const { performance } = output;
  assert.ok(performance.component.measures.some((m) => m.name === 'boot.appReady'));
  assert.ok(performance.component.measures.some((m) => m.name === 'render.renderLedger' && m.detail.calls === 2));
  assert.ok(performance.component.measures.some((m) => m.name === 'cdp.ScriptDuration' && m.duration === 250));
  assert.equal(performance.component.longTasks.length, 1);
  assert.equal(performance.component.blocking.tbtMs, 20);
  assert.equal(performance.component.loaf.length, 1);
  assert.equal(performance.component.loaf[0].scripts[0].sourceFunctionName, 'switchTab');
  assert.equal(performance.animation.records[0].reducedMotionActive, false);
  assert.equal(performance.animation.summary.filmstrip.frameCount, 2);
  assert.equal(performance.animation.summary.filmstrip.maxGapMs, 50);
  assert.equal(performance.component.interactions[0].renders, 5);
  assert.equal(performance.component.interactions[0].longTasks, 1);
  assert.equal(performance.component.interactions[0].settleMs, 150);
  assert.equal(performance.paint.layoutShifts.top[0].sources[0].node, 'div#hero');
  assert.ok(performance.animation.summary.frames.droppedFrames > 0);
  assert.equal(performance.memory.samples.length, 10);
  assert.equal(performance.memory.heap.usedBytes, 1000000);
  assert.equal(performance.paint.vitals.ttfbMs, 20);
  assert.equal(performance.paint.vitals.fcpMs, 80);
  assert.equal(performance.paint.vitals.lcpMs, 150);
  assert.equal(performance.paint.vitals.cls, 0.05);
  assert.equal(performance.paint.vitals.fidMs, 20);
  assert.equal(performance.paint.vitals.inpMs, 60);
  assert.deepEqual(performance.meta.scopeCollected, ['component', 'animation', 'longtask', 'paint', 'memory']);

  const expressions = evaluateExpressions(session);
  const installIndex = expressions.findIndex((e) => e.includes('PERF:install'));
  const collectIndex = expressions.findIndex((e) => e.includes('PERF:collect'));
  const uninstallIndex = expressions.findIndex((e) => e.includes('PERF:uninstall'));
  assert.ok(installIndex >= 0 && collectIndex > installIndex && uninstallIndex > collectIndex);
  assert.ok(session.calls.some((call) => call.method === 'Emulation.setDeviceMetricsOverride'));
});

test('cdp adapter omits dimensions that were not requested', async () => {
  const session = createFakeCdpSession();
  const adapter = createCdpPerfAdapter({ session });

  const output = await adapter.collect(cdpRequest({ performanceScope: { dimensions: ['paint'] } }));
  const { performance } = output;
  assert.ok(performance.paint);
  assert.equal(performance.component, undefined);
  assert.equal(performance.animation, undefined);
  assert.equal(performance.memory, undefined);

  const expressions = evaluateExpressions(session);
  assert.ok(expressions.some((e) => e.includes('PERF:install')));
  assert.ok(!expressions.some((e) => e.includes('PERF:target')));
});

test('cdp adapter dispatches real input clicks when a tab control is clickable', async () => {
  const session = createFakeCdpSession();
  const adapter = createCdpPerfAdapter({ session, tabs: ['caixa'] });

  const output = await adapter.collect(cdpRequest({ performanceScope: { dimensions: ['component'] } }));
  assert.equal(output.operationError, null);
  const inputs = session.calls.filter((call) => call.method === 'Input.dispatchMouseEvent');
  assert.deepEqual(inputs.map((call) => call.params.type), ['mousePressed', 'mouseReleased']);
  assert.ok(inputs.every((call) => call.params.x === 10 && call.params.y === 20));
  assert.ok(!evaluateExpressions(session).some((e) => e.includes('PERF:switch')));
});

test('cdp adapter falls back to switchTab when no clickable control exists', async () => {
  const session = createFakeCdpSession({
    'Runtime.evaluate': (params, fallback) => (params.expression.includes('PERF:target')
      ? evalResult(null)
      : fallback(params)),
  });
  const adapter = createCdpPerfAdapter({ session, tabs: ['dash'] });

  const output = await adapter.collect(cdpRequest({ performanceScope: { dimensions: ['component'] } }));
  assert.equal(output.operationError, null);
  assert.ok(!session.calls.some((call) => call.method === 'Input.dispatchMouseEvent'));
  assert.ok(evaluateExpressions(session).some((e) => e.includes('PERF:switch')));
  assert.match(output.performance.meta.notes.join(' | '), /0 clique\(s\) real\(is\) via Input; 1 troca\(s\) programática\(s\)/);
});

test('cdp adapter honors reducedMotion configuration via Emulation.setEmulatedMedia', async () => {
  const session = createFakeCdpSession();
  const adapter = createCdpPerfAdapter({ session });

  const output = await adapter.collect(cdpRequest({
    performanceScope: { dimensions: ['paint'] },
    configuration: { values: { reducedMotion: 'reduce' } },
  }));
  const emulation = session.calls.find((call) => call.method === 'Emulation.setEmulatedMedia');
  assert.ok(emulation);
  assert.deepEqual(emulation.params.features, [{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  assert.equal(output.performance.meta.reducedMotionForced, 'reduce');
});

test('cdp adapter collects resource timing when requested', async () => {
  const session = createFakeCdpSession();
  const adapter = createCdpPerfAdapter({ session });

  const output = await adapter.collect(cdpRequest({ performanceScope: { dimensions: ['resource'] } }));
  const { resource } = output.performance;
  assert.equal(resource.summary.count, 2);
  assert.equal(resource.summary.transferSizeBytes, 1500);
  assert.equal(resource.entries[0].name, '/js/app.js');
  assert.equal(resource.summary.byInitiator.script.count, 1);
  assert.equal(output.performance.component, undefined);
});

test('cdp adapter aggregates a bounded trace during one interaction', async () => {
  const session = createFakeCdpSession();
  const adapter = createCdpPerfAdapter({ session, tabs: ['caixa'] });

  const output = await adapter.collect(cdpRequest({ performanceScope: { dimensions: ['trace'] } }));
  const { trace } = output.performance;
  assert.equal(trace.capped, false);
  assert.equal(trace.phases.scripting, 5);
  assert.equal(trace.phases.layout, 2);
  assert.equal(trace.phases.styling, 1);
  assert.equal(trace.phases.painting, 0.5);
  assert.equal(trace.byName.Layout.count, 1);
  assert.equal(trace.byName.Outro, undefined);
  assert.equal(trace.longest[0].functionName, 'switchTab');
  const start = session.calls.find((call) => call.method === 'Tracing.start');
  assert.deepEqual(start.params.traceConfig.includedCategories, ['devtools.timeline', 'disabled-by-default-devtools.timeline']);
  assert.ok(session.calls.some((call) => call.method === 'Tracing.end'));
});

test('cdp adapter applies cpu throttling when configured', async () => {
  const session = createFakeCdpSession();
  const adapter = createCdpPerfAdapter({ session });

  const output = await adapter.collect(cdpRequest({
    performanceScope: { dimensions: ['paint'] },
    configuration: { values: { cpuThrottlingRate: 4 } },
  }));
  const call = session.calls.find((item) => item.method === 'Emulation.setCPUThrottlingRate');
  assert.deepEqual(call.params, { rate: 4 });
  assert.match(output.performance.meta.notes.join(' | '), /CPU throttling: 4x/);
});

test('cdp adapter returns partial evidence with operationError when instrumentation fails', async () => {
  const session = createFakeCdpSession({
    'Runtime.evaluate': (params, fallback) => (params.expression.includes('PERF:install')
      ? evalError('install boom')
      : fallback(params)),
  });
  const adapter = createCdpPerfAdapter({ session });

  const output = await adapter.collect(cdpRequest({ performanceScope: { dimensions: ['component', 'paint'] } }));
  assert.ok(output.performance.meta);
  assert.equal(output.operationError.name, 'instrumentationFailed');
  assert.match(output.operationError.message, /install boom/);
  assert.ok(!evaluateExpressions(session).some((e) => e.includes('PERF:interaction')));
});

test('cdp adapter propagates navigation failure', async () => {
  const session = createFakeCdpSession({
    'Page.navigate': () => ({ errorText: 'net::ERR_FAILED' }),
  });
  const adapter = createCdpPerfAdapter({ session });

  await assert.rejects(
    () => adapter.collect(cdpRequest({ performanceScope: { dimensions: ['paint'] } })),
    /net::ERR_FAILED/
  );
});

test('cdp adapter rejects requests without target.url', async () => {
  const session = createFakeCdpSession();
  const adapter = createCdpPerfAdapter({ session });

  await assert.rejects(
    () => adapter.collect(cdpRequest({
      target: { kind: 'route', origin: 'https://example.test', reference: 'inicio' },
      performanceScope: { dimensions: ['paint'] },
    })),
    /target\.url/
  );
});

/* ------------------------------------------------------------------ */
/* Escopo de alvos, thresholds e reduced motion                         */
/* ------------------------------------------------------------------ */

function targetEntries(items) {
  return {
    'Runtime.evaluate': (params, fallback) => (params.expression.includes('PERF:targets')
      ? evalResult(items)
      : fallback(params)),
  };
}

function interactionTargets(session) {
  return evaluateExpressions(session).filter((expression) => expression.startsWith('/*PERF:target*/'));
}

test('cdp adapter applies performanceScope.targets to the interaction set', async () => {
  const session = createFakeCdpSession(targetEntries([{ index: 0, found: true, tab: 'caixa' }]));
  const adapter = createCdpPerfAdapter({ session, tabs: ['inicio', 'caixa', 'dash'] });

  const output = await adapter.collect(cdpRequest({
    performanceScope: { dimensions: ['component'], targets: [{ panelId: 'panelCaixa' }] },
  }));

  assert.equal(output.operationError, null);
  assert.deepEqual(output.performance.meta.targetsResolved, ['caixa']);
  assert.deepEqual(output.performance.meta.interactions, ['caixa']);
  assert.equal(interactionTargets(session).length, 1);
  assert.match(interactionTargets(session)[0], /data-destination="caixa"/);
});

test('cdp adapter unions multiple targets preserving order and de-duplicating', async () => {
  const session = createFakeCdpSession(targetEntries([
    { index: 0, found: true, tab: 'dash' },
    { index: 1, found: true, tab: 'caixa' },
    { index: 2, found: true, tab: 'dash' },
  ]));
  const adapter = createCdpPerfAdapter({ session, tabs: ['inicio', 'caixa', 'dash'] });

  const output = await adapter.collect(cdpRequest({
    performanceScope: { dimensions: ['component'], targets: [{ selector: '#a' }, { panelId: 'panelB' }, { selector: '#c' }] },
  }));

  assert.deepEqual(output.performance.meta.targetsResolved, ['dash', 'caixa']);
  assert.equal(interactionTargets(session).length, 2);
});

test('cdp adapter rejects a target that does not exist or has an invalid selector', async () => {
  const missing = createFakeCdpSession(targetEntries([{ index: 0, found: false, error: null }]));
  await assert.rejects(
    () => createCdpPerfAdapter({ session: missing }).collect(cdpRequest({
      performanceScope: { dimensions: ['component'], targets: [{ selector: '#missing' }] },
    })),
    /targets\[0\] não encontrado/
  );

  const invalid = createFakeCdpSession(targetEntries([{ index: 0, found: false, error: 'selector_invalid' }]));
  await assert.rejects(
    () => createCdpPerfAdapter({ session: invalid }).collect(cdpRequest({
      performanceScope: { dimensions: ['component'], targets: [{ selector: '###' }] },
    })),
    /targets\[0\] não encontrado na página \(selector_invalid\)/
  );
});

test('cdp adapter without targets keeps the default tab set', async () => {
  const session = createFakeCdpSession();
  const adapter = createCdpPerfAdapter({ session, tabs: ['caixa'] });

  await adapter.collect(cdpRequest({ performanceScope: { dimensions: ['paint'] } }));

  assert.ok(!evaluateExpressions(session).some((expression) => expression.includes('PERF:targets')));
});

test('cdp adapter evaluates thresholds descriptively without changing the status', async () => {
  const session = createFakeCdpSession();
  const adapter = createCdpPerfAdapter({ session, tabs: ['caixa'] });

  const output = await adapter.collect(cdpRequest({
    performanceScope: {
      dimensions: ['component', 'animation', 'longtask'],
      thresholds: { maxLongTaskMs: 10, minFps: 9999, maxComponentMs: 5 },
    },
  }));

  assert.equal(output.performance.meta.thresholds.maxLongTaskMs.observed, 70);
  assert.equal(output.performance.meta.thresholds.maxLongTaskMs.exceeded, true);
  assert.equal(output.performance.meta.thresholds.minFps.exceeded, true);
  assert.equal(output.performance.meta.thresholds.maxComponentMs.observed, 8);
  assert.equal(output.performance.meta.thresholds.maxComponentMs.exceeded, true);
  assert.equal(output.operationError, null);
  assert.equal(output.performance.meta.notes.some((note) => note.startsWith('threshold')), true);
});

test('cdp adapter marks a threshold as unavailable when its metric was not collected', async () => {
  const session = createFakeCdpSession();
  const adapter = createCdpPerfAdapter({ session, tabs: ['caixa'] });

  const output = await adapter.collect(cdpRequest({
    performanceScope: { dimensions: ['longtask'], thresholds: { maxComponentMs: 10, minFps: 30 } },
  }));

  assert.equal(output.performance.meta.thresholds.maxComponentMs.available, false);
  assert.equal(output.performance.meta.thresholds.maxComponentMs.exceeded, null);
  assert.equal(output.performance.meta.thresholds.minFps.available, false);
  assert.match(output.performance.meta.notes.join(' | '), /threshold maxComponentMs: métrica indisponível/);
});

test('cdp adapter distinguishes reduced-motion suppression from a running animation', async () => {
  const session = createFakeCdpSession({
    'Runtime.evaluate': (params, fallback) => {
      if (!params.expression.includes('PERF:collect')) return fallback(params);
      const collected = fallback(params);
      return evalResult({
        ...collected.result.value,
        reducedMotion: true,
        animations: [
          { name: 'fade', target: 'div#a', type: 'css-animation', declaredDurationMs: 0, measuredDurationMs: 10 },
          { name: 'slide', target: 'div#a', type: 'css-animation', declaredDurationMs: 800, measuredDurationMs: 90 },
        ],
      });
    },
  });
  const adapter = createCdpPerfAdapter({ session, tabs: ['caixa'] });

  const output = await adapter.collect(cdpRequest({ performanceScope: { dimensions: ['animation'] } }));

  const { records, summary } = output.performance.animation;
  assert.equal(output.performance.meta.reducedMotionActive, true);
  assert.equal(records[0].suppressed, true);
  assert.equal(records[1].suppressed, false);
  assert.equal(summary.suppressedCount, 1);
});

test('cdp adapter reports an animation-free scenario as empty, not as success', async () => {
  const session = createFakeCdpSession({
    'Runtime.evaluate': (params, fallback) => {
      if (!params.expression.includes('PERF:collect')) return fallback(params);
      const collected = fallback(params);
      return evalResult({ ...collected.result.value, animations: [] });
    },
  });
  const adapter = createCdpPerfAdapter({ session, tabs: ['caixa'] });

  const output = await adapter.collect(cdpRequest({ performanceScope: { dimensions: ['animation'] } }));

  assert.equal(output.performance.animation.summary.count, 0);
  assert.match(output.performance.meta.notes.join(' | '), /animation: nenhuma animação observada/);
});
