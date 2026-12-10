'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { isCollectableArtifact, normalizeMediaType } = require('./artifact-policy.cjs');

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
