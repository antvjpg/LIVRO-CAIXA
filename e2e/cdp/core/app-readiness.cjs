'use strict';

/* C.O.D.E. CDP — espera de prontidão do app.
 *
 * Uma única condição canônica (APP_READY_EXPRESSION) e dois executores finos:
 *   waitForApp      -> sessão CDP de baixo nível (send/on/off);
 *   waitForAppPage  -> Page do Playwright (page.waitForFunction).
 *
 * A condição NÃO exige document.readyState === 'complete': a metodologia de
 * navegação pode abortar recursos externos de propósito, e o parser fica em
 * 'loading' mesmo com o app utilizável. O estado observado é devolvido.
 */

const { evaluate } = require('./cdp-protocol.cjs');

const APP_READY_EXPRESSION = `(() => ({
  readyState: document.readyState,
  paineis: document.querySelectorAll('.panel').length,
  pronto:
    typeof window.openModal === 'function' &&
    typeof window.switchTab === 'function' &&
    !!document.body.dataset.tab,
}))()`;

async function waitForApp(session, { timeoutMs = 45_000, intervalMs = 300, minPanels = 20 } = {}) {
  const limite = Date.now() + timeoutMs;
  for (;;) {
    const r = await evaluate(session, APP_READY_EXPRESSION);
    if (r.error) throw new Error(`waitForApp: ${r.error}`);
    if (r.value && r.value.paineis >= minPanels && r.value.pronto) return r.value;
    if (Date.now() > limite) {
      throw new Error(`waitForApp: timeout de ${timeoutMs}ms (último estado: ${JSON.stringify(r.value)})`);
    }
    await new Promise((res) => setTimeout(res, intervalMs));
  }
}

async function waitForAppPage(page, { timeoutMs = 45_000, minPanels = 20 } = {}) {
  return page.waitForFunction(
    `(() => {
      const v = ${APP_READY_EXPRESSION};
      return v.paineis >= ${minPanels} && v.pronto ? v : null;
    })()`,
    null,
    { timeout: timeoutMs }
  );
}

module.exports = { APP_READY_EXPRESSION, waitForApp, waitForAppPage };
