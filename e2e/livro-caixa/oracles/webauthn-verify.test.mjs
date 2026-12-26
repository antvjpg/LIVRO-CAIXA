/* C.O.D.E. — testes do verificador WebAuthn do Worker.
   Executa a IMPLEMENTAÇÃO REAL (worker/src/webauthn/*) em Node via WebCrypto.
   Não cobre prompt biométrico real/dispositivo físico. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { bytesToB64url, b64urlToBytes } from '../../../worker/src/webauthn/base64url.js';
import { verifyRegistrationResponse, verifyAuthenticationResponse } from '../../../worker/src/webauthn/verify.js';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

const RP_ID = 'antvjpg.github.io';
const ORIGIN = 'https://antvjpg.github.io';
const ALLOWED = [ORIGIN];

function b64url(objBytes) { return bytesToB64url(objBytes instanceof Uint8Array ? objBytes : new Uint8Array(objBytes)); }
function strB64url(s) { return bytesToB64url(new TextEncoder().encode(s)); }

function makeClientData(type, challenge, origin = ORIGIN) {
  return strB64url(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
}

function concat(...parts) {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}

async function sha256(data) { return new Uint8Array(await crypto.subtle.digest('SHA-256', data)); }

function derLen(n) { if (n < 128) return [n]; const bytes = []; let v = n; while (v > 0) { bytes.unshift(v & 0xff); v >>= 8; } return [0x80 | bytes.length, ...bytes]; }
function derInt(buf) { let b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); // trim leading zeros but keep sign positive
  let i = 0; while (i < b.length - 1 && b[i] === 0 && (b[i+1] & 0x80) === 0) i++; b = b.slice(i);
  if (b[0] & 0x80) b = concat(new Uint8Array([0]), b);
  return new Uint8Array([0x02, ...derLen(b.length), ...b]);
}
function derSeq(...items) { const body = concat(...items); return new Uint8Array([0x30, ...derLen(body.length), ...body]); }

function cborUint(n) {
  if (n < 24) return new Uint8Array([n]);
  if (n < 256) return new Uint8Array([24, n]);
  if (n < 65536) return new Uint8Array([25, n >> 8, n & 0xff]);
  throw new Error('n too big for test');
}
function cborNeg(n) { // -1-n encoded
  const v = -1 - n; return cborUint(v).map((b, i) => i === 0 ? (b | 0x20) : b); // major type 1
}
function cborBytes(buf) { const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); return concat(cborUintBytesLen(b.length, 2), b); }
function cborUintBytesLen(n, major) { // major 2=bytes,3=text,5=map
  if (n < 24) return new Uint8Array([(major << 5) | n]);
  if (n < 256) return new Uint8Array([(major << 5) | 24, n]);
  return new Uint8Array([(major << 5) | 25, n >> 8, n & 0xff]);
}
function cborText(s) { const b = new TextEncoder().encode(s); return concat(cborUintBytesLen(b.length, 3), b); }
function cborMap(entries) { // entries: array of [keyEncoded,valueEncoded]
  let out = cborUintBytesLen(entries.length, 5);
  for (const [k, v] of entries) out = concat(out, k, v);
  return out;
}
function cborArray(items) {
  let out = cborUintBytesLen(items.length, 4);
  for (const it of items) out = concat(out, it);
  return out;
}

async function makeCredential({ signCount = 0 } = {}) {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
  const credId = crypto.getRandomValues(new Uint8Array(16));
  return { kp, jwk, credId, signCount };
}

function coseEcPublicKey(jwk) {
  const x = b64urlToBytes(jwk.x);
  const y = b64urlToBytes(jwk.y);
  // map {1:2(kty EC2), 3:-7(alg ES256), -1:1(crv P-256), -2:x, -3:y}
  return cborMap([
    [cborUint(1), cborUint(2)],
    [cborUint(3), cborNeg(-7)], // -7
    [cborNeg(-1), cborUint(1)],
    [cborNeg(-2), cborBytes(x)],
    [cborNeg(-3), cborBytes(y)],
  ]);
}

async function makeAuthData({ rpId = RP_ID, cred, signCount = 0, up = true, uv = true, at = false } = {}) {
  const rpIdHash = await sha256(new TextEncoder().encode(rpId));
  let flags = 0;
  if (up) flags |= 0x01;
  if (uv) flags |= 0x04;
  if (at) flags |= 0x40;
  const counter = new Uint8Array(4);
  new DataView(counter.buffer).setUint32(0, signCount, false);
  let out = concat(rpIdHash, new Uint8Array([flags]), counter);
  if (at) {
    const aaguid = new Uint8Array(16);
    const credIdLen = new Uint8Array(2); new DataView(credIdLen.buffer).setUint16(0, cred.credId.length, false);
    const cose = coseEcPublicKey(cred.jwk);
    out = concat(out, aaguid, credIdLen, cred.credId, cose);
  }
  return out;
}

async function makeRegistrationResponse({ challenge, cred, origin = ORIGIN, rpId = RP_ID, type = 'webauthn.create', up = true, uv = true } = {}) {
  const clientDataJSON = makeClientData(type, challenge, origin);
  const authData = await makeAuthData({ rpId, cred, signCount: 0, up, uv, at: true });
  // attestationObject: map {fmt:'none', attStmt:{}, authData:bytes}
  const attObj = cborMap([
    [cborText('fmt'), cborText('none')],
    [cborText('attStmt'), cborMap([])],
    [cborText('authData'), cborBytes(authData)],
  ]);
  return { clientDataJSON, attestationObject: b64url(attObj), transports: ['internal'] };
}

async function makeAuthResponse({ challenge, cred, origin = ORIGIN, rpId = RP_ID, type = 'webauthn.get', signCount = 1, up = true, uv = true, tamperSig = false } = {}) {
  const clientDataJSON = makeClientData(type, challenge, origin);
  const authData = await makeAuthData({ rpId, cred, signCount, up, uv, at: false });
  const clientHash = await sha256(b64urlToBytes(clientDataJSON));
  const data = concat(authData, clientHash);
  const sigDer = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cred.kp.privateKey, data));
  const sig = tamperSig ? concat(sigDer.slice(0, -1), new Uint8Array([sigDer[sigDer.length - 1] ^ 0xff])) : sigDer;
  return { id: bytesToB64url(cred.credId), rawId: bytesToB64url(cred.credId), type: 'public-key', response: undefined, clientDataJSON, authenticatorData: b64url(authData), signature: b64url(sig) };
}

test('registro válido (ES256, attestation none)', async () => {
  const cred = await makeCredential();
  const challenge = bytesToB64url(crypto.getRandomValues(new Uint8Array(32)));
  const response = await makeRegistrationResponse({ challenge, cred });
  const out = await verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: ORIGIN, expectedRpId: RP_ID, allowedOrigins: ALLOWED });
  assert.equal(out.credentialIdB64url, bytesToB64url(cred.credId));
  assert.equal(out.publicKeyAlg, -7);
  assert.equal(out.signCount, 0);
});

test('registro falha com challenge errado', async () => {
  const cred = await makeCredential();
  const challenge = bytesToB64url(crypto.getRandomValues(new Uint8Array(32)));
  const response = await makeRegistrationResponse({ challenge, cred });
  await assert.rejects(() => verifyRegistrationResponse({ response, expectedChallenge: 'outro', expectedOrigin: ORIGIN, expectedRpId: RP_ID, allowedOrigins: ALLOWED }), /Challenge/);
});

test('registro falha com origem não permitida', async () => {
  const cred = await makeCredential();
  const challenge = bytesToB64url(crypto.getRandomValues(new Uint8Array(32)));
  const response = await makeRegistrationResponse({ challenge, cred, origin: 'https://evil.example' });
  await assert.rejects(() => verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: 'https://evil.example', expectedRpId: RP_ID, allowedOrigins: ALLOWED }), /Origem/);
});

test('registro falha com tipo de cerimônia errado', async () => {
  const cred = await makeCredential();
  const challenge = bytesToB64url(crypto.getRandomValues(new Uint8Array(32)));
  const response = await makeRegistrationResponse({ challenge, cred, type: 'webauthn.get' });
  await assert.rejects(() => verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: ORIGIN, expectedRpId: RP_ID, allowedOrigins: ALLOWED }), /Tipo/);
});

test('autenticação válida com assinatura ES256', async () => {
  const cred = await makeCredential();
  const challenge = bytesToB64url(crypto.getRandomValues(new Uint8Array(32)));
  const reg = await makeRegistrationResponse({ challenge, cred });
  const regOut = await verifyRegistrationResponse({ response: reg, expectedChallenge: challenge, expectedOrigin: ORIGIN, expectedRpId: RP_ID, allowedOrigins: ALLOWED });
  const challenge2 = bytesToB64url(crypto.getRandomValues(new Uint8Array(32)));
  const auth = await makeAuthResponse({ challenge: challenge2, cred, signCount: 1 });
  const out = await verifyAuthenticationResponse({ response: auth, expectedChallenge: challenge2, expectedOrigin: ORIGIN, expectedRpId: RP_ID, allowedOrigins: ALLOWED, credential: { ...regOut, signCount: 0 } });
  assert.equal(out.newSignCount, 1);
});

test('autenticação falha com assinatura inválida', async () => {
  const cred = await makeCredential();
  const challenge = bytesToB64url(crypto.getRandomValues(new Uint8Array(32)));
  const reg = await makeRegistrationResponse({ challenge, cred });
  const regOut = await verifyRegistrationResponse({ response: reg, expectedChallenge: challenge, expectedOrigin: ORIGIN, expectedRpId: RP_ID, allowedOrigins: ALLOWED });
  const challenge2 = bytesToB64url(crypto.getRandomValues(new Uint8Array(32)));
  const auth = await makeAuthResponse({ challenge: challenge2, cred, signCount: 1, tamperSig: true });
  await assert.rejects(() => verifyAuthenticationResponse({ response: auth, expectedChallenge: challenge2, expectedOrigin: ORIGIN, expectedRpId: RP_ID, allowedOrigins: ALLOWED, credential: { ...regOut, signCount: 0 } }), /Assinatura|inválid/i);
});

test('autenticação falha com contador regressivo', async () => {
  const cred = await makeCredential();
  const challenge = bytesToB64url(crypto.getRandomValues(new Uint8Array(32)));
  const reg = await makeRegistrationResponse({ challenge, cred });
  const regOut = await verifyRegistrationResponse({ response: reg, expectedChallenge: challenge, expectedOrigin: ORIGIN, expectedRpId: RP_ID, allowedOrigins: ALLOWED });
  const challenge2 = bytesToB64url(crypto.getRandomValues(new Uint8Array(32)));
  const auth = await makeAuthResponse({ challenge: challenge2, cred, signCount: 2 });
  await assert.rejects(() => verifyAuthenticationResponse({ response: auth, expectedChallenge: challenge2, expectedOrigin: ORIGIN, expectedRpId: RP_ID, allowedOrigins: ALLOWED, credential: { ...regOut, signCount: 5 } }), /Contador/);
});
