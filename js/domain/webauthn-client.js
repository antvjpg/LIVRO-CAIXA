/* LIVRO-CAIXA · js/domain/webauthn-client.js — cliente WebAuthn (frontend).
   Chama o Worker (/webauthn/*) com Firebase ID token. Sem segredos. */

(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) module.exports = factory();
  else root.LivroCaixaWebAuthn = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  let baseUrl = '';
  const TIMEOUT_MS = 15000;

  function setBaseUrl(url) { baseUrl = typeof url === 'string' ? url.trim().replace(/\/+$/, '') : ''; }
  function getBaseUrl() {
    if (baseUrl) return baseUrl;
    if (typeof window !== 'undefined') {
      const w = window.LC_WORKER_BASE_URL || window.__LIVRO_CAIXA_WORKER_URL__ || '';
      if (w) return String(w).trim().replace(/\/+$/, '');
      const meta = document.querySelector('meta[name="lc-worker-url"]');
      if (meta && meta.content) return String(meta.content).trim().replace(/\/+$/, '');
    }
    return '';
  }
  function isConfigured() { return Boolean(getBaseUrl()); }

  function b64urlToBuffer(value) {
    const pad = '='.repeat((4 - (value.length % 4)) % 4);
    const base64 = (value + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(base64);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes.buffer;
  }
  function bufferToB64url(buffer) {
    const bytes = new Uint8Array(buffer);
    let str = '';
    for (let i = 0; i < bytes.length; i += 1) str += String.fromCharCode(bytes[i]);
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  async function request(path, { method = 'GET', body, idToken } = {}) {
    const base = getBaseUrl();
    if (!base) throw Object.assign(new Error('Biometria no servidor não configurada (URL do Worker ausente).'), { code: 'not_configured' });
    if (!idToken) throw Object.assign(new Error('Sessão inválida. Faça login novamente.'), { code: 'not_authenticated' });
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), TIMEOUT_MS) : null;
    let res;
    try {
      res = await fetch(`${base}${path}`, {
        method,
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller ? controller.signal : undefined
      });
    } catch (err) {
      throw Object.assign(new Error(err && err.name === 'AbortError' ? 'Tempo esgotado ao validar biometria.' : 'Falha de rede ao validar biometria.'), { code: 'network' });
    } finally {
      if (timer) clearTimeout(timer);
    }
    const text = await res.text().catch(() => '');
    let parsed = null;
    try { parsed = text ? JSON.parse(text) : null; } catch { parsed = null; }
    if (!res.ok) {
      const err = new Error((parsed && parsed.error) || 'Falha na validação biométrica.');
      err.code = (parsed && parsed.code) || `http_${res.status}`;
      err.status = res.status;
      throw err;
    }
    return parsed || {};
  }

  function toCreationOptions(publicKey) {
    return {
      ...publicKey,
      challenge: b64urlToBuffer(publicKey.challenge),
      user: { ...publicKey.user, id: b64urlToBuffer(publicKey.user.id) },
      excludeCredentials: (publicKey.excludeCredentials || []).map((c) => ({ ...c, id: b64urlToBuffer(c.id) }))
    };
  }

  function toRequestOptions(publicKey) {
    return {
      ...publicKey,
      challenge: b64urlToBuffer(publicKey.challenge),
      allowCredentials: (publicKey.allowCredentials || []).map((c) => ({ ...c, id: b64urlToBuffer(c.id) }))
    };
  }

  function serializeCreationCredential(cred) {
    const response = cred.response;
    return {
      id: cred.id,
      rawId: bufferToB64url(cred.rawId),
      type: cred.type,
      authenticatorAttachment: cred.authenticatorAttachment || null,
      response: {
        clientDataJSON: bufferToB64url(response.clientDataJSON),
        attestationObject: bufferToB64url(response.attestationObject),
        transports: typeof response.getTransports === 'function' ? response.getTransports() : []
      },
      clientExtensionResults: typeof cred.getClientExtensionResults === 'function' ? cred.getClientExtensionResults() : {}
    };
  }

  function serializeAssertionCredential(cred) {
    const response = cred.response;
    return {
      id: cred.id,
      rawId: bufferToB64url(cred.rawId),
      type: cred.type,
      authenticatorAttachment: cred.authenticatorAttachment || null,
      response: {
        clientDataJSON: bufferToB64url(response.clientDataJSON),
        authenticatorData: bufferToB64url(response.authenticatorData),
        signature: bufferToB64url(response.signature),
        userHandle: response.userHandle ? bufferToB64url(response.userHandle) : null
      },
      clientExtensionResults: typeof cred.getClientExtensionResults === 'function' ? cred.getClientExtensionResults() : {}
    };
  }

  async function register({ idToken }) {
    const options = await request('/webauthn/register/options', { method: 'POST', idToken, body: {} });
    const cred = await navigator.credentials.create({ publicKey: toCreationOptions(options.publicKey) });
    if (!cred) throw Object.assign(new Error('Registro biométrico cancelado.'), { code: 'cancelled' });
    const result = await request('/webauthn/register/verify', {
      method: 'POST',
      idToken,
      body: { challengeId: options.challengeId, response: serializeCreationCredential(cred) }
    });
    return result;
  }

  async function authenticate({ idToken }) {
    const options = await request('/webauthn/authenticate/options', { method: 'POST', idToken, body: {} });
    const cred = await navigator.credentials.get({ publicKey: toRequestOptions(options.publicKey) });
    if (!cred) throw Object.assign(new Error('Autenticação biométrica cancelada.'), { code: 'cancelled' });
    const result = await request('/webauthn/authenticate/verify', {
      method: 'POST',
      idToken,
      body: { challengeId: options.challengeId, response: serializeAssertionCredential(cred) }
    });
    return result;
  }

  async function listCredentials({ idToken }) {
    return request('/webauthn/credentials', { method: 'GET', idToken });
  }

  async function removeCredential({ idToken, credentialId }) {
    return request('/webauthn/credentials/delete', { method: 'POST', idToken, body: { credentialId } });
  }

  return { setBaseUrl, getBaseUrl, isConfigured, register, authenticate, listCredentials, removeCredential };
});
