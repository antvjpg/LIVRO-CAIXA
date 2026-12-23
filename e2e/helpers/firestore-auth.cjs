'use strict';

/* C.O.D.E. — autenticação da conta QA e sondas de provedor/conta cruzada. */

const { readFirebaseWebConfig } = require('./firestore-client.cjs');

const SIGNIN_QUOTA_RETRY_DELAYS_MS = [2000, 5000];

function isPasswordQuota(res, body) {
  if (res.status === 429) return true;
  return String((body && body.error && body.error.message) || '').includes('QUOTA_EXCEEDED');
}

async function signIn(email, password, { retryDelaysMs = SIGNIN_QUOTA_RETRY_DELAYS_MS } = {}) {
  const { apiKey, projectId } = readFirebaseWebConfig();
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`;
  const init = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  };

  let res;
  let body;
  for (let attempt = 0; ; attempt += 1) {
    res = await fetch(url, init);
    body = await res.json().catch(() => ({}));
    if (!isPasswordQuota(res, body) || attempt >= retryDelaysMs.length) break;
    await new Promise((r) => setTimeout(r, retryDelaysMs[attempt]));
  }

  if (!res.ok) {
    const err = new Error(`BLOCKED: login REST da conta QA falhou (${body?.error?.message || res.status})`);
    err.code = 'CODE_BLOCKED';
    err.reason = body?.error?.message || String(res.status);
    throw err;
  }
  return { uid: body.localId, idToken: body.idToken, email: body.email, projectId };
}

async function signUpOrCreate(email, password) {
  const { apiKey, projectId } = readFirebaseWebConfig();
  const headers = { 'Content-Type': 'application/json' };
  let res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  let body = await res.json().catch(() => ({}));
  let how = 'criada';
  if (!res.ok) {
    const codigo = body?.error?.message || String(res.status);
    if (!codigo.includes('EMAIL_EXISTS')) {
      const err = new Error(`BLOCKED: cadastro REST da conta secundária falhou (${codigo})`);
      err.code = 'CODE_BLOCKED';
      err.reason = codigo;
      throw err;
    }
    res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const codigoLogin = body?.error?.message || String(res.status);
      const err = new Error(`BLOCKED: login REST da conta secundária falhou (${codigoLogin})`);
      err.code = 'CODE_BLOCKED';
      err.reason = codigoLogin;
      throw err;
    }
    how = 'existente';
  }
  return { uid: body.localId, idToken: body.idToken, email: body.email, projectId, how };
}

async function probeAuthProvider() {
  const { apiKey } = readFirebaseWebConfig();
  const url = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`;
  let res;
  let body;
  try {
    /* Timeout de 30s: sem ele, um fetch sem resposta deixa o CI travado
       indefinidamente (sem timeout nativo no fetch do Node). */
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'invalid@invalid.invalid', password: 'Probe123!', returnSecureToken: true }),
      signal: controller.signal,
    });
    clearTimeout(timeout);
    body = await res.json().catch(() => ({}));
  } catch (err) {
    if (err.name === 'AbortError') {
      return { ok: false, code: 'auth_timeout', message: 'Timeout (30s) ao contatar o Identity Toolkit — rede bloqueada ou resposta lenta.' };
    }
    return { ok: false, code: 'network_error', message: `Falha de rede ao contatar o Identity Toolkit: ${err.message}` };
  }
  const codigo = body?.error?.message || String(res.status);
  if (res.status === 400 && (codigo.includes('INVALID_EMAIL') || codigo.includes('EMAIL_EXISTS'))) {
    return { ok: true, code: 'provider_active', message: 'Provedor E-mail/senha está ativo (Firebase processou a requisição de cadastro de teste).' };
  }
  if (res.status === 400 && codigo.includes('TOO_MANY_ATTEMPTS_TRY_LATER')) {
    return { ok: false, code: 'auth_rate_limited', message: 'Provedor ativo, mas a cota de requisições do Identity Toolkit está temporariamente esgotada (sinal: TOO_MANY_ATTEMPTS_TRY_LATER). Aguardar a janela de cota.' };
  }
  if (res.status === 400 && (codigo.includes('OPERATION_NOT_ALLOWED') || codigo.includes('PASSWORD_LOGIN_DISABLED'))) {
    return { ok: false, code: 'provider_disabled', message: 'Provedor E-mail/senha está DESABILITADO no Firebase Console (sinal: ' + codigo + ').' };
  }
  if (res.status === 429 || codigo.includes('QUOTA_EXCEEDED')) {
    return { ok: false, code: 'auth_quota_exceeded', message: 'Cota de verificação de senha do Auth esgotada (sinal: ' + codigo + '). Aguardar a janela de cota.' };
  }
  if (res.status >= 500) {
    return { ok: false, code: 'provider_error', message: 'Erro do servidor do Identity Toolkit (HTTP ' + res.status + ': ' + codigo + ').' };
  }
  return { ok: false, code: 'unknown', message: 'Resposta inesperada do Identity Toolkit (HTTP ' + res.status + ': ' + codigo + ').' };
}

async function probeCrossAccount(uidAlvo, idTokenOutraConta, projectId) {
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents`;
  const lista = `${base}/livrocaixa/${uidAlvo}/entries?pageSize=1`;
  const anonimo = await fetch(lista);
  await anonimo.arrayBuffer().catch(() => null);
  const alheio = await fetch(lista, { headers: { Authorization: `Bearer ${idTokenOutraConta}` } });
  await alheio.arrayBuffer().catch(() => null);
  const escrita = await fetch(`${base}/livrocaixa/${uidAlvo}/entries/prova-c.o.d.e-sonda`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${idTokenOutraConta}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields: { origem: { stringValue: 'C.O.D.E.-auditoria-regras' } } }),
  });
  await escrita.arrayBuffer().catch(() => null);
  return { anonimo: anonimo.status, alheio: alheio.status, escrita: escrita.status };
}

async function deleteOwnAccount(idToken) {
  if (!idToken) {
    throw new Error('Recusado: exclusão de conta exige o idToken do próprio usuário QA');
  }
  const { apiKey } = readFirebaseWebConfig();
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (res.status === 404) return false; /* conta já não existe */
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const code = body?.error?.message || String(res.status);
    throw new Error(`Falha ao excluir a conta Auth QA (HTTP ${res.status}: ${code})`);
  }
  return true;
}

module.exports = {
  SIGNIN_QUOTA_RETRY_DELAYS_MS,
  isPasswordQuota,
  signIn,
  signUpOrCreate,
  probeAuthProvider,
  probeCrossAccount,
  deleteOwnAccount,
};
