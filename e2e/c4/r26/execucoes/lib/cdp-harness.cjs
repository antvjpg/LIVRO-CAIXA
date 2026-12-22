'use strict';

/* Biblioteca CDP compartilhada das execuções de auditoria (C.4/R2.6).
 *
 * Centraliza helpers que estavam copiados em vários validadores. Deve ser
 * usada por revisões NOVAS; revisões históricas permanecem congeladas.
 */

const crypto = require('crypto');

const sha = (value) => crypto.createHash('sha256').update(value).digest('hex');

function extensionIdFromPath(dir) {
  const hash = crypto.createHash('sha256').update(dir).digest('hex').slice(0, 32);
  return Array.from(hash, (digit) => String.fromCharCode(97 + parseInt(digit, 16))).join('');
}

async function navigate(Page, url) {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('navegacao excedeu 30s')), 30000);
    Page.loadEventFired(() => {
      clearTimeout(timer);
      resolve();
    });
    Page.navigate({ url }).catch((err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

async function openInjectPage(client, extensionId) {
  const created = await client.Target.createTarget({ url: `chrome-extension://${extensionId}/inject.html` });
  const attached = await client.Target.attachToTarget({ targetId: created.targetId, flatten: true });
  const sessionId = attached.sessionId;
  await client.send('Runtime.enable', {}, sessionId);
  let title = '';
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const res = await client.send('Runtime.evaluate', { expression: 'document.title', returnByValue: true }, sessionId);
    title = res.result && res.result.value;
    if (title && title !== 'r266-pending') break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  await client.Target.closeTarget({ targetId: created.targetId });
  return title;
}

/* Injeta CSS com origem USER pela extensão e confirma pelo título da página. */
async function injectUser(client, { extensionId, cssText, expectedTitle, operacao = 'chrome.scripting.insertCSS', originInformada = 'USER' }) {
  const title = await openInjectPage(client, extensionId);
  return {
    extensionId,
    operacao,
    originInformada,
    cssText,
    title,
    confirmada: title === expectedTitle,
  };
}

async function browserComputed(client, nodeId, property) {
  const computed = await client.CSS.getComputedStyleForNode({ nodeId });
  const found = (computed.computedStyle || []).find((item) => item.name === property);
  return found ? found.value : null;
}

async function browserComputedJs(client, nodeId, property) {
  const { object } = await client.DOM.resolveNode({ nodeId });
  const res = await client.Runtime.callFunctionOn({
    objectId: object.objectId,
    functionDeclaration: `function(){ return getComputedStyle(this)[${JSON.stringify(property)}]; }`,
    returnByValue: true,
  });
  return res && res.result ? res.result.value : null;
}

module.exports = {
  sha,
  extensionIdFromPath,
  navigate,
  openInjectPage,
  injectUser,
  browserComputed,
  browserComputedJs,
};
