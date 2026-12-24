'use strict';

/* Nome acessível × texto visível (WCAG 2.5.3, Label in Name).
 * O axe-core devolve incompleto quando não consegue extrair o texto visível
 * (ex.: rótulo dinâmico preenchido via JS); este módulo faz a comparação no
 * DOM já renderizado: o nome acessível (aria-label, ou o texto do controls)
 * deve CONTER o texto visível, ignorando caixa e espaços.
 * O coletor roda no navegador e devolve apenas nomes/textos e seletores;
 * a comparação fica no Node, onde é testável. */

function normalizeText(text) {
  return String(text == null ? '' : text).toLowerCase().replace(/\s+/g, ' ').trim();
}

/* Executado via page.evaluate(collectNameCandidates, options).
 * Deve permanecer autocontido: sem referências ao escopo do Node. */
function collectNameCandidates(options = {}) {
  const maxPerKind = options.maxPerKind || 200;
  const out = [];
  const seen = new Set();
  const visible = (el) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return rect.width > 1 && rect.height > 1 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  };
  const selectorOf = (el) => {
    if (el.id) return '#' + el.id;
    const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    return el.tagName.toLowerCase() + (cls ? '.' + cls : '');
  };
  const visibleTextOf = (el) => {
    if (el.tagName === 'INPUT') return (el.value || '').trim();
    const parts = [];
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) {
          parts.push(child.textContent);
        } else if (child.nodeType === 1 && child.getAttribute('aria-hidden') !== 'true') {
          const style = getComputedStyle(child);
          if (style.display !== 'none' && style.visibility !== 'hidden') walk(child);
        }
      }
    };
    walk(el);
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  };

  const selector = 'button, a[href], [role="button"], [role="link"], input[type="button"], input[type="submit"]';
  for (const el of [...document.querySelectorAll(selector)].filter(visible)) {
    const name = el.getAttribute('aria-label');
    if (!name || !name.trim()) continue;
    const visibleText = visibleTextOf(el);
    const key = [selectorOf(el), name, visibleText].join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ selector: selectorOf(el), accessibleName: name.trim(), visibleText });
    if (out.length >= maxPerKind) break;
  }
  return out;
}

function evaluateNameEntries(entries) {
  if (!Array.isArray(entries)) throw new TypeError('evaluateNameEntries: entradas deve ser array');
  return entries.map((entry) => {
    const name = normalizeText(entry.accessibleName);
    const visible = normalizeText(entry.visibleText);
    if (!visible) return { ...entry, status: 'INCONCLUSIVO', reason: 'sem texto visível para comparar' };
    if (!name) return { ...entry, status: 'INCONCLUSIVO', reason: 'sem nome acessível informado' };
    return {
      ...entry,
      status: name.includes(visible) ? 'CONFORME' : 'ACHADO',
      reason: name.includes(visible) ? null : 'nome acessível não contém o texto visível',
    };
  });
}

function summarizeNames(results) {
  if (!Array.isArray(results)) throw new TypeError('summarizeNames: resultados deve ser array');
  const count = (status) => results.filter((r) => r.status === status).length;
  return {
    total: results.length,
    conforme: count('CONFORME'),
    achado: count('ACHADO'),
    inconclusivo: count('INCONCLUSIVO'),
    findings: results.filter((r) => r.status === 'ACHADO')
      .slice(0, 30)
      .map((r) => ({ selector: r.selector, accessibleName: r.accessibleName, visibleText: r.visibleText })),
  };
}

module.exports = {
  normalizeText,
  collectNameCandidates,
  evaluateNameEntries,
  summarizeNames,
};
