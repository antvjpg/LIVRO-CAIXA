'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { diagnosticFindings } = require('../adapters/axe-adapter.cjs');
const { renderA11yHtmlReport, escapeHtml } = require('../core/render-html-report.cjs');

test('A11Y diagnostic findings include passed rules without node content', () => {
  const findings = diagnosticFindings({
    violations: [],
    incomplete: [],
    passes: [{ id: 'document-title', nodes: [{ target: ['html'] , html: '<body>PRIVATE</body>' }] }],
  });
  assert.equal(findings[0].result, 'pass');
  assert.equal(findings[0].id, 'document-title');
  assert.deepEqual(findings[0].nodes[0].target, ['html']);
  assert.equal(JSON.stringify(findings).includes('PRIVATE'), false);
});

test('HTML A11Y report separates violations, passed rules and incomplete checks', () => {
  const html = renderA11yHtmlReport({
    summaries: {
      'inicio@320': { counts: { violations: 1, passes: 2, incomplete: 1 } },
    },
    diagnostics: {
      'inicio@320': [
        { id: 'color-contrast', result: 'violation', impact: 'serious', nodes: [{ target: ['#main .label'], checks: [{ data: { fgColor: '#777777', bgColor: '#ffffff', contrastRatio: 4.48, expectedContrastRatio: 4.5 } }] }] },
        { id: 'document-title', result: 'pass', nodes: [{ target: ['html'] }] },
        { id: 'label', result: 'incomplete', nodes: [{ target: ['#email'] }] },
      ],
    },
  });
  assert.match(html, /Regras aprovadas/);
  assert.match(html, /Violações/);
  assert.match(html, /Verificações inconclusivas/);
  assert.match(html, /1<\/strong>regras únicas com violações/);
  assert.match(html, /1<\/strong>regras únicas aprovadas/);
  assert.match(html, /1<\/strong>regras únicas inconclusivas/);
  assert.match(html, /ocorrências de violações/);
  assert.match(html, /ocorrências inconclusivas/);
  assert.match(html, /#main \.label/);
  assert.match(html, /não certifica conformidade integral com WCAG/);
});

test('HTML report escapes untrusted selector and rule text', () => {
  const html = renderA11yHtmlReport({
    summaries: { scan: { counts: {} } },
    diagnostics: { scan: [{ id: '<script>alert(1)</script>', result: 'violation', nodes: [{ target: ['<img src=x onerror=alert(1)>'] }] }] },
  });
  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.equal(html.includes('<img src=x onerror=alert(1)>'), false);
  assert.equal(escapeHtml('<tag>'), '&lt;tag&gt;');
});


test('HTML report includes coverage, keyboard, reduced motion and accepted assistive limitations', () => {
  const html = renderA11yHtmlReport({
    summaries: { 'inicio@320': { counts: {} } },
    coverage: { 'inicio@320': { status: 'OBSERVED', controls: [{ id: 'save' }], interactions: [{ id: 'filterToggle', status: 'INTERACTION_VERIFIED' }], states: { loading: 0, error: 1, syncOverlayVisible: true } } },
    keyboard: { inicio: { tag: 'BUTTON', id: 'fabAdd', visible: true, indicator: false } },
    reducedMotion: { preference: 'reduce', animatedElements: 2 },
    manualChecks: [{ id: 'screenreader-talkback', status: 'LIMITATION_ACCEPTED', task: 'TalkBack físico não é gate da B7.' }],
    screenReader: { scope: { viewports: [1280], states: ['nove abas principais'], excluded: ['320x640', '768x1024', 'drawer', 'modal'] }, tabs: {} },
  });
  assert.match(html, /Matriz de cobertura observada/);
  assert.match(html, /Disclosures testados/);
  assert.match(html, /INTERACTION_VERIFIED/);
  assert.match(html, /syncOverlayVisible: sim/);
  assert.match(html, /Teclado e foco/);
  assert.match(html, /indicador: não/);
  assert.match(html, /Movimento reduzido/);
  assert.match(html, /elementos com animação\/transição computada: 2/);
  assert.match(html, /Leitor de tela — auditoria semântica automatizada/);
  assert.match(html, /Observações assistivas complementares/);
  assert.match(html, /LIMITATION_ACCEPTED/);
  assert.match(html, /Escopo semântico: viewports 1280px/);
  assert.match(html, /fora do escopo: 320x640, 768x1024, drawer, modal/);
  assert.equal(html.includes('MANUAL_REQUIRED'), false);
});


test('HTML report includes automated screen-reader findings without certifying real assistive technology', () => {
  const html = renderA11yHtmlReport({
    summaries: { 'inicio@1280': { counts: {} } },
    screenReader: {
      tabs: {
        inicio: {
          ax: { status: 'OBSERVED', findings: [{ id: 'sr-accessible-name', result: 'violation', message: 'Controle sem nome' }], incomplete: [] },
          dom: { controlsInspected: 12, findings: [], incomplete: [{ id: 'sr-heading-structure', message: 'Requer revisão' }] },
        },
      },
    },
  });
  assert.match(html, /auditoria semântica automatizada/);
  assert.match(html, /sr-accessible-name/);
  assert.match(html, /Controle sem nome/);
  assert.match(html, /sr-heading-structure/);
  assert.match(html, /não simulam fala/);
});

test('HTML report global status includes automated screen-reader violations', () => {
  const html = renderA11yHtmlReport({
    summaries: { 'caixa@320': { counts: {} } },
    diagnostics: { 'caixa@320': [] },
    screenReader: {
      tabs: {
        caixa: {
          ax: { status: 'OBSERVED', findings: [{ id: 'sr-accessible-name', result: 'violation', message: 'Controle sem nome' }], incomplete: [] },
          dom: { controlsInspected: 10, findings: [], incomplete: [] },
        },
      },
    },
  });
  assert.match(html, /Foram encontrados achados de acessibilidade\/responsividade/);
  assert.match(html, /1<\/strong>violações semânticas \(AX\/DOM\)/);
  assert.match(html, /0<\/strong>inconclusivos semânticos \(AX\/DOM\)/);
});

test('HTML report distinguishes inconclusive screen-reader checks from confirmed violations', () => {
  const html = renderA11yHtmlReport({
    summaries: { 'caixa@320': { counts: {} } },
    diagnostics: { 'caixa@320': [] },
    screenReader: {
      tabs: {
        caixa: {
          ax: { status: 'OBSERVED', findings: [], incomplete: [] },
          dom: { controlsInspected: 10, findings: [], incomplete: [], reconciliation: {
            unresolvedFindings: [{ id: 'btnPeriodAll', result: 'incomplete' }],
          } },
        },
      },
    },
  });
  assert.match(html, /Nenhuma violação confirmada; há verificações inconclusivas/);
  assert.match(html, /1<\/strong>inconclusivos semânticos \(AX\/DOM\)/);
});

test('HTML report counts incomplete semantic findings as inconclusive, not violations', () => {
  const html = renderA11yHtmlReport({
    summaries: { 'goals@320': { counts: {} } },
    diagnostics: { 'goals@320': [] },
    screenReader: {
      tabs: {
        goals: {
          ax: { status: 'OBSERVED', findings: [], incomplete: [] },
          dom: { controlsInspected: 8, findings: [
            { id: 'sr-heading-order', result: 'incomplete', message: 'Salto contextual de título' },
          ], incomplete: [] },
        },
      },
    },
  });
  assert.match(html, /Nenhuma violação confirmada; há verificações inconclusivas/);
  assert.match(html, /0<\/strong>violações semânticas \(AX\/DOM\)/);
  assert.match(html, /1<\/strong>inconclusivos semânticos \(AX\/DOM\)/);
  assert.match(html, /violações: 0 · conformidades semânticas: 0 · inconclusivos: 1/);
  assert.match(html, /Salto contextual de título/);
});


test('HTML report global status includes inconclusive axe-core checks without confirmed violations', () => {
  const html = renderA11yHtmlReport({
    summaries: { 'caixa@320': { counts: { violations: 0, passes: 2, incomplete: 1 } } },
    diagnostics: {
      'caixa@320': [
        { id: 'color-contrast', result: 'incomplete', impact: 'serious', nodes: [{ target: ['#main .label'] }] },
      ],
    },
    screenReader: { tabs: {} },
  });
  assert.match(html, /Nenhuma violação confirmada; há verificações inconclusivas/);
  assert.match(html, /1<\/strong>ocorrências inconclusivas/);
  assert.match(html, /1<\/strong>regras únicas inconclusivas/);
});

test('HTML report exposes semantic AX and DOM passes', () => {
  const html = renderA11yHtmlReport({
    summaries: { 'inicio@1280': { counts: {} } },
    screenReader: { tabs: { inicio: {
      ax: { status: 'OBSERVED', findings: [], incomplete: [], passes: [
        { id: 'sr-accessible-name', result: 'pass', role: 'button' },
      ] },
      dom: { controlsInspected: 1, totalVisibleControls: 1, findings: [], incomplete: [], passes: [
        { id: 'sr-dom-accessible-name', result: 'pass', tag: 'button' },
        { id: 'sr-heading-structure', result: 'pass', count: 2 },
      ] },
    } } },
  });
  assert.match(html, /Conformidades semânticas observadas/);
  assert.match(html, /sr-accessible-name/);
  assert.match(html, /sr-heading-structure/);
  assert.match(html, /conformidades semânticas observadas \(AX\/DOM\)/);
  assert.match(html, /conformidades semânticas: 2/);
});

test('HTML report exposes AX processed and total node counts with truncation status', () => {
  const html = renderA11yHtmlReport({
    screenReader: { tabs: { inicio: {
      ax: { status: 'OBSERVED', totalNodes: 6200, processedNodes: 5000, truncated: true, findings: [], passes: [],
        incomplete: [{ id: 'sr-ax-tree-truncated', result: 'incomplete', message: 'Cobertura parcial: 5000 de 6200 nós.' }] },
      dom: { controlsInspected: 12, totalVisibleControls: 12, findings: [], passes: [], incomplete: [] },
    } } },
  });
  assert.match(html, /nós AX: 5000 de 6200 \(amostra parcial\/truncada\)/);
  assert.match(html, /Cobertura parcial: 5000 de 6200 nós/);
});

test('HTML report displays DOM control sample truncation', () => {
  const html = renderA11yHtmlReport({
    screenReader: { tabs: { inicio: {
      ax: { status: 'UNAVAILABLE', findings: [], passes: [], incomplete: [] },
      dom: { controlsInspected: 500, totalVisibleControls: 650, findings: [],
        passes: [], incomplete: [{ id: 'sr-dom-controls-truncated', result: 'incomplete', message: 'Amostra parcial.' }] },
    } } },
  });
  assert.match(html, /500 de 650 \(amostra parcial\)/);
  assert.match(html, /Amostra parcial/);
});


test('semantic audit is shown only for the viewport where AX/DOM collection ran', () => {
  const audit = {
    ax: { status: 'OBSERVED', findings: [{ id: 'sr-accessible-name', result: 'violation' }], incomplete: [], passes: [] },
    dom: { controlsInspected: 1, findings: [], incomplete: [], passes: [] },
  };
  const html = renderA11yHtmlReport({
    summaries: { 'inicio@320': { counts: {} }, 'inicio@768': { counts: {} }, 'inicio@1280': { counts: {} } },
    screenReader: { scope: { viewports: [1280] }, tabs: { inicio: audit } },
  });
  const card320 = html.slice(html.indexOf('<strong>inicio@320</strong>'), html.indexOf('</details>', html.indexOf('<strong>inicio@320</strong>')));
  const card768 = html.slice(html.indexOf('<strong>inicio@768</strong>'), html.indexOf('</details>', html.indexOf('<strong>inicio@768</strong>')));
  const card1280 = html.slice(html.indexOf('<strong>inicio@1280</strong>'), html.indexOf('</details>', html.indexOf('<strong>inicio@1280</strong>')));
  assert.doesNotMatch(card320, /Semântica AX\/DOM/);
  assert.doesNotMatch(card768, /Semântica AX\/DOM/);
  assert.match(card1280, /Semântica AX\/DOM: violações: 1/);
});

test('semantic inconclusive summary marker is not counted in addition to unresolved items', () => {
  const html = renderA11yHtmlReport({
    summaries: { 'inicio@1280': { counts: {} } },
    screenReader: { tabs: { inicio: {
      ax: { status: 'UNAVAILABLE', findings: [], passes: [], incomplete: [
        { id: 'sr-ax-tree', result: 'incomplete', message: 'AX indisponível' },
      ] },
      dom: { findings: [], passes: [], incomplete: [
        { id: 'sr-dom-name-awaits-ax', result: 'incomplete', message: 'Aguardando AX' },
      ], reconciliation: { unresolved: 2, unresolvedFindings: [
        { id: 'a', result: 'incomplete', message: 'Suspeita 1' },
        { id: 'b', result: 'incomplete', message: 'Suspeita 2' },
      ] } },
    } } },
  });
  assert.match(html, /3<\/strong>inconclusivos semânticos \(AX\/DOM\)/);
  assert.match(html, /inconclusivos: 3/);
});
