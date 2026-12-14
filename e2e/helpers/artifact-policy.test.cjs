'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { isCollectableArtifact, normalizeMediaType, validateCollectableArtifact } = require('./artifact-policy.cjs');

test('C10 allows only structured derived JSON artifacts', () => {
  assert.equal(isCollectableArtifact({ name: 'registro', contentType: 'application/json' }), true);
  assert.equal(isCollectableArtifact({ name: 'manifesto', contentType: 'application/vnd.code.evidence+json' }), true);
  assert.equal(isCollectableArtifact({ name: 'console', contentType: 'text/plain' }), false);
  assert.equal(isCollectableArtifact({ name: 'pagina', contentType: 'text/html' }), false);
  assert.equal(isCollectableArtifact({ name: 'foto', contentType: 'image/png' }), false);
  assert.equal(isCollectableArtifact({ name: 'video', contentType: 'video/webm' }), false);
  assert.equal(isCollectableArtifact({ name: 'trace', contentType: 'application/zip' }), false);
  assert.equal(isCollectableArtifact({ name: 'dump', contentType: 'application/octet-stream' }), false);
});

test('C10 denies a forbidden artifact even when the media type is JSON', () => {
  assert.equal(isCollectableArtifact({ name: 'trace.zip', contentType: 'application/json' }), false);
  assert.equal(isCollectableArtifact({ name: 'pagina.html', contentType: 'application/json' }), false);
  assert.equal(isCollectableArtifact({ name: 'captura.png', contentType: 'application/json' }), false);
});

test('C10 is fail-closed for missing or malformed artifacts', () => {
  assert.equal(isCollectableArtifact(null), false);
  assert.equal(isCollectableArtifact('application/json'), false);
  assert.equal(isCollectableArtifact({}), false);
  assert.equal(isCollectableArtifact({ contentType: 42 }), false);
  assert.equal(normalizeMediaType(' Application/JSON; charset=utf-8 '), 'application/json');
});

const json = (value) => JSON.stringify(value);
const approved = () => ({ name: 'registro.json', contentType: 'application/json', body: json({ requestId: 'req_0123456789abcdefabcd' }) });

test('C05/C10 validates JSON structurally instead of trusting MIME', () => {
  const ok = validateCollectableArtifact(approved());
  assert.equal(ok.ok, true);
  assert.equal(ok.classification, 'C1');
  assert.match(ok.mediaType, /^application\/json/);
  assert.equal(Object.prototype.hasOwnProperty.call(ok, 'name'), false);
});

test('C05/C10 accepts +json with a structurally valid body', () => {
  const result = validateCollectableArtifact({ name: 'manifest.json', contentType: 'application/vnd.code.evidence+json', body: json({ requestId: 'req_0123456789abcdefabcd' }) });
  assert.equal(result.ok, true);
});

test('C05/C10 rejects unknown fields, nested sensitive data and sensitive keys', () => {
  assert.equal(validateCollectableArtifact({ name: 'x.json', contentType: 'application/json', body: json({ campoNovo: 'x' }) }).reason, 'artifact_classification_denied');
  assert.equal(validateCollectableArtifact({ name: 'x.json', contentType: 'application/json', body: json({ accessibility: { meta: { sessionToken: 'CANARY' } } }) }).reason, 'artifact_classification_denied');
  assert.equal(validateCollectableArtifact({ name: 'x.json', contentType: 'application/json', body: json({ password: 'CANARY' }) }).reason, 'artifact_classification_denied');
});

test('C05/C10 rejects malformed, too deep and too large JSON', () => {
  assert.equal(validateCollectableArtifact({ name: 'x.json', contentType: 'application/json', body: '{bad' }).reason, 'invalid_json');
  let deep = { requestId: 'req_0123456789abcdefabcd' };
  for (let i = 0; i < 8; i += 1) deep = { nested: deep };
  assert.equal(validateCollectableArtifact({ name: 'x.json', contentType: 'application/json', body: json(deep) }).reason, 'artifact_classification_denied');
  assert.equal(validateCollectableArtifact(approved(), { maxBytes: 5 }).reason, 'artifact_too_large');
});

test('C05/C10 rejects MIME/content mismatch and arbitrary payloads', () => {
  assert.equal(validateCollectableArtifact({ name: 'x', contentType: 'image/png', body: json({ requestId: 'req_0123456789abcdefabcd' }) }).reason, 'artifact_type_denied');
  assert.equal(validateCollectableArtifact({ name: 'x.json', contentType: 'application/json', body: json({ campoNovo: 'x' }) }).reason, 'artifact_classification_denied');
  assert.equal(validateCollectableArtifact({ name: 'x.json', contentType: 'application/json', body: json({ foo: 'bar' }) }).reason, 'artifact_classification_denied');
});

test('C05/C10 never returns rejected content', () => {
  const canary = 'CANARY-ARTIFACT-SECRET';
  const result = validateCollectableArtifact({ name: 'x.json', contentType: 'application/json', body: json({ password: canary }) });
  assert.equal(result.ok, false);
  assert.equal(result.value, null);
  assert.equal(JSON.stringify(result).includes(canary), false);
});


test('E2E-24: estado operacional e sessão QA nunca são artefatos coletáveis', () => {
  for (const name of ['qa-session.json', 'qa-summary.json', '.state/qa-session.json', 'e2e/.state/qa-summary.json']) {
    assert.equal(isCollectableArtifact({ name, contentType: 'application/json' }), false, name);
  }
  assert.equal(isCollectableArtifact({ name: 'qa-session-report.json', contentType: 'application/json' }), true);
  assert.equal(isCollectableArtifact({ name: 'axe-summary.json', contentType: 'application/json' }), true);
});
