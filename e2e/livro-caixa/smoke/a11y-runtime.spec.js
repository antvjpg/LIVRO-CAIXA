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
const app = require('../../helpers/app');
const { resolveCredentials } = require('../../helpers/env');
const qa = require('../../helpers/qa-account');
const { fixtures } = require('../../fixtures/fixtures');
const { runAlpha02 } = require('../../a11y/caller.cjs');
const { createAxeAdapter, DEFAULT_TAGS } = require('../../a11y/adapters/axe-adapter.cjs');
const { buildRequest, toRuntimeRecord } = require('../../a11y/runtime/axe-runner.cjs');
const { renderA11yHtmlReport } = require('../../a11y/core/render-html-report.cjs');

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

test('B7: auditoria A11Y autenticada', async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  const creds = resolveCredentials();
  const sessao = await qa.ensureUiSession(page, creds);
  expect(sessao.status, `sessão QA: ${sessao.status}`).toBe('ok');

  const resumos = {};
  const diagnosticos = {};
  const falhasOperacionais = [];
  const overflowResponsivo = [];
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

  /* Matriz responsiva autenticada: nove abas em 320px (mobile estreito),
     768px (tablet) e 1280px (desktop). */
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
      const findings = [];
      const resultado = await runAlpha02(request, createAxeAdapter({ page, tags: DEFAULT_TAGS, onDiagnostic: (items) => findings.push(...items) }));
      registrarScan(`${aba}@${width}`, request, resultado, findings);
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 });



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

  const relatorioHtml = renderA11yHtmlReport({ summaries: resumos, diagnostics: diagnosticos, overflow: overflowResponsivo });
  const relatorioResumo = JSON.stringify(resumos, null, 2);
  const relatorioDiagnostico = JSON.stringify({ schema: 'code-a11y-findings/1.0', note: 'Violações são achados da auditoria, não falhas de execução. Seletores e dados de contraste são evidências técnicas; conteúdo HTML/textual dos nós não é coletado.', scans: diagnosticos }, null, 2);
  const matrizResponsiva = JSON.stringify({ widths: [320, 768, 1280], scans: Object.keys(resumos).filter((key) => key.includes('@')).length, overflow: overflowResponsivo }, null, 2);
  const contrasteJson = JSON.stringify(diagnosticoContraste, null, 2);
  const artifactDir = path.resolve(process.cwd(), 'e2e/.artifacts/a11y/authenticated');
  await fs.mkdir(artifactDir, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(artifactDir, 'relatorio-a11y.html'), relatorioHtml, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'axe-autenticado.json'), relatorioResumo, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'axe-diagnostico-detalhado.json'), relatorioDiagnostico, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'matriz-responsiva.json'), matrizResponsiva, 'utf8'),
    fs.writeFile(path.join(artifactDir, 'diagnostico-contraste-documento.json'), contrasteJson, 'utf8'),
  ]);
  await testInfo.attach('relatorio-a11y.html', { body: relatorioHtml, contentType: 'text/html' });
  await testInfo.attach('axe-autenticado.json', { body: relatorioResumo, contentType: 'application/json' });
  await testInfo.attach('axe-diagnostico-detalhado.json', { body: relatorioDiagnostico, contentType: 'application/json' });
  await testInfo.attach('matriz-responsiva.json', { body: matrizResponsiva, contentType: 'application/json' });
  expect(overflowResponsivo, `overflow horizontal: ${JSON.stringify(overflowResponsivo)}`).toEqual([]);
  expect(falhasOperacionais, `falhas operacionais: ${JSON.stringify(falhasOperacionais)}`).toEqual([]);
  const achados = Object.entries(resumos).flatMap(([estado, resumo]) =>
    (resumo.violations || []).map((v) => ({ estado, ...v })));
  console.log('[B7][AUDITORIA_CONCLUIDA] ' + JSON.stringify({ scans: Object.keys(resumos).length, statesWithFindings: Object.keys(diagnosticos).length, violationRules: achados }));
  /* Violações são o produto da auditoria. Não reprovam a execução; apenas
     falhas operacionais e de integridade do cenário podem fazê-la falhar. */
});
