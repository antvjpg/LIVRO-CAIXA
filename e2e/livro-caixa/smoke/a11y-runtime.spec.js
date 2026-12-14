/* B7 (11/12/2026) — varredura A11Y autenticada das abas principais.
 *
 * Reutiliza a sessão QA criada pela UI pelo fluxo E2E existente (sem GitHub
 * Secrets; a conta é excluída no teardown) e o axe-core já declarado. A saída
 * é minimizada dentro do navegador: só id de regra, impacto e contagem saem
 * da página. Sem violações não é aprovação; o teste barra regressões
 * de qualquer impacto nas abas varridas. */
'use strict';

const { test, expect } = require('@playwright/test');
const app = require('../../helpers/app');
const { resolveCredentials } = require('../../helpers/env');
const qa = require('../../helpers/qa-account');

const AXE_PATH = require.resolve('axe-core/axe.min.js');

/* Rotas públicas do menu lateral/bottom-nav (app.openTab). */
const ABAS = ['inicio', 'caixa', 'dashboard', 'pockets', 'cards', 'invest', 'goals', 'receivables', 'profile'];

test('B7: abas autenticadas sem violações de axe', async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  const creds = resolveCredentials();
  const sessao = await qa.ensureUiSession(page, creds);
  expect(sessao.status, `sessão QA: ${sessao.status}`).toBe('ok');
  await page.addScriptTag({ path: AXE_PATH });

  const resumos = {};
  for (const aba of ABAS) {
    await app.openTab(page, aba);
    /* switchTab marca body.tab-changing por ~240 ms durante a transição;
       esperar a transição terminar (e dois frames) substitui a espera fixa. */
    await page.waitForFunction(() => !document.body.classList.contains('tab-changing'));
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    /* Minimização dentro do navegador: nenhum HTML, texto de nó ou seletor
       atravessa para o processo Node ou para o artefato. */
    resumos[aba] = await page.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
      const regras = (itens) => itens.map((v) => ({ id: String(v.id), impact: v.impact || null, count: (v.nodes || []).length }));
      return {
        violations: regras(r.violations),
        incomplete: regras(r.incomplete),
        inapplicable: (r.inapplicable || []).length,
        passes: (r.passes || []).length,
      };
    });
  }

  await testInfo.attach('axe-autenticado.json', { body: JSON.stringify(resumos, null, 2), contentType: 'application/json' });

  const graves = Object.entries(resumos).flatMap(([aba, resumo]) => resumo.violations
    .map((v) => ({ aba, ...v })));
  expect(graves, `violações: ${JSON.stringify(graves)}`).toEqual([]);
});
