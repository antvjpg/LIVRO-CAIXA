/* B7 (11/12/2026) — varredura A11Y autenticada com credenciais efêmeras.
 *
 * Reutiliza a sessão QA criada pela UI pelo fluxo E2E existente (sem GitHub
 * Secrets; a conta é excluída no teardown) e o axe-core já declarado. A saída
 * é minimizada dentro do navegador: só id de regra, impacto e contagem saem
 * da página. Sem violações não é aprovação; o teste apenas barra regressões
 * críticas/sérias no escopo declarado. */
'use strict';

const { test, expect } = require('@playwright/test');
const app = require('../../helpers/app');
const { resolveCredentials } = require('../../helpers/env');
const qa = require('../../helpers/qa-account');

const AXE_PATH = require.resolve('axe-core/axe.min.js');

test('B7: aba Início autenticada sem violações críticas/sérias de axe', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const creds = resolveCredentials();
  const sessao = await qa.ensureUiSession(page, creds);
  expect(sessao.status, `sessão QA: ${sessao.status}`).toBe('ok');

  await app.openTab(page, 'inicio');
  await page.waitForSelector('#viewInicio', { state: 'attached' });
  await page.addScriptTag({ path: AXE_PATH });

  /* Minimização dentro do navegador: nenhum HTML, texto de nó ou seletor
     atravessa para o processo Node ou para o artefato. */
  const resumo = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    const regras = (itens) => itens.map((v) => ({ id: String(v.id), impact: v.impact || null, count: (v.nodes || []).length }));
    return {
      violations: regras(r.violations),
      incomplete: regras(r.incomplete),
      inapplicable: (r.inapplicable || []).length,
      passes: (r.passes || []).length,
    };
  });

  await testInfo.attach('axe-autenticado.json', { body: JSON.stringify(resumo, null, 2), contentType: 'application/json' });

  const graves = resumo.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves, `violações graves: ${JSON.stringify(graves)}`).toEqual([]);
});
