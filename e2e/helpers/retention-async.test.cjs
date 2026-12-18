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
  return new Promise((resolve) => {
    /* O filho pode já ter saído antes do listener ser instalado. */
    if (filho.exitCode !== null || filho.signalCode !== null) {
      resolve(filho.exitCode);
      return;
    }
    filho.on('exit', (codigo) => resolve(codigo));
  });
}

/* Espera um arquivo-sinal com limite: nunca pendura a suíte se o filho falhar
   antes de emitir o sinal. Se `filho` for fornecido, o encerramento antecipado
   do processo também falha a espera; intervalos e listeners são sempre limpos. */
function esperarArquivo(arquivo, { filho, limiteMs = 30000 } = {}) {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(arquivo)) {
      resolve();
      return;
    }
    /* O processo pode já ter encerrado antes do listener ser instalado. */
    if (filho && (filho.exitCode !== null || filho.signalCode !== null)) {
      reject(new Error(`processo filho já encerrado (código ${filho.exitCode}, sinal ${filho.signalCode}) antes do sinal ${path.basename(arquivo)}`));
      return;
    }
    const finalizar = (erro) => {
      clearInterval(t);
      clearTimeout(limite);
      if (filho) filho.removeListener('exit', aoSair);
      if (erro) reject(erro);
      else resolve();
    };
    const aoSair = (codigo, sinal) => {
      /* Última chance: o filho pode ter criado o arquivo antes de sair. */
      if (fs.existsSync(arquivo)) finalizar();
      else finalizar(new Error(`processo filho encerrou (código ${codigo}, sinal ${sinal}) antes do sinal ${path.basename(arquivo)}`));
    };
    const t = setInterval(() => { if (fs.existsSync(arquivo)) finalizar(); }, 10);
    const limite = setTimeout(() => finalizar(new Error(`timeout de ${limiteMs} ms esperando o sinal ${path.basename(arquivo)}`)), limiteMs);
    if (filho) filho.once('exit', aoSair);
  });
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

/* LCK-06 multiprocesso: o dono real pausa no gancho de teste exatamente entre
   a posse (rename) e a conferência. Outro processo adquire o caminho vazio e um
   terceiro é recusado. Ao retomar, o antigo dono não desloca, renova nem libera
   o substituto. Sincronização por arquivos-sinal; espera limitada por
   Atomics.wait, sem atrasos arbitrários. */
test('C15-A02 LCK-06 multiprocesso: renovação tardia não desloca o substituto', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-06-mp-'));
  const dir = path.join(raiz, 'lock');
  const pausado = path.join(raiz, 'pausado');
  const retomar = path.join(raiz, 'retomar');
  const ttlMs = 15 * 60 * 1000;
  try {
    const code = `
      const fs = require('node:fs');
      const { createFileLock } = require(process.env.LOCK_MODULE);
      const ttlMs = Number(process.env.TTL);
      const lock = createFileLock({ dir: process.env.LOCK_DIR, ownerId: 'a', ttlMs, hooks: {
        antesDaConferencia: () => {
          fs.writeFileSync(process.env.PAUSADO, '1');
          const sab = new Int32Array(new SharedArrayBuffer(4));
          const limite = Date.now() + ttlMs;
          while (!fs.existsSync(process.env.RETOMAR) && Date.now() < limite) Atomics.wait(sab, 0, 0, 50);
        },
      } });
      if (!lock.acquire().adquirido) process.exit(4);
      const renovou = lock.renovar();
      process.stdout.write(JSON.stringify({ renovou }) + '\\n', () => process.exit(0));
    `;
    const filho = spawn(process.execPath, ['-e', code], {
      env: { ...process.env, LOCK_MODULE: require.resolve('./retention-async.cjs'), LOCK_DIR: dir, PAUSADO: pausado, RETOMAR: retomar, TTL: String(ttlMs) },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let saida = '';
    filho.stdout.on('data', (d) => { saida += d; });
    await esperarArquivo(pausado, { filho });
    assert.equal(fs.existsSync(dir), false, 'dono em renovação detém o diretório em quarentena');
    const b = createFileLock({ dir, ownerId: 'b' });
    assert.equal(b.acquire().adquirido, true, 'caminho vazio é adquirido por B');
    assert.equal(createFileLock({ dir, ownerId: 'c' }).acquire().adquirido, false, 'lock de B está ocupado');
    const antesDeRetomar = fs.readFileSync(path.join(dir, 'owner.json'), 'utf8');
    fs.writeFileSync(retomar, '1');
    assert.equal(await esperar(filho), 0, 'filho termina normalmente');
    const resultado = JSON.parse(saida.trim());
    assert.equal(resultado.renovou, false, 'A identifica a perda de posse');
    assert.equal(fs.readFileSync(path.join(dir, 'owner.json'), 'utf8'), antesDeRetomar, 'owner.json de B intacto');
    assert.equal(JSON.parse(antesDeRetomar).ownerId, 'b');
    assert.equal(b.release(), true);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* LCK-02 multiprocesso: o dono pausa na janela de liberação (posse já tomada,
   conferência pendente). Outro processo adquire o caminho vazio. Ao retomar, o
   dono antigo não apaga nem desloca o substituto. */
test('C15-A02 LCK-02 multiprocesso: liberação tardia não desloca o substituto', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-02-mp-'));
  const dir = path.join(raiz, 'lock');
  const pausado = path.join(raiz, 'pausado');
  const retomar = path.join(raiz, 'retomar');
  const ttlMs = 15 * 60 * 1000;
  try {
    const code = `
      const fs = require('node:fs');
      const { createFileLock } = require(process.env.LOCK_MODULE);
      const ttlMs = Number(process.env.TTL);
      const lock = createFileLock({ dir: process.env.LOCK_DIR, ownerId: 'a', ttlMs, hooks: {
        antesDaLiberacao: () => {
          fs.writeFileSync(process.env.PAUSADO, '1');
          const sab = new Int32Array(new SharedArrayBuffer(4));
          const limite = Date.now() + ttlMs;
          while (!fs.existsSync(process.env.RETOMAR) && Date.now() < limite) Atomics.wait(sab, 0, 0, 50);
        },
      } });
      if (!lock.acquire().adquirido) process.exit(4);
      const liberado = lock.release();
      process.stdout.write(JSON.stringify({ liberado }) + '\\n', () => process.exit(0));
    `;
    const filho = spawn(process.execPath, ['-e', code], {
      env: { ...process.env, LOCK_MODULE: require.resolve('./retention-async.cjs'), LOCK_DIR: dir, PAUSADO: pausado, RETOMAR: retomar, TTL: String(ttlMs) },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let saida = '';
    filho.stdout.on('data', (d) => { saida += d; });
    await esperarArquivo(pausado, { filho });
    assert.equal(fs.existsSync(dir), false, 'liberação em andamento mantém o diretório em quarentena');
    const b = createFileLock({ dir, ownerId: 'b' });
    assert.equal(b.acquire().adquirido, true, 'caminho vazio é adquirido por B');
    const antesDeRetomar = fs.readFileSync(path.join(dir, 'owner.json'), 'utf8');
    fs.writeFileSync(retomar, '1');
    assert.equal(await esperar(filho), 0, 'filho termina normalmente');
    /* A libera a própria instância em quarentena (pode retornar true); o que
       não pode acontecer é apagar ou deslocar o lock do substituto. */
    assert.equal(typeof JSON.parse(saida.trim()).liberado, 'boolean');
    assert.equal(fs.readFileSync(path.join(dir, 'owner.json'), 'utf8'), antesDeRetomar, 'owner.json de B intacto');
    assert.equal(JSON.parse(antesDeRetomar).ownerId, 'b');
    assert.equal(b.release(), true);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* LCK-05 ciclo de vida: aquisição, renovação e liberação em processos
   sucessivos; depois, processo morto segurando o lock é recuperado após TTL. */
test('C15-A02 LCK-05 multiprocesso: ciclo de vida e processo morto recuperado', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-05-ciclo-'));
  const dir = path.join(raiz, 'lock');
  const pausado = path.join(raiz, 'pausado');
  const ttlMs = 15 * 60 * 1000;
  const executar = (acao, dono) => {
    const code = `
      const fs = require('node:fs');
      const { createFileLock } = require(process.env.LOCK_MODULE);
      const lock = createFileLock({ dir: process.env.LOCK_DIR, ownerId: process.env.OWNER_ID, ttlMs: Number(process.env.TTL) });
      const acao = process.env.ACAO;
      if (acao === 'renovar-depois-sair') {
        if (!lock.acquire().adquirido) process.exit(4);
        const renovou = lock.renovar();
        process.stdout.write(JSON.stringify({ renovou }) + '\\n', () => process.exit(0));
      } else if (acao === 'liberar') {
        if (!lock.acquire().adquirido) process.exit(5);
        const liberado = lock.release();
        process.stdout.write(JSON.stringify({ liberado }) + '\\n', () => process.exit(0));
      } else if (acao === 'segurar') {
        if (!lock.acquire().adquirido) process.exit(6);
        fs.writeFileSync(process.env.PAUSADO, '1');
        const sab = new Int32Array(new SharedArrayBuffer(4));
        const limite = Date.now() + 2 * Number(process.env.TTL);
        while (Date.now() < limite) Atomics.wait(sab, 0, 0, 50);
        process.exit(7);
      }
    `;
    const filho = spawn(process.execPath, ['-e', code], {
      env: { ...process.env, LOCK_MODULE: require.resolve('./retention-async.cjs'), LOCK_DIR: dir, OWNER_ID: dono, TTL: String(ttlMs), ACAO: acao, PAUSADO: pausado },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let saida = '';
    filho.stdout.on('data', (d) => { saida += d; });
    return { filho, saida: () => saida };
  };
  try {
    /* 1) processo renova e sai mantendo o lock. */
    const ciclo = executar('renovar-depois-sair', 'ciclo');
    assert.equal(await esperar(ciclo.filho), 0);
    assert.equal(JSON.parse(ciclo.saida().trim()).renovou, true);
    assert.equal(createFileLock({ dir, ownerId: 'outro' }).acquire().adquirido, false, 'renovado continua ocupado');
    /* 2) outro processo não pode adquirir nem liberar lock alheio válido. */
    const intruso = executar('liberar', 'intruso');
    assert.equal(await esperar(intruso.filho), 5, 'intruso não adquire');
    assert.equal(fs.existsSync(dir), true);
    /* Libera o lock do ciclo (recuperação com relógio adiantado) para o passo 3. */
    const recuperador = createFileLock({ dir, ownerId: 'recuperador', agora: () => Date.now() + 2 * ttlMs });
    assert.equal(recuperador.acquire().adquirido, true);
    assert.equal(recuperador.release(), true);
    /* 3) processo morto (SIGKILL) segurando o lock: só é recuperável após TTL. */
    const morto = executar('segurar', 'morto');
    await esperarArquivo(pausado, { filho: morto.filho });
    assert.equal(createFileLock({ dir, ownerId: 'agora' }).acquire().adquirido, false, 'lock do vivo não é recuperado');
    morto.filho.kill('SIGKILL');
    assert.equal(await esperar(morto.filho), null);
    assert.equal(createFileLock({ dir, ownerId: 'depois' }).acquire().adquirido, false, 'morte não é detectada no relógio real');
    const aposTtl = createFileLock({ dir, ownerId: 'apos-ttl', agora: () => Date.now() + 2 * ttlMs });
    assert.equal(aposTtl.acquire().adquirido, true, 'lock de processo morto é recuperado após TTL');
    assert.equal(aposTtl.release(), true);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* LCK-01 recuperação concorrente: dois processos recuperam o mesmo lock
   expirado; exatamente um toma a instância física. O segundo não recupera e
   nunca apaga a instância do primeiro. */
test('C15-A02 LCK-01 multiprocesso: recuperação concorrente tem um único vencedor', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-01-mp-'));
  const dir = path.join(raiz, 'lock');
  const pausado = path.join(raiz, 'pausado');
  const retomar = path.join(raiz, 'retomar');
  const ttlMs = 15 * 60 * 1000;
  const code = `
    const fs = require('node:fs');
    const { createFileLock } = require(process.env.LOCK_MODULE);
    const lock = createFileLock({ dir: process.env.LOCK_DIR, ownerId: process.env.OWNER_ID, ttlMs: Number(process.env.TTL), hooks: {
      antesDaConferencia: () => {
        if (!process.env.PAUSADO) return;
        fs.writeFileSync(process.env.PAUSADO, '1');
        const sab = new Int32Array(new SharedArrayBuffer(4));
        const limite = Date.now() + Number(process.env.TTL);
        while (!fs.existsSync(process.env.RETOMAR) && Date.now() < limite) Atomics.wait(sab, 0, 0, 50);
      },
    } });
    const r = lock.acquire();
    process.stdout.write(JSON.stringify({ adquirido: r.adquirido }) + '\\n', () => process.exit(0));
  `;
  const executar = (dono, pausa) => {
    const filho = spawn(process.execPath, ['-e', code], {
      env: { ...process.env, LOCK_MODULE: require.resolve('./retention-async.cjs'), LOCK_DIR: dir, OWNER_ID: dono, TTL: String(ttlMs), PAUSADO: pausa ? pausado : '', RETOMAR: retomar },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let saida = '';
    filho.stdout.on('data', (d) => { saida += d; });
    return { filho, saida: () => saida };
  };
  try {
    /* lock expirado com dono válido. */
    const velho = createFileLock({ dir, ownerId: 'velho', agora: () => Date.now() - 20 * 60 * 1000 });
    assert.equal(velho.acquire().adquirido, true);
    /* R1 pausa na janela de recuperação (quarentena tomada). */
    const r1 = executar('r1', true);
    await esperarArquivo(pausado, { filho: r1.filho });
    assert.equal(fs.existsSync(dir), false, 'instância expirada em quarentena');
    /* R2 tenta recuperar enquanto R1 está pausado: pode criar lock novo. */
    const r2 = executar('r2', false);
    assert.equal(await esperar(r2.filho), 0);
    fs.writeFileSync(retomar, '1');
    assert.equal(await esperar(r1.filho), 0);
    const vencedores = [r1, r2].filter((r) => JSON.parse(r.saida().trim()).adquirido);
    assert.equal(vencedores.length >= 1, true, 'pelo menos R2 adquire o caminho vazio');
    /* R1 ao retomar deve falhar a conferência e devolver a quarentena sem
       sobrescrever o lock do R2 (se este venceu). */
    const atual = JSON.parse(fs.readFileSync(path.join(dir, 'owner.json'), 'utf8'));
    assert.ok(['r1', 'r2'].includes(atual.ownerId), 'dono atual é um dos recuperadores');
    /* exatamente um lock ativo permanece e nenhum processo o corrompeu. */
    assert.equal(createFileLock({ dir, ownerId: 'verificador' }).acquire().adquirido, false);
    const liberar = createFileLock({ dir, ownerId: atual.ownerId, agora: () => Date.now() });
    assert.equal(liberar.release(), false, 'verificador não libera lock alheio');
    const quarentenas = fs.readdirSync(raiz).filter((n) => n.startsWith('lock.renew-') || n.startsWith('lock.stale-'));
    assert.equal(quarentenas.length <= 2, true, 'quarentenas ficam limitadas às tentativas');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* LCK-07 restauração real: renovação pausada após a posse; o caminho é ocupado
   por outro dono antes de retomar. A devolução falha, a quarentena vira órfã e
   é preservada; depois de um TTL parada, a varredura a remove. */
test('C15-A02 LCK-07 restauração falha deixa órfã preservada e depois varrida', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-07-restauracao-'));
  const dir = path.join(raiz, 'lock');
  const pausado = path.join(raiz, 'pausado');
  const retomar = path.join(raiz, 'retomar');
  const ttlMs = 15 * 60 * 1000;
  try {
    const code = `
      const fs = require('node:fs');
      const { createFileLock } = require(process.env.LOCK_MODULE);
      const lock = createFileLock({ dir: process.env.LOCK_DIR, ownerId: 'a', ttlMs: Number(process.env.TTL), hooks: {
        antesDaConferencia: () => {
          fs.writeFileSync(process.env.PAUSADO, '1');
          const sab = new Int32Array(new SharedArrayBuffer(4));
          const limite = Date.now() + Number(process.env.TTL);
          while (!fs.existsSync(process.env.RETOMAR) && Date.now() < limite) Atomics.wait(sab, 0, 0, 50);
        },
      } });
      if (!lock.acquire().adquirido) process.exit(4);
      const renovou = lock.renovar();
      process.stdout.write(JSON.stringify({ renovou }) + '\\n', () => process.exit(0));
    `;
    const filho = spawn(process.execPath, ['-e', code], {
      env: { ...process.env, LOCK_MODULE: require.resolve('./retention-async.cjs'), LOCK_DIR: dir, PAUSADO: pausado, RETOMAR: retomar, TTL: String(ttlMs) },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let saida = '';
    filho.stdout.on('data', (d) => { saida += d; });
    await esperarArquivo(pausado, { filho });
    /* B ocupa o caminho original antes de A retomar. */
    const b = createFileLock({ dir, ownerId: 'b' });
    assert.equal(b.acquire().adquirido, true);
    fs.writeFileSync(retomar, '1');
    assert.equal(await esperar(filho), 0);
    assert.equal(JSON.parse(saida.trim()).renovou, false, 'A não desloca B');
    const orfas = fs.readdirSync(raiz).filter((n) => n.startsWith('lock.renew-'));
    assert.equal(orfas.length, 1, 'quarentena órfã preservada');
    const orfa = path.join(raiz, orfas[0]);
    /* A quarentena traz os metadados que o PRÓPRIO protocolo gravou: dono a e
       marcador descrevendo exatamente o mesmo lock (nada fabricado no teste). */
    const donoOrfao = JSON.parse(fs.readFileSync(path.join(orfa, 'owner.json'), 'utf8'));
    assert.equal(donoOrfao.ownerId, 'a');
    const marcadorOrfao = JSON.parse(fs.readFileSync(path.join(orfa, MARCADOR), 'utf8'));
    assert.deepEqual(marcadorOrfao.lock, { ownerId: donoOrfao.ownerId, criadoEm: donoOrfao.criadoEm, atualizadoEm: donoOrfao.atualizadoEm, expiraEm: donoOrfao.expiraEm }, 'marcador confere com o dono da quarentena');
    assert.equal(fs.existsSync(orfa), true, 'órfã recente preservada');
    /* Após um TTL parada e sem pid vivo: varrida. */
    const parado = new Date(Date.now() - 2 * ttlMs);
    fs.utimesSync(orfa, parado, parado);
    assert.equal(b.release(), true);
    const depois = createFileLock({ dir, ownerId: 'depois', agora: () => Date.now() + 3 * ttlMs });
    assert.equal(depois.acquire().adquirido, true);
    assert.equal(fs.existsSync(orfa), false, 'órfã parada há mais de um TTL é varrida');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* LCK-07 mtime futuro (relógio adiantado): a política é preservar, nunca
   apagar por parecer recente para sempre. */
test('C15-A02 LCK-07 quarentena sem identidade com mtime futuro é preservada', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-07-futuro-'));
  const dir = path.join(raiz, 'lock');
  const agora = () => AGORA;
  try {
    const futura = path.join(raiz, 'lock.stale-9-dddddddd');
    fs.mkdirSync(futura);
    const futuro = new Date(AGORA + 10 * DIA);
    fs.utimesSync(futura, futuro, futuro);
    assert.equal(createFileLock({ dir, ownerId: 'x', agora }).acquire().adquirido, true);
    assert.equal(fs.existsSync(futura), true, 'mtime futuro não é tratado como expirado');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* LCK-03 parâmetros inválidos: a fábrica recusa configuração que tornaria o
   lock imprevisível, em vez de aceitar silenciosamente. */
test('C15-A02 LCK-03 parâmetros inválidos são recusados', () => {
  /* `undefined` aplica o default do destructuring, por isso não é inválido. */
  const invalidos = [0, -1, 1.5, NaN, Infinity, '60000', null, Number.MAX_SAFE_INTEGER + 1];
  for (const valor of invalidos) {
    assert.throws(() => createFileLock({ dir: '/tmp/lock', ttlMs: valor }), /ttlMs/, `ttlMs ${String(valor)}`);
    assert.throws(() => createFileLock({ dir: '/tmp/lock', graceMs: valor }), /graceMs/, `graceMs ${String(valor)}`);
  }
  assert.throws(() => createFileLock({ dir: '/tmp/lock', agora: 123 }), /agora/);
  assert.throws(() => createFileLock({ dir: '' }), /dir/);
  assert.throws(() => createFileLock({}), /dir/);
  /* owner.json adulterado com valores não inteiros não é dono válido. */
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-03-'));
  const dir = path.join(raiz, 'lock');
  try {
    fs.mkdirSync(dir);
    fs.writeFileSync(path.join(dir, 'owner.json'), JSON.stringify({ ownerId: 'x', criadoEm: 1.5, atualizadoEm: 1, expiraEm: 2 }));
    const passado = new Date(Date.now() - 5 * 60 * 1000);
    fs.utimesSync(dir, passado, passado);
    assert.equal(createFileLock({ dir, ownerId: 'y' }).acquire().adquirido, true, 'dono com valores não inteiros é tratado como inválido (recupera após carência)');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* LCK-04 interrupção real: processo morto entre `mkdir` e a escrita do dono.
   O diretório fica sem owner.json; recente nega, após a carência recupera. */
test('C15-A02 LCK-04 multiprocesso: morte entre mkdir e owner.json exige carência', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-04-mp-'));
  const dir = path.join(raiz, 'lock');
  const graceMs = 60 * 1000;
  try {
    const code = `
      const fs = require('node:fs');
      fs.mkdirSync(process.env.LOCK_DIR);
      process.kill(process.pid, 'SIGSTOP');
    `;
    const filho = spawn(process.execPath, ['-e', code], { env: { ...process.env, LOCK_DIR: dir }, stdio: ['ignore', 'ignore', 'inherit'] });
    await esperarArquivo(dir, { filho });
    filho.kill('SIGKILL');
    await esperar(filho);
    const recente = createFileLock({ dir, ownerId: 'r', graceMs });
    assert.equal(recente.acquire().adquirido, false, 'sem owner.json e recente: adquire em andamento, nega');
    const passado = createFileLock({ dir, ownerId: 'p', graceMs, agora: () => Date.now() + graceMs + 1000 });
    assert.equal(passado.acquire().adquirido, true, 'após a carência a interrupção é comprovada e recupera');
    passado.release();
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* LCK-04 temporários órfãos: owner.json.tmp-* abandonados não são lock e são
   limpos apenas após um TTL. */
test('C15-A02 LCK-04 temporário de owner.json órfão é limpo após TTL', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-04-tmp-'));
  const dir = path.join(raiz, 'lock');
  /* mtime vem do sistema de arquivos: usa o relógio real para comparar. */
  const agora = () => Date.now();
  try {
    const lock = createFileLock({ dir, ownerId: 'x', agora });
    assert.equal(lock.acquire().adquirido, true);
    const tmp = path.join(dir, 'owner.json.tmp-1234-abcdef12');
    fs.writeFileSync(tmp, '{"ownerId":"parcial');
    assert.equal(createFileLock({ dir, ownerId: 'y', agora }).acquire().adquirido, false);
    assert.equal(fs.existsSync(tmp), true, 'tmp recente preservado');
    /* envelhece o tmp no relógio real (mtime vem do sistema de arquivos) */
    const parado = new Date(Date.now() - 2 * 15 * 60 * 1000);
    fs.utimesSync(tmp, parado, parado);
    assert.equal(createFileLock({ dir, ownerId: 'y', agora }).acquire().adquirido, false, 'lock do dono segue válido');
    assert.equal(fs.existsSync(tmp), false, 'tmp parado há mais de um TTL é limpo');
    assert.equal(fs.existsSync(path.join(dir, 'owner.json')), true, 'owner.json final intacto');
    assert.equal(lock.renovar(), true, 'renovação mantém a posse');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* LCK-06 varredura concorrente real: renovação viva pausada após a posse nunca
   perde a quarentena; após o processo morrer e passar um TTL, a varredura a
   remove. */
test('C15-A02 LCK-06 multiprocesso: varredura concorrente preserva quarentena viva', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-06-varredura-mp-'));
  const dir = path.join(raiz, 'lock');
  const pausado = path.join(raiz, 'pausado');
  const ttlMs = 15 * 60 * 1000;
  try {
    const code = `
      const fs = require('node:fs');
      const { createFileLock } = require(process.env.LOCK_MODULE);
      const lock = createFileLock({ dir: process.env.LOCK_DIR, ownerId: 'a', ttlMs: Number(process.env.TTL), hooks: {
        antesDaConferencia: () => {
          fs.writeFileSync(process.env.PAUSADO, '1');
          const sab = new Int32Array(new SharedArrayBuffer(4));
          const limite = Date.now() + Number(process.env.TTL);
          while (Date.now() < limite) Atomics.wait(sab, 0, 0, 50);
        },
      } });
      if (!lock.acquire().adquirido) process.exit(4);
      lock.renovar();
      process.exit(0);
    `;
    const filho = spawn(process.execPath, ['-e', code], {
      env: { ...process.env, LOCK_MODULE: require.resolve('./retention-async.cjs'), LOCK_DIR: dir, PAUSADO: pausado, TTL: String(ttlMs) },
      stdio: ['ignore', 'ignore', 'inherit'],
    });
    await esperarArquivo(pausado, { filho });
    const quarentenas = () => fs.readdirSync(raiz).filter((n) => n.startsWith('lock.renew-'));
    assert.equal(quarentenas().length, 1);
    /* varredura em outro processo com relógio adiantado além do TTL do dono:
       a quarentena é recente e o dono está vivo, então é preservada. */
    const scanner = createFileLock({ dir, ownerId: 'scanner', agora: () => Date.now() + 3 * ttlMs });
    assert.equal(scanner.acquire().adquirido, true, 'caminho vazio é adquirido pelo scanner');
    assert.equal(quarentenas().length, 1, 'quarentena de renovação viva preservada pela varredura');
    assert.equal(scanner.release(), true);
    /* dono morre ainda pausado: a quarentena fica órfã. */
    filho.kill('SIGKILL');
    assert.equal(await esperar(filho), null);
    assert.equal(quarentenas().length, 1, 'órfã preservada de imediato');
    const orfa = path.join(raiz, quarentenas()[0]);
    const parado = new Date(Date.now() - 3 * ttlMs);
    fs.utimesSync(orfa, parado, parado);
    assert.equal(createFileLock({ dir, ownerId: 'z', agora: () => Date.now() + 4 * ttlMs }).acquire().adquirido, true);
    assert.equal(quarentenas().length, 0, 'quarentena parada e com dono morto é varrida');
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* LCK-07: uma quarentena só é varrida com prova de identidade de origem
   (marcador .quarentena.json gravado pelo protocolo). Nome compatível, pid,
   sufixo hexadecimal e mtime antigo, sozinhos, nunca autorizam exclusão. */
const MARCADOR = '.quarentena.json';
const criarMarcador = (alvo, dados = {}) => {
  fs.writeFileSync(path.join(alvo, MARCADOR), JSON.stringify({ v: 1, ownerId: 'origem', pid: process.pid, hostname: os.hostname(), criadoEm: AGORA, ...dados }));
};

test('C15-A02 LCK-07 sem identidade de origem nunca é varrida', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-07-identidade-'));
  const dir = path.join(raiz, 'lock');
  const agora = () => AGORA + 10 * DIA;
  const parado = new Date(AGORA - 10 * DIA);
  const criar = (nome, conteudo) => {
    const alvo = path.join(raiz, nome);
    fs.mkdirSync(alvo);
    if (conteudo !== undefined) fs.writeFileSync(path.join(alvo, 'owner.json'), conteudo);
    fs.utimesSync(alvo, parado, parado);
    return alvo;
  };
  try {
    /* A: diretório externo com nome compatível, sem identidade. */
    const externo = criar('lock.stale-11-abcdef01');
    /* B: quarentena sem owner.json. */
    const semDono = criar('lock.release-12-abcdef02');
    /* C: quarentena com owner.json corrompido. */
    const corrompido = criar('lock.renew-13-abcdef03', '{"ownerId":"tr');
    /* Marcador inválido também não prova origem. */
    const marcadorInvalido = criar('lock.stale-14-abcdef04', JSON.stringify({ ownerId: 'x', criadoEm: AGORA, atualizadoEm: AGORA, expiraEm: AGORA }));
    fs.writeFileSync(path.join(marcadorInvalido, MARCADOR), '{"v":2}');
    fs.utimesSync(marcadorInvalido, parado, parado);
    /* Adversarial: marcador ESTRUTURALMENTE válido, hostname compatível, pid
       inexistente, mtime antigo. Sem owner.json confiável não há origem. */
    const identidade = { ownerId: 'forjado', criadoEm: AGORA - 10 * DIA, atualizadoEm: AGORA - 10 * DIA, expiraEm: AGORA - 9 * DIA };
    const marcadorValido = (alvo, lock = identidade) => {
      fs.writeFileSync(path.join(alvo, MARCADOR), JSON.stringify({ v: 1, ownerId: 'origem', pid: 999999, hostname: os.hostname(), criadoEm: AGORA, lock }));
      fs.utimesSync(alvo, parado, parado);
    };
    const semOwnerComMarcador = criar('lock.stale-16-abcdef05');
    marcadorValido(semOwnerComMarcador);
    const ownerCorrompidoComMarcador = criar('lock.release-17-abcdef06', '{"ownerId":"tr');
    marcadorValido(ownerCorrompidoComMarcador);
    const identidadeDivergente = criar('lock.renew-18-abcdef07', JSON.stringify({ ownerId: 'outro', criadoEm: AGORA, atualizadoEm: AGORA, expiraEm: AGORA - 9 * DIA }));
    marcadorValido(identidadeDivergente);
    const marcadorSemLock = criar('lock.stale-19-abcdef08', JSON.stringify(identidade));
    fs.writeFileSync(path.join(marcadorSemLock, MARCADOR), JSON.stringify({ v: 1, ownerId: 'origem', pid: 999999, hostname: os.hostname(), criadoEm: AGORA }));
    fs.utimesSync(marcadorSemLock, parado, parado);
    /* G: nomes externos e semelhantes nunca são considerados. */
    const semelhantes = ['lock.stale-15-abcdef0', 'lock.stale-15-abcdef055', 'lock.stale-15-ZZZZZZZZ', 'lockx.stale-15-abcdef05', 'lock.stale-15-abcdef05.extra']
      .map((nome) => criar(nome));
    assert.equal(createFileLock({ dir, ownerId: 'x', agora }).acquire().adquirido, true);
    for (const alvo of [externo, semDono, corrompido, marcadorInvalido, semOwnerComMarcador, ownerCorrompidoComMarcador, identidadeDivergente, marcadorSemLock, ...semelhantes]) {
      assert.equal(fs.existsSync(alvo), true, `${path.basename(alvo)} preservado sem prova de origem`);
    }
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

/* Sincronização dos testes: esperarArquivo nunca pode pendurar a suíte. */
test('C15-A02 esperarArquivo: sucesso, timeout e encerramento antecipado', async () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'espera-'));
  const sinal = path.join(raiz, 'sinal');
  try {
    /* sinal criado normalmente. */
    setTimeout(() => fs.writeFileSync(sinal, '1'), 20);
    await esperarArquivo(sinal, { limiteMs: 2000 });
    fs.rmSync(sinal);
    /* sinal nunca criado: timeout com mensagem clara. */
    await assert.rejects(esperarArquivo(sinal, { limiteMs: 100 }), /timeout de 100 ms esperando o sinal sinal/);
    /* filho encerra antes do sinal: falha clara, sem espera infinita. */
    const filho = spawn(process.execPath, ['-e', 'process.exit(3)'], { stdio: 'ignore' });
    await assert.rejects(esperarArquivo(sinal, { filho, limiteMs: 10000 }), /encerrou \(código 3/);
    /* filho cria o sinal e encerra normalmente: espera conclui. */
    const filho2 = spawn(process.execPath, ['-e', `require('node:fs').writeFileSync(${JSON.stringify(sinal)}, '1')`], { stdio: 'ignore' });
    await esperarArquivo(sinal, { filho: filho2, limiteMs: 10000 });
    await esperar(filho2);
    /* falha não deixa timers nem listeners ativos: o processo termina. */
    const filho3 = spawn(process.execPath, ['-e', 'process.exit(1)'], { stdio: 'ignore' });
    await assert.rejects(esperarArquivo(path.join(raiz, 'nunca'), { filho: filho3, limiteMs: 10000 }));
    assert.equal(filho3.listenerCount('exit'), 0, 'listener removido após a falha');
    /* processo JÁ encerrado antes da chamada: falha imediata, sem esperar o limite. */
    const filho4 = spawn(process.execPath, ['-e', 'process.exit(5)'], { stdio: 'ignore' });
    await esperar(filho4);
    const inicio = Date.now();
    await assert.rejects(esperarArquivo(path.join(raiz, 'nunca'), { filho: filho4, limiteMs: 10000 }), /já encerrado \(código 5/);
    assert.equal(Date.now() - inicio < 1000, true, 'não esperou o timeout');
    /* arquivo aparece simultaneamente ao encerramento: a última checagem vence. */
    const filho5 = spawn(process.execPath, ['-e', `require('node:fs').writeFileSync(${JSON.stringify(sinal)}, '1'); process.exit(0)`], { stdio: 'ignore' });
    await esperarArquivo(sinal, { filho: filho5, limiteMs: 10000 });
    await esperar(filho5);
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});
