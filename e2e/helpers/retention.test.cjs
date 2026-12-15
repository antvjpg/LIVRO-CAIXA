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
  RETENTION_POLICY_VERSION,
  MAX_ARTIFACT_BYTES,
  MAX_RUN_BYTES,
  OPERATIONAL_STATE_FILES,
  checkRetentionLimits,
  planBackupExpiry,
  validarOrigemExpiradaEm,
  applyBackupRetention,
  filterRestorable,
  classeDoCaminho,
  planRetention,
  applyRetention,
  utcDay,
  storageExternoValido,
  runDailyRetention,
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
  assert.equal(RETENCAO_MS['PROVENIENCIA'], 30 * DIA_MS);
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
      entrada('proveniencia/velho', 31, 'PROVENIENCIA'),
      entrada('proveniencia/novo', 29, 'PROVENIENCIA'),
      entrada('publicado/velho', 91, 'PUBLICAVEL-SANITIZADO'),
      entrada('publicado/novo', 89, 'PUBLICAVEL-SANITIZADO'),
      entrada('desconhecido', 999, 'CLASSE-QUE-NAO-EXISTE'),
    ],
    { agora: AGORA }
  );
  assert.deepEqual(plano.expirar.map((e) => e.caminho), ['bruto/velho', 'derivado/velho', 'proveniencia/velho', 'publicado/velho']);
  assert.deepEqual(plano.manter.map((e) => e.caminho), ['bruto/novo', 'derivado/novo', 'proveniencia/novo', 'publicado/novo', 'desconhecido']);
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

test('C15 formaliza a versão e os limites aprovados', () => {
  assert.equal(RETENTION_POLICY_VERSION, 'B6-RETENTION-1.0.0');
  assert.equal(MAX_ARTIFACT_BYTES, 10 * 1024 * 1024);
  assert.equal(MAX_RUN_BYTES, 50 * 1024 * 1024);
});

test('C15 limites por artefato e agregado são reportados sem apagar', () => {
  const ok = checkRetentionLimits([{ caminho: 'a', bytes: 10 }, { caminho: 'b', bytes: 20 }]);
  assert.equal(ok.ok, true);
  assert.equal(ok.totalBytes, 30);

  const grande = checkRetentionLimits([{ caminho: 'grande', bytes: MAX_ARTIFACT_BYTES + 1 }]);
  assert.equal(grande.ok, false);
  assert.deepEqual(grande.oversized, ['grande']);

  const agregado = checkRetentionLimits(
    Array.from({ length: 6 }, (_, i) => ({ caminho: `a${i}`, bytes: 9 * 1024 * 1024 }))
  );
  assert.equal(agregado.ok, false);
  assert.equal(agregado.aggregateExceeded, true);
  assert.deepEqual(agregado.oversized, []);
});

test('C15 backup fica indisponível com a origem e expira em até 30 dias', () => {
  const origem = AGORA - 5 * DIA_MS;
  const antes = planBackupExpiry([{ caminho: 'backup/a', origemExpiradaEm: origem }], { agora: AGORA });
  assert.equal(antes[0].disponivel, false);
  assert.equal(antes[0].expirar, false);
  assert.equal(antes[0].expiraEm, origem + 30 * DIA_MS);

  const depois = planBackupExpiry([{ caminho: 'backup/a', origemExpiradaEm: origem }], { agora: origem + 31 * DIA_MS });
  assert.equal(depois[0].expirar, true);

  const semOrigem = planBackupExpiry([{ caminho: 'backup/b' }], { agora: AGORA });
  assert.equal(semOrigem[0].disponivel, true);
  assert.equal(semOrigem[0].expirar, false);
});

test('C15 restauração filtra expirados antes de disponibilizar', () => {
  const entradas = [
    { caminho: 'a', modificadoEm: AGORA - 1 * DIA_MS },
    { caminho: 'b', modificadoEm: AGORA - 40 * DIA_MS },
    { caminho: 'c', modificadoEm: AGORA - 1 * DIA_MS },
  ];
  const filtro = filterRestorable(entradas, { agora: AGORA, expirados: ['c'] });
  assert.deepEqual(filtro.restauraveis.map((e) => e.caminho), ['a']);
  assert.deepEqual(filtro.bloqueados.map((e) => e.caminho), ['b', 'c']);
  assert.equal(filtro.bloqueados.every((e) => e.motivo === 'prazo' || e.motivo === 'expirado'), true);
});

test('C15 executor remove backup expirado, preserva válido e é idempotente', () => {
  const backups = [
    { caminho: 'a', origemExpiradaEm: AGORA - 31 * DIA_MS },
    { caminho: 'b', origemExpiradaEm: AGORA - 1 * DIA_MS },
    { caminho: 'c' },
  ];
  const store = new Set(['a', 'b', 'c']);
  const remove = (item) => {
    store.delete(item.caminho);
    return !store.has(item.caminho);
  };
  const first = applyBackupRetention(backups, { agora: AGORA, remove });
  assert.equal(first.ok, true);
  assert.equal(first.state, 'COMPLETO');
  assert.deepEqual(first.resultados.map((r) => r.resultado), ['removido', 'preservado', 'preservado']);
  assert.equal(store.has('a'), false);
  assert.equal(store.has('b'), true);
  const second = applyBackupRetention(backups, { agora: AGORA, remove });
  assert.equal(second.ok, true);
  assert.equal(store.has('b'), true);
});

test('C15 executor nunca declara sucesso sem confirmação', () => {
  const backups = [{ caminho: 'a', origemExpiradaEm: AGORA - 31 * DIA_MS }];
  const indisponivel = applyBackupRetention(backups, { agora: AGORA, remove: () => { throw new Error('storage offline'); } });
  assert.equal(indisponivel.ok, false);
  assert.equal(indisponivel.state, 'CLEANUP_WARNING');
  assert.equal(indisponivel.falhas[0].erro, 'storage offline');

  const negado = applyBackupRetention(backups, { agora: AGORA, remove: () => false });
  assert.equal(negado.ok, false);
  assert.match(negado.falhas[0].erro, /não confirmada/);

  const parcial = applyBackupRetention(
    [{ caminho: 'a', origemExpiradaEm: AGORA - 31 * DIA_MS }, { caminho: 'b', origemExpiradaEm: AGORA - 31 * DIA_MS }],
    { agora: AGORA, remove: (item) => item.caminho === 'a' }
  );
  assert.equal(parcial.ok, false);
  assert.equal(parcial.resultados.filter((r) => r.resultado === 'falha').length, 1);

  let tentativa = 0;
  const retryRemove = () => {
    tentativa += 1;
    if (tentativa === 1) throw new Error('falha transitória');
    return true;
  };
  assert.equal(applyBackupRetention(backups, { agora: AGORA, remove: retryRemove }).ok, false);
  assert.equal(applyBackupRetention(backups, { agora: AGORA, remove: retryRemove }).ok, true);
});

test('C15 restauração não reintroduz backup expirado', () => {
  const filtro = filterRestorable([{ caminho: 'backup/a', classe: 'BACKUP', modificadoEm: AGORA - 40 * DIA_MS }], { agora: AGORA });
  assert.deepEqual(filtro.restauraveis, []);
  assert.equal(filtro.bloqueados[0].motivo, 'prazo');
});

test('C15 agenda diária usa chave UTC estável e rejeita timestamp inválido', () => {
  assert.equal(utcDay(Date.parse('2026-12-08T23:59:00Z')), '2026-12-08');
  assert.equal(utcDay(Date.parse('2026-12-09T00:01:00Z')), '2026-12-09');
  assert.equal(utcDay(Date.parse('2026-12-08T20:00:00-03:00')), '2026-12-08');
  assert.throws(() => utcDay('não-data'));
});

test('C15 storage externo é fail-closed', () => {
  assert.equal(storageExternoValido(null), false);
  assert.equal(storageExternoValido({ listBackups: () => [] }), false);
  assert.equal(storageExternoValido({ removeBackup: () => true }), false);
  assert.equal(storageExternoValido({ listBackups: () => [], removeBackup: () => true }), false);
  assert.equal(storageExternoValido({ listBackups: () => [], removeBackup: () => true, verifyRemoval: () => false }), true);
});

test('C15 executor diário aceita entradas inválidas sem virar sucesso', () => {
  const invalido = runDailyRetention({ agora: 'não-data', raizes: ['x'] });
  assert.equal(invalido.executionStatus, 'rejected');
  assert.equal(invalido.cleanupState, 'CLEANUP_WARNING');
  assert.notEqual(invalido.executionStatus, 'PASS');

  const semRaizes = runDailyRetention({ agora: AGORA, raizes: [] });
  assert.equal(semRaizes.executionStatus, 'rejected');
  assert.equal(semRaizes.operationError, 'raizes-invalidas');
});

function prepararRaizDiaria() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'retencao-daily-'));
  const velho = path.join(raiz, 'derivado', 'velho.txt');
  const novo = path.join(raiz, 'derivado', 'novo.txt');
  fs.mkdirSync(path.dirname(velho), { recursive: true });
  fs.writeFileSync(velho, 'velho');
  fs.writeFileSync(novo, 'novo');
  const antigo = new Date(AGORA - 40 * DIA_MS);
  fs.utimesSync(velho, antigo, antigo);
  return { raiz, velho, novo };
}

function storageExterno() {
  const store = new Map([
    ['backup-expirado', true],
    ['backup-valido', true],
  ]);
  const metadata = {
    'backup-expirado': AGORA - 31 * DIA_MS,
    'backup-valido': AGORA - DIA_MS,
  };
  return {
    store,
    listBackups: () => [...store.keys()].map((caminho) => ({ caminho, origemExpiradaEm: metadata[caminho] })),
    removeBackup: (item) => {
      if (!store.has(item.caminho)) return false;
      store.delete(item.caminho);
      return true;
    },
    verifyRemoval: (item) => store.has(item.caminho),
  };
}

test('C15 executor diário expira local ebackup externo com verificação', () => {
  const { raiz, velho, novo } = prepararRaizDiaria();
  const storage = storageExterno();
  try {
    const r = runDailyRetention({ agora: AGORA, raizes: [raiz], storage });
    assert.equal(r.day, '2026-12-08');
    assert.equal(r.executionStatus, 'completed');
    assert.equal(r.cleanupState, 'SEM_AVISOS');
    assert.notEqual(r.executionStatus, 'PASS');
    assert.equal(r.retention[0].apagados, 1);
    assert.equal(fs.existsSync(velho), false);
    assert.equal(fs.existsSync(novo), true);
    assert.deepEqual(r.backupRetention.resultados.map((x) => x.resultado), ['removido', 'preservado']);
    assert.equal(storage.store.has('backup-expirado'), false);
    assert.equal(storage.store.has('backup-valido'), true);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15 executor diário é idempotente no mesmo dia', () => {
  const { raiz } = prepararRaizDiaria();
  const storage = storageExterno();
  try {
    const primeiro = runDailyRetention({ agora: AGORA, raizes: [raiz], storage });
    const segundo = runDailyRetention({ agora: AGORA, raizes: [raiz], storage });
    assert.equal(segundo.day, primeiro.day);
    assert.equal(segundo.retention[0].apagados, 0);
    assert.equal(segundo.retention[0].expirados, 0);
    assert.deepEqual(segundo.backupRetention.resultados.map((x) => x.resultado), ['preservado']);
    assert.equal(segundo.executionStatus, 'completed');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15 sem storage externo permanece incomplete com CLEANUP_WARNING', () => {
  const { raiz, velho } = prepararRaizDiaria();
  try {
    const r = runDailyRetention({ agora: AGORA, raizes: [raiz] });
    assert.equal(r.executionStatus, 'incomplete');
    assert.equal(r.cleanupState, 'CLEANUP_WARNING');
    assert.equal(r.backupRetention, null);
    assert.equal(r.warnings.some((w) => w.includes('armazenamento externo indisponível')), true);
    assert.equal(fs.existsSync(velho), false);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15 dry-run não apaga e não conclui', () => {
  const { raiz, velho } = prepararRaizDiaria();
  const storage = storageExterno();
  try {
    const r = runDailyRetention({ agora: AGORA, raizes: [raiz], storage, dryRun: true });
    assert.equal(r.executionStatus, 'incomplete');
    assert.equal(r.retention[0].apagados, 0);
    assert.equal(fs.existsSync(velho), true);
    assert.deepEqual(r.backupRetention.resultados.map((x) => x.resultado), ['planejado', 'preservado']);
    assert.equal(storage.store.has('backup-expirado'), true);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15 falha de listagem ou descarte externo vira failed', () => {
  const { raiz } = prepararRaizDiaria();
  try {
    const listagem = runDailyRetention({
      agora: AGORA,
      raizes: [raiz],
      storage: { listBackups: () => { throw new Error('storage offline'); }, removeBackup: () => true, verifyRemoval: () => false },
    });
    assert.equal(listagem.executionStatus, 'failed');
    assert.equal(listagem.cleanupState, 'CLEANUP_WARNING');
    assert.equal(listagem.backupRetention, null);

    const descarte = runDailyRetention({
      agora: AGORA,
      raizes: [raiz],
      storage: {
        listBackups: () => [{ caminho: 'backup-expirado', origemExpiradaEm: AGORA - 31 * DIA_MS }],
        removeBackup: () => { throw new Error('HTTP 500'); },
        verifyRemoval: () => false,
      },
    });
    assert.equal(descarte.executionStatus, 'failed');
    assert.equal(descarte.backupRetention.ok, false);
    assert.equal(descarte.backupRetention.state, 'CLEANUP_WARNING');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15 limite excedido impede conclusão mesmo sem falha de exclusão', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'retencao-limite-'));
  try {
    fs.writeFileSync(path.join(raiz, 'grande.bin'), Buffer.alloc(MAX_ARTIFACT_BYTES + 1));
    const r = runDailyRetention({ agora: AGORA, raizes: [raiz], storage: storageExterno() });
    assert.equal(r.executionStatus, 'incomplete');
    assert.equal(r.cleanupState, 'CLEANUP_WARNING');
    assert.equal(r.limits.ok, false);
    assert.notEqual(r.executionStatus, 'PASS');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-A1 raiz inexistente é rejeitada, nunca concluída', () => {
  const r = runDailyRetention({
    agora: AGORA,
    raizes: [path.join(os.tmpdir(), `nao-existe-c15-${Date.now()}`)],
    storage: storageExterno(),
  });
  assert.equal(r.executionStatus, 'rejected');
  assert.equal(r.operationError, 'raiz-inexistente-ou-nao-diretorio');
  assert.equal(r.cleanupState, 'CLEANUP_WARNING');
  assert.equal(r.limits, null);
  assert.notEqual(r.executionStatus, 'PASS');
});

test('C15-A2 falha de listagem é relatada sem lançar stack trace', (t) => {
  /* root ignora bits de permissão: o cenário exige usuário não-root (CI do GitHub). */
  if (typeof process.getuid === 'function' && process.getuid() === 0) {
    t.skip('executando como root; falha de permissão não é reproduzível');
    return;
  }
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'retencao-acesso-'));
  try {
    fs.chmodSync(raiz, 0);
    const r = runDailyRetention({ agora: AGORA, raizes: [raiz], storage: storageExterno() });
    assert.equal(r.executionStatus, 'failed');
    assert.equal(r.cleanupState, 'CLEANUP_WARNING');
    assert.equal(r.warnings.some((w) => w.includes('falha ao listar')), true);
  } finally {
    fs.chmodSync(raiz, 0o700);
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-A3 utcDay recusa null, boolean e vazio', () => {
  for (const valor of [null, false, true, '', '   ']) {
    assert.throws(() => utcDay(valor));
  }
  assert.equal(utcDay('2026-12-08T20:00:00-03:00'), '2026-12-08');
  const r = runDailyRetention({ agora: null, raizes: ['x'] });
  assert.equal(r.executionStatus, 'rejected');
  assert.equal(r.limits, null);
});

test('C15-A5 e A6 contrato de rejected é uniforme e erro sem message é legível', () => {
  const invalido = runDailyRetention({ agora: AGORA, raizes: [] });
  assert.equal('limits' in invalido, true);
  assert.equal(invalido.limits, null);

  const { raiz } = prepararRaizDiaria();
  try {
    const r = runDailyRetention({
      agora: AGORA,
      raizes: [raiz],
      storage: { listBackups: () => { throw 'falha sem message'; }, removeBackup: () => true, verifyRemoval: () => false },
    });
    assert.equal(r.executionStatus, 'failed');
    assert.equal(r.warnings.some((w) => w.includes('falha sem message')), true);
    assert.equal(r.warnings.some((w) => w.includes('undefined')), false);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-A6 erro undefined não produz a string undefined', () => {
  const { raiz } = prepararRaizDiaria();
  try {
    const r = runDailyRetention({
      agora: AGORA,
      raizes: [raiz],
      storage: { listBackups: () => { throw undefined; }, removeBackup: () => true, verifyRemoval: () => false },
    });
    assert.equal(r.executionStatus, 'failed');
    assert.equal(r.warnings.some((w) => w.includes('erro sem mensagem')), true);
    assert.equal(r.warnings.some((w) => w.includes('undefined')), false);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15 origem com expiração futura mantém backup disponível', () => {
  const futuro = AGORA + 5 * DIA_MS;
  const plano = planBackupExpiry([{ caminho: 'backup/futuro', origemExpiradaEm: futuro }], { agora: AGORA });
  assert.equal(plano[0].disponivel, true);
  assert.equal(plano[0].expirar, false);
  assert.equal(plano[0].expiraEm, futuro + RETENCAO_MS.BACKUP);
});

test('C15 exclusão não confirmada pelo storage externo vira CLEANUP_WARNING', () => {
  const { raiz } = prepararRaizDiaria();
  try {
    for (const [verifyRemoval, motivo] of [
      [() => true, /não verificada/],
      [() => { throw new Error('offline'); }, /offline/],
    ]) {
      const r = runDailyRetention({
        agora: AGORA,
        raizes: [raiz],
        storage: {
          listBackups: () => [{ caminho: 'backup-expirado', origemExpiradaEm: AGORA - 31 * DIA_MS }],
          removeBackup: () => true,
          verifyRemoval,
        },
      });
      assert.equal(r.executionStatus, 'failed');
      assert.equal(r.backupRetention.state, 'CLEANUP_WARNING');
      assert.match(r.backupRetention.falhas[0].erro, motivo);
    }
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-R02 data inválida de origem é preservada e alertada, nunca excluída', () => {
  const expirado = AGORA - 40 * DIA_MS;
  const plano = planBackupExpiry([
    { caminho: 'ausente', origemExpiradaEm: 0 },
    { caminho: 'valido', origemExpiradaEm: expirado },
    { caminho: 'nan', origemExpiradaEm: NaN },
    { caminho: 'texto', origemExpiradaEm: 'x' },
    { caminho: 'infinito', origemExpiradaEm: Infinity },
    { caminho: 'negativo', origemExpiradaEm: -1 },
    { caminho: 'nulo', origemExpiradaEm: null },
  ], { agora: AGORA });
  const porCaminho = Object.fromEntries(plano.map((p) => [p.caminho, p]));
  assert.equal(porCaminho.ausente.expirar, false, 'ausência legítima é preservada sem alerta');
  assert.equal(porCaminho.ausente.invalido, undefined);
  assert.equal(porCaminho.valido.expirar, true);
  for (const caminho of ['nan', 'texto', 'infinito']) {
    assert.equal(porCaminho[caminho].invalido, true, `${caminho} não pode virar ausência`);
    assert.equal(porCaminho[caminho].expirar, false);
  }
  assert.equal(porCaminho.negativo.expirar, true, 'timestamp negativo é uma data numérica antiga');

  let removidos = 0;
  const out = applyBackupRetention(
    [{ caminho: 'expirado', origemExpiradaEm: expirado }, { caminho: 'nan', origemExpiradaEm: NaN }],
    { agora: AGORA, remove: () => { removidos += 1; return true; }, verify: () => false }
  );
  assert.equal(removidos, 1, 'nunca exclui com base em data inválida');
  assert.equal(out.state, 'CLEANUP_WARNING', 'alerta impede COMPLETO');
  assert.equal(out.alertas.length, 1);
  assert.match(out.alertas[0].erro, /inválida/);

  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'retencao-r02-'));
  try {
    const diario = runDailyRetention({ agora: AGORA, raizes: [raiz], storage: { listBackups: () => [{ caminho: 'nan', origemExpiradaEm: NaN }], removeBackup: () => true, verifyRemoval: () => false } });
    assert.equal(diario.executionStatus, 'incomplete');
    assert.equal(diario.cleanupState, 'CLEANUP_WARNING');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-R03 os dois executores apresentam o mesmo resultado para os mesmos estados', async () => {
  const expirado = AGORA - 40 * DIA_MS;
  const { runBackupRetentionAsync } = require('./retention-async.cjs');
  const cenarios = [
    ['exclusão nova', async () => ({ remover: () => true, verificar: () => false }), 'removido'],
    ['já ausente', async () => ({ remover: () => false, verificar: () => false }), 'removido'],
    ['falha real', async () => ({ remover: () => { throw new Error('HTTP 500'); }, verificar: () => false }), 'falha'],
    ['remove=false e continua presente', async () => ({ remover: () => false, verificar: () => true }), 'falha'],
    ['remove=true mas presente', async () => ({ remover: () => true, verificar: () => true }), 'falha'],
    ['verificação inválida', async () => ({ remover: () => true, verificar: () => undefined }), 'falha'],
    ['resposta de exclusão inválida', async () => ({ remover: () => 'ok', verificar: () => false }), 'falha'],
  ];
  for (const [nome, estado, esperado] of cenarios) {
    const { remover, verificar } = await estado();
    const item = { caminho: 'backup', origemExpiradaEm: expirado };
    const sincrono = applyBackupRetention([item], { agora: AGORA, remove: remover, verify: verificar });
    const assincrono = await runBackupRetentionAsync({ storage: { listBackups: async () => [item], removeBackup: async () => remover(), verifyRemoval: async () => verificar() }, agora: AGORA });
    assert.equal(sincrono.resultados[0].resultado, esperado, `síncrono: ${nome}`);
    assert.equal(assincrono.resultados[0].resultado, esperado, `assíncrono: ${nome}`);
  }
});

test('C15-R02 v2 entradas vazias e tipos inesperados nunca viram timestamp', () => {
  const expirado = AGORA - 40 * DIA_MS;
  const invalidas = ['', ' ', '   ', false, true, 'abc', NaN, Infinity, -Infinity, {}, []];
  for (const valor of invalidas) {
    const [item] = planBackupExpiry([{ caminho: 'x', origemExpiradaEm: valor }], { agora: AGORA });
    assert.equal(item.invalido, true, `entrada ${JSON.stringify(valor)} deve ser inválida`);
    assert.equal(item.expirar, false, `entrada ${JSON.stringify(valor)} não pode autorizar exclusão`);
  }
  for (const valor of [null, undefined, 0]) {
    const [item] = planBackupExpiry([{ caminho: 'x', origemExpiradaEm: valor }], { agora: AGORA });
    assert.equal(item.invalido, undefined, `ausência legítima: ${String(valor)}`);
    assert.equal(item.expirar, false);
  }
  const [valido] = planBackupExpiry([{ caminho: 'x', origemExpiradaEm: String(expirado) }], { agora: AGORA });
  assert.equal(valido.expirar, true, 'timestamp numérico em string é aceito');

  let removidos = 0;
  const out = applyBackupRetention(
    [{ caminho: 'valido', origemExpiradaEm: expirado }, { caminho: 'vazio', origemExpiradaEm: '' }, { caminho: 'bool', origemExpiradaEm: false }],
    { agora: AGORA, remove: () => { removidos += 1; return true; }, verify: () => false }
  );
  assert.equal(removidos, 1, 'só o backup com data válida é excluído');
  assert.equal(out.alertas.length, 2);
  assert.equal(out.state, 'CLEANUP_WARNING');
});

test('C15-R02 v3 só timestamps decimais são aceitos como data', () => {
  const invalidos = ['0x10', '1e3', '1.5', ' 123', '123 ', ' 1793577600000 ', '-0x1', 'Infinity', 'NaN'];
  for (const valor of invalidos) {
    const { tipo } = validarOrigemExpiradaEm(valor);
    assert.equal(tipo, 'invalido', `formato ${JSON.stringify(valor)} deve ser inválido`);
  }
  const validos = ['1793577600000', '-1000', String(AGORA - 40 * DIA_MS)];
  for (const valor of validos) {
    const { tipo } = validarOrigemExpiradaEm(valor);
    assert.equal(tipo, 'valido', `timestamp decimal ${valor} deve ser válido`);
  }
  assert.equal(validarOrigemExpiradaEm('0').tipo, 'ausente', 'zero numérico é ausência pelo contrato');
  const [hex] = planBackupExpiry([{ caminho: 'h', origemExpiradaEm: '0x10' }], { agora: AGORA });
  assert.equal(hex.expirar, false, 'hexadecimal nunca autoriza exclusão');
});

test('C15-R02 v4 números não inteiros ou fora do intervalo de Date são inválidos', () => {
  for (const valor of [1.5, -1.5, 8.64e15 + 1, -8.64e15 - 1, 1e300, Number.MAX_SAFE_INTEGER + 2]) {
    const { tipo } = validarOrigemExpiradaEm(valor);
    assert.equal(tipo, 'invalido', `número ${valor} deve ser inválido`);
  }
  for (const valor of ['999999999999999999999', '8640000000000001', '-8640000000000001']) {
    const { tipo } = validarOrigemExpiradaEm(valor);
    assert.equal(tipo, 'invalido', `string ${valor} deve ser inválida`);
  }
  const [fracao] = planBackupExpiry([{ caminho: 'f', origemExpiradaEm: 1.5 }], { agora: AGORA });
  assert.equal(fracao.expirar, false, 'fração nunca autoriza exclusão');
  assert.equal(validarOrigemExpiradaEm(8.64e15).tipo, 'valido', 'limite de Date é aceito');
  assert.equal(validarOrigemExpiradaEm(-1000).tipo, 'valido', 'data pré-1970 real é aceita');
});
