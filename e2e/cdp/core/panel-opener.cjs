'use strict';

/* C.O.D.E. CDP — abre um painel do app em uma Page do Playwright.
 *
 * Caminho preferido: função real do app (OPENERS). Fallback: replicar o
 * openModal por classe (js/16-sync-modal-helpers.js), sempre marcado como
 * forçado no retorno para que o consumidor não confunda com estado alcançável
 * pelo usuário.
 */

const { OPENERS } = require('./panel-catalog.cjs');

async function openPanel(page, id, { openers = OPENERS } = {}) {
  const funcao = openers[id];
  if (funcao) {
    const real = await page.evaluate(
      ({ panelId, fnName }) => {
        if (typeof window[fnName] !== 'function') return { via: 'sem-funcao' };
        try {
          window[fnName]();
        } catch (e) {
          return { via: fnName, erro: String(e.message).slice(0, 160) };
        }
        const aberto = document.querySelector('.panel.open');
        const alvo = document.getElementById(panelId);
        return {
          via: fnName,
          abriu: !!alvo && alvo.classList.contains('open'),
          painelAberto: aberto ? aberto.id : null,
        };
      },
      { panelId: id, fnName: funcao }
    );
    if (real.abriu) return { existe: true, via: real.via };
    return {
      existe: false,
      bloqueado: true,
      via: real.via,
      motivo: real.erro || (real.painelAberto ? `abriu ${real.painelAberto}` : 'não abriu'),
    };
  }

  return page.evaluate((panelId) => {
    const overlay = document.getElementById('modalOverlay');
    document.querySelectorAll('.panel.open, .panel').forEach((p) => p.classList.remove('open'));
    const panel = document.getElementById(panelId);
    if (!panel) return { existe: false, via: 'ausente' };
    panel.classList.add('open');
    if (overlay) overlay.classList.add('open');
    return { existe: true, via: 'classe-forcada' };
  }, id);
}

module.exports = { openPanel };
