'use strict';

/* B7 (11/12/2026) — runner do runtime A11Y.
 *
 * Fronteira B3/B7: este runner é o Caller/lado do chamador. Ele cria e encerra
 * Browser, BrowserContext e Page, registra ownership/cleanup pelos modelos
 * existentes do Core e injeta no adaptador apenas a Page emprestada.
 *
 * Regras preservadas: só HTTP(S); origem final após redirect precisa ser a
 * mesma solicitada; nenhuma falha de navegação/limpeza é convertida em sucesso;
 * a limpeza registra tentativa e liberação (ou falha), sem PASS contratual. */

const crypto = require('node:crypto');
const { runAlpha02 } = require('../caller.cjs');
const { createAxeAdapter, DEFAULT_TAGS } = require('../adapters/axe-adapter.cjs');
const { createOwnership, release } = require('../core/ownership.cjs');
const { createCleanup, recordAttempt, recordRelease, recordFailure } = require('../core/cleanup.cjs');
const { validateRequest } = require('../core/request-contract.cjs');
const { toA11yRecord, assertRecordShape } = require('../core/record.cjs');
const { assertArtifactOfType } = require('../core/artifact-contract.cjs');

const OWNER = Object.freeze({ type: 'caller', id: 'a11y-runtime' });
const CONFIRMATION = 'browser.closed';

function buildRequest(url, tags) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('--url deve ser http(s)');
  return {
    contractVersion: '1.0.0',
    requestId: `a11y-runtime-${Date.now()}`,
    execution: { runId: `local-${crypto.randomUUID()}`, runAttempt: 1, workflowId: 'local' },
    target: { kind: 'page', origin: parsed.origin, url: parsed.href },
    scenario: { id: 'axe-runtime' },
    viewport: { width: 1280, height: 800 },
    profile: { mode: 'public' },
    capability: { id: 'collectAccessibility' },
    ...(tags && tags.length ? { accessibilityScope: { tags } } : {}),
  };
}

/* Executa o runtime e devolve resultado e registros de lifecycle.
   Nunca lança por falha de navegação ou limpeza: devolve `error`/`cleanup`. */
async function runAxe({ url, tags, browserType = null, launch = {}, timeoutMs = 30000, signal: callerSignal = null, onDiagnostic = null } = {}) {
  const request = buildRequest(url, tags);
  const validacao = validateRequest(request);
  if (!validacao.ok) throw new Error(`request inválido: ${validacao.errors.map((e) => e.code).join(',')}`);
  if (callerSignal !== null && (typeof callerSignal.aborted !== 'boolean'
    || typeof callerSignal.addEventListener !== 'function'
    || typeof callerSignal.removeEventListener !== 'function')) {
    throw new TypeError('signal deve ser um AbortSignal válido');
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) throw new TypeError('timeoutMs deve ser inteiro positivo');

  const engine = browserType || require('@playwright/test').chromium;
  const abortController = new AbortController();
  const forwardAbort = () => abortController.abort(callerSignal && callerSignal.reason);
  if (callerSignal) callerSignal.addEventListener('abort', forwardAbort, { once: true });
  if (callerSignal && callerSignal.aborted) forwardAbort();
  const signal = abortController.signal;
  const abortError = (cause = null) => {
    const timedOut = signal.reason && signal.reason.name === 'TimeoutError';
    const error = new Error(timedOut ? `runtime A11Y excedeu ${timeoutMs}ms` : 'runtime A11Y cancelado');
    error.name = timedOut ? 'TimeoutError' : 'AbortError';
    if (signal.reason !== undefined) error.reason = signal.reason;
    if (timedOut) error.code = 'A11Y_RUNTIME_TIMEOUT';
    if (cause) error.cause = cause;
    return error;
  };
  const aborted = Symbol('runtime-aborted');
  let resolveAbort;
  const abortPromise = new Promise((resolve) => { resolveAbort = resolve; });
  const notifyAbort = () => resolveAbort(aborted);
  signal.addEventListener('abort', notifyAbort, { once: true });
  const timeoutHandle = setTimeout(() => {
    const reason = new Error('runtime deadline exceeded');
    reason.name = 'TimeoutError';
    abortController.abort(reason);
  }, timeoutMs);
  const finish = (output) => {
    clearTimeout(timeoutHandle);
    signal.removeEventListener('abort', notifyAbort);
    if (typeof onAbort === 'function') signal.removeEventListener('abort', onAbort);
    if (callerSignal) callerSignal.removeEventListener('abort', forwardAbort);
    return Object.freeze(output);
  };
  const awaitStep = async (promise) => {
    const value = await Promise.race([Promise.resolve(promise), abortPromise]);
    if (value === aborted) throw abortError();
    return value;
  };
  const awaitCleanup = async (promise) => {
    let handle;
    const expired = new Promise((resolve) => {
      handle = setTimeout(() => resolve(aborted), 1000);
    });
    try {
      const value = await Promise.race([Promise.resolve(promise), expired]);
      return value === aborted ? { ok: false, reason: 'cleanup_grace_exceeded' } : { ok: true };
    } catch (error) {
      return { ok: false, error };
    } finally {
      clearTimeout(handle);
    }
  };

  const resource = 'browser:a11y-runtime';
  let ownership = null;
  let cleanup = null;
  let browser = null;
  let context = null;
  let result = null;
  let collectionPromise = null;
  let error = null;
  let browserClosePromise = null;
  const closeBrowser = () => {
    if (browser && !browserClosePromise) {
      browserClosePromise = Promise.resolve().then(() => browser.close());
      browserClosePromise.catch(() => {});
    }
    return browserClosePromise;
  };
  const onAbort = () => { closeBrowser(); };
  signal.addEventListener('abort', onAbort, { once: true });

  if (signal.aborted) {
    signal.removeEventListener('abort', onAbort);
    return finish({ request, result: null, error: abortError(), ownership: null, cleanup: null });
  }

  try {
    // Playwright não oferece cancelamento nativo de launch(). A corrida com o
    // AbortSignal encerra o runner no deadline; se launch devolver depois,
    // o recurso tardio é fechado sem iniciar contexto ou página.
    const launchPromise = Promise.resolve().then(() => engine.launch({ headless: true, ...launch }));
    launchPromise.then((lateBrowser) => {
      if (signal.aborted && browser === null && lateBrowser) {
        browser = lateBrowser;
        closeBrowser();
      }
    }, () => {});
    browser = await awaitStep(launchPromise);
    ownership = createOwnership({ resource, owner: OWNER });
    cleanup = createCleanup({ resource, owner: OWNER, required: true });

    context = await awaitStep(browser.newContext({ viewport: request.viewport, serviceWorkers: 'block' }));
    const page = await awaitStep(context.newPage());
    page.setDefaultTimeout(timeoutMs);
    await awaitStep(page.goto(url, { waitUntil: 'load', timeout: timeoutMs }));

    const finalUrl = typeof page.url === 'function' ? page.url() : url;
    const expected = new URL(url).origin;
    let observed = null;
    try { observed = new URL(finalUrl).origin; } catch { observed = null; }
    if (observed !== expected) throw new Error(`origem final não autorizada: ${observed === null ? 'inválida' : observed}`);

    collectionPromise = runAlpha02(request, createAxeAdapter({ page, tags: tags || DEFAULT_TAGS, onDiagnostic }));
    result = await awaitStep(collectionPromise);
  } catch (caught) {
    error = signal.aborted
      ? (caught && (caught.name === 'AbortError' || caught.name === 'TimeoutError') ? caught : abortError(caught))
      : caught;
  }

  if (browser === null) {
    // Se launch ainda estiver pendente, o handler acima fecha eventual Browser
    // tardio. Sem recurso observado, não se fabrica ownership nem release.
    return finish({ request, result, error, ownership, cleanup });
  }

  cleanup = recordAttempt(cleanup);
  if (signal.aborted) {
    const closed = await awaitCleanup(closeBrowser());
    if (closed.ok) {
      const owned = ownership;
      ownership = release(owned, { by: OWNER, confirmationRef: CONFIRMATION });
      cleanup = recordRelease(cleanup, { ownership: owned, confirmationRef: CONFIRMATION });
    } else {
      cleanup = recordFailure(cleanup, {
        error: { name: 'CleanupTimeoutError', message: closed.reason || String(closed.error && closed.error.message || closed.error) },
      });
    }
    error = error || abortError();
    if (result === null && collectionPromise) {
      let grace;
      const collected = await Promise.race([
        collectionPromise.then((value) => ({ ok: true, value }), () => ({ ok: false })),
        new Promise((resolve) => { grace = setTimeout(() => resolve({ ok: false }), 1000); }),
      ]);
      clearTimeout(grace);
      if (collected.ok) result = collected.value;
    }
    if (result !== null) {
      result.cleanupWarning = closed.ok ? 'CLEANUP_AFTER_ABORT' : 'CLEANUP_WARNING';
      if (!closed.ok) result.cleanupError = cleanup.error;
    }
    return finish({ request, result, error, ownership, cleanup });
  }

  try {
    if (context) await awaitStep(context.close());
    await awaitStep(closeBrowser());
    const owned = ownership;
    ownership = release(owned, { by: OWNER, confirmationRef: CONFIRMATION });
    cleanup = recordRelease(cleanup, { ownership: owned, confirmationRef: CONFIRMATION });
  } catch (cleanupError) {
    // Se o deadline vencer durante context.close(), o listener já terá
    // solicitado browser.close(). Espera limitada: nunca deixa cleanup pendente
    // bloquear indefinidamente a conclusão do runner.
    const closed = await awaitCleanup(closeBrowser());
    if (closed.ok) {
      const owned = ownership;
      ownership = release(owned, { by: OWNER, confirmationRef: CONFIRMATION });
      cleanup = recordRelease(cleanup, { ownership: owned, confirmationRef: CONFIRMATION });
    } else {
      cleanup = recordFailure(cleanup, {
        error: { name: cleanupError.name || 'CleanupError', message: String(cleanupError.message || cleanupError) },
      });
    }
    error = error || cleanupError;
    if (result !== null) {
      result.cleanupWarning = cleanupError.name === 'TimeoutError' && closed.ok ? 'CLEANUP_AFTER_ABORT' : 'CLEANUP_WARNING';
      result.cleanupError = cleanup.error || { name: cleanupError.name || 'CleanupError', message: String(cleanupError.message || cleanupError) };
    }
  }
  return finish({ request, result, error, ownership, cleanup });
}
/* Registro B5 do runtime: projetado e validado antes de ser persistido.
   O JSON bruto do Core não é gravado como evidência. */
function toRuntimeRecord(request, result) {
  const record = toA11yRecord(request, result);
  assertArtifactOfType('a11y-record', record, { assertRecordShape });
  return record;
}

module.exports = { OWNER, CONFIRMATION, buildRequest, runAxe, toRuntimeRecord };
