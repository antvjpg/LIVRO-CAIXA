'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { MAX_DIAS_CI, diasDeRetencao, avaliarRetencao, createGithubArtifactsClient, createGithubArtifactsStorage } = require('./retention-github.cjs');

const AGORA = Date.parse('2026-12-12T12:00:00Z');

function artifact({ id = 1, nome = 'a', criadoEm = '2026-12-01T00:00:00Z', expiraEm = '2026-12-31T00:00:00Z', expirado = false } = {}) {
  return { id, nome, criadoEm, expiraEm, expirado, bytes: 10 };
}

test('C15 retention days come from the artifact window', () => {
  assert.equal(diasDeRetencao(artifact()), 30);
  assert.equal(diasDeRetencao(artifact({ criadoEm: 'x' })), null);
  assert.equal(diasDeRetencao(artifact({ criadoEm: '2026-12-31T00:00:00Z', expiraEm: '2026-12-01T00:00:00Z' })), null);
});

test('C15 evaluation flags over-limit and still-present expired artifacts', () => {
  const ok = avaliarRetencao([artifact()], { agora: AGORA });
  assert.equal(ok.conforme, true);
  assert.equal(ok.maxDias, MAX_DIAS_CI);

  const excessivo = avaliarRetencao([artifact({ id: 2, nome: 'longo', expiraEm: '2027-02-01T00:00:00Z' })], { agora: AGORA });
  assert.equal(excessivo.conforme, false);
  assert.deepEqual(excessivo.acimaDoLimite, [{ id: 2, nome: 'longo', dias: 62 }]);

  const expirado = avaliarRetencao([artifact({ id: 3, nome: 'velho', expiraEm: '2026-12-01T00:00:00Z' })], { agora: AGORA });
  assert.equal(expirado.conforme, false);
  assert.deepEqual(expirado.expiradosPresentes, [{ id: 3, nome: 'velho' }]);
});

test('C15 evaluation is empty and conforming without artifacts', () => {
  const vazio = avaliarRetencao([], { agora: AGORA });
  assert.equal(vazio.total, 0);
  assert.equal(vazio.conforme, true);
  assert.deepEqual(avaliarRetencao(null, { agora: AGORA }).acimaDoLimite, []);
});

test('C15 GitHub client lists artifacts through the injected API', async () => {
  const chamadas = [];
  const fetchImpl = async (url, options) => {
    chamadas.push({ url, headers: options.headers });
    return { ok: true, status: 200, json: async () => ({ total_count: 1, artifacts: [{ id: 9, name: 'n', created_at: '2026-12-01T00:00:00Z', expires_at: '2026-12-31T00:00:00Z', expired: false, size_in_bytes: 5 }] }) };
  };
  const client = createGithubArtifactsClient({ fetchImpl, token: 't', repository: 'o/r' });
  const lista = await client.listarArtifacts();
  assert.deepEqual(lista, [{ id: 9, nome: 'n', criadoEm: '2026-12-01T00:00:00Z', expiraEm: '2026-12-31T00:00:00Z', expirado: false, bytes: 5 }]);
  assert.match(chamadas[0].url, /\/repos\/o\/r\/actions\/artifacts\?per_page=100&page=1$/);
  assert.equal(chamadas[0].headers.Authorization, 'Bearer t');
});

test('C15 GitHub client paginates the whole artifact set', async () => {
  const pagina = (ids, total) => ({ ok: true, status: 200, json: async () => ({ total_count: total, artifacts: ids.map((id) => ({ id, name: `n${id}`, created_at: '2026-12-01T00:00:00Z', expires_at: '2026-12-31T00:00:00Z', expired: false, size_in_bytes: 1 })) }) });
  const urls = [];
  const fetchImpl = async (url) => {
    urls.push(url);
    if (url.endsWith('page=1')) return pagina(Array.from({ length: 100 }, (_, i) => i + 1), 101);
    return pagina([101], 101);
  };
  const client = createGithubArtifactsClient({ fetchImpl, token: 't', repository: 'o/r' });
  const lista = await client.listarArtifacts();
  assert.equal(lista.length, 101);
  assert.equal(urls.length, 2, 'para exatamente quando a página não está cheia');

  const duplicado = async (url) => (url.endsWith('page=1') ? pagina([1, 2], 2) : pagina([1, 2], 2));
  assert.equal((await createGithubArtifactsClient({ fetchImpl: duplicado, token: 't', repository: 'o/r' }).listarArtifacts()).length, 2, 'sem duplicar entre páginas');

  const falhaMeio = async (url) => (url.endsWith('page=1') ? pagina(Array.from({ length: 100 }, (_, i) => i + 1), 101) : { ok: false, status: 502 });
  await assert.rejects(createGithubArtifactsClient({ fetchImpl: falhaMeio, token: 't', repository: 'o/r' }).listarArtifacts(), /HTTP 502/);

  const invalida = async () => ({ ok: true, status: 200, json: async () => ({ artifacts: null }) });
  await assert.rejects(createGithubArtifactsClient({ fetchImpl: invalida, token: 't', repository: 'o/r' }).listarArtifacts(), /resposta inválida/);
});

test('C15 GitHub client reconciles total_count instead of stopping on a short page', async () => {
  const pagina = (ids, total) => ({ ok: true, status: 200, json: async () => ({ total_count: total, artifacts: ids.map((id) => ({ id, name: `n${id}`, created_at: '2026-12-01T00:00:00Z', expires_at: '2026-12-31T00:00:00Z', expired: false, size_in_bytes: 1 })) }) });
  const urls = [];
  const curta = async (url) => {
    urls.push(url);
    /* 99 na página 1, mas a API informa 101: não pode encerrar. */
    if (url.endsWith('page=1')) return pagina(Array.from({ length: 99 }, (_, i) => i + 1), 101);
    return pagina([100, 101], 101);
  };
  const lista = await createGithubArtifactsClient({ fetchImpl: curta, token: 't', repository: 'o/r' }).listarArtifacts();
  assert.equal(lista.length, 101);
  assert.equal(urls.length, 2);

  /* Duplicados entre páginas não inflam a contagem nem encerram por engano. */
  const duplicado = async (url) => (url.endsWith('page=1') ? pagina([1, 2, 3], 4) : pagina([2, 3, 4], 4));
  assert.equal((await createGithubArtifactsClient({ fetchImpl: duplicado, token: 't', repository: 'o/r' }).listarArtifacts()).length, 4);

  /* Página vazia antes do total é contradição. */
  const vaziaCedo = async (url) => (url.endsWith('page=1') ? pagina([1, 2], 3) : pagina([], 3));
  await assert.rejects(createGithubArtifactsClient({ fetchImpl: vaziaCedo, token: 't', repository: 'o/r' }).listarArtifacts(), /vazia/);

  /* total_count incompatível com a listagem. */
  const inalcancavel = async (url) => (url.endsWith('page=1') ? pagina([1, 2], 5) : pagina([3], 4));
  await assert.rejects(createGithubArtifactsClient({ fetchImpl: inalcancavel, token: 't', repository: 'o/r' }).listarArtifacts(), /inconsistente/);

  /* Sem total_count não há completude demonstrada: rejeita. */
  const semTotal = async () => ({ ok: true, status: 200, json: async () => ({ artifacts: [{ id: 1, name: 'a', created_at: '2026-12-01T00:00:00Z', expires_at: '2026-12-31T00:00:00Z' }] }) });
  await assert.rejects(createGithubArtifactsClient({ fetchImpl: semTotal, token: 't', repository: 'o/r' }).listarArtifacts(), /total_count ausente ou inválido/);
});

test('C15 GitHub client fails when the page limit is exhausted before reconciliation', async () => {
  const sempreCheia = async (url) => ({
    ok: true,
    status: 200,
    json: async () => ({ total_count: 1e6, artifacts: Array.from({ length: 100 }, (_, i) => ({ id: Number(String(url).split('page=')[1]) * 1000 + i, name: 'n', created_at: '2026-12-01T00:00:00Z', expires_at: '2026-12-31T00:00:00Z' })) }),
  });
  await assert.rejects(createGithubArtifactsClient({ fetchImpl: sempreCheia, token: 't', repository: 'o/r' }).listarArtifacts(), /paginação excedeu/);
});

test('C15 evaluation never conforms with invalid retention dates', () => {
  for (const invalido of [artifact({ criadoEm: 'x' }), artifact({ expiraEm: null }), artifact({ criadoEm: '2026-12-31T00:00:00Z', expiraEm: '2026-12-01T00:00:00Z' })]) {
    const out = avaliarRetencao([invalido], { agora: AGORA });
    assert.equal(out.conforme, false);
    assert.equal(out.invalidos.length, 1);
  }
  /* Limite é comparado em milissegundos, sem arredondamento prévio. */
  assert.equal(avaliarRetencao([artifact({ expiraEm: '2026-12-31T00:00:00Z' })], { agora: AGORA }).conforme, true);
  assert.equal(avaliarRetencao([artifact({ expiraEm: '2026-12-31T00:00:00.001Z' })], { agora: AGORA }).conforme, false);
  /* Diferença inferior a um dia não vira arredondamento para dias. */
  assert.equal(diasDeRetencao(artifact({ criadoEm: '2026-12-01T00:00:00Z', expiraEm: '2026-12-30T12:00:00Z' })), 29.5);
  /* Datas com fuso diferente representam o mesmo instante. */
  assert.equal(diasDeRetencao(artifact({ criadoEm: '2026-12-01T00:00:00-03:00', expiraEm: '2026-12-31T03:00:00Z' })), 30);
});

test('C15 GitHub client is fail-closed for HTTP errors and missing configuration', async () => {
  const erro = createGithubArtifactsClient({ fetchImpl: async () => ({ ok: false, status: 403 }), token: 't', repository: 'o/r' });
  await assert.rejects(erro.listarArtifacts(), /HTTP 403/);
  assert.throws(() => createGithubArtifactsClient({ token: 't' }), /token e repository/);
  assert.throws(() => createGithubArtifactsClient({ token: 't', repository: 'o/r', fetchImpl: null }), /fetch/);
});

test('C15 GitHub storage maps artifacts and verifies removal idempotently', async () => {
  const store = new Map([[7, { id: 7, name: 'n', created_at: '2026-12-01T00:00:00Z', expires_at: '2026-12-31T00:00:00Z', expired: false, size_in_bytes: 1 }]]);
  const fetchImpl = async (url, options = {}) => {
    if (options.method === 'DELETE') {
      const id = Number(String(url).split('/').pop());
      if (!store.delete(id)) return { ok: false, status: 404 };
      return { ok: true, status: 204 };
    }
    return { ok: true, status: 200, json: async () => ({ total_count: store.size, artifacts: [...store.values()] }) };
  };
  const storage = createGithubArtifactsStorage({ fetchImpl, token: 't', repository: 'o/r' });
  const [backup] = await storage.listBackups();
  assert.equal(backup.caminho, 'artifact:7');
  assert.equal(await storage.verifyRemoval(backup), true);
  assert.equal(await storage.removeBackup(backup), true);
  assert.equal(await storage.verifyRemoval(backup), false);
  assert.equal(await storage.removeBackup(backup), false, 'já ausente é idempotente');
  await assert.rejects(storage.removeBackup({ caminho: 'invalido' }), /id de artifact inválido/);
});

test('C15 GitHub storage reports a delete failure and recovers on retry', async () => {
  let falhar = true;
  const presente = new Map([[9, { id: 9, name: 'n', created_at: '2026-12-01T00:00:00Z', expires_at: '2026-12-31T00:00:00Z', expired: false, size_in_bytes: 1 }]]);
  const fetchImpl = async (url, options = {}) => {
    if (options.method === 'DELETE') {
      if (falhar) { falhar = false; return { ok: false, status: 500 }; }
      presente.delete(9);
      return { ok: true, status: 204 };
    }
    return { ok: true, status: 200, json: async () => ({ total_count: presente.size, artifacts: [...presente.values()] }) };
  };
  const storage = createGithubArtifactsStorage({ fetchImpl, token: 't', repository: 'o/r' });
  const [backup] = await storage.listBackups();
  await assert.rejects(storage.removeBackup(backup), /HTTP 500/);
  assert.equal(await storage.verifyRemoval(backup), true, 'falha não pode remover');
  assert.equal(await storage.removeBackup(backup), true, 'nova tentativa recupera');
  assert.equal(await storage.verifyRemoval(backup), false);
});

test('C15-R01 v2 total_count exige igualdade exata com os ids únicos', async () => {
  const art = (ids) => ids.map((id) => ({ id, name: `n${id}`, created_at: '2026-12-01T00:00:00Z', expires_at: '2026-12-31T00:00:00Z', expired: false, size_in_bytes: 1 }));
  const respostas = (paginas) => {
    let i = 0;
    return async (url) => {
      const p = Number(String(url).split('&page=')[1]);
      const r = paginas[p - 1];
      if (!r) return { ok: true, status: 200, json: async () => ({ total_count: paginas.total, artifacts: [] }) };
      return { ok: true, status: 200, json: async () => ({ total_count: paginas.total, artifacts: art(r) }) };
    };
  };
  const rodar = (paginas) => createGithubArtifactsClient({ fetchImpl: respostas(paginas), token: 't', repository: 'o/r' }).listarArtifacts();

  /* Aceitos: igualdade exata. */
  assert.equal((await rodar(Object.assign([[1, 2, 3]], { total: 3 }))).length, 3);
  assert.equal((await rodar(Object.assign([[], []], { total: 0 }))).length, 0);
  /* Mais ids que o total: contradição, mesmo acima de 100. */
  await assert.rejects(rodar(Object.assign([[1, 2, 3]], { total: 2 })), /mais artifacts únicos/);
  await assert.rejects(rodar(Object.assign([Array.from({ length: 100 }, (_, i) => i + 1)], { total: 99 })), /mais artifacts únicos/);
  /* Menos ids que o total: continua paginando. */
  const duasPaginas = [[1, 2, 3], [4, 5]];
  duasPaginas.total = 5;
  assert.equal((await rodar(duasPaginas)).length, 5);
  /* total_count = 0 com artifacts recebidos: rejeitar. */
  await assert.rejects(rodar(Object.assign([[1]], { total: 0 })), /mais artifacts únicos/);
  /* total_count inválido: rejeitar sem converter. */
  for (const total of [-1, 1.5, '10', 'abc', true, null]) {
    const fetchImpl = async () => ({ ok: true, status: 200, json: async () => ({ total_count: total, artifacts: art([1]) }) });
    await assert.rejects(createGithubArtifactsClient({ fetchImpl, token: 't', repository: 'o/r' }).listarArtifacts(), /total_count ausente ou inválido/, `total ${JSON.stringify(total)}`);
  }
  /* Duplicados entre páginas reconciliam pelo conjunto único. */
  const duplicado = [[1, 2], [2, 3]];
  duplicado.total = 3;
  assert.equal((await rodar(duplicado)).length, 3);
});

test('C15-A01 signal é propagado ao fetch (listagem e exclusão)', async () => {
  const sinais = [];
  const fetchImpl = async (url, options = {}) => {
    sinais.push(options.signal);
    if (options.method === 'DELETE') return { ok: true, status: 204 };
    return { ok: true, status: 200, json: async () => ({ total_count: 1, artifacts: [{ id: 1, name: 'a', created_at: '2026-12-01T00:00:00Z', expires_at: '2026-12-31T00:00:00Z' }] }) };
  };
  const controller = new AbortController();
  const client = createGithubArtifactsClient({ fetchImpl, token: 't', repository: 'o/r', signal: controller.signal });
  await client.listarArtifacts();
  await client.excluirArtifact(1);
  assert.equal(sinais.length, 2);
  assert.equal(sinais.every((s) => s === controller.signal), true);
});
