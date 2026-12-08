'use strict';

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

module.exports = { validateSession, evaluate, captureScreenshot, startScreencast };
