import { json, withHeaders } from "../shared/http.js";
import { verifyFirebaseIdToken } from "../auth/firebase-id-token.js";
import { getGoogleAccessToken } from "../push/service-account.js";
import { getDocument, createDocument, patchDocument, deleteDocument, fromFirestoreFields, documentPath } from "../push/firestore.js";
import { randomB64url, b64urlToBytes, bytesToB64url } from "./base64url.js";
import { verifyRegistrationResponse, verifyAuthenticationResponse } from "./verify.js";

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const MAX_CREDENTIALS_PER_USER = 10;

function nowIso() { return new Date().toISOString(); }

function getAllowedOrigins(env) {
  return String(env.ALLOW_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function getRpConfig(env, requestOrigin) {
  const allowedOrigins = getAllowedOrigins(env);
  if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
    const err = new Error("Origem não autorizada."); err.status = 403; err.code = "origin_blocked"; throw err;
  }
  const rpId = String(env.WEBAUTHN_RP_ID || "").trim();
  if (!rpId) { const err = new Error("WEBAUTHN_RP_ID não configurado."); err.status = 503; err.code = "webauthn_not_configured"; throw err; }
  const rpName = String(env.WEBAUTHN_RP_NAME || "Livro-Caixa").trim() || "Livro-Caixa";
  // origin deve pertencer ao rpId
  let originHost = "";
  try { originHost = new URL(requestOrigin).hostname; } catch { const err = new Error("Origem inválida."); err.status = 403; throw err; }
  if (originHost !== rpId) { const err = new Error("Origem não corresponde ao RP ID."); err.status = 403; err.code = "origin_rp_mismatch"; throw err; }
  return { rpId, rpName, origin: requestOrigin, allowedOrigins };
}

async function readJsonBody(request, maxBytes = 64 * 1024) {
  const text = await request.text();
  if (text.length > maxBytes) { const err = new Error("Payload grande demais."); err.status = 413; throw err; }
  try { return text ? JSON.parse(text) : {}; } catch { const err = new Error("JSON inválido."); err.status = 400; throw err; }
}

function errJson(err, cors) {
  const status = Number(err.status) || 500;
  const safe = status >= 500 ? "Erro interno." : (err.message || "Erro.");
  return json({ error: safe, code: err.code || "error" }, status, cors);
}

function toFs(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toFs) } };
  const fields = {};
  for (const k of Object.keys(value)) fields[k] = toFs(value[k]);
  return { mapValue: { fields } };
}

function fields(obj) {
  const out = {};
  for (const k of Object.keys(obj)) out[k] = toFs(obj[k]);
  return out;
}

async function getDoc(project, token, path) {
  const doc = await getDocument(project, token, path);
  if (!doc) return null;
  return { id: path.split("/").pop(), ...fromFirestoreFields(doc.fields || {}) };
}

async function putDoc(project, token, collectionPath, docId, data) {
  return createDocument(project, token, collectionPath, docId, fields(data));
}

async function patchDoc(project, token, path, data, mask) {
  return patchDocument(project, token, path, fields(data), mask);
}

async function listCreds(project, token, uid) {
  const col = `webauthn_credentials/${uid}/items`;
  const url = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents/${col}?pageSize=20`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`firestore LIST ${res.status}`);
  const payload = await res.json();
  return (payload.documents || []).map((doc) => ({ path: documentPath(doc.name), ...fromFirestoreFields(doc.fields || {}) }));
}

function challengePath(uid, challengeId) { return `webauthn_challenges/${uid}/items/${challengeId}`; }
function credPath(uid, credentialIdB64url) { return `webauthn_credentials/${uid}/items/${credentialIdB64url}`; }

async function saveChallenge(project, token, uid, challengeId, data) {
  await putDoc(project, token, `webauthn_challenges/${uid}/items`, challengeId, data);
}

async function consumeChallenge(project, token, uid, challengeId, expectedType) {
  const path = challengePath(uid, challengeId);
  const ch = await getDoc(project, token, path);
  if (!ch) { const err = new Error("Challenge inválido."); err.status = 400; throw err; }
  if (ch.type !== expectedType) { const err = new Error("Challenge inválido."); err.status = 400; throw err; }
  if (ch.used === true) { const err = new Error("Challenge já utilizado."); err.status = 400; throw err; }
  const expiresAt = Date.parse(ch.expiresAt || "");
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    await deleteDocument(project, token, path).catch(() => null);
    const err = new Error("Challenge expirado."); err.status = 400; throw err;
  }
  // consome (delete) antes de prosseguir para impedir replay
  await deleteDocument(project, token, path);
  return ch;
}

export async function handleWebAuthn(request, env, cors) {
  try {
    return await handleWebAuthnInner(request, env, cors);
  } catch (err) {
    if (err && typeof err.status === "number") return errJson(err, cors);
    console.error(`webauthn erro: ${err && err.message}`);
    return json({ error: "Erro interno.", code: "internal_error" }, 500, cors);
  }
}

async function handleWebAuthnInner(request, env, cors) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const origin = request.headers.get("Origin") || "";
  const rp = getRpConfig(env, origin);

  const { uid } = await verifyFirebaseIdToken(request.headers.get("Authorization"), env);
  const project = String(env.FIREBASE_PROJECT_ID || "").trim();
  if (!project) { const err = new Error("FIREBASE_PROJECT_ID ausente."); err.status = 503; throw err; }
  const token = await getGoogleAccessToken(env);

  if (method === "POST" && path === "/webauthn/register/options") {
    const existing = await listCreds(project, token, uid);
    if (existing.length >= MAX_CREDENTIALS_PER_USER) {
      return json({ error: "Limite de credenciais atingido.", code: "limit_reached" }, 409, cors);
    }
    const challenge = randomB64url(32);
    const challengeId = randomB64url(16);
    await saveChallenge(project, token, uid, challengeId, {
      challengeB64url: challenge,
      type: "register",
      createdAt: nowIso(),
      expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS).toISOString(),
      used: false,
      rpId: rp.rpId,
      origin: rp.origin
    });
    return json({
      challengeId,
      publicKey: {
        challenge,
        rp: { name: rp.rpName, id: rp.rpId },
        user: { id: bytesToB64url(new TextEncoder().encode(uid)), name: uid, displayName: "Livro-Caixa" },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        timeout: 60000,
        attestation: "none",
        excludeCredentials: existing.map((c) => ({ type: "public-key", id: c.credentialIdB64url })),
        authenticatorSelection: { authenticatorAttachment: "platform", residentKey: "preferred", userVerification: "required" }
      }
    }, 200, cors);
  }

  if (method === "POST" && path === "/webauthn/register/verify") {
    const body = await readJsonBody(request);
    const challengeId = String(body.challengeId || "");
    const response = body.response;
    if (!challengeId || !response || typeof response !== "object") {
      return json({ error: "Solicitação inválida.", code: "bad_request" }, 400, cors);
    }
    const ch = await consumeChallenge(project, token, uid, challengeId, "register");
    if (ch.origin !== rp.origin || ch.rpId !== rp.rpId) {
      return json({ error: "Challenge inválido.", code: "bad_request" }, 400, cors);
    }
    const verified = await verifyRegistrationResponse({
      response,
      expectedChallenge: ch.challengeB64url,
      expectedOrigin: rp.origin,
      expectedRpId: rp.rpId,
      allowedOrigins: rp.allowedOrigins,
      requireUserVerification: true
    });
    // impede duplicata
    const existing = await getDoc(project, token, credPath(uid, verified.credentialIdB64url));
    if (existing) return json({ error: "Credencial já cadastrada.", code: "credential_exists" }, 409, cors);

    await putDoc(project, token, `webauthn_credentials/${uid}/items`, verified.credentialIdB64url, {
      credentialIdB64url: verified.credentialIdB64url,
      publicKeyJwk: verified.publicKeyJwk,
      publicKeyAlg: verified.publicKeyAlg,
      signCount: verified.signCount,
      transports: verified.transports,
      aaguid: verified.aaguid,
      attestationFmt: verified.attestationFmt,
      rpId: rp.rpId,
      createdAt: nowIso(),
      lastUsedAt: null,
      userAgent: String(request.headers.get("User-Agent") || "").slice(0, 120)
    });
    return json({ ok: true, credentialId: verified.credentialIdB64url }, 200, cors);
  }

  if (method === "POST" && path === "/webauthn/authenticate/options") {
    const creds = await listCreds(project, token, uid);
    if (!creds.length) {
      return json({ error: "Nenhuma credencial biométrica cadastrada.", code: "no_credentials" }, 404, cors);
    }
    const challenge = randomB64url(32);
    const challengeId = randomB64url(16);
    await saveChallenge(project, token, uid, challengeId, {
      challengeB64url: challenge,
      type: "authenticate",
      createdAt: nowIso(),
      expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS).toISOString(),
      used: false,
      rpId: rp.rpId,
      origin: rp.origin
    });
    return json({
      challengeId,
      publicKey: {
        challenge,
        timeout: 60000,
        rpId: rp.rpId,
        allowCredentials: creds.map((c) => ({ type: "public-key", id: c.credentialIdB64url, transports: Array.isArray(c.transports) ? c.transports : undefined })),
        userVerification: "required"
      }
    }, 200, cors);
  }

  if (method === "POST" && path === "/webauthn/authenticate/verify") {
    const body = await readJsonBody(request);
    const challengeId = String(body.challengeId || "");
    const response = body.response;
    if (!challengeId || !response || typeof response !== "object") {
      return json({ error: "Solicitação inválida.", code: "bad_request" }, 400, cors);
    }
    const ch = await consumeChallenge(project, token, uid, challengeId, "authenticate");
    if (ch.origin !== rp.origin || ch.rpId !== rp.rpId) {
      return json({ error: "Challenge inválido.", code: "bad_request" }, 400, cors);
    }
    const credentialIdB64url = String(response.rawId || response.id || "");
    if (!credentialIdB64url) return json({ error: "Credencial ausente.", code: "bad_request" }, 400, cors);
    const cred = await getDoc(project, token, credPath(uid, credentialIdB64url));
    if (!cred) return json({ error: "Credencial não encontrada.", code: "credential_not_found" }, 404, cors);
    if (cred.rpId && cred.rpId !== rp.rpId) return json({ error: "Credencial inválida.", code: "credential_rp_mismatch" }, 400, cors);

    const verified = await verifyAuthenticationResponse({
      response,
      expectedChallenge: ch.challengeB64url,
      expectedOrigin: rp.origin,
      expectedRpId: rp.rpId,
      allowedOrigins: rp.allowedOrigins,
      credential: cred,
      requireUserVerification: true
    });

    await patchDoc(project, token, credPath(uid, verified.credentialIdB64url), {
      signCount: verified.newSignCount,
      lastUsedAt: nowIso()
    }, ["signCount", "lastUsedAt"]);

    return json({ ok: true, credentialId: verified.credentialIdB64url }, 200, cors);
  }

  if (method === "GET" && path === "/webauthn/credentials") {
    const creds = await listCreds(project, token, uid);
    return json({
      credentials: creds.map((c) => ({
        credentialId: c.credentialIdB64url,
        createdAt: c.createdAt || null,
        lastUsedAt: c.lastUsedAt || null,
        aaguid: c.aaguid || null
      }))
    }, 200, cors);
  }

  if (method === "POST" && path === "/webauthn/credentials/delete") {
    const body = await readJsonBody(request);
    const credentialIdB64url = String(body.credentialId || "");
    if (!credentialIdB64url) return json({ error: "Credencial ausente.", code: "bad_request" }, 400, cors);
    const pathDoc = credPath(uid, credentialIdB64url);
    const existing = await getDoc(project, token, pathDoc);
    if (!existing) return json({ error: "Credencial não encontrada.", code: "credential_not_found" }, 404, cors);
    await deleteDocument(project, token, pathDoc);
    return json({ ok: true }, 200, cors);
  }

  return json({ error: "Rota não encontrada.", code: "not_found" }, 404, cors);
}
