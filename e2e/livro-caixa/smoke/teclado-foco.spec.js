/* B7 (12/12/2026) — teclado e foco.
 *
 * Convencional: ordem de foco, indicador visível, foco entra no modal e Esc
 * fecha. Não convencional: Shift+Tab (ordem reversa) e prefers-reduced-motion
 * (a navegação por teclado não pode depender de animação). Registra evidência
 * minimizada (tag/id/indicador), sem texto da página. Roda no CI ubuntu. */
'use strict';

const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');
const code = require('../../api.cjs');
const app = code.helpers.app;
const { resolveCredentials } = code.helpers.env;
const qa = code.helpers.qaAccount;
const { fixtures } = code.fixtures.loadFixture('base');
const { renderA11yHtmlReport } = require('../../a11y/core/render-html-report.cjs');
const ABAS = ['inicio', 'caixa', 'dashboard', 'pockets', 'cards', 'invest', 'goals', 'receivables', 'profile'];

async function publicarEvidencia(testInfo, nome, payload) {
  const body = JSON.stringify(payload, null, 2);
  await testInfo.attach(nome, { body, contentType: 'application/json' });
  const dir = path.resolve(process.cwd(), 'e2e/.artifacts/a11y/authenticated');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, nome), body, 'utf8');
}

async function sessaoPronta(page) {
  const creds = resolveCredentials();
  const sessao = await qa.ensureUiSession(page, creds);
  expect(sessao.status, `sessão QA: ${sessao.status}`).toBe('ok');
  await app.waitForDataReady(page);
  await expect(page.locator('#syncOverlay')).toBeHidden({ timeout: 30_000 });
  await app.openTab(page, 'inicio');
}

function lerFoco(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return { tag: 'BODY' };
    const cs = getComputedStyle(el);
    const larguraOutline = parseFloat(cs.outlineWidth) || 0;
    const indicador = (cs.outlineStyle !== 'none' && larguraOutline > 0) || cs.boxShadow !== 'none';
    return {
      tag: el.tagName,
      id: el.id || null,
      indicador,
      visivel: Boolean(el.offsetWidth || el.offsetHeight || el.getClientRects().length),
    };
  });
}

/* blur() não redefine o ponto de partida da navegação sequencial por Tab.
   Foca temporariamente o body (tabindex=-1) para que cada aba comece a
   medição do mesmo ponto, sem acrescentar um alvo Tab à interface. */
async function resetarPontoNavegacao(page) {
  return page.evaluate(() => {
    const body = document.body;
    const tabindexOriginal = body.getAttribute('tabindex');
    body.setAttribute('tabindex', '-1');
    body.focus({ preventScroll: true });
    const resetado = document.activeElement === body;
    if (tabindexOriginal === null) body.removeAttribute('tabindex');
    else body.setAttribute('tabindex', tabindexOriginal);
    return resetado;
  });
}

async function contarAlvosFocaveisVisiveis(page) {
  return page.evaluate(() => {
    const selector = [
      'a[href]', 'area[href]',
      'input:not([disabled]):not([type="hidden"])',
      'select:not([disabled])', 'textarea:not([disabled])',
      'button:not([disabled])', 'iframe', 'object', 'embed',
      '[contenteditable="true"]', '[tabindex]:not([tabindex="-1"])',
    ].join(',');
    return [...document.querySelectorAll(selector)].filter((el) => {
      const style = getComputedStyle(el);
      return Boolean(el.getClientRects().length)
        && style.visibility !== 'hidden'
        && style.display !== 'none'
        && !el.closest('[hidden], [inert], [aria-hidden="true"]');
    }).length;
  });
}

test('B7: teclado e foco nas nove abas (Tab e Shift+Tab)', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await sessaoPronta(page);

  const porAba = {};
  for (const aba of ABAS) {
    await app.openTab(page, aba);
    await page.waitForFunction((tab) => {
      const view = document.getElementById('view' + tab.charAt(0).toUpperCase() + tab.slice(1));
      return !document.body.classList.contains('tab-changing') && !!view && view.classList.contains('active');
    }, aba, { polling: 'raf', timeout: 10_000 });
    const pontoInicialResetado = await resetarPontoNavegacao(page);
    expect(pontoInicialResetado, `ponto inicial de foco não pôde ser redefinido na aba ${aba}`).toBe(true);
    const alvosFocaveisVisiveis = await contarAlvosFocaveisVisiveis(page);
    await page.keyboard.press('Tab');
    const primeiro = await lerFoco(page);
    await page.keyboard.press('Tab');
    const segundo = await lerFoco(page);
    await page.keyboard.press('Shift+Tab');
    const reverso = await lerFoco(page);
    const reversoRetornaAoPrimeiro = primeiro.tag === reverso.tag && primeiro.id === reverso.id;
    const focosVerificados = [primeiro, segundo, reverso];
    const findings = focosVerificados
      .filter((f) => f.tag === 'BODY' || !f.visivel || !f.indicador)
      .map((f) => ({ type: f.tag === 'BODY' ? 'no_focus_target' : !f.visivel ? 'focus_not_visible' : 'focus_indicator_missing', target: f.id || f.tag }));
    if (!reversoRetornaAoPrimeiro) findings.push({ type: 'shift_tab_order_mismatch', target: reverso.id || reverso.tag });
    porAba[aba] = {
      tab: primeiro,
      secondTab: segundo,
      shiftTab: reverso,
      reverseMatchesFirst: reversoRetornaAoPrimeiro,
      focusStartReset: pontoInicialResetado,
      visibleFocusableTargets: alvosFocaveisVisiveis,
      findings,
      status: 'OBSERVED_NOT_CERTIFIED',
    };
  }
  await publicarEvidencia(testInfo, 'a11y-keyboard.json', {
    schema: 'code-a11y-keyboard/1.0', tabs: porAba,
    note: 'Achados de teclado são evidências A11Y; não reprovam a execução.',
  });
});

test('B7: modal contém foco, fecha com Esc e restaura o gatilho', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await sessaoPronta(page);
  await app.ensureBankExists(page, fixtures.bank.name, fixtures.bank.initial);

  const gatilho = page.locator('#fabAdd');
  await gatilho.focus();
  await app.openNewEntry(page, fixtures.bank.name);
  await expect(page.locator('#panelNovo')).toHaveClass(/open/);

  const dentro = async () => page.evaluate(() => document.getElementById('panelNovo')?.contains(document.activeElement) === true);
  const entrou = await page.waitForFunction(
    () => document.getElementById('panelNovo')?.contains(document.activeElement) === true,
    null,
    { polling: 'raf', timeout: 1_500 },
  ).then(() => true).catch(() => false);
  const focoInicial = await lerFoco(page);

  /* Também cobre o caso data-no-autofocus: o próprio painel recebe foco.
     Shift+Tab a partir da raiz do diálogo deve ir ao último controle interno,
     nunca escapar para o conteúdo de fundo. */
  await page.locator('#panelNovo').focus();
  await page.keyboard.press('Shift+Tab');
  const raizContida = await dentro();


  const contencao = [];
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Tab');
    contencao.push(await dentro());
  }
  const contencaoReversa = [];
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Shift+Tab');
    contencaoReversa.push(await dentro());
  }
  await testInfo.attach('modal-foco.json', { body: JSON.stringify({ entrou, contencao, contencaoReversa }, null, 2), contentType: 'application/json' });



  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#panelNovo.open'), null, { timeout: 5_000 }).catch(() => false);
  const modalFechou = !(await page.locator('#panelNovo').evaluate((el) => el.classList.contains('open')));
  const focoRetornou = await gatilho.evaluate((el) => document.activeElement === el);
  await publicarEvidencia(testInfo, 'a11y-modal-keyboard.json', { entrou, focoInicial, raizContida, contencao, contencaoReversa, modalFechou, focoRetornou, status: 'OBSERVED_NOT_CERTIFIED', note: 'Achados de foco e Escape não reprovam a execução.' });
});

test('B7: teclado funciona com movimento reduzido', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await sessaoPronta(page);
  await page.keyboard.press('Tab');
  const foco = await lerFoco(page);
  await publicarEvidencia(testInfo, 'a11y-reduced-motion-keyboard.json', { preference: 'reduce', focus: foco, status: 'OBSERVED_NOT_CERTIFIED' });

  /* O job usa --workers=1: esta etapa consolida as evidências B7 no HTML final. */
  const dir = path.resolve(process.cwd(), 'e2e/.artifacts/a11y/authenticated');
  const [summaryRaw, diagnosticRaw, matrixRaw, keyboardRaw, modalRaw, reducedKeyboardRaw, screenReaderRaw] = await Promise.all([
    fs.readFile(path.join(dir, 'axe-autenticado.json'), 'utf8'),
    fs.readFile(path.join(dir, 'axe-diagnostico-detalhado.json'), 'utf8'),
    fs.readFile(path.join(dir, 'matriz-responsiva.json'), 'utf8'),
    fs.readFile(path.join(dir, 'a11y-keyboard.json'), 'utf8'),
    fs.readFile(path.join(dir, 'a11y-modal-keyboard.json'), 'utf8'),
    fs.readFile(path.join(dir, 'a11y-reduced-motion-keyboard.json'), 'utf8'),
    fs.readFile(path.join(dir, 'screen-reader-audit.json'), 'utf8').catch(() => JSON.stringify({ tabs: {} })),
  ]);
  const diagnostics = JSON.parse(diagnosticRaw);
  const matrix = JSON.parse(matrixRaw);
  const keyboard = JSON.parse(keyboardRaw);
  const modal = JSON.parse(modalRaw);
  const reducedKeyboard = JSON.parse(reducedKeyboardRaw);
  const screenReader = JSON.parse(screenReaderRaw);
  const keyboardSummary = Object.fromEntries(Object.entries(keyboard.tabs || {}).map(([tab, item]) => [tab, {
    tag: item.tab?.tag || 'BODY', id: item.tab?.id || null,
    visible: item.tab?.visivel === true, indicator: item.tab?.indicador === true,
    findings: item.findings || [],
  }]));
  keyboardSummary.reducedMotion = {
    tag: reducedKeyboard.focus?.tag || 'BODY', id: reducedKeyboard.focus?.id || null,
    visible: reducedKeyboard.focus?.visivel === true, indicator: reducedKeyboard.focus?.indicador === true,
    findings: [
      ...(reducedKeyboard.focus?.tag === 'BODY' ? [{ type: 'no_focus_target' }] : []),
      ...(reducedKeyboard.focus?.visivel === false ? [{ type: 'focus_not_visible' }] : []),
      ...(reducedKeyboard.focus?.indicador === false ? [{ type: 'focus_indicator_missing' }] : []),
    ],
  };
  keyboardSummary.modal = {
    tag: modal.focoInicial?.tag || 'BODY',
    id: modal.focoInicial?.id || null,
    visible: modal.focoInicial?.visivel === true,
    indicator: modal.focoInicial?.indicador === true,
    findings: [
      ...(!modal.entrou ? [{ type: 'focus_not_entered', target: modal.focoInicial?.id || modal.focoInicial?.tag || 'unknown' }] : []),
      ...(!modal.raizContida ? [{ type: 'focus_escape_shift_tab' }] : []),
      ...((modal.contencao || []).some((value) => !value) ? [{ type: 'focus_escape_tab' }] : []),
      ...((modal.contencaoReversa || []).some((value) => !value) ? [{ type: 'focus_escape_shift_tab' }] : []),
      ...(!modal.modalFechou ? [{ type: 'escape_did_not_close' }] : []),
      ...(!modal.focoRetornou ? [{ type: 'focus_not_restored' }] : []),
    ],
  };
  /* A matriz é consolidada somente após a coleta independente das nove abas. */
  const coverageMatrixPath = path.join(dir, 'matriz-cobertura-a11y.json');
  const coverageMatrix = JSON.parse(await fs.readFile(coverageMatrixPath, 'utf8'));
  coverageMatrix.keyboard = {
    status: Object.keys(keyboard.tabs || {}).length === ABAS.length ? 'OBSERVED' : 'PARTIAL',
    expectedTabs: ABAS.length,
    observedTabs: Object.keys(keyboard.tabs || {}).length,
    scope: 'nove abas principais; Tab e Shift+Tab',
    tabs: keyboardSummary,
  };
  await fs.writeFile(coverageMatrixPath, JSON.stringify(coverageMatrix, null, 2), 'utf8');
  await testInfo.attach('matriz-cobertura-a11y-consolidada.json', {
    body: JSON.stringify(coverageMatrix, null, 2), contentType: 'application/json',
  });

  const html = renderA11yHtmlReport({
    summaries: JSON.parse(summaryRaw), diagnostics: diagnostics.scans || {},
    overflow: matrix.overflow || [], coverage: matrix.coverage || {},
    keyboard: keyboardSummary, reducedMotion: matrix.reducedMotion || null,
    manualChecks: matrix.manualChecks || [],
    screenReader,
  });
  await fs.writeFile(path.join(dir, 'relatorio-a11y.html'), html, 'utf8');
  await testInfo.attach('relatorio-a11y-consolidado.html', { body: html, contentType: 'text/html' });
});
