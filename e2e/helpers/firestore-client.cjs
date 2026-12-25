'use strict';

/* C.O.D.E. — cliente REST do Firestore da conta QA: configuração pública,
 * transporte com retentativa e leitura/exclusão de documentos escopados.
 * Reset e autenticação são módulos próprios. */

const fs = require('fs');
const path = require('path');
const { config } = require('./env.cjs');

const COLLECTIONS = [
  'banks', 'categories', 'entries', 'investments', 'pockets', 'yieldsLog',
  'recurringBills', 'receivables', 'budgets', 'goals', 'cards', 'purchases',
  'invoiceLaunches', 'diagnostics',
];

const QUOTA_RETRY_DELAYS_MS = [2000, 5000];

const QUOTA_COOLDOWN_MS = 10 * 60 * 1000;

let quotaExhaustedUntil = 0;

const TRANSIENT_RETRY_DELAYS_MS = [1000, 3000];

const TRANSIENT_NETWORK_CODES = new Set(['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EPIPE', 'EAI_AGAIN']);

const COLLECTION_RE = /^[A-Za-z0-9_-]{1,150}$/;

function readFirebaseWebConfig() {
  const html = fs.readFileSync(path.join(config.root, 'js', '00-bootstrap.js'), 'utf8');
  const apiKey = /apiKey:\s*"([^"]+)"/.exec(html)?.[1];
  const projectId = /projectId:\s*"([^"]+)"/.exec(html)?.[1];
  if (!apiKey || !projectId) {
    const err = new Error('BLOCKED: não foi possível ler a config pública do Firebase em js/00-bootstrap.js');
    err.code = 'CODE_BLOCKED';
    throw err;
  }
  return { apiKey, projectId: projectId };
}

async function fetchWithQuotaRetry(url, init) {
  let res = await fetch(url, init);
  let attempt = 0;
  while (res.status === 429 && attempt < QUOTA_RETRY_DELAYS_MS.length && Date.now() >= quotaExhaustedUntil) {
    await new Promise((r) => setTimeout(r, QUOTA_RETRY_DELAYS_MS[attempt]));
    attempt += 1;
    res = await fetch(url, init);
  }
  if (res.status === 429 && Date.now() >= quotaExhaustedUntil) quotaExhaustedUntil = Date.now() + QUOTA_COOLDOWN_MS;
  return res;
}

function isTransientNetworkError(err) {
  if (!err) return false;
  if (err.name === 'TypeError' && /fetch failed/i.test(String(err.message || ''))) return true;
  return TRANSIENT_NETWORK_CODES.has(err.code);
}

/* Cota do Firestore esgotada é condição de infraestrutura, não divergência do
   aplicativo: sinaliza BLOCKED (code=CODE_BLOCKED) para o classificador do
   relatório e para o cache seletivo, evitando cascata de FAIL/429. */
function isQuotaResponse(res, codigo = '') {
  return res.status === 429 || /(?:quota[_ ]?exceeded|insufficient quota)/i.test(String(codigo));
}

function quotaBlockedError(acao, res, codigo = '') {
  const motivo = codigo || `HTTP ${res.status}`;
  const err = new Error(
    `BLOCKED: cota do Firestore esgotada ao ${acao} (${motivo}) — infraestrutura, reexecutar após normalizar a cota`
  );
  err.code = 'CODE_BLOCKED';
  err.reason = motivo;
  return err;
}

async function fetchCollectionPage(url, init = {}) {
  const { headers, ...rest } = init;
  const requestInit = {
    ...rest,
    cache: 'no-store',
    headers: { ...(headers || {}), 'Cache-Control': 'no-cache' },
  };
  let tentativas = 0;
  for (;;) {
    let res;
    try {
      res = await fetchWithQuotaRetry(url, requestInit);
    } catch (err) {
      if (isTransientNetworkError(err) && tentativas < TRANSIENT_RETRY_DELAYS_MS.length) {
        await new Promise((r) => setTimeout(r, TRANSIENT_RETRY_DELAYS_MS[tentativas]));
        tentativas += 1;
        continue;
      }
      const finalErr = new Error(
        `Falha de rede ao listar coleção após ${tentativas + 1} tentativa(s): ${String(err && err.message || err)}`
      );
      finalErr.code = 'CODE_LIST_NETWORK_FAILED';
      finalErr.cause = err;
      throw finalErr;
    }
    if (res.status >= 500 && res.status <= 599) {
      await res.arrayBuffer().catch(() => {});
      if (tentativas < TRANSIENT_RETRY_DELAYS_MS.length) {
        await new Promise((r) => setTimeout(r, TRANSIENT_RETRY_DELAYS_MS[tentativas]));
        tentativas += 1;
        continue;
      }
      const finalErr = new Error(
        `Falha transitória ao listar coleção após ${tentativas + 1} tentativa(s): HTTP ${res.status}`
      );
      finalErr.code = 'CODE_LIST_NETWORK_FAILED';
      throw finalErr;
    }
    return res;
  }
}

async function listCollection(uid, idToken, projectId, collection) {
  assertCollection(collection);
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/livrocaixa/${uid}/${collection}`;
  const out = [];
  let pageToken = '';
  /* Trilha por página (só contagens/sinais — nunca token nem conteúdo):
     permite ler o diagnóstico no relatório sem expor dado algum. */
  const trilha = [];
  for (let guard = 0; guard < 20; guard++) {
    const url = `${base}?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetchCollectionPage(url, { headers: { Authorization: `Bearer ${idToken}` } });
    if (res.status === 404) return out; /* coleção inexistente = vazia */
    if (!res.ok) {
      const corpo = await res.text().catch(() => '');
      const codigo = (() => { try { return JSON.parse(corpo)?.error?.message || ''; } catch { return ''; } })();
      if (isQuotaResponse(res, codigo)) throw quotaBlockedError(`listar ${collection}`, res, codigo);
      throw new Error(
        `Falha ao listar ${collection}: HTTP ${res.status}${codigo ? ` (${codigo})` : ''}` +
        ` — trilha=${trilha.join('|') || 'vazia'}`
      );
    }
    const body = await res.json();
    const docs = body.documents || [];
    trilha.push(`p${guard + 1}:${docs.length}${body.nextPageToken ? 'T' : '-'}`);
    for (const doc of docs) {
      assertScoped(uid, doc.name);
      out.push({ path: doc.name, fields: decodeFields(doc.fields || {}) });
    }
    if (!body.nextPageToken) return out;
    /* Sem progresso: repetição de token ou página vazia com token indicam
       paginação patológica — parar cedo, com evidência, em vez de repetir 20×. */
    if (body.nextPageToken === pageToken) {
      throw new Error(
        `Falha ao listar ${collection}: token de paginação repetido após ${guard + 1} página(s)` +
        ` — trilha=${trilha.join('|')} — listagem inconclusiva, reset recusado`
      );
    }
    if (docs.length === 0) {
      throw new Error(
        `Falha ao listar ${collection}: página vazia com token após ${guard + 1} página(s)` +
        ` — trilha=${trilha.join('|')} — listagem inconclusiva, reset recusado`
      );
    }
    pageToken = body.nextPageToken;
  }
  /* Paginação estourada: nunca entregar lista incompleta como se fosse o
     conjunto real (senão o reset ficaria silenciosamente incompleto). */
  throw new Error(
    `Falha ao listar ${collection}: mais de 20 páginas de documentos` +
    ` — trilha=${trilha.join('|')} — reset incompleto recusado`
  );
}

function decodeFields(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) {
    if (v.stringValue !== undefined) out[k] = v.stringValue;
    else if (v.integerValue !== undefined) out[k] = Number(v.integerValue);
    else if (v.doubleValue !== undefined) out[k] = Number(v.doubleValue);
    else if (v.booleanValue !== undefined) out[k] = v.booleanValue;
    else if (v.nullValue !== undefined) out[k] = null;
    else if (v.arrayValue) out[k] = (v.arrayValue.values || []).map((x) => decodeFields({ v: x }).v);
    else if (v.mapValue) out[k] = decodeFields(v.mapValue.fields || {});
    else out[k] = null;
  }
  return out;
}

async function deleteDoc(uid, idToken, projectId, docPath) {
  assertScoped(uid, docPath);
  const res = await fetchWithQuotaRetry(`https://firestore.googleapis.com/v1/${docPath}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.status === 404) return false;
  if (!res.ok) {
    const corpo = await res.text().catch(() => '');
    const codigo = (() => { try { return JSON.parse(corpo)?.error?.message || ''; } catch { return ''; } })();
    if (isQuotaResponse(res, codigo)) throw quotaBlockedError(`excluir ${docPath}`, res, codigo);
    throw new Error(`Falha ao excluir ${docPath}: HTTP ${res.status}`);
  }
  return true;
}

function docPathOf(docPath) {
  const s = String(docPath || '');
  const marker = '/documents/';
  const i = s.lastIndexOf(marker);
  return i >= 0 ? s.slice(i + marker.length) : s;
}

function assertScoped(uid, docPath) {
  const rel = docPathOf(docPath);
  const prefix = `livrocaixa/${uid}/`;
  if (!uid || !(rel === `livrocaixa/${uid}` || rel.startsWith(prefix))) {
    throw new Error(`Recusado: caminho fora do escopo QA (${rel || docPath})`);
  }
}

function assertCollection(collection) {
  if (!COLLECTION_RE.test(String(collection || ''))) {
    throw new Error(`Recusado: nome de coleção inválido (${String(collection).slice(0, 50)})`);
  }
}

module.exports = {
  COLLECTIONS,
  QUOTA_RETRY_DELAYS_MS,
  QUOTA_COOLDOWN_MS,
  TRANSIENT_RETRY_DELAYS_MS,
  TRANSIENT_NETWORK_CODES,
  COLLECTION_RE,
  readFirebaseWebConfig,
  isQuotaResponse,
  quotaBlockedError,
  fetchWithQuotaRetry,
  isTransientNetworkError,
  fetchCollectionPage,
  listCollection,
  decodeFields,
  deleteDoc,
  docPathOf,
  assertScoped,
  assertCollection,
};
