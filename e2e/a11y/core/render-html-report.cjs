'use strict';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}
function n(value) { return Number.isInteger(value) && value >= 0 ? value : 0; }

function renderA11yHtmlReport({ summaries = {}, diagnostics = {}, overflow = [], coverage = {}, keyboard = {}, reducedMotion = null, manualChecks = [], screenReader = {} } = {}) {
  const scans = Object.entries(summaries).sort(([a], [b]) => a.localeCompare(b));
  const all = Object.values(diagnostics).flatMap((items) => Array.isArray(items) ? items : []);
  const violations = all.filter((x) => x.result === 'violation');
  const passes = all.filter((x) => x.result === 'pass');
  const incomplete = all.filter((x) => x.result === 'incomplete');
  const nodes = (items) => items.reduce((sum, x) => sum + (Array.isArray(x.nodes) ? x.nodes.length : 0), 0);
  const uniqueRules = (items) => new Set(items.map((item) => item.id).filter((id) => typeof id === 'string' && id)).size;
  const section = (scan, items, kind) => {
    if (!items.length) return '';
    const title = kind === 'violation' ? 'Violações' : kind === 'pass' ? 'Regras aprovadas' : 'Verificações inconclusivas';
    const rows = items.map((item) => {
      const targets = (Array.isArray(item.nodes) ? item.nodes : []).map((node) => {
        const selectors = (Array.isArray(node.target) ? node.target : []).slice(0, 8);
        const contrast = (Array.isArray(node.checks) ? node.checks : []).map((c) => c && c.data).filter(Boolean)
          .map((d) => [d.fgColor && 'texto ' + d.fgColor, d.bgColor && 'fundo ' + d.bgColor,
            Number.isFinite(d.contrastRatio) && 'razão ' + d.contrastRatio,
            Number.isFinite(d.expectedContrastRatio) && 'mínimo ' + d.expectedContrastRatio].filter(Boolean).join(' · '));
        return kind === 'pass' ? '' : '<li>' + (selectors.length ? selectors.map((s) => '<code>' + escapeHtml(s) + '</code>').join(', ') : 'Elemento não detalhado')
          + contrast.filter(Boolean).map((v) => '<small>' + escapeHtml(v) + '</small>').join('') + '</li>';
      }).join('');
      const count = Array.isArray(item.nodes) ? item.nodes.length : 0;
      return '<article><strong>' + escapeHtml(item.id || 'regra desconhecida') + '</strong> · ' + escapeHtml(item.impact || 'sem impacto')
        + (kind === 'pass' ? '<p>' + count + ' elemento(s) avaliados sem falha nesta regra.</p>' : '<ul>' + targets + '</ul>')
        + (item.help ? '<p>' + escapeHtml(item.help) + '</p>' : '')
        + (item.helpUrl && /^https:\/\/[a-z0-9.-]+\//i.test(item.helpUrl)
          ? '<p><a rel="noopener noreferrer" href="' + escapeHtml(item.helpUrl) + '">Orientação da regra</a></p>' : '')
        + '</article>';
    }).join('');
    return '<section><h4>' + title + '</h4>' + rows + '</section>';
  };
  const srTabsForCards = screenReader && screenReader.tabs && typeof screenReader.tabs === 'object' ? screenReader.tabs : {};
  const cards = scans.map(([key, summary]) => {
    const items = Array.isArray(diagnostics[key]) ? diagnostics[key] : [];
    const c = summary && summary.counts || {};
    const semanticAudits = Object.entries(srTabsForCards)
      .filter(([tab]) => key === tab || key === tab + '@1280')
      .map(([, audit]) => audit);
    const semanticFindings = semanticAudits.flatMap((audit) => [
      ...(Array.isArray(audit && audit.ax && audit.ax.findings) ? audit.ax.findings : []),
      ...(Array.isArray(audit && audit.dom && audit.dom.findings) ? audit.dom.findings : []),
    ]);
    const semanticViolations = semanticFindings.filter((item) => item && item.result === 'violation').length;
    const semanticIncomplete = [
      ...semanticFindings.filter((item) => item && item.result === 'incomplete'),
      ...semanticAudits.flatMap((audit) => [
        ...(Array.isArray(audit && audit.ax && audit.ax.incomplete) ? audit.ax.incomplete : []),
        ...(Array.isArray(audit && audit.dom && audit.dom.incomplete) ? audit.dom.incomplete.filter((item) => item && item.id !== 'sr-dom-name-awaits-ax') : []),
        ...(Array.isArray(audit && audit.dom && audit.dom.reconciliation && audit.dom.reconciliation.unresolvedFindings)
          ? audit.dom.reconciliation.unresolvedFindings : []),
      ]),
    ].length;
    return '<details open><summary><strong>' + escapeHtml(key) + '</strong><span>violações: ' + n(c.violations)
      + ' · aprovadas: ' + n(c.passes) + ' · inconclusivas: ' + n(c.incomplete) + '</span></summary>'
      + (semanticAudits.length ? '<p>Semântica AX/DOM: violações: ' + semanticViolations + ' · inconclusivos: ' + semanticIncomplete + '</p>' : '')
      + section(key, items.filter((x) => x.result === 'violation'), 'violation')
      + section(key, items.filter((x) => x.result === 'pass'), 'pass')
      + section(key, items.filter((x) => x.result === 'incomplete'), 'incomplete')
      + (!items.length ? '<p>Sem achados detalhados registrados.</p>' : '') + '</details>';
  }).join('');
  const coverageRows = Object.entries(coverage).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => {
    const states = item && item.states || {};
    const controls = Array.isArray(item && item.controls) ? item.controls : [];
    const interactions = Array.isArray(item && item.interactions) ? item.interactions : [];
    const interactionText = interactions.map((entry) => `${entry.id || 'controle'}: ${entry.status}`).join(' · ');
    const stateText = Object.entries(states).map(([name, value]) => `${name}: ${typeof value === 'boolean' ? (value ? 'sim' : 'não') : n(value)}`).join(' · ');
    return '<tr><td>' + escapeHtml(key) + '</td><td>' + escapeHtml(item.status || 'NOT_RECORDED') + '</td><td>'
      + controls.length + '</td><td>' + interactions.length + (interactionText ? ' · ' + escapeHtml(interactionText) : '')
      + '</td><td>' + escapeHtml(stateText || 'sem estado observável') + '</td></tr>';
  }).join('');
  const keyboardRows = Object.entries(keyboard).map(([key, item]) => '<li>' + escapeHtml(key)
    + ' · ' + escapeHtml(item.tag || 'sem foco') + (item.id ? ' #' + escapeHtml(item.id) : '')
    + ' · visível: ' + (item.visible ? 'sim' : 'não') + ' · indicador: ' + (item.indicator ? 'sim' : 'não')
    + ' · achados: ' + (Array.isArray(item.findings) ? item.findings.length : 0)
    + (Array.isArray(item.findings) && item.findings.length ? ' (' + item.findings.map((finding) => escapeHtml(finding.type || 'achado') + (finding.target ? ': ' + escapeHtml(finding.target) : '')).join(', ') + ')' : '') + '</li>').join('');
  const manualRows = (Array.isArray(manualChecks) ? manualChecks : []).map((item) => '<li><strong>'
    + escapeHtml(item.ruleId || item.id) + '</strong> · ' + escapeHtml(item.status) + '<p>' + escapeHtml(item.task) + '</p></li>').join('');
  const motionText = reducedMotion ? `preferência: ${reducedMotion.preference}; elementos com animação/transição computada: ${n(reducedMotion.animatedElements)}` : 'Não executado.';
  const srTabs = screenReader && screenReader.tabs && typeof screenReader.tabs === 'object' ? screenReader.tabs : {};
  const srScope = screenReader && screenReader.scope && typeof screenReader.scope === 'object' ? screenReader.scope : {};
  const srScopeText = Array.isArray(srScope.viewports)
    ? 'Escopo semântico: viewports ' + srScope.viewports.map((width) => n(width) + 'px').join(', ')
      + '; estados: ' + (Array.isArray(srScope.states) ? srScope.states.join(', ') : 'não especificados')
      + '; fora do escopo: ' + (Array.isArray(srScope.excluded) ? srScope.excluded.join(', ') : 'não especificado') + '.'
    : 'Escopo semântico não detalhado no artefato.';
  const srRows = Object.entries(srTabs).sort(([a], [b]) => a.localeCompare(b)).map(([tab, audit]) => {
    const ax = audit && audit.ax || {};
    const dom = audit && audit.dom || {};
    const rawFindings = [...(Array.isArray(ax.findings) ? ax.findings : []), ...(Array.isArray(dom.findings) ? dom.findings : [])];
    const findings = rawFindings.filter((item) => item && item.result === 'violation');
    const reconciliation = dom.reconciliation || {};
    const semanticPasses = [
      ...(Array.isArray(ax.passes) ? ax.passes : []),
      ...(Array.isArray(dom.passes) ? dom.passes.filter((item) => !(ax.status === 'OBSERVED' && item.id === 'sr-dom-accessible-name')) : []),
    ];
    const incompleteItems = [
      ...rawFindings.filter((item) => item && item.result === 'incomplete'),
      ...(Array.isArray(ax.incomplete) ? ax.incomplete : []),
      ...(Array.isArray(dom.incomplete) ? dom.incomplete : []),
      ...(Array.isArray(reconciliation.unresolvedFindings) ? reconciliation.unresolvedFindings : []),
    ];
    const detail = findings.map((item) => '<li><strong>' + escapeHtml(item.ruleId || item.id) + '</strong>' + (item.id && item.ruleId ? ' · #' + escapeHtml(item.id) : '') + ' · ' + escapeHtml(item.message || item.role || 'Achado sem descrição') + '</li>').join('');
    const pending = incompleteItems.map((item) => '<li>' + escapeHtml(item.id || 'verificação') + ' · ' + escapeHtml(item.message || 'Requer validação complementar') + '</li>').join('');
    const passed = semanticPasses.map((item) => '<li><strong>' + escapeHtml(item.id || item.ruleId || 'verificação semântica') + '</strong>'
      + (item.role ? ' · papel: ' + escapeHtml(item.role) : '')
      + (item.level ? ' · nível: ' + n(item.level) : '')
      + (item.count ? ' · quantidade: ' + n(item.count) : '') + '</li>').join('');
    const reconciliationText = reconciliation.confirmedViolations != null
      ? '<p>Conciliação DOM ↔ AX: ' + n(reconciliation.confirmedViolations) + ' violações confirmadas · '
        + n(reconciliation.resolvedByAx) + ' suspeitas resolvidas pela AX · '
        + n(reconciliation.unresolved) + ' inconclusivas sem correlação.</p>'
      : '';
    const axCoverage = Number.isInteger(ax.totalNodes) ? ' · nós AX: ' + n(ax.processedNodes) + ' de ' + n(ax.totalNodes) + (ax.truncated ? ' (amostra parcial/truncada)' : '') : ' · nós AX: contagem não disponível';
    return '<article><strong>' + escapeHtml(tab) + '</strong><p>AX: ' + escapeHtml(ax.status || 'NOT_RECORDED') + axCoverage + ' · controles DOM: ' + n(dom.controlsInspected) + (dom.totalVisibleControls > dom.controlsInspected ? ' de ' + n(dom.totalVisibleControls) + ' (amostra parcial)' : '') + ' · violações: ' + findings.length + ' · conformidades semânticas: ' + semanticPasses.length + ' · inconclusivos: ' + incompleteItems.length + '</p>'
      + reconciliationText
      + (detail ? '<h5>Achados</h5><ul>' + detail + '</ul>' : '<p>Sem violações semânticas automatizadas registradas.</p>')
      + (passed ? '<h5>Conformidades semânticas observadas</h5><ul>' + passed + '</ul>' : '')
      + (pending ? '<h5>Inconclusivos</h5><ul>' + pending + '</ul>' : '')
      + '</article>';
  }).join('');

  const overflowList = (Array.isArray(overflow) ? overflow : []).map((x) =>
    '<li>' + escapeHtml(x.aba || 'aba não identificada') + ' · viewport ' + n(x.width) + 'px</li>').join('');
  const screenReaderAudits = Object.values(srTabs);
  const screenReaderFindings = screenReaderAudits.flatMap((audit) => [
    ...(Array.isArray(audit && audit.ax && audit.ax.findings) ? audit.ax.findings : []),
    ...(Array.isArray(audit && audit.dom && audit.dom.findings) ? audit.dom.findings : []),
  ]);
  const screenReaderViolations = screenReaderFindings.filter((item) => item && item.result === 'violation');
  const screenReaderPasses = screenReaderAudits.flatMap((audit) => [
    ...(Array.isArray(audit && audit.ax && audit.ax.passes) ? audit.ax.passes : []),
    ...(Array.isArray(audit && audit.dom && audit.dom.passes) ? audit.dom.passes.filter((item) => !(audit.ax && audit.ax.status === 'OBSERVED' && item.id === 'sr-dom-accessible-name')) : []),
  ]);
  const screenReaderIncomplete = [
    ...screenReaderFindings.filter((item) => item && item.result === 'incomplete'),
    ...screenReaderAudits.flatMap((audit) => [
      ...(Array.isArray(audit && audit.ax && audit.ax.incomplete) ? audit.ax.incomplete : []),
      ...(Array.isArray(audit && audit.dom && audit.dom.incomplete) ? audit.dom.incomplete.filter((item) => item && item.id !== 'sr-dom-name-awaits-ax') : []),
      ...(Array.isArray(audit && audit.dom && audit.dom.reconciliation && audit.dom.reconciliation.unresolvedFindings)
        ? audit.dom.reconciliation.unresolvedFindings : []),
    ]),
  ];
  const status = violations.length || overflow.length || screenReaderViolations.length
    ? 'Foram encontrados achados de acessibilidade/responsividade.'
    : incomplete.length || screenReaderIncomplete.length
      ? 'Nenhuma violação confirmada; há verificações inconclusivas que exigem revisão.'
      : 'Nenhuma violação foi identificada nas verificações automatizadas executadas.';
  return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<title>Relatório A11Y</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:1100px;margin:2rem auto;padding:0 1rem;color:#20242a}'
    + '.metrics{display:flex;flex-wrap:wrap;gap:.75rem}.metric,article,details{border:1px solid #d8dde3;border-radius:9px;padding:1rem;margin:.75rem 0}'
    + '.metric strong{display:block;font-size:1.6rem}summary{cursor:pointer;display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap}'
    + 'code{overflow-wrap:anywhere}small{display:block;color:#59636e}a{color:#1557a0} .note{color:#59636e}</style></head><body>'
    + '<h1>Relatório de acessibilidade</h1><p>' + status + ' · ' + scans.length + ' varreduras</p><div class="metrics">'
    + '<div class="metric"><strong>' + violations.length + '</strong>ocorrências de violações axe-core</div>'
    + '<div class="metric"><strong>' + screenReaderViolations.length + '</strong>violações semânticas (AX/DOM)</div>'
    + '<div class="metric"><strong>' + screenReaderIncomplete.length + '</strong>inconclusivos semânticos (AX/DOM)</div>'
    + '<div class="metric"><strong>' + screenReaderPasses.length + '</strong>conformidades semânticas observadas (AX/DOM)</div>'
    + '<div class="metric"><strong>' + uniqueRules(violations) + '</strong>regras únicas com violações</div>'
    + '<div class="metric"><strong>' + nodes(violations) + '</strong>elementos afetados</div>'
    + '<div class="metric"><strong>' + (Array.isArray(overflow) ? overflow.length : 0) + '</strong>ocorrências de overflow horizontal</div>'
    + '<div class="metric"><strong>' + passes.length + '</strong>ocorrências de regras aprovadas</div>'
    + '<div class="metric"><strong>' + uniqueRules(passes) + '</strong>regras únicas aprovadas</div>'
    + '<div class="metric"><strong>' + nodes(passes) + '</strong>elementos em regras aprovadas</div>'
    + '<div class="metric"><strong>' + incomplete.length + '</strong>ocorrências inconclusivas</div>'
    + '<div class="metric"><strong>' + uniqueRules(incomplete) + '</strong>regras únicas inconclusivas</div></div>'
    + '<h2>Detalhamento por aba e estado</h2>' + (cards || '<p>Nenhuma varredura registrada.</p>')
    + '<h2>Matriz de cobertura observada</h2>'
    + '<p>Inventário não destrutivo dos controles e estados presentes no DOM. Estados não exibidos durante a coleta não são considerados testados.</p>'
    + (coverageRows ? '<table><thead><tr><th>Aba/viewport</th><th>Coleta</th><th>Controles visíveis</th><th>Disclosures testados</th><th>Estados observados</th></tr></thead><tbody>' + coverageRows + '</tbody></table>' : '<p>Inventário não executado.</p>')
    + '<h2>Teclado e foco</h2>' + (keyboardRows ? '<ul>' + keyboardRows + '</ul>' : '<p>Sem evidência de teclado registrada.</p>')
    + '<h2>Movimento reduzido</h2><p>' + escapeHtml(motionText) + '</p>'
    + '<h2>Leitor de tela — auditoria semântica automatizada</h2>' + (srRows || '<p>Auditoria automatizada não executada.</p>')
    + '<p class="note">' + escapeHtml(srScopeText) + '</p>'
    + '<p class="note">A árvore AX do Chromium e a inspeção DOM não simulam fala nem substituem leitores de tela reais.</p>'
    + '<h2>Observações assistivas complementares</h2><ul>' + (manualRows || '<li>Não fazem parte do critério automatizado adotado; fala, pronúncia e gestos não são simulados.</li>') + '</ul>'
    + '<h2>Verificação responsiva</h2>' + (overflowList ? '<ul>' + overflowList + '</ul>' : '<p>Nenhum overflow horizontal registrado.</p>')
    + '<p class="note">Uma regra aprovada significa apenas que o axe não encontrou falha naquela regra e no escopo testado. Regras não aplicáveis não são aprovadas; verificações inconclusivas exigem inspeção manual. Este relatório não certifica conformidade integral com WCAG.</p></body></html>';
}
module.exports = { escapeHtml, renderA11yHtmlReport };
