'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { runBackupRetentionAsync, storageValido, createFileLock } = require('./retention-async.cjs');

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

/* LCK-05: processos reais disputando o mesmo lock, sincronizados por stdin
   (barreira), sem atrasos arbitrários. O vencedor mantém o lock até sair. */
const { spawn } = require('node:child_process');

function filhoComLock({ dir, ownerId }) {
  const code = `
    const { createFileLock } = require(process.env.LOCK_MODULE);
    const readline = require('node:readline');
    const rl = readline.createInterface({ input: process.stdin });
    rl.once('line', () => {
      const lock = createFileLock({ dir: process.env.LOCK_DIR, ownerId: process.env.OWNER_ID });
      const r = lock.acquire();
      process.stdout.write(JSON.stringify({ adquirido: r.adquirido }) + '\\n', () => { rl.close(); process.exit(0); });
    });
  `;
  const filho = spawn(process.execPath, ['-e', code], {
    env: { ...process.env, LOCK_MODULE: require.resolve('./retention-async.cjs'), LOCK_DIR: dir, OWNER_ID: ownerId },
    stdio: ['pipe', 'pipe', 'inherit'],
  });
  let saida = '';
  filho.stdout.on('data', (d) => { saida += d; });
  return { filho, saida: () => saida };
}

function esperar(filho) {
  return new Promise((resolve) => filho.on('exit', resolve));
}

async function disputar(dir, rodadas = 3) {
  for (let rodada = 0; rodada < rodadas; rodada += 1) {
    fs.rmSync(dir, { recursive: true, force: true });
    const a = filhoComLock({ dir, ownerId: `a-${rodada}` });
    const b = filhoComLock({ dir, ownerId: `b-${rodada}` });
    a.filho.stdin.write('go\n');
    b.filho.stdin.write('go\n');
    await Promise.all([esperar(a.filho), esperar(b.filho)]);
    const resultados = [a.saida(), b.saida()].map((s) => JSON.parse(s.trim().split('\n')[0]));
    assert.equal(resultados.filter((r) => r.adquirido).length, 1, `rodada ${rodada}: exatamente um vence`);
  }
}

test('C15-A02 LCK-05 multiprocesso: exatamente um processo adquire o lock', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-mp-'));
  try {
    await disputar(path.join(raiz, 'lock'));
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-A02 LCK-01 multiprocesso: exatamente um processo recupera o lock expirado', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-mp-'));
  const dir = path.join(raiz, 'lock');
  try {
    for (let rodada = 0; rodada < 3; rodada += 1) {
      fs.rmSync(dir, { recursive: true, force: true });
      const velho = createFileLock({ dir, agora: () => Date.now() - 20 * 60 * 1000 });
      assert.equal(velho.acquire().adquirido, true);
      const a = filhoComLock({ dir, ownerId: `a-${rodada}` });
      const b = filhoComLock({ dir, ownerId: `b-${rodada}` });
      a.filho.stdin.write('go\n');
      b.filho.stdin.write('go\n');
      await Promise.all([esperar(a.filho), esperar(b.filho)]);
      const resultados = [a.saida(), b.saida()].map((s) => JSON.parse(s.trim().split('\n')[0]));
      assert.equal(resultados.filter((r) => r.adquirido).length, 1, `rodada ${rodada}: exatamente um recupera`);
    }
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-A02 LCK-02/03/04: liberação, renovação e metadados inválidos', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-unit-'));
  const dir = path.join(raiz, 'lock');
  let relogio = AGORA;
  const agora = () => relogio;
  try {
    /* Renovação mantém a posse além do TTL; sem renovar, expira. */
    const dono = createFileLock({ dir, ownerId: 'dono', agora });
    assert.equal(dono.acquire().adquirido, true);
    relogio += 10 * 60 * 1000;
    assert.equal(dono.renovar(), true);
    assert.equal(createFileLock({ dir, ownerId: 'outro', agora }).acquire().adquirido, false);
    relogio += 10 * 60 * 1000;
    assert.equal(dono.renovar(), true);
    assert.equal(createFileLock({ dir, ownerId: 'outro', agora }).acquire().adquirido, false, 'renovado continua ocupado');
    relogio += 16 * 60 * 1000;
    assert.equal(createFileLock({ dir, ownerId: 'outro', agora }).acquire().adquirido, true, 'abandonado (sem renovação) é recuperável');

    /* Dono antigo não renova nem libera um lock substituto. */
    const antigo = createFileLock({ dir, ownerId: 'antigo', agora });
    fs.rmSync(dir, { recursive: true, force: true });
    assert.equal(antigo.acquire().adquirido, true);
    relogio += 16 * 60 * 1000;
    const novo = createFileLock({ dir, ownerId: 'novo', agora });
    assert.equal(novo.acquire().adquirido, true);
    assert.equal(antigo.renovar(), false, 'não renova lock alheio');
    assert.equal(antigo.release(), false, 'não libera lock substituído');
    assert.equal(novo.release(), true);
    assert.equal(novo.release(), false, 'segunda liberação é inócua');
    assert.equal(antigo.release(), false, 'sem efeito colateral');

    /* Diretório sem owner.json: recente = aquisição em andamento (nega);
       antigo além da carência = interrupção comprovada (recupera). */
    fs.mkdirSync(dir, { recursive: true });
    assert.equal(createFileLock({ dir, ownerId: 'x', agora }).acquire().adquirido, false);
    const passado = new Date(relogio - 5 * 60 * 1000);
    fs.utimesSync(dir, passado, passado);
    assert.equal(createFileLock({ dir, ownerId: 'x', agora }).acquire().adquirido, true, 'sem owner + antigo recupera');
    fs.rmSync(dir, { recursive: true, force: true });

    /* owner.json truncado segue a mesma regra de carência. */
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'owner.json'), '{"ownerId":"tr');
    assert.equal(createFileLock({ dir, ownerId: 'y', agora }).acquire().adquirido, false);
    fs.utimesSync(dir, passado, passado);
    assert.equal(createFileLock({ dir, ownerId: 'y', agora }).acquire().adquirido, true, 'JSON inválido + antigo recupera');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-A02 LCK-06 renovação nunca sobrescreve o lock substituto', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-06-'));
  const dir = path.join(raiz, 'lock');
  let relogio = AGORA;
  const agora = () => relogio;
  try {
    const a = createFileLock({ dir, ownerId: 'a', agora });
    assert.equal(a.acquire().adquirido, true);
    relogio += 16 * 60 * 1000;
    const b = createFileLock({ dir, ownerId: 'b', agora });
    assert.equal(b.acquire().adquirido, true, 'expirado é recuperado');
    const antes = fs.readFileSync(path.join(dir, 'owner.json'), 'utf8');
    assert.equal(a.renovar(), false, 'dono antigo identifica a perda de posse');
    assert.equal(fs.readFileSync(path.join(dir, 'owner.json'), 'utf8'), antes, 'owner.json do novo dono intacto');
    assert.equal(a.release(), false);
    assert.equal(JSON.parse(antes).ownerId, 'b');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('C15-A02 LCK-07 quarentena órfã: lock válido preservado, expirado varrido', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-07-'));
  const dir = path.join(raiz, 'lock');
  let relogio = AGORA;
  const agora = () => relogio;
  const criarQuarentena = (nome, expiraEm) => {
    const q = path.join(raiz, nome);
    fs.mkdirSync(q);
    fs.writeFileSync(path.join(q, 'owner.json'), JSON.stringify({ ownerId: nome, criadoEm: AGORA, atualizadoEm: AGORA, expiraEm }));
    return q;
  };
  try {
    const valida = criarQuarentena('lock.stale-1-aaaaaaaa', AGORA + 60 * 60 * 1000);
    const expirada = criarQuarentena('lock.release-2-bbbbbbbb', AGORA - 2 * 60 * 60 * 1000);
    const lock = createFileLock({ dir, ownerId: 'x', agora });
    assert.equal(lock.acquire().adquirido, true);
    assert.equal(fs.existsSync(valida), true, 'quarentena com lock válido nunca é apagada');
    assert.equal(fs.existsSync(expirada), false, 'quarentena expirada é varrida');
    lock.release();
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});
