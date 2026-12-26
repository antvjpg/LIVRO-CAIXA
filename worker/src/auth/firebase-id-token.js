/* Verificação de Firebase Auth ID token (RS256) usando JWKS públicos do Google.
   Sem firebase-admin; usa WebCrypto + fetch. Cache de JWKS em memória. */

const JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
const ISSUER_PREFIX = "https://securetoken.google.com/";

let jwksCache = { keys: null, expiresAt: 0 };

function b64urlJson(segment) {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const pad = "=".repeat((4 - (normalized.length % 4)) % 4);
  return JSON.parse(atob(normalized + pad));
}

function b64urlToBytes(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(normalized + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function getJwks() {
  const now = Date.now();
  if (jwksCache.keys && now < jwksCache.expiresAt) return jwksCache.keys;
  const res = await fetch(JWKS_URL, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!res.ok) throw new Error("Falha ao obter JWKS do Firebase.");
  const payload = await res.json();
  const keys = Array.isArray(payload.keys) ? payload.keys : [];
  const maxAge = Number((String(res.headers.get("cache-control") || "").match(/max-age=(\d+)/) || [])[1] || 3600);
  jwksCache = { keys, expiresAt: now + maxAge * 1000 };
  return keys;
}

export async function verifyFirebaseIdToken(authHeader, env) {
  const projectId = String(env.FIREBASE_PROJECT_ID || "").trim();
  if (!projectId) throw new Error("FIREBASE_PROJECT_ID ausente.");
  if (typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
    const err = new Error("Autenticação ausente.");
    err.status = 401;
    throw err;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  const parts = token.split(".");
  if (parts.length !== 3) { const err = new Error("Token inválido."); err.status = 401; throw err; }
  let header; let payload;
  try { header = b64urlJson(parts[0]); payload = b64urlJson(parts[1]); } catch {
    const err = new Error("Token inválido."); err.status = 401; throw err;
  }
  if (header.alg !== "RS256" || typeof header.kid !== "string") {
    const err = new Error("Token inválido."); err.status = 401; throw err;
  }
  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) { const err = new Error("Token inválido."); err.status = 401; throw err; }
  if (payload.iss !== `${ISSUER_PREFIX}${projectId}`) { const err = new Error("Token inválido."); err.status = 401; throw err; }
  if (typeof payload.sub !== "string" || payload.sub.length === 0 || payload.sub.length > 128) {
    const err = new Error("Token inválido."); err.status = 401; throw err;
  }
  if (typeof payload.exp !== "number" || now >= payload.exp) { const err = new Error("Sessão expirada."); err.status = 401; throw err; }
  if (typeof payload.iat !== "number" || payload.iat > now + 300) { const err = new Error("Token inválido."); err.status = 401; throw err; }
  if (typeof payload.auth_time === "number" && payload.auth_time > now + 300) { const err = new Error("Token inválido."); err.status = 401; throw err; }

  const keys = await getJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) { const err = new Error("Token inválido."); err.status = 401; throw err; }
  const key = await crypto.subtle.importKey(
    "jwk",
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const ok = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    key,
    b64urlToBytes(parts[2]),
    new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
  );
  if (!ok) { const err = new Error("Token inválido."); err.status = 401; throw err; }
  return { uid: payload.sub, email: typeof payload.email === "string" ? payload.email : null };
}
