'use strict';

/*
 * Auditor semântico automatizado complementar ao axe-core.
 * Usa a árvore de acessibilidade do Chromium via CDP quando disponível e
 * cruza com evidências DOM. Não simula fala nem substitui NVDA/TalkBack/VoiceOver.
 * Achados são dados da auditoria; somente erros de coleta são operacionais.
 */

const LIMITS = Object.freeze({ nodes: 5000, controls: 500, findings: 500, sample: 80 });
const INTERACTIVE_ROLES = Object.freeze(['button', 'link', 'textbox', 'checkbox', 'radio', 'switch', 'combobox', 'searchbox', 'slider', 'spinbutton', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'treeitem']);
const DOM_CONTROL_SELECTOR = 'button,a[href],input,select,textarea,[role="button"],[role="link"],[role="textbox"],[role="checkbox"],[role="radio"],[role="switch"],[role="combobox"],[role="searchbox"],[role="slider"],[role="spinbutton"],[role="tab"],[role="menuitem"],[role="menuitemcheckbox"],[role="menuitemradio"],[role="option"],[role="treeitem"]';

function classifyAxTree(nodes = []) {
  const list = Array.isArray(nodes) ? nodes.slice(0, LIMITS.nodes) : [];
  const totalNodes = Array.isArray(nodes) ? nodes.length : 0;
  const truncated = totalNodes > LIMITS.nodes;
  const findings = [];
  const passes = [];
  const incomplete = [];
  if (truncated) incomplete.push({
    id: 'sr-ax-tree-truncated',
    result: 'incomplete',
    processedNodes: list.length,
    totalNodes,
    message: 'Árvore AX excedeu o limite de processamento; cobertura parcial: '
      + list.length + ' de ' + totalNodes + ' nós foram processados.',
  });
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

    if (INTERACTIVE_ROLES.includes(r)) {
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
  const limited = (items, id, label) => {
    const kept = items.slice(0, LIMITS.findings);
    if (items.length > LIMITS.findings) incomplete.push({
      id, result: 'incomplete', total: items.length, processed: LIMITS.findings,
      omitted: items.length - LIMITS.findings,
      message: label + ': ' + (items.length - LIMITS.findings) + ' resultado(s) omitido(s) pelo limite de ' + LIMITS.findings + '.',
    });
    return kept;
  };
  const limitedFindings = limited(findings, 'sr-ax-findings-truncated', 'Achados AX');
  const limitedPasses = limited(passes, 'sr-ax-passes-truncated', 'Conformidades AX');
  const limitedIncomplete = incomplete.length > LIMITS.findings
    ? [...incomplete.slice(0, LIMITS.findings - 1), {
      id: 'sr-ax-incomplete-truncated', result: 'incomplete', total: incomplete.length,
      processed: LIMITS.findings - 1, omitted: incomplete.length - (LIMITS.findings - 1),
      message: 'A lista de verificações inconclusivas AX foi limitada; ' + (incomplete.length - (LIMITS.findings - 1)) + ' item(ns), incluindo este resumo, não foram detalhados individualmente.',
    }]
    : incomplete;
  return {
    source: 'chromium-cdp-accessibility', status: 'OBSERVED',
    totalNodes, processedNodes: list.length, truncated,
    findings: limitedFindings, passes: limitedPasses, incomplete: limitedIncomplete,
  };
}

async function inspectDomSemantics(page) {
  return page.evaluate((controlSelector) => {
    const visible = (el) => !!(el && (el.getClientRects().length || el.offsetWidth || el.offsetHeight));
    const nameOf = (el) => {
      const labelledBy = el.getAttribute('aria-labelledby');
      const refs = labelledBy ? labelledBy.split(/\s+/).map((id) => document.getElementById(id)).filter(Boolean) : [];
      const labels = el.labels ? [...el.labels] : [];
      const type = String(el.getAttribute('type') || '').toLowerCase();
      const nativeName = el.tagName === 'INPUT' && type === 'image'
        ? el.getAttribute('alt')
        : el.tagName === 'INPUT' && ['button', 'submit', 'reset'].includes(type) ? el.value : '';
      return (el.getAttribute('aria-label') || refs.map((x) => x.textContent).join(' ')
        || labels.map((x) => x.textContent).join(' ') || nativeName
        || el.innerText || el.getAttribute('title') || '').trim();
    };
    const findings = [];
    const passes = [];
    const incomplete = [];
    const allControls = [...document.querySelectorAll(controlSelector)].filter(visible);
    const controls = allControls.slice(0, 500);
    if (allControls.length > controls.length) incomplete.push({
      id: 'sr-dom-controls-truncated', result: 'incomplete',
      total: allControls.length, processed: controls.length,
      omitted: allControls.length - controls.length,
      message: 'A inspeção DOM atingiu o limite de 500 controles visíveis; cobertura parcial.',
    });
    for (const el of controls) {
      const name = nameOf(el);
      const tag = el.tagName.toLowerCase();
      const role = el.getAttribute('role') || null;
      const identityParts = [tag, role || '', String(el.getAttribute('type') || '').toLowerCase(), el.getAttribute('name') || '', el.getAttribute('aria-label') || '', el.getAttribute('href') || '', el.getAttribute('data-testid') || ''];
      const identityKey = el.id ? tag + '#' + el.id : identityParts.slice(2).some(Boolean) ? JSON.stringify(identityParts) : null;
      const item = { tag, role, id: el.id || null, identityKey };
      if (!name) findings.push({ ruleId: 'sr-dom-accessible-name', result: 'incomplete', impact: 'serious', ...item, message: 'Suspeita DOM de nome ausente; requer confirmação no mesmo nó da árvore AX.' });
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
    if (findings.length > 500) incomplete.push({ id: 'sr-dom-findings-truncated', result: 'incomplete', total: findings.length, processed: 500, omitted: findings.length - 500, message: 'Achados DOM excederam o limite de apresentação.' });
    if (passes.length > 500) incomplete.push({ id: 'sr-dom-passes-truncated', result: 'incomplete', total: passes.length, processed: 500, omitted: passes.length - 500, message: 'Conformidades DOM excederam o limite de apresentação.' });
    return {
      source: 'dom-semantic-inspection',
      status: 'OBSERVED',
      controlsInspected: controls.length,
      totalVisibleControls: allControls.length,
      controlsTruncated: allControls.length > controls.length,
      headingsInspected: headings.length,
      liveRegions: liveRegions.length,
      dialogs: dialogs.length,
      findings: findings.slice(0, 500),
      passes: passes.slice(0, 500),
      incomplete: incomplete.length > 500
        ? [...incomplete.slice(0, 499), { id: 'sr-dom-incomplete-truncated', result: 'incomplete', total: incomplete.length, processed: 499, omitted: incomplete.length - 499, message: 'A lista de verificações inconclusivas DOM foi limitada; ' + (incomplete.length - 499) + ' item(ns), incluindo este resumo, não foram detalhados individualmente.' }]
        : incomplete,
    };
  }, DOM_CONTROL_SELECTOR);
}


/* Correlaciona suspeitas DOM com o nó AX do mesmo elemento.
   A heurística DOM isolada nunca deve confirmar uma violação quando a AX
   oferece um nome acessível para o mesmo nó. */
function applyNameReconciliation(domFindings = [], reconciliation = {}) {
  const retained = (Array.isArray(domFindings) ? domFindings : [])
    .filter((finding) => finding.ruleId !== 'sr-dom-accessible-name');
  return [
    ...retained,
    ...(Array.isArray(reconciliation.confirmed) ? reconciliation.confirmed : []),
  ];
}

function reconcileAccessibleNames(domFindings = [], axNodes = [], domNodeMap = {}) {
  const axByElement = new Map();
  for (const node of Array.isArray(axNodes) ? axNodes : []) {
    const backendId = node && node.backendDOMNodeId;
    if (backendId == null) continue;
    const identity = domNodeMap[String(backendId)];
    if (!identity) continue;
    const key = identity.identityKey || (identity.id ? `${identity.tag}#${identity.id}` : null);
    if (!key) continue;
    const axName = String(node.name && node.name.value || '').trim();
    if (!axByElement.has(key) || axName) axByElement.set(key, { axName, role: node.role && node.role.value || null, nodeId: node.nodeId || null });
  }
  const confirmed = [];
  const resolved = [];
  const unresolved = [];
  for (const finding of Array.isArray(domFindings) ? domFindings : []) {
    const key = finding.identityKey || (finding.id ? `${finding.tag}#${finding.id}` : null);
    const ax = key ? axByElement.get(key) : null;
    if (ax && ax.axName) {
      resolved.push({ ...finding, result: 'pass', reconciliation: 'ax_name_confirmed', axRole: ax.role, axNodeId: ax.nodeId });
    } else if (ax) {
      confirmed.push({ ...finding, result: 'violation', reconciliation: 'ax_same_node_without_name', axRole: ax.role, axNodeId: ax.nodeId });
    } else {
      unresolved.push({ ...finding, result: 'incomplete', reconciliation: 'ax_node_not_correlated' });
    }
  }
  return { confirmed, resolved, unresolved, matchedAxNodeIds: [...new Set([...confirmed, ...resolved].map((item) => item.axNodeId).filter(Boolean))] };
}

function buildDomNodeMap(describedNodes = [], { totalNodes = describedNodes.length, truncated = false } = {}) {
  const nodes = Array.isArray(describedNodes) ? describedNodes : [];
  if (truncated) return { map: {}, totalNodes, processedNodes: nodes.length, truncated: true };
  const identityFor = (node) => {
    const tag = String(node.tag || '').toLowerCase();
    if (node.id) return tag + '#' + node.id;
    const parts = [tag, node.role || '', String(node.type || '').toLowerCase(), node.name || '',
      node.ariaLabel || '', node.href || '', node.testId || ''];
    return parts.slice(2).some(Boolean) ? JSON.stringify(parts) : null;
  };
  const counts = new Map();
  for (const node of nodes) {
    const key = node && identityFor(node);
    if (key) counts.set(key, (counts.get(key) || 0) + 1);
  }
  const map = {};
  for (const node of nodes) {
    if (!node || node.backendNodeId == null) continue;
    const identityKey = identityFor(node);
    if (identityKey && counts.get(identityKey) === 1) {
      map[String(node.backendNodeId)] = node.id
        ? { tag: String(node.tag || '').toLowerCase(), id: node.id }
        : { tag: String(node.tag || '').toLowerCase(), id: null, identityKey };
    }
  }
  return { map, totalNodes, processedNodes: nodes.length, truncated: false };
}

async function collectDomNodeMap(session) {
  const root = await session.send('DOM.getDocument', { depth: -1, pierce: true });
  const result = await session.send('DOM.querySelectorAll', { nodeId: root.root.nodeId, selector: DOM_CONTROL_SELECTOR });
  const nodeIds = result.nodeIds || [];
  const describedNodes = [];
  for (const nodeId of nodeIds.slice(0, LIMITS.controls)) {
    try {
      const described = await session.send('DOM.describeNode', { nodeId });
      const node = described.node || {};
      const attrs = node.attributes || [];
      const attr = (name) => { const index = attrs.indexOf(name); return index >= 0 ? attrs[index + 1] : null; };
      if (node.backendNodeId != null) describedNodes.push({
        backendNodeId: node.backendNodeId,
        tag: String(node.nodeName || '').toLowerCase(),
        id: attr('id'), role: attr('role'), type: attr('type'), name: attr('name'),
        ariaLabel: attr('aria-label'), href: attr('href'), testId: attr('data-testid'),
      });
    } catch (_) {
      /* Um nó não descritível fica sem correlação e será classificado como inconclusivo. */
    }
  }
  return buildDomNodeMap(describedNodes, { totalNodes: nodeIds.length, truncated: nodeIds.length > LIMITS.controls });
}

function removeReconciledAxNameFindings(axFindings = [], matchedAxNodeIds = []) {
  const matched = new Set(Array.isArray(matchedAxNodeIds) ? matchedAxNodeIds : []);
  return (Array.isArray(axFindings) ? axFindings : []).filter((finding) =>
    !(finding && finding.id === 'sr-accessible-name' && matched.has(finding.nodeId)));
}

function semanticTotals(ax = {}, dom = {}) {
  const axFindings = Array.isArray(ax.findings) ? ax.findings : [];
  const domFindings = Array.isArray(dom.findings) ? dom.findings : [];
  const axPasses = Array.isArray(ax.passes) ? ax.passes : [];
  const domPasses = Array.isArray(dom.passes) ? dom.passes : [];
  const axIncomplete = Array.isArray(ax.incomplete) ? ax.incomplete : [];
  const domIncomplete = Array.isArray(dom.incomplete) ? dom.incomplete : [];
  return {
    violations: axFindings.length + domFindings.filter((item) => item && item.result === 'violation').length,
    passes: ax.status === 'OBSERVED'
      ? axPasses.length + domPasses.filter((item) => item.id !== 'sr-dom-accessible-name').length
      : axPasses.length + domPasses.length,
    // sr-dom-name-awaits-ax é um marcador agregado; os itens reais estão
    // em reconciliation.unresolvedFindings e entram uma única vez.
    incomplete: axIncomplete.length
      + domIncomplete.filter((item) => item && item.id !== 'sr-dom-name-awaits-ax').length
      + (dom.reconciliation && Number.isInteger(dom.reconciliation.unresolved)
        ? dom.reconciliation.unresolved : 0),
  };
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
  let axNodes = [];

  try {
    session = await page.context().newCDPSession(page);
    await session.send('Accessibility.enable');
    const response = await session.send('Accessibility.getFullAXTree');
    axNodes = response && Array.isArray(response.nodes) ? response.nodes : [];
    ax = classifyAxTree(axNodes);
  } catch (error) {
    ax.status = 'UNAVAILABLE';
    ax.incomplete = [{
      id: 'sr-ax-tree',
      result: 'incomplete',
      message: 'CDP Accessibility indisponível nesta versão/contexto do Chromium.',
      errorName: String(error && error.name || 'Error').slice(0, 80),
    }];
  }

  if (session && ax.status === 'OBSERVED') {
    try {
      const domNodeMap = await collectDomNodeMap(session);
      const reconciliation = reconcileAccessibleNames(
        dom.findings.filter((finding) => finding.ruleId === 'sr-dom-accessible-name'),
        axNodes,
        domNodeMap.map,
      );
      if (domNodeMap.truncated) dom.incomplete.push({
        id: 'sr-dom-ax-correlation-truncated', result: 'incomplete',
        total: domNodeMap.totalNodes, processed: domNodeMap.processedNodes,
        omitted: domNodeMap.totalNodes - domNodeMap.processedNodes,
        message: 'Correlação DOM ↔ AX limitada a ' + LIMITS.controls + ' controles; suspeitas não correlacionadas permanecem inconclusivas.',
      });
      dom.findings = applyNameReconciliation(dom.findings, reconciliation);
      ax.findings = removeReconciledAxNameFindings(ax.findings, reconciliation.matchedAxNodeIds);
      dom.reconciliation = {
        confirmedViolations: reconciliation.confirmed.length,
        resolvedByAx: reconciliation.resolved.length,
        unresolved: reconciliation.unresolved.length,
        resolved: reconciliation.resolved,
        unresolvedFindings: reconciliation.unresolved,
      };
    } catch (error) {
      // A falha de correlação não invalida a árvore AX já coletada.
      const suspicions = dom.findings.filter((finding) => finding.ruleId === 'sr-dom-accessible-name');
      dom.findings = applyNameReconciliation(dom.findings, { confirmed: [] });
      dom.reconciliation = {
        confirmedViolations: 0,
        resolvedByAx: 0,
        unresolved: suspicions.length,
        unresolvedFindings: suspicions.map((finding) => ({
          ...finding,
          result: 'incomplete',
          reconciliation: 'ax_dom_correlation_unavailable',
        })),
      };
      dom.incomplete.push({
        id: 'sr-dom-ax-correlation-unavailable',
        result: 'incomplete',
        message: 'A árvore AX foi coletada, mas a correlação com o DOM falhou; suspeitas DOM permanecem inconclusivas.',
        errorName: String(error && error.name || 'Error').slice(0, 80),
      });
    }
  } else {
    // Sem árvore AX observada, a heurística DOM não confirma ausência de nome acessível.
    const suspicions = dom.findings.filter((finding) => finding.ruleId === 'sr-dom-accessible-name');
    dom.findings = applyNameReconciliation(dom.findings, { confirmed: [] });
    dom.reconciliation = {
      confirmedViolations: 0,
      resolvedByAx: 0,
      unresolved: suspicions.length,
      unresolvedFindings: suspicions.map((finding) => ({
        ...finding,
        result: 'incomplete',
        reconciliation: 'ax_unavailable',
      })),
    };
    if (suspicions.length) dom.incomplete.push({
      id: 'sr-dom-name-awaits-ax',
      result: 'incomplete',
      total: suspicions.length,
      processed: 0,
      omitted: 0,
      message: 'Suspeitas DOM de nome acessível não foram promovidas a violações porque a árvore AX não estava disponível.',
    });
  }

  if (session) await session.detach().catch(() => {});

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
    totals: semanticTotals(ax, dom),
  };
}

module.exports = { LIMITS, INTERACTIVE_ROLES, DOM_CONTROL_SELECTOR, classifyAxTree, buildDomNodeMap, inspectDomSemantics, reconcileAccessibleNames, applyNameReconciliation, removeReconciledAxNameFindings, semanticTotals, collectScreenReaderAudit };
