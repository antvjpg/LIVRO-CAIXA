'use strict';

/* C.O.D.E. — testes da retenção (Q8): prazos, classes, execução idempotente. */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  DIA_MS,
  RETENCAO_MS,
  OPERATIONAL_STATE_FILES,
  classeDoCaminho,
  planRetention,
  applyRetention,
} = require('./retention.cjs');

const AGORA = Date.parse('2026-12-08T12:00:00Z');
const entrada = (caminho, diasAtras, classe) => ({
  caminho,
  classe,
  modificadoEm: AGORA - diasAtras * DIA_MS,
});

test('prazos aprovados na Q8', () => {
  assert.equal(RETENCAO_MS['BRUTO-PRIVADO'], 7 * DIA_MS);
  assert.equal(RETENCAO_MS['DERIVADO-LOCAL'], 30 * DIA_MS);
  assert.equal(RETENCAO_MS['PUBLICAVEL-SANITIZADO'], 90 * DIA_MS);
  assert.equal(RETENCAO_MS['PROVENIENCIA'], 180 * DIA_MS);
  assert.equal(RETENCAO_MS.BACKUP, 30 * DIA_MS);
});

test('classeDoCaminho usa a subpasta e cai em derivado por padrão', () => {
  assert.equal(classeDoCaminho('e2e/.artifacts/bruto/x.json'), 'BRUTO-PRIVADO');
  assert.equal(classeDoCaminho('e2e/.artifacts/publicado/x.html'), 'PUBLICAVEL-SANITIZADO');
  assert.equal(classeDoCaminho('e2e/.artifacts/proveniencia/m.json'), 'PROVENIENCIA');
  assert.equal(classeDoCaminho('e2e/.artifacts/backups/b.zip'), 'BACKUP');
  assert.equal(classeDoCaminho('e2e/reports/CODE-relatorio.md'), 'DERIVADO-LOCAL');
  assert.equal(classeDoCaminho('e2e/.artifacts/test-results/trace.zip'), 'BRUTO-PRIVADO');
  assert.equal(classeDoCaminho('e2e/.artifacts/test-results/shot.png'), 'BRUTO-PRIVADO');
  assert.equal(classeDoCaminho('e2e/reports/html/index.html'), 'BRUTO-PRIVADO');
  assert.equal(classeDoCaminho('e2e/reports/results.json'), 'DERIVADO-LOCAL');
  assert.equal(classeDoCaminho('e2e/.artifacts/backups/run.zip'), 'BACKUP');
});

test('planRetention respeita o prazo de cada classe', () => {
  const plano = planRetention(
    [
      entrada('bruto/velho', 8, 'BRUTO-PRIVADO'),
      entrada('bruto/novo', 6, 'BRUTO-PRIVADO'),
      entrada('derivado/velho', 31, 'DERIVADO-LOCAL'),
      entrada('derivado/novo', 29, 'DERIVADO-LOCAL'),
      entrada('proveniencia/velho', 200, 'PROVENIENCIA'),
      entrada('desconhecido', 999, 'CLASSE-QUE-NAO-EXISTE'),
    ],
    { agora: AGORA }
  );
  assert.deepEqual(plano.expirar.map((e) => e.caminho), ['bruto/velho', 'derivado/velho', 'proveniencia/velho']);
  assert.deepEqual(plano.manter.map((e) => e.caminho), ['bruto/novo', 'derivado/novo', 'desconhecido']);
  assert.equal(plano.manter.find((e) => e.caminho === 'desconhecido').motivo, 'classe-desconhecida');
});

test('applyRetention apaga só o expirado, é idempotente e não lança', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'retencao-'));
  try {
    const velho = path.join(raiz, 'derivado', 'velho.txt');
    const novo = path.join(raiz, 'derivado', 'novo.txt');
    fs.mkdirSync(path.dirname(velho), { recursive: true });
    fs.writeFileSync(velho, 'velho');
    fs.writeFileSync(novo, 'novo');
    const antigo = new Date(AGORA - 40 * DIA_MS);
    fs.utimesSync(velho, antigo, antigo);

    const seco = applyRetention(raiz, { agora: AGORA, dryRun: true });
    assert.equal(seco.expirados, 1);
    assert.equal(seco.apagados, 0);
    assert.equal(fs.existsSync(velho), true);

    const real = applyRetention(raiz, { agora: AGORA });
    assert.equal(real.ok, true);
    assert.equal(real.apagados, 1);
    assert.equal(fs.existsSync(velho), false);
    assert.equal(fs.existsSync(novo), true);

    const denovo = applyRetention(raiz, { agora: AGORA });
    assert.equal(denovo.apagados, 0);
    assert.equal(denovo.expirados, 0);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('applyRetention preserves operational cache files when requested', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'retencao-cache-'));
  try {
    const cache = path.join(raiz, 'last-run.json');
    const trace = path.join(raiz, 'test-results', 'trace.zip');
    fs.mkdirSync(path.dirname(trace), { recursive: true });
    fs.writeFileSync(cache, '{}');
    fs.writeFileSync(trace, 'trace');
    const antigo = new Date(AGORA - 40 * DIA_MS);
    fs.utimesSync(cache, antigo, antigo);
    fs.utimesSync(trace, antigo, antigo);
    const r = applyRetention(raiz, { agora: AGORA, ignorar: OPERATIONAL_STATE_FILES });
    assert.equal(r.apagados, 1);
    assert.equal(fs.existsSync(cache), true);
    assert.equal(fs.existsSync(trace), false);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('applyRetention em raiz inexistente não falha', () => {
  const r = applyRetention('/caminho/que/nao/existe', { agora: AGORA });
  assert.equal(r.ok, true);
  assert.equal(r.examinados, 0);
});
