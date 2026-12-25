'use strict';

/* C.O.D.E. E2E — teste estático do workflow de cache.
 * Garante no YAML o que a decisão de cache assume: namespace versionado,
 * SHA nas chaves, decisão sem runId e PR fora do cache seletivo. */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const yaml = fs.readFileSync(path.join(__dirname, '..', '..', '.github', 'workflows', 'code-e2e.yml'), 'utf8');
const linhas = yaml.split('\n');

function bloco(inicio, fim) {
  const i = yaml.indexOf(inicio);
  const j = yaml.indexOf(fim);
  assert.ok(i >= 0 && j > i, `bloco "${inicio}" .. "${fim}" não encontrado`);
  return yaml.slice(i, j);
}

test('restore e save usam namespace versionado e chave com SHA', () => {
  const comSha = linhas.filter((l) => l.includes('coded-e2e-v2-') && l.includes('github.sha'));
  assert.ok(comSha.length >= 3, `esperava chave, restore-keys e save com SHA; encontrei ${comSha.length}`);
  assert.ok(
    linhas.some((l) => l.trim().startsWith('key: coded-e2e-v2-') && l.includes('github.run_attempt')),
    'chave sem run_attempt'
  );
});

test('decisão usa o script testável e não compara runId', () => {
  const decisao = bloco('Fase 1 — Infra: decidir modo de execução', 'Fase 1 — Infra: preparar flags do Playwright');
  assert.match(decisao, /cache-decision\.cjs/);
  assert.doesNotMatch(decisao, /runId|run_id/);
});

test('pull request não restaura nem salva estado seletivo', () => {
  const restore = bloco('Fase 1 — Infra: restaurar estado anterior do Playwright', 'Fase 1 — Infra: decidir modo de execução');
  assert.match(restore, /if: github\.event_name != 'pull_request'/);
  const save = bloco('Fase 3 — Cache: salvar estado atual', 'uses: actions/cache/save');
  assert.match(save, /if: always\(\) && github\.event_name != 'pull_request'/);
});

test('metadado é regravado por script a cada run', () => {
  assert.match(yaml, /cache-meta\.cjs/);
});
