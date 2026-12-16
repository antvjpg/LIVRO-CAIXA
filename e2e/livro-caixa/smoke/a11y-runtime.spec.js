/* B7 (11/12/2026) — varredura A11Y autenticada das abas principais.
 *
 * Reutiliza a sessão QA criada pela UI pelo fluxo E2E existente (sem GitHub
 * Secrets; a conta é excluída no teardown). A coleta autenticada percorre
 * Caller → Core → Adapter axe-core usando a Page emprestada pelo fixture.
 * A saída é minimizada pelo adapter: somente regra, impacto e contagem saem
 * da página. Sem violações não é aprovação; o estado permanece unknown.
 */
'use strict';

const { test, expect } = require('@playwright/test');
const app = require('../../helpers/app');
const { resolveCredentials } = require('../../helpers/env');
const qa = require('../../helpers/qa-account');
const { fixtures } = require('../../fixtures/fixtures');
const { runAlpha02 } = require('../../a11y/caller.cjs');
const { createAxeAdapter, DEFAULT_TAGS } = require('../../a11y/adapters/axe-adapter.cjs');
const { buildRequest, toRuntimeRecord } = require('../../a11y/runtime/axe-runner.cjs');

/* Rotas públicas do menu lateral/bottom-nav (app.openTab). */
const ABAS = ['inicio', 'caixa', 'dashboard', 'pockets', 'cards', 'invest', 'goals', 'receivables', 'profile'];

function requestAutenticado(page, aba) {
  const target = new URL(page.url());
  target.search = '';
  target.hash = '';
  const request = buildRequest(target.href, DEFAULT_TAGS);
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

test('B7: abas autenticadas sem violações de axe', async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  const creds = resolveCredentials();
  const sessao = await qa.ensureUiSession(page, creds);
  expect(sessao.status, `sessão QA: ${sessao.status}`).toBe('ok');

  const resumos = {};
  const falhasOperacionais = [];
  const overflowResponsivo = [];
  const registrarScan = (key, request, resultado) => {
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

  /* Matriz responsiva autenticada: nove abas em 320px (mobile estreito) e
     768px (tablet). 1280px continua coberto pelo loop-base abaixo. */
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: width === 320 ? 640 : width === 768 ? 1024 : 800 });
    for (const aba of ABAS) {
      await app.openTab(page, aba);
      await page.waitForFunction(() => !document.body.classList.contains('tab-changing'));
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const overflow = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        hasHorizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
          > document.documentElement.clientWidth + 1,
      }));
      if (overflow.hasHorizontalOverflow) overflowResponsivo.push({ aba, width, ...overflow });
      const request = requestAutenticado(page, `responsive-${width}-${aba}`);
      request.scenario = { id: `b7-responsive-${width}-${aba}` };
      const resultado = await runAlpha02(request, createAxeAdapter({ page, tags: DEFAULT_TAGS }));
      registrarScan(`${aba}@${width}`, request, resultado);
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });



  /* Estados internos adicionais: drawer aberto e modal de novo lançamento.
     São varreduras autenticadas reais, além das nove abas. */
  const scanState = async (stateId) => {
    const request = requestAutenticado(page, stateId);
    request.scenario = { id: `b7-authenticated-state-${stateId}` };
    const resultado = await runAlpha02(request, createAxeAdapter({ page, tags: DEFAULT_TAGS }));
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
  await page.locator('#btnOpenDrawer').click();
  await expect(page.locator('#appDrawerOverlay')).toHaveClass(/is-open/);
  await page.waitForFunction(() => !document.body.classList.contains('tab-changing'));
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await scanState('drawer-open');
  await page.locator('[data-close-drawer]').click();
  await expect(page.locator('#appDrawerOverlay')).not.toHaveClass(/is-open/);

  await app.ensureBankExists(page, fixtures.bank.name, fixtures.bank.initial);
  await app.openNewEntry(page, fixtures.bank.name);
  await expect(page.locator('#panelNovo')).toHaveClass(/open/);
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await scanState('new-entry-modal-open');

  /* Diagnóstico do documento inteiro, excluindo o modal, para localizar
     violações externas sem expor texto visível ou markup da aplicação. */
  const diagnosticoContraste = await page.evaluate(async () => {
    const resumir = (resultado) => resultado.violations.map((rule) => ({
      id: rule.id,
      impact: rule.impact,
      nodes: rule.nodes.map((node) => ({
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
    const [foraDoModal, modal] = await Promise.all([
      window.axe.run({ exclude: [['#panelNovo']] }, {
        runOnly: { type: 'rule', values: ['color-contrast'] },
      }),
      window.axe.run(document.querySelector('#panelNovo'), {
        runOnly: { type: 'rule', values: ['color-contrast'] },
      }),
    ]);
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

  await testInfo.attach('axe-autenticado.json', { body: JSON.stringify(resumos, null, 2), contentType: 'application/json' });

  await testInfo.attach('matriz-responsiva.json', { body: JSON.stringify({ widths: [320, 768, 1280], scans: Object.keys(resumos).filter((key) => key.includes('@')).length, overflow: overflowResponsivo }, null, 2), contentType: 'application/json' });
  expect(overflowResponsivo, `overflow horizontal: ${JSON.stringify(overflowResponsivo)}`).toEqual([]);
  expect(falhasOperacionais, `falhas operacionais: ${JSON.stringify(falhasOperacionais)}`).toEqual([]);
  const graves = Object.entries(resumos).flatMap(([aba, resumo]) => resumo.violations
    .map((v) => ({ aba, ...v })));
  expect(graves, `violações: ${JSON.stringify(graves)}`).toEqual([]);
});
