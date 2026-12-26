import { b64urlToBytes, bytesToB64url, bytesToUtf8, equalBytes, sha256, utf8ToBytes } from "./base64url.js";
import { decodeCbor } from "./cbor.js";

const SUPPORTED_ALGS = new Set([-7, -257]); // ES256, RS256

function parseClientData(clientDataJSONB64url) {
  const bytes = b64urlToBytes(clientDataJSONB64url);
  let obj;
  try { obj = JSON.parse(bytesToUtf8(bytes)); } catch (err) {
    throw new Error("clientDataJSON inválido.");
  }
  if (!obj || typeof obj !== "object") throw new Error("clientDataJSON inválido.");
  if (typeof obj.type !== "string" || typeof obj.challenge !== "string" || typeof obj.origin !== "string") {
    throw new Error("clientDataJSON incompleto.");
  }
  return { obj, bytes, hash: null };
}

async function clientDataHash(clientDataBytes) {
  return sha256(clientDataBytes);
}

function parseAuthData(authDataBytes) {
  const bytes = authDataBytes instanceof Uint8Array ? authDataBytes : new Uint8Array(authDataBytes);
  if (bytes.length < 37) throw new Error("authenticatorData curto.");
  const rpIdHash = bytes.slice(0, 32);
  const flags = bytes[32];
  const signCount = ((bytes[33] << 24) >>> 0) + ((bytes[34] << 16) >>> 0) + ((bytes[35] << 8) >>> 0) + bytes[36];
  const up = (flags & 0x01) !== 0;
  const uv = (flags & 0x04) !== 0;
  const at = (flags & 0x40) !== 0;
  const ed = (flags & 0x80) !== 0;
  let offset = 37;
  let attestedCredentialData = null;
  if (at) {
    if (bytes.length < offset + 18) throw new Error("attestedCredentialData incompleto.");
    const aaguid = bytes.slice(offset, offset + 16); offset += 16;
    const credIdLen = (bytes[offset] << 8) | bytes[offset + 1]; offset += 2;
    if (bytes.length < offset + credIdLen) throw new Error("credentialId truncado.");
    const credentialId = bytes.slice(offset, offset + credIdLen); offset += credIdLen;
    // public key COSE é estrutura CBOR; decodifica e também captura bytes brutos
    const coseStart = offset;
    const decoded = decodeCbor(bytes.slice(offset));
    const cosePublicKey = decoded.value;
    offset = coseStart + decoded.offset;
    attestedCredentialData = { aaguid, credentialId, cosePublicKey, credentialIdB64url: bytesToB64url(credentialId) };
  }
  // extensions (ED) ignoradas com segurança (não confiamos para auth)
  return { bytes, rpIdHash, flags, signCount, up, uv, at, ed, attestedCredentialData, offset };
}

function coseToJwk(cose) {
  if (!cose || typeof cose !== "object") throw new Error("COSE key inválida.");
  const kty = cose[1];
  const alg = cose[3];
  if (!SUPPORTED_ALGS.has(alg)) throw new Error("Algoritmo de credencial não suportado.");
  if (kty === 2) { // EC2
    const crv = cose[-1];
    const x = cose[-2];
    const y = cose[-3];
    if (alg !== -7 || crv !== 1 || !(x instanceof Uint8Array) || !(y instanceof Uint8Array)) {
      throw new Error("COSE EC2 inválida.");
    }
    return { jwk: { kty: "EC", crv: "P-256", x: bytesToB64url(x), y: bytesToB64url(y), ext: true }, alg, importAlg: { name: "ECDSA", namedCurve: "P-256" }, verifyAlg: { name: "ECDSA", hash: "SHA-256" } };
  }
  if (kty === 3) { // RSA
    const n = cose[-1];
    const e = cose[-2];
    if (alg !== -257 || !(n instanceof Uint8Array) || !(e instanceof Uint8Array)) {
      throw new Error("COSE RSA inválida.");
    }
    return { jwk: { kty: "RSA", n: bytesToB64url(n), e: bytesToB64url(e), ext: true }, alg, importAlg: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, verifyAlg: { name: "RSASSA-PKCS1-v1_5" } };
  }
  throw new Error("Tipo de chave COSE não suportado.");
}

async function importPublicKey(cose) {
  const meta = coseToJwk(cose);
  const key = await crypto.subtle.importKey("jwk", meta.jwk, meta.importAlg, false, ["verify"]);
  return { key, alg: meta.alg, verifyAlg: meta.verifyAlg };
}

async function importPublicKeyFromJwk(jwk, alg) {
  if (!jwk || typeof jwk !== "object") throw new Error("Chave pública armazenada inválida.");
  const coseAlg = Number(alg);
  if (!SUPPORTED_ALGS.has(coseAlg)) throw new Error("Algoritmo armazenado não suportado.");
  let importAlg; let verifyAlg;
  if (coseAlg === -7) { importAlg = { name: "ECDSA", namedCurve: "P-256" }; verifyAlg = { name: "ECDSA", hash: "SHA-256" }; }
  else { importAlg = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }; verifyAlg = { name: "RSASSA-PKCS1-v1_5" }; }
  const key = await crypto.subtle.importKey("jwk", { ...jwk, ext: true }, importAlg, false, ["verify"]);
  return { key, alg: coseAlg, verifyAlg };
}

function concatBytes(...parts) {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) { out.set(p, offset); offset += p.length; }
  return out;
}

async function verifySignature(publicKey, verifyAlg, signature, data) {
  // WebCrypto espera assinatura ECDSA em formato ASN.1 DER para algumas impls? Não:
  // WebCrypto usa formato raw (r||s) para ECDSA; WebAuthn também usa ASN.1 DER.
  // Precisamos converter DER->raw para ES256 quando necessário.
  if (verifyAlg.name === "ECDSA") {
    const raw = derToP1363(signature, 32);
    return crypto.subtle.verify(verifyAlg, publicKey, raw, data);
  }
  return crypto.subtle.verify(verifyAlg, publicKey, signature, data);
}

function derToP1363(der, size) {
  const bytes = der instanceof Uint8Array ? der : new Uint8Array(der);
  // Já está em formato raw?
  if (bytes.length === size * 2) return bytes;
  if (bytes.length < 8 || bytes[0] !== 0x30) throw new Error("Assinatura ECDSA inválida.");
  let offset = 2; // 0x30 len
  if (bytes[1] > 0x80) offset = 2 + (bytes[1] & 0x7f);
  if (bytes[offset] !== 0x02) throw new Error("Assinatura ECDSA inválida.");
  const rLen = bytes[offset + 1]; offset += 2;
  let r = bytes.slice(offset, offset + rLen); offset += rLen;
  if (bytes[offset] !== 0x02) throw new Error("Assinatura ECDSA inválida.");
  const sLen = bytes[offset + 1]; offset += 2;
  let s = bytes.slice(offset, offset + sLen);
  if (r.length > size + 1 || s.length > size + 1) throw new Error("Assinatura ECDSA inválida.");
  if (r.length === size + 1 && r[0] === 0) r = r.slice(1);
  if (s.length === size + 1 && s[0] === 0) s = s.slice(1);
  const out = new Uint8Array(size * 2);
  out.set(r, size - r.length);
  out.set(s, size * 2 - s.length);
  return out;
}

function assertOriginAndRpId(origin, rpId, allowedOrigins, expectedRpId) {
  if (typeof origin !== "string" || !allowedOrigins.includes(origin)) {
    throw new Error("Origem não permitida.");
  }
  let host;
  try { host = new URL(origin).hostname; } catch (err) { throw new Error("Origem inválida."); }
  if (host !== expectedRpId) throw new Error("Origem não corresponde ao RP ID.");
  if (rpId && rpId !== expectedRpId) throw new Error("RP ID inválido.");
}

async function assertRpIdHash(rpIdHash, expectedRpId) {
  const expected = await sha256(utf8ToBytes(expectedRpId));
  if (!equalBytes(rpIdHash, expected)) throw new Error("rpIdHash inválido.");
}

function assertChallenge(actual, expected) {
  if (typeof actual !== "string" || typeof expected !== "string" || actual !== expected) {
    throw new Error("Challenge inválido.");
  }
}

export async function verifyRegistrationResponse({ response, expectedChallenge, expectedOrigin, expectedRpId, allowedOrigins, requireUserVerification = true }) {
  assertOriginAndRpId(expectedOrigin, expectedRpId, allowedOrigins, expectedRpId);
  const { obj: clientData, bytes: clientDataBytes } = parseClientData(response.clientDataJSON);
  if (clientData.type !== "webauthn.create") throw new Error("Tipo de cerimônia inválido.");
  assertChallenge(clientData.challenge, expectedChallenge);
  if (clientData.origin !== expectedOrigin) throw new Error("Origem não confere.");
  // tokenBinding, if present, not supported

  const attestationObject = b64urlToBytes(response.attestationObject);
  const decoded = decodeCbor(attestationObject);
  const att = decoded.value;
  if (!att || typeof att !== "object" || !(att.authData instanceof Uint8Array)) {
    throw new Error("attestationObject inválido.");
  }
  const authData = parseAuthData(att.authData);
  await assertRpIdHash(authData.rpIdHash, expectedRpId);
  if (!authData.up) throw new Error("Presença do usuário não confirmada.");
  if (requireUserVerification && !authData.uv) throw new Error("Verificação do usuário não confirmada.");
  if (!authData.at || !authData.attestedCredentialData) throw new Error("Credencial não presente no registro.");

  // attestation fmt: aceitamos 'none' (política do projeto) e também aceitamos outros
  // sem validar cadeia (não exigido), mas não rejeitamos por formato desconhecido
  // exceto se for estruturalmente inválido.
  const fmt = att.fmt;
  if (typeof fmt !== "string") throw new Error("Formato de attestation inválido.");

  const { credentialId, credentialIdB64url, cosePublicKey, aaguid } = authData.attestedCredentialData;
  const { jwk, alg } = coseToJwk(cosePublicKey);
  // valida importabilidade
  await importPublicKey(cosePublicKey);

  return {
    credentialIdB64url,
    credentialIdBytes: credentialId,
    publicKeyJwk: jwk,
    publicKeyAlg: alg,
    signCount: authData.signCount,
    aaguid: bytesToB64url(aaguid),
    transports: Array.isArray(response.transports) ? response.transports.filter((t) => typeof t === "string").slice(0, 20) : [],
    attestationFmt: fmt
  };
}

export async function verifyAuthenticationResponse({ response, expectedChallenge, expectedOrigin, expectedRpId, allowedOrigins, credential, requireUserVerification = true }) {
  assertOriginAndRpId(expectedOrigin, expectedRpId, allowedOrigins, expectedRpId);
  const { obj: clientData, bytes: clientDataBytes } = parseClientData(response.clientDataJSON);
  if (clientData.type !== "webauthn.get") throw new Error("Tipo de cerimônia inválido.");
  assertChallenge(clientData.challenge, expectedChallenge);
  if (clientData.origin !== expectedOrigin) throw new Error("Origem não confere.");

  const credentialId = b64urlToBytes(response.rawId || response.id);
  if (!equalBytes(credentialId, b64urlToBytes(credential.credentialIdB64url))) {
    throw new Error("Credencial não corresponde.");
  }

  const authData = parseAuthData(b64urlToBytes(response.authenticatorData));
  await assertRpIdHash(authData.rpIdHash, expectedRpId);
  if (!authData.up) throw new Error("Presença do usuário não confirmada.");
  if (requireUserVerification && !authData.uv) throw new Error("Verificação do usuário não confirmada.");

  const clientHash = await clientDataHash(clientDataBytes);
  const signedData = concatBytes(authData.bytes, clientHash);
  const { key, verifyAlg } = await importPublicKeyFromJwk(credential.publicKeyJwk, credential.publicKeyAlg);
  const signature = b64urlToBytes(response.signature);
  const ok = await verifySignature(key, verifyAlg, signature, signedData);
  if (!ok) throw new Error("Assinatura inválida.");

  // counter: se autenticador reporta contador (não-zero) ou credencial já tinha contador,
  // regressão indica clonagem. Alguns autenticadores de plataforma ficam sempre em 0.
  const stored = Number(credential.signCount || 0);
  const next = Number(authData.signCount || 0);
  if (stored > 0 || next > 0) {
    if (next <= stored) throw new Error("Contador do autenticador inválido.");
  }

  return { newSignCount: next, credentialIdB64url: credential.credentialIdB64url };
}
