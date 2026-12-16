'use strict';

/*
 * Auditor semântico automatizado complementar ao axe-core.
 * Usa a árvore de acessibilidade do Chromium via CDP quando disponível e
 * cruza com evidências DOM. Não simula fala nem substitui NVDA/TalkBack/VoiceOver.
 * Achados são dados da auditoria; somente erros de coleta são operacionais.
 */

const LIMITS = Object.freeze({ nodes: 5000, findings: 500, sample: 80 });

function classifyAxTree(nodes = []) {
  const list = Array.isArray(nodes) ? nodes.slice(0, LIMITS.nodes) : [];
  const findings = [];
  const passes = [];
  const incomplete = [];
  const seenIds = new Set();
  const value = (node, name) => node && node[name] && node[name].value;
  const role = (node) => value(node, 'role') || 'unknown';
  const name = (node) => String(value(node, 'name') || '').trim();
  const ignored = (node) => node && node.ignored === true;

  for (const node of list) {
    if (!node || ignored(node)) continue;
    const r = role(node);
    const n = name(node);
    const id = node.nodeId || null;
    if (id && seenIds.has(id)) continue;
    if (id) seenIds.add(id);

    if (['button', 'link', 'textbox', 'checkbox', 'radio', 'combobox', 'searchbox', 'slider', 'spinbutton', 'tab'].includes(r)) {
      if (!n) findings.push({ id: 'sr-accessible-name', result: 'violation', impact: 'critical', role: r, nodeId: id, message: 'Controle exposto sem nome acessível na árvore AX.' });
      else passes.push({ id: 'sr-accessible-name', result: 'pass', role: r, nodeId: id });
    }
    if (r === 'heading') {
      const level = Number(value(node, 'level'));
      if (!Number.isInteger(level) || level < 1 || level > 6) {
        incomplete.push({ id: 'sr-heading-level', result: 'incomplete', role: r, nodeId: id, message: 'Nível do título não foi exposto de forma verificável.' });
      } else {
        passes.push({ id: 'sr-heading-level', result: 'pass', role: r, nodeId: id, level });
      }
    }
  }
  return {
    source: 'chromium-cdp-accessibility',
    status: 'OBSERVED',
    totalNodes: list.length,
    truncated: Array.isArray(nodes) && nodes.length > LIMITS.nodes,
    findings: findings.slice(0, LIMITS.findings),
    passes: passes.slice(0, LIMITS.findings),
    incomplete: incomplete.slice(0, LIMITS.findings),
  };
}

async function inspectDomSemantics(page) {
  return page.evaluate(() => {
    const visible = (el) => !!(el && (el.getClientRects().length || el.offsetWidth || el.offsetHeight));
    const nameOf = (el) => {
      const labelledBy = el.getAttribute('aria-labelledby');
      const refs = labelledBy ? labelledBy.split(/\\s+/).map((id) => document.getElementById(id)).filter(Boolean) : [];
      const labels = el.labels ? [...el.labels] : [];
      return (el.getAttribute('aria-label') || refs.map((x) => x.textContent).join(' ')
        || labels.map((x) => x.textContent).join(' ') || el.innerText || el.getAttribute('title') || '').trim();
    };
    const findings = [];
    const passes = [];
    const incomplete = [];
    const controls = [...document.querySelectorAll('button,a[href],input,select,textarea,[role="button"],[role="link"],[role="tab"],[role="checkbox"],[role="radio"],[role="combobox"]')]
      .filter(visible).slice(0, 500);
    for (const el of controls) {
      const name = nameOf(el);
      const item = { tag: el.tagName.toLowerCase(), role: el.getAttribute('role') || null, id: el.id || null };
      if (!name) findings.push({ id: 'sr-dom-accessible-name', result: 'violation', impact: 'serious', ...item, message: 'Controle visível sem nome calculável pelo DOM.' });
      else passes.push({ id: 'sr-dom-accessible-name', result: 'pass', ...item });
    }
    const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]')].filter(visible);
    const levels = headings.map((el) => Number(el.getAttribute('aria-level') || el.tagName.slice(1))).filter(Number.isFinite);
    for (let i = 1; i < levels.length; i += 1) {
      if (levels[i] > levels[i - 1] + 1) findings.push({ id: 'sr-heading-order', result: 'incomplete', impact: 'moderate', previousLevel: levels[i - 1], level: levels[i], message: 'Salto na hierarquia de títulos; requer avaliação contextual.' });
    }
    if (!headings.length) incomplete.push({ id: 'sr-heading-structure', result: 'incomplete', message: 'Nenhum título visível foi encontrado no escopo atual.' });
    else passes.push({ id: 'sr-heading-structure', result: 'pass', count: headings.length });

    const liveRegions = [...document.querySelectorAll('[aria-live],[role="status"],[role="alert"]')].filter(visible);
    const dialogs = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')].filter(visible);
    return {
      source: 'dom-semantic-inspection',
      status: 'OBSERVED',
      controlsInspected: controls.length,
      headingsInspected: headings.length,
      liveRegions: liveRegions.length,
      dialogs: dialogs.length,
      findings: findings.slice(0, 500),
      passes: passes.slice(0, 500),
      incomplete: incomplete.slice(0, 500),
    };
  });
}

async function collectScreenReaderAudit(page) {
  if (!page || typeof page.evaluate !== 'function' || !page.context) {
    throw new TypeError('collectScreenReaderAudit requires a Playwright Page');
  }
  const dom = await inspectDomSemantics(page);
  let ax = {
    source: 'chromium-cdp-accessibility',
    status: 'NOT_AVAILABLE',
    findings: [],
    passes: [],
    incomplete: [{ id: 'sr-ax-tree', result: 'incomplete', message: 'Árvore AX não coletada.' }],
  };
  let session;
  try {
    session = await page.context().newCDPSession(page);
    await session.send('Accessibility.enable');
    const response = await session.send('Accessibility.getFullAXTree');
    ax = classifyAxTree(response && response.nodes);
  } catch (error) {
    ax.status = 'UNAVAILABLE';
    ax.incomplete = [{
      id: 'sr-ax-tree',
      result: 'incomplete',
      message: 'CDP Accessibility indisponível nesta versão/contexto do Chromium.',
      errorName: String(error && error.name || 'Error').slice(0, 80),
    }];
  } finally {
    if (session) await session.detach().catch(() => {});
  }
  return {
    schema: 'a11y-screen-reader-audit/1.0',
    status: 'OBSERVED',
    limitations: [
      'Inspeção semântica automatizada; não reproduz fala, pronúncia, entonação ou gestos de leitores reais.',
      'A árvore AX representa o Chromium e pode diferir de outros navegadores e tecnologias assistivas.',
      'Ordem de leitura e anúncios dinâmicos exigem validação manual complementar.',
    ],
    ax,
    dom,
    totals: {
      violations: ax.findings.length + dom.findings.filter((x) => x.result === 'violation').length,
      passes: ax.passes.length + dom.passes.length,
      incomplete: ax.incomplete.length + dom.incomplete.length,
    },
  };
}

module.exports = { LIMITS, classifyAxTree, inspectDomSemantics, collectScreenReaderAudit };
