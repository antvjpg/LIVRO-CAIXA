/* B7 (11/12/2026) — varredura A11Y autenticada das abas principais.
 *
 * Reutiliza a sessão QA criada pela UI pelo fluxo E2E existente (sem GitHub
 * Secrets; a conta é excluída no teardown). A coleta autenticada percorre
 * Caller → Core → Adapter axe-core usando a Page emprestada pelo fixture.
 * A saída é minimizada pelo adapter: somente regra, impacto e contagem saem
 * da página. Sem violações não é aprovação; o estado permanece unknown.
 */
'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const code = require('../../api.cjs');
const { createLivroCaixaAdapter } = require('../../adapters/livro-caixa-sim.cjs');
const app = code.helpers.app;
const sim = code.sim;
const { resolveCredentials } = code.helpers.env;
const qa = code.helpers.qaAccount;
const { fixtures } = code.fixtures.loadFixture('base');
const { runAlpha02 } = code.a11y.caller.entrypoint;
const { createAxeAdapter, DEFAULT_TAGS } = code.a11y.adapters.axe;
const { buildRequest, toRuntimeRecord } = code.a11y.runtime.axeRunner;
const { renderA11yHtmlReport } = code.a11y.core.renderHtmlReport;
const { collectScreenReaderAudit } = code.a11y.screenReader.audit;
const { buildCoverageMatrix } = code.a11y.core.coverageMatrix;
const { THEMES, CONTRAST_RULE_TAGS, THEME_SCAN_VIEWPORT, applyTheme, captureTheme, restoreTheme, summarizeThemeScans } = code.a11y.runtime.themeMatrix;
const { collectGradientTextCandidates, evaluateGradientEntries, summarizeGradient } = code.a11y.runtime.gradientTextContrast;
const { collectNameCandidates, evaluateNameEntries, summarizeNames } = code.a11y.runtime.nameVisibleMatch;
const { collectRawCandidates, evaluateRaw, summarizeNonText } = code.a11y.runtime.nonTextContrast;

/* Rotas públicas do menu lateral/bottom-nav (app.openTab). */
const ABAS = ['inicio', 'contas', 'dashboard', 'pockets', 'cards', 'invest', 'goals', 'receivables', 'menu'];
const VIEWPORTS = [320, 768, 1280];

/* Espera condição de navegação e estabilidade observável do DOM, sem sleep fixo. */
async function waitForTabStable(page, aba, actions) {
  const viewId = 'view' + aba.charAt(0).toUpperCase() + aba.slice(1);
  await page.waitForFunction((tab) => {
    const view = document.getElementById('view' + tab.charAt(0).toUpperCase() + tab.slice(1));
    return !document.body.classList.contains('tab-changing') && !!view && view.classList.contains('active');
  }, aba, { polling: 'raf', timeout: 10_000 });
  await actions.waitForStable('#' + viewId, { timeout: 10_000, stableFrames: 2, maxFrames: 20 });
}

async function inspectUiCoverage(page, aba) {
  return page.evaluate((tab) => {
    const root = document.getElementById('view' + tab.charAt(0).toUpperCase() + tab.slice(1));
    if (!root) return { status: 'ERROR', reason: 'view_not_found' };
    const visible = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
    const count = (selector) => [...root.querySelectorAll(selector)].filter(visible).length;
    const controls = [...root.querySelectorAll('button,a,input,select,textarea,[role="button"],[role="tab"],[tabindex]')]
      .filter(visible).slice(0, 120).map((el) => ({
        tag: el.tagName.toLowerCase(), role: el.getAttribute('role'),
        id: el.id || null, type: el.getAttribute('type'),
        name: el.getAttribute('name') || null,
        hasAccessibleName: Boolean((el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')
          || el.labels?.length || el.innerText?.trim() || el.getAttribute('title'))),
        ariaExpanded: el.getAttribute('aria-expanded'),
        ariaInvalid: el.getAttribute('aria-invalid'),
      }));
    return {
      status: 'OBSERVED',
      controls,
      states: {
        loading: count('[aria-busy="true"],[data-loading="true"],.loading,.skeleton'),
        empty: count('[data-empty-state],.empty-state,.state-empty'),
        error: count('[role="alert"],[aria-invalid="true"],.error,.alert'),
        validation: count(':invalid,[aria-invalid="true"]'),
        liveRegions: count('[aria-live],[role="status"],[role="alert"]'),
        expanded: count('[aria-expanded="true"]'),
      },
      syncOverlayVisible: visible(document.getElementById('syncOverlay'))
        && !document.getElementById('syncOverlay').classList.contains('hidden'),
    };
  }, aba);
}

/* Aciona somente disclosures semânticos com aria-controls; restaura o estado original. */
async function probeDisclosures(page, aba) {
  const viewId = 'view' + aba.charAt(0).toUpperCase() + aba.slice(1);
  const candidates = await page.locator(`#${viewId} button[aria-expanded][aria-controls], #${viewId} [role="button"][aria-expanded][aria-controls]`)
    .evaluateAll((elements) => elements.filter((el) => el.id && /^[A-Za-z][\w:.-]*$/.test(el.id)
      && !el.disabled && (el.offsetWidth || el.offsetHeight || el.getClientRects().length))
      .slice(0, 3).map((el) => ({ id: el.id, before: el.getAttribute('aria-expanded') })));
  const results = [];
  for (const item of candidates) {
    const control = page.locator(`[id="${item.id}"]`);
    try {
      await control.click({ timeout: 2_000 });
      const changed = await page.waitForFunction(({ id, before }) =>
        document.getElementById(id)?.getAttribute('aria-expanded') !== before,
      { id: item.id, before: item.before }, { polling: 'raf', timeout: 1_500 }).then(() => true).catch(() => false);
      const after = await control.getAttribute('aria-expanded');
      let restored = false;
      if (changed) {
        await control.click({ timeout: 2_000 });
        restored = await page.waitForFunction(({ id, before }) =>
          document.getElementById(id)?.getAttribute('aria-expanded') === before,
        { id: item.id, before: item.before }, { polling: 'raf', timeout: 1_500 }).then(() => true).catch(() => false);
      }
      results.push({ id: item.id, before: item.before, after, changed, restored,
        status: changed && restored ? 'INTERACTION_VERIFIED' : changed ? 'RESTORE_INCOMPLETE' : 'NO_STATE_CHANGE' });
    } catch (error) {
      results.push({ id: item.id, before: item.before, status: 'INTERACTION_ERROR',
        error: String(error && error.name || 'Error').slice(0, 80) });
    }
  }
  return results;
}

async function inspectReducedMotion(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const result = await page.evaluate(() => {
    const elements = [...document.querySelectorAll('body *')].filter((el) => {
      const cs = getComputedStyle(el);
      return cs.animationName !== 'none' || cs.transitionDuration.split(',').some((v) => parseFloat(v) > 0);
    });
    const activeAnimations = [...document.getAnimations()].filter((animation) => animation.playState === 'running');
    const activeDetails = activeAnimations.slice(0, 100).map((animation) => {
      const effect = animation.effect;
      const target = effect?.target;
      const timing = effect?.getComputedTiming?.();
      return { id: target?.id || null, tag: target?.tagName?.toLowerCase() || null,
        animationName: target ? getComputedStyle(target).animationName : null,
        duration: Number(timing?.duration) || 0, playState: animation.playState,
        kind: animation.constructor?.name || 'Animation' };
    });
    return {
      preference: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'not-reduce',
      policyStatus: activeAnimations.length ? 'MOTION_NOT_SUPPRESSED' : 'NO_ACTIVE_ANIMATIONS_OBSERVED',
      activeAnimationCount: activeAnimations.length,
      activeAnimations: activeDetails,
      animatedElements: elements.length,
      samples: elements.slice(0, 40).map((el) => {
        const cs = getComputedStyle(el);
        return { tag: el.tagName.toLowerCase(), id: el.id || null,
          animationName: cs.animationName, animationDuration: cs.animationDuration,
          transitionDuration: cs.transitionDuration };
      }),
    };
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  return result;
}

function requestAutenticado(page, aba, tags = DEFAULT_TAGS) {
  const target = new URL(page.url());
  target.search = '';
  target.hash = '';
  const request = buildRequest(target.href, tags);
  request.requestId = `${request.requestId}-${aba}`;
  request.scenario = { id: `b7-authenticated-${aba}` };
  request.profile = {
    mode: 'authenticated',
    optIn: true,
    sessionRef: `qa-session-${request.execution.runId}`,
    sessionOwner: 'playwright-qa-fixture',
    source: 'qa.ensureUiSession',
    invalidSession: 'fail',
  };
  return request;
}

test('B7: auditoria A11Y autenticada', async ({ page }, testInfo) => {
  test.setTimeout(420_000);
  const creds = resolveCredentials();
  const sessao = await qa.ensureUiSession(page, creds);
  expect(sessao.status, `sessão QA: ${sessao.status}`).toBe('ok');
  const simCtx = sim.createContext({ page, step: async (_name, fn) => fn(), adapter: createLivroCaixaAdapter(page) });

  const resumos = {};
  const diagnosticos = {};
  const falhasOperacionais = [];
  const overflowResponsivo = [];
  const cobertura = {};
  const teclado = {};
  const screenReader = {};
  const temasA11y = [];
  let reducedMotion = null;
  const manualChecks = [
    { id: 'reduced-motion-suppression', status: 'OBSERVED_PENDING_POLICY', task: 'A preferência reduce foi observada, mas a supressão de animações/transições deve ser verificada pela evidência ativa; elementos ainda animados são reportados, não causam falha operacional.' },
    { id: 'screenreader-nvda', status: 'LIMITATION_ACCEPTED', task: 'Leitor físico NVDA não é gate obrigatório da B7 por decisão do proprietário; fala, pronúncia, entonação e interação real não são simuladas.' },
    { id: 'screenreader-talkback', status: 'LIMITATION_ACCEPTED', task: 'Leitor físico TalkBack não é gate obrigatório da B7 por decisão do proprietário; gestos e anúncios falados não são simulados.' },
    { id: 'screenreader-voiceover', status: 'LIMITATION_ACCEPTED', task: 'Leitor físico VoiceOver não é gate obrigatório da B7 por decisão do proprietário; compatibilidade Apple não é certificada por esta auditoria.' },
    { id: 'dynamic-status', status: 'LIMITATION_ACCEPTED', task: 'A auditoria inspeciona regiões live/status no DOM, mas não simula fala nem valida temporização e experiência de anúncios dinâmicos com leitor real.' },
  ];
  const screenReaderScope = {
    viewports: [1280],
    states: ['nove abas principais após navegação'],
    excluded: ['viewports 320x640 e 768x1024', 'drawer aberto', 'modal aberto'],
  };
  const registrarScan = (key, request, resultado, findings = []) => {
    if (findings.length) diagnosticos[key] = findings;
    toRuntimeRecord(request, resultado);
    if (resultado.executionStatus !== 'completed' || !resultado.accessibility) {
      falhasOperacionais.push({
        state: key,
        executionStatus: resultado.executionStatus || 'unknown',
        operationError: resultado.operationError
          ? { code: resultado.operationError.code || null, stage: resultado.operationError.stage || null }
          : null,
      });
    }
    const accessibility = resultado.accessibility;
    resumos[key] = accessibility ? {
      executionStatus: resultado.executionStatus,
      engine: accessibility.engine,
      engineVersion: accessibility.engineVersion,
      state: accessibility.state,
      tags: accessibility.tags,
      counts: accessibility.counts,
      violations: accessibility.violations,
      incomplete: accessibility.incomplete,
    } : {
      executionStatus: resultado.executionStatus,
      state: 'unknown',
      counts: { violations: 0, incomplete: 0 },
      violations: [],
      incomplete: [],
    };
  };

  /* Medidas estendidas: o que o axe devolve como incompleto — contraste de
     texto sobre gradiente e nome acessível × texto visível. Os coletores
     rodam no navegador; a avaliação fica no Node (módulos da API A11Y).
     Achados são evidência da auditoria, não falhas de execução; erro de
     coleta é registrado em collectionErrors, sem derrubar a varredura. */
  const entradasGradiente = new Map();
  const entradasNome = new Map();
  const entradasNaoTextual = new Map();
  const errosMedidas = [];
  const coletarMedidas = async (onde, { gradiente = true, nomes = false, naoTextual = false } = {}) => {
    if (gradiente) {
      try {
        for (const item of await page.evaluate(collectGradientTextCandidates, {})) {
          entradasGradiente.set([item.selector, item.fg, item.backgroundImage].join('|'), item);
        }
      } catch (error) {
        errosMedidas.push({ onde, kind: 'gradient', error: String(error && error.name || 'Error') });
      }
    }
    if (nomes) {
      try {
        for (const item of await page.evaluate(collectNameCandidates, {})) {
          entradasNome.set([item.selector, item.accessibleName, item.visibleText].join('|'), item);
        }
      } catch (error) {
        errosMedidas.push({ onde, kind: 'name', error: String(error && error.name || 'Error') });
      }
    }
    if (naoTextual) {
      try {
        for (const item of await page.evaluate(collectRawCandidates, {})) {
          entradasNaoTextual.set([item.kind, item.selector, item.fg, item.bg, item.against || ''].join('|'), item);
        }
      } catch (error) {
        errosMedidas.push({ onde, kind: 'non-text', error: String(error && error.name || 'Error') });
      }
    }
  };

  /* Matriz responsiva autenticada: nove abas em 320px (mobile estreito),
     768px (tablet) e 1280px (desktop). */
  for (const width of VIEWPORTS) {
    await page.setViewportSize({ width, height: width === 320 ? 640 : width === 768 ? 1024 : 800 });
    for (const aba of ABAS) {
      await app.openTab(page, aba);
      await waitForTabStable(page, aba, simCtx.actions);
      const overflow = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        hasHorizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
          > document.documentElement.clientWidth + 1,
      }));
      if (overflow.hasHorizontalOverflow) overflowResponsivo.push({ aba, width, ...overflow });
      cobertura[`${aba}@${width}`] = await inspectUiCoverage(page, aba);
      if (width === 1280) screenReader[aba] = await collectScreenReaderAudit(page);
      if (width === 1280) await coletarMedidas(`${aba}@${width}`, { nomes: true, naoTextual: true });
      if (aba === 'inicio' && width === 320) {
        await simCtx.keyboard.tab();
        const focus = await simCtx.keyboard.inspectFocus();
        teclado[`${aba}@${width}`] = focus;
      }
      const request = requestAutenticado(page, `responsive-${width}-${aba}`);
      request.scenario = { id: `b7-responsive-${width}-${aba}` };
      const findings = [];
      const resultado = await runAlpha02(request, createAxeAdapter({ page, tags: DEFAULT_TAGS, onDiagnostic: (items) => findings.push(...items) }));
      registrarScan(`${aba}@${width}`, request, resultado, findings);
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });

  /* Matriz de temas (5 claros + 5 escuros) em 1280px, restrita à regra de
     contraste (wcag143) para manter o tempo de execução limitado. */
  const temaOriginal = await captureTheme(page);
  for (const tema of THEMES) {
    await applyTheme(page, tema);
    for (const aba of [...ABAS, 'menu']) {
      await app.openTab(page, aba);
      await waitForTabStable(page, aba, simCtx.actions);
      const request = requestAutenticado(page, `tema-${tema.key}-${aba}`, CONTRAST_RULE_TAGS);
      request.scenario = { id: `b7-tema-${tema.key}-${aba}` };
      const findings = [];
      const resultado = await runAlpha02(request, createAxeAdapter({ page, tags: CONTRAST_RULE_TAGS, onDiagnostic: (items) => findings.push(...items) }));
      const key = `tema:${tema.key}:${aba}@${THEME_SCAN_VIEWPORT}`;
      registrarScan(key, request, resultado, findings);
      temasA11y.push({ theme: tema.key, tab: aba, counts: resumos[key]?.counts || null });
      if (aba === 'inicio') await coletarMedidas(`tema:${tema.key}:inicio`);
    }
  }
  await restoreTheme(page, temaOriginal);

  reducedMotion = await inspectReducedMotion(page);



  /* Estados internos adicionais: drawer aberto e modal de novo lançamento.
     São varreduras autenticadas reais, além das nove abas. */
  const scanState = async (stateId) => {
    const request = requestAutenticado(page, stateId);
    request.scenario = { id: `b7-authenticated-state-${stateId}` };
    const findings = [];
    const resultado = await runAlpha02(request, createAxeAdapter({ page, tags: DEFAULT_TAGS, onDiagnostic: (items) => findings.push(...items) }));
    toRuntimeRecord(request, resultado);
    if (resultado.executionStatus !== 'completed' || !resultado.accessibility) {
      falhasOperacionais.push({
        state: stateId,
        executionStatus: resultado.executionStatus || 'unknown',
        operationError: resultado.operationError
          ? { code: resultado.operationError.code || null, stage: resultado.operationError.stage || null }
          : null,
      });
    }
    if (findings.length) diagnosticos[`state:${stateId}`] = findings;
    const accessibility = resultado.accessibility;
    resumos[`state:${stateId}`] = accessibility ? {
      executionStatus: resultado.executionStatus,
      engine: accessibility.engine,
      engineVersion: accessibility.engineVersion,
      state: accessibility.state,
      tags: accessibility.tags,
      counts: accessibility.counts,
      violations: accessibility.violations,
      incomplete: accessibility.incomplete,
    } : {
      executionStatus: resultado.executionStatus,
      state: 'unknown',
      counts: { violations: 0, incomplete: 0 },
      violations: [],
      incomplete: [],
    };
  };

  await app.openTab(page, 'inicio');
  await waitForTabStable(page, 'inicio', simCtx.actions);
  await app.ensureBankExists(page, fixtures.bank.name, fixtures.bank.initial);
  for (const width of VIEWPORTS) {
    await page.setViewportSize({ width, height: width === 320 ? 640 : width === 768 ? 1024 : 800 });
    await app.openTab(page, 'inicio');
    await waitForTabStable(page, 'inicio', simCtx.actions);

    await app.openTab(page, 'menu');
    await expect(page.locator('#viewMenu')).toHaveClass(/active/);
    await simCtx.actions.waitForStable('#viewMenu', { timeout: 5_000, stableFrames: 1, maxFrames: 20 });
    await scanState(`menu-dedicado@${width}`);
    await app.openTab(page, 'inicio');

    await app.openNewEntry(page, fixtures.bank.name);
    await expect(page.locator('#panelNovo')).toHaveClass(/open/);
    await simCtx.actions.waitForStable('#panelNovo', { timeout: 5_000, stableFrames: 1, maxFrames: 20 });
    await waitForTabStable(page, 'inicio', simCtx.actions);
    await scanState(`new-entry-modal-open@${width}`);
    if (width !== 1280) {
      await simCtx.keyboard.press('Escape');
      await expect(page.locator('#panelNovo')).not.toHaveClass(/open/);
    }
  }

  /* Diagnóstico do documento inteiro, excluindo o modal, para localizar
     violações externas sem expor texto visível ou markup da aplicação. */
  const diagnosticoContraste = await page.evaluate(async () => {
    const resumirRegras = (rules) => (rules || []).map((rule) => ({
      id: rule.id,
      impact: rule.impact || null,
      nodes: (rule.nodes || []).map((node) => ({
        target: node.target,
        checks: [...node.any, ...node.all, ...node.none].map((check) => ({
          id: check.id,
          message: check.message ?? null,
          data: check.data && {
            fgColor: check.data.fgColor ?? null,
            bgColor: check.data.bgColor ?? null,
            contrastRatio: check.data.contrastRatio ?? null,
            expectedContrastRatio: check.data.expectedContrastRatio ?? null,
            fontSize: check.data.fontSize ?? null,
            fontWeight: check.data.fontWeight ?? null,
          },
        })),
      })),
    }));
    const resumir = (resultado) => ({
      violations: resumirRegras(resultado.violations),
      incomplete: resumirRegras(resultado.incomplete),
      passesCount: (resultado.passes || []).length,
      inapplicableCount: (resultado.inapplicable || []).length,
    });
    const foraDoModal = await window.axe.run({ exclude: [['#panelNovo']] }, {
      runOnly: { type: 'rule', values: ['color-contrast'] },
    });
    const modal = await window.axe.run(document.querySelector('#panelNovo'), {
      runOnly: { type: 'rule', values: ['color-contrast'] },
    });
    return {
      state: 'new-entry-modal-open',
      rule: 'color-contrast',
      outsideModal: resumir(foraDoModal),
      modalOnly: resumir(modal),
    };
  });
  await testInfo.attach('diagnostico-contraste-documento.json', {
    body: JSON.stringify(diagnosticoContraste, null, 2),
    contentType: 'application/json',
  });
  console.log('[B7][CONTRASTE_DOCUMENTO] ' + JSON.stringify(diagnosticoContraste));
  await page.keyboard.press('Escape');
  await expect(page.locator('#panelNovo')).not.toHaveClass(/open/);

  const resultadosGradiente = evaluateGradientEntries([...entradasGradiente.values()]);
  const resultadosNome = evaluateNameEntries([...entradasNome.values()]);
  const resultadosNaoTextual = evaluateRaw([...entradasNaoTextual.values()]);
  const resumoGradiente = summarizeGradient(resultadosGradiente);
  const resumoNome = summarizeNames(resultadosNome);
  const resumoNaoTextual = summarizeNonText(resultadosNaoTextual);
  const medidasEstendidas = {
    schema: 'code-a11y-extended-measures/1.0',
    note: 'Resolve os incompletos do axe sobre gradiente (color-contrast) e nome×texto visível (label-content-name-mismatch), e mede contraste não textual (1.4.11). Achados são evidência da auditoria, não falhas de execução.',
    gradientText: { summary: resumoGradiente, results: resultadosGradiente },
    nameVisible: { summary: resumoNome, results: resultadosNome },
    nonTextContrast: { summary: resumoNaoTextual, results: resultadosNaoTextual },
    collectionErrors: errosMedidas,
  };
  const medidasJson = JSON.stringify(medidasEstendidas, null, 2);
  console.log('[B7][MEDIDAS_ESTENDIDAS] ' + JSON.stringify({
    gradientText: { total: resumoGradiente.total, conforme: resumoGradiente.conforme, achado: resumoGradiente.achado, inconclusivo: resumoGradiente.inconclusivo, minRatio: resumoGradiente.minRatio },
    nameVisible: { total: resumoNome.total, conforme: resumoNome.conforme, achado: resumoNome.achado, inconclusivo: resumoNome.inconclusivo },
    nonTextContrast: { total: resumoNaoTextual.total, conforme: resumoNaoTextual.conforme, achado: resumoNaoTextual.achado, inconclusivo: resumoNaoTextual.inconclusivo, minRatio: resumoNaoTextual.minRatio },
    collectionErrors: errosMedidas.length,
  }));

  const relatorioHtml = renderA11yHtmlReport({ summaries: resumos, diagnostics: diagnosticos, overflow: overflowResponsivo, coverage: cobertura, keyboard: teclado, reducedMotion, manualChecks, screenReader: { scope: screenReaderScope, tabs: screenReader } });
  const relatorioResumo = JSON.stringify(resumos, null, 2);
  const relatorioDiagnostico = JSON.stringify({ schema: 'code-a11y-findings/1.0', note: 'Violações são achados da auditoria, não falhas de execução. Seletores e dados de contraste são evidências técnicas; conteúdo HTML/textual dos nós não é coletado.', scans: diagnosticos }, null, 2);
  const matrizResponsiva = JSON.stringify({ widths: VIEWPORTS, responsiveScans: Object.keys(resumos).filter((key) => !key.startsWith('state:') && !key.startsWith('tema:') && key.includes('@')).length, themeScans: temasA11y.length, totalScans: Object.keys(resumos).length, overflow: overflowResponsivo, coverage: cobertura, keyboard: teclado, reducedMotion, manualChecks }, null, 2);
  const matrizCobertura = JSON.stringify(buildCoverageMatrix({
    tabs: ABAS,
    viewports: VIEWPORTS,
    coverage: cobertura,
    axeSummaries: resumos,
    screenReaderScope,
    screenReaderTabs: screenReader,
    keyboard: teclado,
    reducedMotion,
    manualChecks,
  }), null, 2);
  const contrasteJson = JSON.stringify(diagnosticoContraste, null, 2);
  const screenReaderJson = JSON.stringify({ schema: 'a11y-screen-reader-matrix/1.0', scope: screenReaderScope, tabs: screenReader }, null, 2);
  const matrizTemasJson = JSON.stringify({ schema: 'code-a11y-theme-matrix/1.0', viewport: THEME_SCAN_VIEWPORT, tags: CONTRAST_RULE_TAGS, summary: summarizeThemeScans(temasA11y), scans: temasA11y }, null, 2);
  const artifactDir = path.resolve(process.cwd(), 'e2e/.artifacts/a11y/authenticated');
  await fs.mkdir(artifactDir, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(artifactDir, 'relatorio-a11y.html'), relatorioHtml, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'axe-autenticado.json'), relatorioResumo, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'axe-diagnostico-detalhado.json'), relatorioDiagnostico, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'matriz-responsiva.json'), matrizResponsiva, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'diagnostico-contraste-documento.json'), contrasteJson, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'matriz-cobertura-a11y.json'), matrizCobertura, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'screen-reader-audit.json'), screenReaderJson, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'matriz-temas-a11y.json'), matrizTemasJson, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'medidas-estendidas-a11y.json'), medidasJson, 'utf8'),
  ]);
  await testInfo.attach('relatorio-a11y.html', { body: relatorioHtml, contentType: 'text/html' });
  await testInfo.attach('axe-autenticado.json', { body: relatorioResumo, contentType: 'application/json' });
  await testInfo.attach('axe-diagnostico-detalhado.json', { body: relatorioDiagnostico, contentType: 'application/json' });
  await testInfo.attach('matriz-responsiva.json', { body: matrizResponsiva, contentType: 'application/json' });
  await testInfo.attach('matriz-cobertura-a11y.json', { body: matrizCobertura, contentType: 'application/json' });
  await testInfo.attach('screen-reader-audit.json', { body: screenReaderJson, contentType: 'application/json' });
  await testInfo.attach('matriz-temas-a11y.json', { body: matrizTemasJson, contentType: 'application/json' });
  await testInfo.attach('medidas-estendidas-a11y.json', { body: medidasJson, contentType: 'application/json' });
  expect(falhasOperacionais, `falhas operacionais: ${JSON.stringify(falhasOperacionais)}`).toEqual([]);
  const achados = Object.entries(resumos).flatMap(([estado, resumo]) =>
    (resumo.violations || []).map((v) => ({ estado, ...v })));
  console.log('[B7][AUDITORIA_CONCLUIDA] ' + JSON.stringify({ scans: Object.keys(resumos).length, statesWithFindings: Object.keys(diagnosticos).length, violationRules: achados }));
  /* Violações são o produto da auditoria. Não reprovam a execução; apenas
     falhas operacionais e de integridade do cenário podem fazê-la falhar. */
});
