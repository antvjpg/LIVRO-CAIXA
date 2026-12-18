'use strict';

/* C.O.D.E. CDP — medições objetivas de layout de um painel aberto.
 *
 * Mede geometria e legibilidade básica (overflow, conteúdo fora da viewport,
 * alvos sem altura, texto abaixo do mínimo, exposição real, containers
 * rolantes). NÃO mede acessibilidade semântica: árvore AX, papéis, nomes,
 * contraste e regras WCAG pertencem ao A11Y.
 */

async function measurePanel(page, panelId) {
  return page.evaluate((id) => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const painel = document.getElementById(id);
    if (!painel) return null;
    const r = painel.getBoundingClientRect();
    const visivel = (el) => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
      const b = el.getBoundingClientRect();
      return b.width > 0 && b.height > 0;
    };

    const overlay = document.getElementById('modalOverlay');
    const ocs = overlay ? getComputedStyle(overlay) : null;
    const pcs = getComputedStyle(painel);
    const centroX = Math.round(r.x + r.width / 2);
    const centroY = Math.round(r.y + r.height / 2);
    const noTopo = document.elementFromPoint(centroX, centroY);
    const descrever = (el) => el
      ? `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : ''}`
      : null;

    /* Rolagem interna: em painéis com header/rodapé fixos (ex.: metas) quem
       rola é um filho, não o painel. Medir só o painel esconderia conteúdo
       inalcançável. */
    const rolantes = [];
    for (const el of [painel, ...painel.querySelectorAll('*')]) {
      const cs = getComputedStyle(el);
      if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 2) {
        rolantes.push({
          el: descrever(el),
          scrollH: el.scrollHeight,
          clientH: el.clientHeight,
          visivel: Math.round(el.clientHeight),
        });
      }
    }

    /* Controles visíveis + estilos computados: permite comparar a consistência
       entre campos do mesmo formulário (select vs botão-trigger, por exemplo). */
    const controles = [...painel.querySelectorAll('input, select, textarea, button')]
      .filter((el) => {
        const b = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return b.height > 0 && b.width > 0 && cs.display !== 'none' && !el.classList.contains('modal-close');
      })
      .map((el) => {
        const cs = getComputedStyle(el);
        const b = el.getBoundingClientRect();
        return {
          el: descrever(el),
          altura: Math.round(b.height),
          largura: Math.round(b.width),
          topo: Math.round(b.top),
          esquerda: Math.round(b.left),
          raio: cs.borderTopLeftRadius,
          borda: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`,
          fundo: cs.backgroundColor,
          fonte: cs.fontSize,
          padding: cs.padding,
        };
      });

    const foraHorizontal = [];
    const foraVertical = [];
    const semAltura = [];
    const textoIlegivel = [];

    for (const el of painel.querySelectorAll('*')) {
      if (!visivel(el)) continue;
      const b = el.getBoundingClientRect();
      const desc = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}` +
        `${el.classList.length ? '.' + [...el.classList].slice(0, 2).join('.') : ''}`;
      /* tolerância de 1px para arredondamento subpixel */
      if (b.right > vw + 1 || b.left < -1) {
        foraHorizontal.push({ el: desc, esquerda: Math.round(b.left), direita: Math.round(b.right) });
      }
      if (b.bottom > vh + 1) {
        foraVertical.push({ el: desc, topo: Math.round(b.top), base: Math.round(b.bottom) });
      }
      const interativo = el.matches('button, a, input, select, textarea, [role="button"]');
      if (interativo && b.height < 1) semAltura.push({ el: desc, largura: Math.round(b.width) });
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (interativo && fs && fs < 11) textoIlegivel.push({ el: desc, fonte: fs });
    }

    return {
      painel: {
        x: Math.round(r.x), y: Math.round(r.y),
        largura: Math.round(r.width), altura: Math.round(r.height),
      },
      /* O modal está de fato apresentado ao usuário? (não basta ter tamanho) */
      exposto:
        pcs.display !== 'none' && pcs.visibility !== 'hidden' && Number(pcs.opacity) > 0 &&
        !!ocs && ocs.display !== 'none' && ocs.visibility !== 'hidden' && Number(ocs.opacity) > 0,
      overlayEstado: ocs
        ? { opacity: ocs.opacity, display: ocs.display, visibility: ocs.visibility, zIndex: ocs.zIndex, classe: overlay.className }
        : null,
      painelEstado: { display: pcs.display, visibility: pcs.visibility, opacity: pcs.opacity },
      noTopoNoCentro: descrever(noTopo),
      centro: { x: centroX, y: centroY },
      containersRolaveis: rolantes,
      controles,
      overflowX: painel.scrollWidth > painel.clientWidth + 1,
      overflowY: painel.scrollHeight > painel.clientHeight + 1,
      scrollH: Math.round(painel.scrollHeight),
      clientH: Math.round(painel.clientHeight),
      bodyOverflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
      foraHorizontal: foraHorizontal.slice(0, 8),
      qtdForaHorizontal: foraHorizontal.length,
      qtdForaVertical: foraVertical.length,
      semAltura: semAltura.slice(0, 8),
      textoIlegivel: textoIlegivel.slice(0, 8),
      /* conteúdo real? painel sem nenhum texto indica estado vazio */
      temTexto: (painel.innerText || '').trim().length > 0,
      qtdCampos: painel.querySelectorAll('input, select, textarea').length,
      qtdBotoes: painel.querySelectorAll('button, [role="button"]').length,
    };
  }, panelId);
}

module.exports = { measurePanel };
