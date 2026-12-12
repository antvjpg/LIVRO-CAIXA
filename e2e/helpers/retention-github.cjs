'use strict';

/* B6/C15 (12/12/2026) — auditoria de retenção dos artifacts do GitHub.
 *
 * Reutiliza a política Q8 (limite de CI) e não apaga nada por padrão: a
 * exclusão é uma operação destrutiva que exige autorização explícita. Este
 * módulo lista os artifacts reais, calcula a retenção configurada e sinaliza
 * (a) artifact acima do limite e (b) artifact já expirado mas ainda presente.
 *
 * API injetável (`fetchImpl`) para testes locais determinísticos. Saída
 * minimizada: id, nome e dias; nenhum conteúdo de artifact.
 */

const MAX_DIAS_CI = 30;
const DIA_MS = 24 * 60 * 60 * 1000;

function janelaMs(artifact) {
  const criado = Date.parse(artifact.criadoEm);
  const expira = Date.parse(artifact.expiraEm);
  if (!Number.isFinite(criado) || !Number.isFinite(expira) || expira < criado) return null;
  return { criado, expira, janela: expira - criado };
}

function diasDeRetencao(artifact) {
  const janela = janelaMs(artifact);
  if (!janela) return null;
  return Math.round((janela.janela / DIA_MS) * 100) / 100;
}

function avaliarRetencao(artifacts, { maxDias = MAX_DIAS_CI, agora = Date.now() } = {}) {
  const lista = Array.isArray(artifacts) ? artifacts : [];
  const acimaDoLimite = [];
  const expiradosPresentes = [];
  const invalidos = [];
  const limiteMs = maxDias * DIA_MS;
  for (const artifact of lista) {
    const janela = janelaMs(artifact);
    if (!janela) {
      /* Sem datas válidas não é possível provar conformidade: registro explícito. */
      invalidos.push(Object.freeze({ id: artifact.id, nome: artifact.nome, criadoEm: artifact.criadoEm ?? null, expiraEm: artifact.expiraEm ?? null }));
      continue;
    }
    if (janela.janela > limiteMs) acimaDoLimite.push(Object.freeze({ id: artifact.id, nome: artifact.nome, dias: Math.round((janela.janela / DIA_MS) * 100) / 100 }));
    if (artifact.expirado === true || janela.expira <= agora) {
      expiradosPresentes.push(Object.freeze({ id: artifact.id, nome: artifact.nome }));
    }
  }
  return Object.freeze({
    total: lista.length,
    maxDias,
    acimaDoLimite: Object.freeze(acimaDoLimite),
    expiradosPresentes: Object.freeze(expiradosPresentes),
    invalidos: Object.freeze(invalidos),
    conforme: acimaDoLimite.length === 0 && expiradosPresentes.length === 0 && invalidos.length === 0,
  });
}

function createGithubArtifactsClient({ fetchImpl = globalThis.fetch, token, repository, apiBase = 'https://api.github.com' } = {}) {
  if (typeof fetchImpl !== 'function') throw new Error('fetch indisponível');
  if (!token || !repository) throw new Error('token e repository são obrigatórios');
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  async function pedir(url, options = {}) {
    const resposta = await fetchImpl(url, { ...options, headers: { ...headers, ...(options.headers || {}) } });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status} em ${String(url).replace(apiBase, '')}`);
    return resposta.status === 204 ? null : resposta.json();
  }

  /* Paginação completa: uma auditoria parcial nunca pode concluir
     conformidade do conjunto. `total_count` da API é reconciliado por
     igualdade exata com os IDs únicos; página curta não encerra a consulta se
     o total não foi alcançado. Contradições e falhas de página propagam. */
  const MAX_PAGINAS = 100;
  function lerTotal(dados, pagina) {
    if (!('total_count' in dados)) return null;
    const total = dados.total_count;
    if (typeof total !== 'number' || !Number.isInteger(total) || total < 0) {
      throw new Error(`total_count inválido na página ${pagina}: ${JSON.stringify(total)}`);
    }
    return total;
  }
  async function listarArtifacts() {
    const porId = new Map();
    let totalInformado = null;
    for (let pagina = 1; pagina <= MAX_PAGINAS; pagina += 1) {
      const dados = await pedir(`${apiBase}/repos/${repository}/actions/artifacts?per_page=100&page=${pagina}`);
      if (!dados || !Array.isArray(dados.artifacts)) throw new Error(`resposta inválida da API (página ${pagina})`);
      const total = lerTotal(dados, pagina);
      if (total !== null) {
        if (totalInformado !== null && total !== totalInformado) throw new Error(`total_count inconsistente entre páginas (${totalInformado} → ${total})`);
        totalInformado = total;
      }
      for (const a of dados.artifacts) {
        if (porId.has(a.id)) continue;
        porId.set(a.id, Object.freeze({
          id: a.id,
          nome: a.name,
          criadoEm: a.created_at,
          expiraEm: a.expires_at,
          expirado: a.expired === true,
          bytes: a.size_in_bytes,
        }));
      }
      if (totalInformado !== null) {
        /* Igualdade exata: a mais não é reconciliação, é contradição. */
        if (porId.size > totalInformado) throw new Error(`mais artifacts únicos (${porId.size}) do que o total_count informado (${totalInformado})`);
        if (porId.size === totalInformado) return [...porId.values()];
        if (dados.artifacts.length === 0) throw new Error(`página ${pagina} vazia com total_count=${totalInformado} e apenas ${porId.size} ids únicos`);
        continue;
      }
      if (dados.artifacts.length < 100) return [...porId.values()];
    }
    throw new Error(`paginação excedeu ${MAX_PAGINAS} páginas sem reconciliar o total${totalInformado === null ? '' : ` (${totalInformado})`}`);
  }

  /* Exclusão real: 204 = excluído; 404 = já ausente (idempotente); demais = falha. */
  async function excluirArtifact(id) {
    const numero = Number(id);
    if (!Number.isInteger(numero) || numero <= 0) throw new Error('id de artifact inválido');
    const resposta = await fetchImpl(`${apiBase}/repos/${repository}/actions/artifacts/${numero}`, { method: 'DELETE', headers });
    if (resposta.status === 204) return true;
    if (resposta.status === 404) return false;
    throw new Error(`HTTP ${resposta.status} ao excluir artifact`);
  }

  return Object.freeze({ listarArtifacts, excluirArtifact });
}

/* Storage no contrato esperado pelo executor assíncrono (retention-async.cjs). */
function createGithubArtifactsStorage(options = {}) {
  const client = createGithubArtifactsClient(options);
  const idDe = (item) => Number(String(item && item.caminho ? item.caminho : '').split(':')[1]);
  return Object.freeze({
    listBackups: async () => (await client.listarArtifacts()).map((a) => Object.freeze({ caminho: `artifact:${a.id}`, nome: a.nome, origemExpiradaEm: Date.parse(a.expiraEm) })),
    removeBackup: async (item) => client.excluirArtifact(idDe(item)),
    verifyRemoval: async (item) => {
      const id = idDe(item);
      const lista = await client.listarArtifacts();
      return lista.some((a) => a.id === id);
    },
  });
}

if (require.main === module) {
  const aplicar = process.argv.includes('--apply');
  const token = process.env.GITHUB_TOKEN;
  const repository = process.env.GITHUB_REPOSITORY;
  if (aplicar) {
    /* Caminho operacional do executor assíncrono. Com artifacts do GitHub,
       a expiração nativa costuma tornar a lista inelegível; o executor apenas
       confirma o estado e nunca presume exclusão.
       O executor é síncrono no módulo de retenção; aqui ele é assíncrono. */
    const { runBackupRetentionAsync } = require('./retention-async.cjs');
    const storage = createGithubArtifactsStorage({ token, repository });
    runBackupRetentionAsync({ storage })
      .then((relatorio) => {
        console.log(JSON.stringify(relatorio, null, 2));
        if (!relatorio.ok) process.exitCode = 1;
      })
      .catch((error) => {
        console.error(`FALHA: ${error.message}`);
        process.exitCode = 1;
      });
  } else {
    createGithubArtifactsClient({ token, repository })
      .listarArtifacts()
      .then((artifacts) => {
        const avaliacao = avaliarRetencao(artifacts);
        console.log(JSON.stringify(avaliacao, null, 2));
        if (!avaliacao.conforme) process.exitCode = 1;
      })
      .catch((error) => {
        console.error(`FALHA: ${error.message}`);
        process.exitCode = 1;
      });
  }
}

module.exports = { MAX_DIAS_CI, diasDeRetencao, avaliarRetencao, createGithubArtifactsClient, createGithubArtifactsStorage };
