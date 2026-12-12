'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runBackupRetentionAsync, storageValido } = require('./retention-async.cjs');

const AGORA = Date.parse('2026-12-11T12:00:00Z');
const DIA = 24 * 60 * 60 * 1000;
const EXPIRADO = { caminho: 'backup-expirado', origemExpiradaEm: AGORA - 31 * DIA };
const VALIDO = { caminho: 'backup-valido', origemExpiradaEm: AGORA - DIA };

function storage({ backups = [EXPIRADO, VALIDO], remover = async () => true, verificar = async () => false, listar } = {}) {
  const chamadas = { remover: 0, verificar: 0 };
  return {
    chamadas,
    listBackups: listar || (async () => backups),
    removeBackup: async (item) => { chamadas.remover += 1; return remover(item); },
    verifyRemoval: async (item) => { chamadas.verificar += 1; return verificar(item); },
  };
}

test('C15 async executor confirms removal only after verification', async () => {
  const api = storage();
  const out = await runBackupRetentionAsync({ storage: api, agora: AGORA });
  assert.equal(out.ok, true);
  assert.equal(out.state, 'COMPLETO');
  assert.deepEqual(out.resultados.map((r) => r.resultado), ['removido', 'preservado']);
  assert.equal(api.chamadas.remover, 1);
  assert.equal(api.chamadas.verificar, 1);
});

test('C15 async executor is idempotent when the backup is already gone', async () => {
  const api = storage({ remover: async () => false, verificar: async () => false });
  const out = await runBackupRetentionAsync({ storage: api, agora: AGORA });
  assert.equal(out.ok, true);
  assert.equal(out.resultados[0].resultado, 'removido');
});

test('C15 async executor fails closed when removal is not confirmed', async () => {
  const api = storage({ remover: async () => true, verificar: async () => true });
  const out = await runBackupRetentionAsync({ storage: api, agora: AGORA });
  assert.equal(out.ok, false);
  assert.equal(out.state, 'CLEANUP_WARNING');
  assert.match(out.falhas[0].erro, /não verificada/);
});

test('C15 async executor treats storage errors as unconfirmed, never removed', async () => {
  const semLista = storage({ listar: async () => { throw new Error('API offline'); } });
  const primeiro = await runBackupRetentionAsync({ storage: semLista, agora: AGORA });
  assert.equal(primeiro.state, 'CLEANUP_WARNING');
  assert.match(primeiro.falhas[0].erro, /API offline/);

  const removeFalha = storage({ remover: async () => { throw new Error('403'); } });
  const segundo = await runBackupRetentionAsync({ storage: removeFalha, agora: AGORA });
  assert.equal(segundo.state, 'CLEANUP_WARNING');
  assert.match(segundo.falhas[0].erro, /403/);
  assert.equal(removeFalha.chamadas.verificar, 0, 'não verifica o que não foi removido');
});

test('C15 async executor times out a hanging operation', async () => {
  const api = storage({ verificar: () => new Promise(() => {}) });
  const out = await runBackupRetentionAsync({ storage: api, agora: AGORA, limiteMs: 25 });
  assert.equal(out.state, 'CLEANUP_WARNING');
  assert.match(out.falhas[0].erro, /timeout: verifyRemoval/);
});

test('C15 async executor rejects non-boolean verification results', async () => {
  for (const invalido of [undefined, null, 'presente', 0]) {
    const api = storage({ remover: async () => true, verificar: async () => invalido });
    const out = await runBackupRetentionAsync({ storage: api, agora: AGORA });
    assert.equal(out.ok, false, `verificação ${String(invalido)} não pode virar removido`);
    assert.equal(out.resultados.some((r) => r.resultado === 'removido'), false);
  }
  const remocaoInvalida = storage({ remover: async () => undefined, verificar: async () => false });
  const out = await runBackupRetentionAsync({ storage: remocaoInvalida, agora: AGORA });
  assert.equal(out.ok, false);
});

test('C15 async executor rechecks state after a timeout instead of repeating the delete', async () => {
  let remocoes = 0;
  const api = storage({ remover: () => { remocoes += 1; return new Promise(() => {}); }, verificar: async () => false });
  const out = await runBackupRetentionAsync({ storage: api, agora: AGORA, limiteMs: 25 });
  assert.equal(out.ok, true, 'DELETE pendente mas artifact ausente = removido indeterminado');
  assert.equal(out.resultados[0].requisicao, 'indeterminada', 'o timeout não é escondido');
  assert.equal(out.resultados[0].estadoFinal, 'ausente', 'a ausência foi confirmada depois');
  assert.equal(out.resultados[0].indeterminado, undefined, 'sem campo ambíguo legado');
  assert.equal(remocoes, 1, 'não repete a exclusão após timeout');

  const aindaPresente = storage({ remover: () => new Promise(() => {}), verificar: async () => true });
  const segundo = await runBackupRetentionAsync({ storage: aindaPresente, agora: AGORA, limiteMs: 25 });
  assert.equal(segundo.ok, false);
  assert.match(segundo.falhas[0].erro, /indeterminada/);
});

test('C15 async executor fails closed when verification throws after a successful delete', async () => {
  const api = storage({ remover: async () => true, verificar: async () => { throw new Error('API offline'); } });
  const out = await runBackupRetentionAsync({ storage: api, agora: AGORA });
  assert.equal(out.ok, false);
  assert.match(out.falhas[0].erro, /API offline/);
});

test('C15 async executor keeps dry-run side-effect free and rejects partial storage', async () => {
  const api = storage();
  const out = await runBackupRetentionAsync({ storage: api, agora: AGORA, dryRun: true });
  assert.deepEqual(out.resultados.map((r) => r.resultado), ['planejado', 'preservado']);
  assert.equal(api.chamadas.remover, 0);
  assert.equal(api.chamadas.verificar, 0);

  assert.equal(storageValido({ listBackups: () => [], removeBackup: () => true }), false);
  const parcial = await runBackupRetentionAsync({ storage: { listBackups: () => [] }, agora: AGORA });
  assert.equal(parcial.state, 'CLEANUP_WARNING');
});

test('C15-R04 consulta inválida ou com falha após timeout não vira sucesso', async () => {
  const semConfirmacao = storage({ remover: () => new Promise(() => {}), verificar: async () => undefined });
  const invalida = await runBackupRetentionAsync({ storage: semConfirmacao, agora: AGORA, limiteMs: 25 });
  assert.equal(invalida.ok, false);
  assert.match(invalida.falhas[0].erro, /verificação inválida/);

  const consultaFalha = storage({ remover: () => new Promise(() => {}), verificar: async () => { throw new Error('API offline'); } });
  const falha = await runBackupRetentionAsync({ storage: consultaFalha, agora: AGORA, limiteMs: 25 });
  assert.equal(falha.ok, false);
  assert.match(falha.falhas[0].erro, /API offline/);
});

test('C15-R02 v2 assíncrono preserva e alerta backups com data vazia ou booleana', async () => {
  const api = storage({ backups: [{ caminho: 'vazio', origemExpiradaEm: '' }, { caminho: 'bool', origemExpiradaEm: true }, EXPIRADO] });
  const out = await runBackupRetentionAsync({ storage: api, agora: AGORA });
  assert.equal(out.state, 'CLEANUP_WARNING');
  assert.equal(out.alertas.length, 2);
  assert.equal(out.resultados.find((r) => r.caminho === 'vazio').resultado, 'alerta');
  assert.equal(out.resultados.find((r) => r.caminho === 'bool').resultado, 'alerta');
  assert.equal(api.chamadas.remover, 1, 'só o backup realmente expirado é excluído');
});

test('C15-A02 lock local impede concorrência e é liberado pelo dono', () => {
  const { createFileLock } = require('./retention-async.cjs');
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-a11y-'));
  const dir = path.join(raiz, 'lock');
  try {
    const um = createFileLock({ dir, ownerId: 'um', agora: () => AGORA });
    const dois = createFileLock({ dir, ownerId: 'dois', agora: () => AGORA });
    assert.equal(um.acquire().adquirido, true);
    const negado = dois.acquire();
    assert.equal(negado.adquirido, false);
    assert.equal(negado.dono.ownerId, 'um');
    assert.equal(dois.release(), false, 'não libera lock de outro dono');
    assert.equal(um.release(), true);
    assert.equal(dois.acquire().adquirido, true);
    dois.release();

    const velho = createFileLock({ dir, ownerId: 'velho', ttlMs: 1, agora: () => AGORA });
    velho.acquire();
    const novo = createFileLock({ dir, ownerId: 'novo', agora: () => AGORA + 10 });
    assert.equal(novo.acquire().adquirido, true, 'lock expirado é recuperado');
    assert.equal(novo.release(), true);

    const preso = createFileLock({ dir, ownerId: 'vivo', agora: () => AGORA });
    preso.acquire();
    assert.equal(createFileLock({ dir, ownerId: 'outro', agora: () => AGORA + 1 }).acquire().adquirido, false, 'lock válido não é recuperado');
    preso.release();
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-A02 lock é liberado mesmo quando a execução lança', async () => {
  const { createFileLock } = require('./retention-async.cjs');
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-a11y-'));
  const dir = path.join(raiz, 'lock');
  try {
    const lock = createFileLock({ dir, ownerId: 'x' });
    const api = storage({ remover: () => { throw new Error('boom'); } });
    const out = await runBackupRetentionAsync({ storage: api, agora: AGORA, lock });
    assert.equal(out.state, 'CLEANUP_WARNING');
    assert.equal(createFileLock({ dir, ownerId: 'y' }).acquire().adquirido, true, 'lock liberado no finally');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-A01 cancelamento preserva backups não processados e é explícito', async () => {
  const controller = new AbortController();
  const api = storage({
    backups: [
      { caminho: 'a', origemExpiradaEm: AGORA - 40 * DIA },
      { caminho: 'b', origemExpiradaEm: AGORA - 40 * DIA },
      { caminho: 'c', origemExpiradaEm: AGORA - 40 * DIA },
    ],
    remover: async () => { controller.abort(); return true; },
    verificar: async () => false,
  });
  const out = await runBackupRetentionAsync({ storage: api, agora: AGORA, signal: controller.signal });
  assert.equal(out.state, 'CANCELADO');
  assert.equal(out.cancelado, true);
  assert.equal(out.ok, false, 'cancelamento não é sucesso silencioso');
  assert.equal(out.resultados.filter((r) => r.resultado === 'nao-processado').length, 2);
  assert.equal(api.chamadas.remover, 1, 'nada novo é excluído após o abort');

  const antes = new AbortController();
  antes.abort();
  const segundo = await runBackupRetentionAsync({ storage: storage(), agora: AGORA, signal: antes.signal });
  assert.equal(segundo.state, 'CANCELADO');
  assert.equal(segundo.resultados.every((r) => r.resultado === 'nao-processado'), true);
});
