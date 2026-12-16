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
async function runAxe({ url, tags, browserType = null, launch = {}, timeoutMs = 30000, signal = null, onDiagnostic = null } = {}) {
  const request = buildRequest(url, tags);
  const validacao = validateRequest(request);
  if (!validacao.ok) throw new Error(`request inválido: ${validacao.errors.map((e) => e.code).join(',')}`);
  if (signal !== null && (typeof signal.aborted !== 'boolean' || typeof signal.addEventListener !== 'function'
    || typeof signal.removeEventListener !== 'function')) {
    throw new TypeError('signal deve ser um AbortSignal válido');
  }
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) throw new TypeError('timeoutMs deve ser inteiro positivo');
  const engine = browserType || require('@playwright/test').chromium;
  const callerSignal = signal;
  const abortController = new AbortController();
  const forwardAbort = () => abortController.abort(callerSignal && callerSignal.reason);
  if (callerSignal) callerSignal.addEventListener('abort', forwardAbort, { once: true });
  if (callerSignal && callerSignal.aborted) forwardAbort();
  signal = abortController.signal;
  const abortError = (cause = null) => {
    const timedOut = signal && signal.reason && signal.reason.name === 'TimeoutError';
    const error = new Error(timedOut ? `runtime A11Y excedeu ${timeoutMs}ms` : 'runtime A11Y cancelado');
    error.name = timedOut ? 'TimeoutError' : 'AbortError';
    if (signal && signal.reason !== undefined) error.reason = signal.reason;
    if (timedOut) error.code = 'A11Y_RUNTIME_TIMEOUT';
    if (cause) error.cause = cause;
    return error;
  };
  if (signal && signal.aborted) {
    if (callerSignal) callerSignal.removeEventListener('abort', forwardAbort);
    return Object.freeze({ request, result: null, error: abortError(), ownership: null, cleanup: null });
  }
  /* Deadline cobre launch, criação de contexto/página, navegação e coleta.
     Playwright não cancela launch() nativamente: se ele estiver pendente, o
     recurso será fechado assim que launch devolver o Browser. */
  const timeoutHandle = setTimeout(() => {
    const reason = new Error('runtime deadline exceeded');
    reason.name = 'TimeoutError';
    abortController.abort(reason);
  }, timeoutMs);

  const resource = 'browser:a11y-runtime';
  let ownership = null;
  let cleanup = null;
  let browser = null;
  let context = null;
  let result = null;
  let error = null;
  let abortClosePromise = null;

  /* AbortSignal não cancela launch() nativamente. Se o sinal chegar durante
     launch, o browser é fechado assim que launch devolver o recurso. Depois
     disso, fechar o browser interrompe navegação/evaluate e fecha seus
     contextos. A Promise é compartilhada com o bloco de cleanup para evitar
     duas tentativas concorrentes de fechamento. */
  const closeForAbort = () => {
    if (browser && !abortClosePromise) {
      abortClosePromise = Promise.resolve().then(() => browser.close());
      abortClosePromise.catch(() => {});
    }
    return abortClosePromise;
  };
  const onAbort = () => { closeForAbort(); };
  if (signal) signal.addEventListener('abort', onAbort, { once: true });

  try {
    if (signal && signal.aborted) throw abortError();
    browser = await engine.launch({ headless: true, ...launch });
    ownership = createOwnership({ resource, owner: OWNER });
    cleanup = createCleanup({ resource, owner: OWNER, required: true });

    if (signal && signal.aborted) {
      closeForAbort();
      throw abortError();
    }
    context = await browser.newContext({ viewport: request.viewport, serviceWorkers: 'block' });
    if (signal && signal.aborted) {
      closeForAbort();
      throw abortError();
    }
    const page = await context.newPage();
    if (signal && signal.aborted) {
      closeForAbort();
      throw abortError();
    }
    page.setDefaultTimeout(timeoutMs);
    await page.goto(url, { waitUntil: 'load', timeout: timeoutMs });
    if (signal && signal.aborted) throw abortError();

    const finalUrl = typeof page.url === 'function' ? page.url() : url;
    const expected = new URL(url).origin;
    let observed = null;
    try { observed = new URL(finalUrl).origin; } catch { observed = null; }
    if (observed !== expected) throw new Error(`origem final não autorizada: ${observed === null ? 'inválida' : observed}`);

    result = await runAlpha02(request, createAxeAdapter({ page, tags: tags || DEFAULT_TAGS, onDiagnostic }));
    if (signal && signal.aborted) throw abortError();
  } catch (caught) {
    error = signal && signal.aborted
      ? (caught && caught.name === 'AbortError' ? caught : abortError(caught))
      : caught;
  } finally {
    if (signal) signal.removeEventListener('abort', onAbort);
    clearTimeout(timeoutHandle);
    if (callerSignal) callerSignal.removeEventListener('abort', forwardAbort);
  }

  /* Sem Browser criado (falha de launch) não há recurso a liberar: nenhum
     registro de release é fabricado. */
  if (browser === null) return Object.freeze({ request, result, error, ownership, cleanup });
  cleanup = recordAttempt(cleanup);
  try {
    if (signal && signal.aborted) {
      if (!abortClosePromise) closeForAbort();
      if (abortClosePromise) await abortClosePromise;
    } else {
      let closeError = null;
      if (context) {
        try { await context.close(); } catch (caught) { closeError = caught; }
      }
      if (browser) {
        try { await browser.close(); } catch (caught) { closeError = closeError ? new Error(closeError.message + '; ' + caught.message) : caught; }
      }
      if (closeError) throw closeError;
    }
    const releasedOwnership = release(ownership, { by: OWNER, confirmationRef: CONFIRMATION });
    cleanup = recordRelease(cleanup, { ownership, confirmationRef: CONFIRMATION });
    return Object.freeze({ request, result, error, ownership: releasedOwnership, cleanup });
  } catch (cleanupError) {
    cleanup = recordFailure(cleanup, {
      error: { name: cleanupError.name || 'CleanupError', message: String(cleanupError.message || cleanupError) },
    });
    if (result !== null) {
      result.cleanupWarning = 'CLEANUP_WARNING';
      result.cleanupError = cleanup.error;
    }
    return Object.freeze({ request, result, error: error || cleanupError, ownership, cleanup });
  }
}
/* Registro B5 do runtime: projetado e validado antes de ser persistido.
   O JSON bruto do Core não é gravado como evidência. */
function toRuntimeRecord(request, result) {
  const record = toA11yRecord(request, result);
  assertArtifactOfType('a11y-record', record, { assertRecordShape });
  return record;
}

module.exports = { OWNER, CONFIRMATION, buildRequest, runAxe, toRuntimeRecord };
