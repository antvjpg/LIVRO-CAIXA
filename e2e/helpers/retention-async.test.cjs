'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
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
