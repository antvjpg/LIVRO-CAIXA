'use strict';

const fs = require('fs');
const path = require('path');

/* C.O.D.E. CDP — operações de protocolo compartilhadas.
 *
 * Funciona com qualquer sessão que exponha a forma de baixo nível do CDP:
 *   session.send(method, params)
 *   session.on(event, listener) / session.off(event, listener)
 *
 * Consumidores conhecidos:
 *   - CDPSession do Playwright (e2e/cdp/adapters/cdp-domain-adapter.cjs);
 *   - cliente do chrome-remote-interface usado pelos scripts visuais
 *     (e2e/livro-caixa/visual/*.mjs via e2e/cdp/core/cdp-client.mjs).
 *
 * Escopo: SOMENTE QA. Não altera o aplicativo.
 */

function validateSession(session, origem) {
  if (!session || typeof session.send !== 'function') {
    throw new Error(`${origem}: sessão CDP com send(method, params) é obrigatória`);
  }
  if (typeof session.on !== 'function') {
    throw new Error(`${origem}: sessão CDP com on(event, listener) é obrigatória`);
  }
  return session;
}

function removerOuvinte(session, event, listener) {
  if (typeof session.off === 'function') {
    session.off(event, listener);
    return;
  }
  if (typeof session.removeListener === 'function') {
    session.removeListener(event, listener);
    return;
  }
  throw new Error(`sessão CDP não oferece off/removeListener para "${event}"`);
}

/* Runtime.evaluate sem lançar: devolve { value } ou { error }. */
async function evaluate(session, expression, options = {}) {
  validateSession(session, 'evaluate');
  if (typeof expression !== 'string' || !expression.trim()) {
    throw new TypeError('evaluate: expression deve ser string não vazia');
  }
  const { awaitPromise = true, returnByValue = true } = options;
  try {
    const resposta = await session.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue,
    });
    if (resposta && resposta.exceptionDetails) {
      return {
        error: resposta.exceptionDetails.exception?.description
          || resposta.exceptionDetails.text
          || 'exceção sem descrição',
      };
    }
    return { value: resposta ? resposta.result?.value : undefined };
  } catch (e) {
    return { error: e.message };
  }
}

/* Page.captureScreenshot → Buffer PNG/JPEG. */
async function captureScreenshot(session, options = {}) {
  validateSession(session, 'captureScreenshot');
  const { format = 'png', clip } = options;
  const params = { format };
  if (clip) params.clip = clip;
  const resposta = await session.send('Page.captureScreenshot', params);
  if (!resposta || typeof resposta.data !== 'string' || !resposta.data) {
    throw new Error('captureScreenshot: resposta do navegador sem data');
  }
  return Buffer.from(resposta.data, 'base64');
}

/* Page.startScreencast: grava quadros JPEG do que é exibido.
 *
 * O navegador para de emitir quadros se Page.screencastFrameAck não for
 * enviado a cada Page.screencastFrame. O ack é feito mesmo quando onFrame
 * falha, e as falhas ficam contabilizadas em vez de virar rejeição solta.
 *
 * Retorno: { stop(): Promise<estatisticas>, estatisticas }
 *   estatisticas = { quadros, falhasAck, falhasHandler, ultimaFalha }
 * stop() é idempotente e sempre remove o ouvinte antes de Page.stopScreencast.
 */
async function startScreencast(session, options = {}) {
  validateSession(session, 'startScreencast');
  const {
    onFrame,
    format = 'jpeg',
    quality = 80,
    maxWidth,
    maxHeight,
    everyNthFrame = 1,
  } = options;
  if (typeof onFrame !== 'function') {
    throw new TypeError('startScreencast: onFrame deve ser uma função');
  }

  const params = { format, quality, everyNthFrame };
  if (maxWidth) params.maxWidth = maxWidth;
  if (maxHeight) params.maxHeight = maxHeight;

  const estatisticas = { quadros: 0, falhasAck: 0, falhasHandler: 0, ultimaFalha: null };
  let parado = false;

  const ouvinte = async (evento) => {
    estatisticas.quadros += 1;
    try {
      await onFrame({ data: evento.data, metadata: evento.metadata });
    } catch (e) {
      estatisticas.falhasHandler += 1;
      estatisticas.ultimaFalha = e;
    } finally {
      try {
        await session.send('Page.screencastFrameAck', { sessionId: evento.sessionId });
      } catch (e) {
        estatisticas.falhasAck += 1;
        estatisticas.ultimaFalha = e;
      }
    }
  };

  session.on('Page.screencastFrame', ouvinte);
  try {
    await session.send('Page.startScreencast', params);
  } catch (e) {
    removerOuvinte(session, 'Page.screencastFrame', ouvinte);
    throw e;
  }

  return {
    estatisticas,
    async stop() {
      if (parado) return estatisticas;
      parado = true;
      removerOuvinte(session, 'Page.screencastFrame', ouvinte);
      await session.send('Page.stopScreencast');
      return estatisticas;
    },
  };
}

/* Espera um evento CDP. Resolve no primeiro payload que casar com predicate
 * (quando informado) e sempre remove o ouvinte antes de resolver/rejeitar.
 * timeoutMs <= 0 desabilita o timeout. */
function waitForEvent(session, event, options = {}) {
  validateSession(session, 'waitForEvent');
  if (typeof event !== 'string' || !event) {
    throw new TypeError('waitForEvent: event deve ser string não vazia');
  }
  const { timeoutMs = 10_000, predicate } = options;
  return new Promise((resolve, reject) => {
    let timer = null;
    let encerrado = false;
    const encerrar = () => {
      if (encerrado) return false;
      encerrado = true;
      if (timer) clearTimeout(timer);
      removerOuvinte(session, event, ouvinte);
      return true;
    };
    const ouvinte = (payload) => {
      if (encerrado) return;
      try {
        if (predicate && !predicate(payload)) return;
      } catch (e) {
        encerrar();
        reject(e);
        return;
      }
      encerrar();
      resolve(payload);
    };
    session.on(event, ouvinte);
    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        if (encerrar()) {
          reject(new Error(`waitForEvent: timeout de ${timeoutMs}ms aguardando "${event}"`));
        }
      }, timeoutMs);
      if (timer.unref) timer.unref();
    }
  });
}

/* Acumula eventos em memória até stop(). O array é vivo e o stop é idempotente. */
function collectEvents(session, event) {
  validateSession(session, 'collectEvents');
  const eventos = [];
  const ouvinte = (payload) => eventos.push(payload);
  session.on(event, ouvinte);
  let parado = false;
  return {
    eventos,
    stop() {
      if (parado) return eventos;
      parado = true;
      removerOuvinte(session, event, ouvinte);
      return eventos;
    },
  };
}

/* Page.navigate + Page.loadEventFired sem corrida (ouvinte antes do navigate). */
async function navigateAndWait(session, url, options = {}) {
  validateSession(session, 'navigateAndWait');
  if (typeof url !== 'string' || !url) {
    throw new TypeError('navigateAndWait: url deve ser string não vazia');
  }
  const carga = waitForEvent(session, 'Page.loadEventFired', options);
  try {
    const resposta = await session.send('Page.navigate', { url });
    if (resposta && resposta.errorText) {
      throw new Error(`navigateAndWait: ${resposta.errorText}`);
    }
    await carga;
  } catch (e) {
    /* a espera ainda pendente rejeitaria sozinha no timeout: evita unhandled */
    carga.catch(() => {});
    throw e;
  }
}

async function setViewport(session, options = {}) {
  validateSession(session, 'setViewport');
  const { width, height, deviceScaleFactor = 1, mobile = false } = options;
  if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
    throw new TypeError('setViewport: width e height devem ser inteiros positivos');
  }
  await session.send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor, mobile,
  });
}

/* Page.captureSnapshot → string MHTML. */
async function captureSnapshot(session) {
  validateSession(session, 'captureSnapshot');
  const resposta = await session.send('Page.captureSnapshot', { format: 'mhtml' });
  if (!resposta || typeof resposta.data !== 'string') {
    throw new Error('captureSnapshot: resposta do navegador sem data');
  }
  return resposta.data;
}

/* Grava os quadros do screencast como JPEGs numerados em outDir.
 * maxFrames limita o que é escrito (o stream continua sendo ackado);
 * maxDurationMs encerra a gravação sozinho. stop() é idempotente e devolve
 * as estatísticas do screencast + os arquivos gravados.
 * Codificação de vídeo (webm/mp4/gif) fica no consumidor. */
async function recordScreencast(session, options = {}) {
  validateSession(session, 'recordScreencast');
  const { outDir, maxFrames = 0, maxDurationMs = 0, ...opcoes } = options;
  if (typeof outDir !== 'string' || !outDir) {
    throw new TypeError('recordScreencast: outDir é obrigatório');
  }
  fs.mkdirSync(outDir, { recursive: true });
  const arquivos = [];
  const gravacao = await startScreencast(session, {
    ...opcoes,
    onFrame: async ({ data }) => {
      if (maxFrames && arquivos.length >= maxFrames) return;
      const arquivo = path.join(outDir, String(arquivos.length + 1).padStart(6, '0') + '.jpg');
      fs.writeFileSync(arquivo, Buffer.from(data, 'base64'));
      arquivos.push(arquivo);
    },
  });
  let timer = null;
  if (maxDurationMs > 0) {
    timer = setTimeout(() => { gravacao.stop().catch(() => {}); }, maxDurationMs);
    if (timer.unref) timer.unref();
  }
  return {
    estatisticas: gravacao.estatisticas,
    arquivos,
    async stop() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      const estatisticas = await gravacao.stop();
      return { ...estatisticas, arquivos: [...arquivos] };
    },
  };
}

module.exports = {
  validateSession,
  evaluate,
  captureScreenshot,
  startScreencast,
  waitForEvent,
  collectEvents,
  navigateAndWait,
  setViewport,
  captureSnapshot,
  recordScreencast,
};
