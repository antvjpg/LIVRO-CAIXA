'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { CONFIRMATION, OWNER, buildRequest, runAxe, toRuntimeRecord } = require('../runtime/axe-runner.cjs');

function fakeEngine({ gotoError = null, closeError = null, finalUrl = null } = {}) {
  const calls = { launch: 0, contextClose: 0, browserClose: 0 };
  const browser = {
    async newContext() {
      return {
        async newPage() {
          return {
            setDefaultTimeout() {},
            async goto() { if (gotoError) throw gotoError; },
            url() { return finalUrl || 'http://127.0.0.1:8000/index.html'; },
            async addScriptTag() {},
            async evaluate() { return { violations: [], incomplete: [], inapplicable: [], passes: [] }; },
          };
        },
        async close() { calls.contextClose += 1; if (closeError) throw closeError; },
      };
    },
    async close() { calls.browserClose += 1; if (closeError) throw closeError; },
  };
  return { engine: { async launch() { calls.launch += 1; return browser; } }, calls };
}

const URL_OK = 'http://127.0.0.1:8000/index.html';

test('B7 runner owns the browser lifecycle and records ownership release', async () => {
  const fake = fakeEngine();
  const out = await runAxe({ url: URL_OK, browserType: fake.engine, tags: ['wcag2a'] });
  assert.equal(out.result.executionStatus, 'completed');
  assert.equal(out.error, null);
  assert.equal(out.cleanup.state, 'released');
  assert.equal(out.cleanup.attempts, 1);
  assert.equal(out.ownership.state, 'RELEASED');
  assert.equal(out.ownership.release.confirmationRef, CONFIRMATION);
  assert.deepEqual(fake.calls, { launch: 1, contextClose: 1, browserClose: 1 });
});

test('B7 runner still releases resources when navigation fails', async () => {
  const fake = fakeEngine({ gotoError: new Error('navigation failed') });
  const out = await runAxe({ url: URL_OK, browserType: fake.engine });
  assert.equal(out.result, null);
  assert.match(out.error.message, /navigation failed/);
  assert.equal(out.cleanup.state, 'released');
  assert.deepEqual(fake.calls, { launch: 1, contextClose: 1, browserClose: 1 });
});

test('B7 runner refuses a cross-origin redirect', async () => {
  const fake = fakeEngine({ finalUrl: 'https://evil.test/index.html' });
  const out = await runAxe({ url: URL_OK, browserType: fake.engine });
  assert.equal(out.result, null);
  assert.match(out.error.message, /origem final não autorizada/);
  assert.equal(out.cleanup.state, 'released');
  assert.equal(fake.calls.browserClose, 1);
});

test('B7 runner records cleanup failure instead of hiding it', async () => {
  const fake = fakeEngine({ closeError: new Error('close failed') });
  const out = await runAxe({ url: URL_OK, browserType: fake.engine });
  assert.notEqual(out.result, null);
  assert.equal(out.result.cleanupWarning, 'CLEANUP_WARNING');
  assert.equal(out.cleanup.state, 'failed');
  assert.match(out.cleanup.error.message, /close failed/);
  assert.equal(fake.calls.browserClose, 1, 'browser.close é tentado mesmo se context.close falhar');
});

test('B7 runner rejects an unauthorized URL before launching anything', async () => {
  const fake = fakeEngine();
  await assert.rejects(runAxe({ url: 'ftp://example.test/', browserType: fake.engine }), /http\(s\)/);
  await assert.rejects(runAxe({ url: 'https://user:pass@example.test/', browserType: fake.engine }), /url_has_credentials/);
  assert.equal(fake.calls.launch, 0);
});

test('B7 invalid target is rejected by the contract instead of silently normalized', async () => {
  const request = buildRequest('https://example.test/app?token=x#y', ['wcag2a']);
  assert.equal(request.target.origin, 'https://example.test');
  assert.equal(request.target.url, 'https://example.test/app?token=x#y');
  const fake = fakeEngine();
  await assert.rejects(runAxe({ url: 'https://example.test/app?token=x#y', browserType: fake.engine }), /target_url_has_query_or_fragment/);
  assert.equal(fake.calls.launch, 0, 'request inválido não pode lançar navegador');
  assert.deepEqual(request.accessibilityScope, { tags: ['wcag2a'] });
  assert.match(request.execution.runId, /^local-[0-9a-f-]{36}$/);
  assert.equal(OWNER.type, 'caller');
});

test('B7 runtime evidence is the validated B5 record, not the raw Core result', async () => {
  const fake = fakeEngine();
  const out = await runAxe({ url: URL_OK, browserType: fake.engine, tags: ['wcag2a'] });
  const record = toRuntimeRecord(out.request, out.result);
  assert.equal(record.contractVersion, '1.0.0');
  assert.equal(record.schemaVersion, 'a11y-result/1.0');
  assert.match(record.requestId, /^req_[0-9a-f]{20}$/);
  assert.equal(record.executionStatus, 'completed');
  assert.equal(record.cleanup, null);
  assert.deepEqual(record.artifacts, []);
  assert.deepEqual(record.provenance, { source: 'axe-core' });
  assert.equal(Object.prototype.hasOwnProperty.call(record, 'accessibility'), true);
});

test('B7 runner aborts an in-flight navigation and records physical cleanup', async () => {
  const controller = new AbortController();
  let started;
  const navigationStarted = new Promise((resolve) => { started = resolve; });
  let contextClose = 0;
  let contextReleased = false;
  let browserClose = 0;
  let browserClosed = false;
  const engine = {
    async launch() {
      return {
        async newContext() {
          return {
            async newPage() {
              return {
                setDefaultTimeout() {},
                async goto() {
                  started();
                  await new Promise((resolve, reject) => {
                    const check = () => {
                      if (browserClosed) {
                        const error = new Error('browser closed during navigation');
                        error.name = 'TargetClosedError';
                        reject(error);
                      } else setImmediate(check);
                    };
                    check();
                  });
                },
                url() { return URL_OK; },
                async addScriptTag() {},
                async evaluate() { return { violations: [], incomplete: [], inapplicable: [], passes: [] }; },
              };
            },
            async close() { contextClose += 1; contextReleased = true; },
          };
        },
        async close() { browserClose += 1; browserClosed = true; contextReleased = true; },
      };
    },
  };

  const running = runAxe({ url: URL_OK, browserType: engine, signal: controller.signal });
  await navigationStarted;
  controller.abort('teste CAN-02');
  const out = await running;

  assert.equal(out.error?.name, 'AbortError');
  assert.equal(out.cleanup.state, 'released');
  assert.equal(out.ownership.state, 'RELEASED');
  assert.equal(contextClose, 0, 'abort fecha o browser sem competir com context.close');
  assert.equal(contextReleased, true, 'browser.close deve liberar o contexto ativo');
  assert.equal(browserClose, 1, 'browser deve ser fechado exatamente uma vez');
});

test('B7 runner enforces a global deadline and releases an in-flight browser', async () => {
  let browserClosed = false;
  let browserClose = 0;
  const engine = {
    async launch() {
      return {
        async newContext() {
          return {
            async newPage() {
              return {
                setDefaultTimeout() {},
                async goto() {
                  await new Promise((resolve, reject) => {
                    const check = () => {
                      if (browserClosed) reject(new Error('navigation interrupted by deadline'));
                      else setImmediate(check);
                    };
                    check();
                  });
                },
                url() { return URL_OK; },
                async addScriptTag() {},
                async evaluate() { return { violations: [], incomplete: [], inapplicable: [], passes: [] }; },
              };
            },
          };
        },
        async close() { browserClose += 1; browserClosed = true; },
      };
    },
  };
  const out = await runAxe({ url: URL_OK, browserType: engine, timeoutMs: 15 });
  assert.equal(out.error?.name, 'TimeoutError');
  assert.equal(out.error?.code, 'A11Y_RUNTIME_TIMEOUT');
  assert.equal(out.cleanup.state, 'released');
  assert.equal(out.ownership.state, 'RELEASED');
  assert.equal(browserClose, 1);
});

test('B7 runner closes a browser when cancellation arrives during launch', async () => {
  const controller = new AbortController();
  let launchStarted;
  let resolveLaunch;
  const started = new Promise((resolve) => { launchStarted = resolve; });
  const launchResult = new Promise((resolve) => { resolveLaunch = resolve; });
  let browserClose = 0;
  let contextCreated = 0;
  const browser = {
    async newContext() { contextCreated += 1; throw new Error('context não deveria ser criado'); },
    async close() { browserClose += 1; },
  };
  const engine = {
    async launch() {
      launchStarted();
      return launchResult;
    },
  };

  const running = runAxe({ url: URL_OK, browserType: engine, signal: controller.signal });
  await started;
  controller.abort('cancelamento durante launch');
  resolveLaunch(browser);
  const out = await running;
  await new Promise((resolve) => setImmediate(resolve));

  assert.equal(out.error?.name, 'AbortError');
  assert.equal(out.cleanup, null);
  assert.equal(out.ownership, null);
  assert.equal(browserClose, 1);
  assert.equal(contextCreated, 0);
});

test('B7 runner aborts axe collection and releases the browser', async () => {
  const controller = new AbortController();
  let evaluationStarted;
  const started = new Promise((resolve) => { evaluationStarted = resolve; });
  let rejectEvaluation;
  let browserClose = 0;
  const engine = {
    async launch() {
      return {
        async newContext() {
          return {
            async newPage() {
              return {
                setDefaultTimeout() {},
                async goto() {},
                url() { return URL_OK; },
                async addScriptTag() {},
                async evaluate() {
                  evaluationStarted();
                  return new Promise((resolve, reject) => { rejectEvaluation = reject; });
                },
              };
            },
          };
        },
        async close() {
          browserClose += 1;
          const error = new Error('browser closed during axe evaluate');
          error.name = 'TargetClosedError';
          rejectEvaluation(error);
        },
      };
    },
  };

  const running = runAxe({ url: URL_OK, browserType: engine, signal: controller.signal });
  await started;
  controller.abort('cancelamento durante axe');
  const out = await running;

  assert.equal(out.error?.name, 'AbortError');
  assert.equal(out.result?.executionStatus, 'failed');
  assert.equal(out.cleanup.state, 'released');
  assert.equal(out.ownership.state, 'RELEASED');
  assert.equal(browserClose, 1);
});

test('B7 runner does not fabricate an ownership release when launch fails', async () => {
  const engine = { async launch() { throw new Error('launch failed'); } };
  const out = await runAxe({ url: URL_OK, browserType: engine });
  assert.match(out.error.message, /launch failed/);
  assert.equal(out.ownership, null);
  assert.equal(out.cleanup, null);
});


test('B7 runner returns at the deadline when launch never settles', async () => {
  let browserClose = 0;
  const engine = { launch() { return new Promise(() => {}); } };
  const out = await runAxe({ url: URL_OK, browserType: engine, timeoutMs: 15 });
  assert.equal(out.error?.name, 'TimeoutError');
  assert.equal(out.error?.code, 'A11Y_RUNTIME_TIMEOUT');
  assert.equal(out.ownership, null);
  assert.equal(out.cleanup, null);
  assert.equal(browserClose, 0);
});

test('B7 runner closes a browser returned after launch deadline', async () => {
  let resolveLaunch;
  let browserClose = 0;
  const engine = { launch() { return new Promise((resolve) => { resolveLaunch = resolve; }); } };
  const running = runAxe({ url: URL_OK, browserType: engine, timeoutMs: 15 });
  const out = await running;
  assert.equal(out.error?.name, 'TimeoutError');
  const lateBrowser = {
    async close() { browserClose += 1; },
  };
  resolveLaunch(lateBrowser);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(browserClose, 1);
  assert.equal(out.cleanup, null);
});

test('B7 runner bounds a hanging cleanup and attempts browser closure on deadline', async () => {
  let browserClose = 0;
  const engine = {
    async launch() {
      return {
        async newContext() {
          return {
            async newPage() {
              return {
                setDefaultTimeout() {},
                async goto() {},
                url() { return URL_OK; },
                async addScriptTag() {},
                async evaluate() { return { violations: [], incomplete: [], inapplicable: [], passes: [] }; },
              };
            },
            async close() { return new Promise(() => {}); },
          };
        },
        async close() { browserClose += 1; },
      };
    },
  };
  const out = await runAxe({ url: URL_OK, browserType: engine, timeoutMs: 20 });
  assert.equal(out.error?.name, 'TimeoutError');
  assert.equal(browserClose, 1);
  assert.equal(out.ownership.state, 'RELEASED');
  assert.equal(out.cleanup.state, 'released');
  assert.equal(out.result.cleanupWarning, 'CLEANUP_AFTER_ABORT');
});
