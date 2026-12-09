'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  EVIDENCE_STATES,
  EvidenceError,
  sha256Hex,
  createArtifactRef,
  toExportableArtifactRef,
  classifyEvidence,
} = require('../core/evidence.cjs');

test('artifact reference records size and digest over identified bytes', () => {
  const ref = createArtifactRef({ path: 'artifact.json', bytes: 'abc' });
  assert.match(ref.artifactId, /^artifact:[0-9a-f]{16}$/);
  assert.equal(ref.path, undefined);
  assert.equal(ref.bytes, 3);
  assert.equal(ref.digest.algorithm, 'sha256');
  assert.equal(ref.digest.value, sha256Hex('abc'));
  assert.equal(ref.digest.value.length, 64);
});

test('artifact reference without bytes declares no digest instead of reusing one', () => {
  const ref = createArtifactRef({ path: 'declared.json' });
  assert.equal(ref.bytes, null);
  assert.equal(ref.digest, null);
});

test('artifact path is required', () => {
  assert.throws(() => createArtifactRef({ path: '' }), (e) => e instanceof EvidenceError && e.code === 'invalid_path');
});

test('evidence states are classified without promoting integrity', () => {
  assert.equal(classifyEvidence({ present: false }).state, 'DECLARADO, NÃO LOCALIZADO');
  assert.equal(classifyEvidence({ present: 'unknown' }).state, 'NÃO VERIFICADO');
  assert.equal(classifyEvidence({ present: true }).state, 'PRESENTE, INTEGRIDADE NÃO VERIFICADA');
  assert.equal(classifyEvidence({ present: true, integrity: 'verified' }).state, 'PRESENTE E VERIFICÁVEL');
  assert.equal(classifyEvidence({ present: true, integrity: 'mismatch' }).state, 'EM CONFLITO');
  assert.equal(classifyEvidence({ present: true, completeness: 'partial' }).state, 'INCOMPLETO');
});

test('reproducibility is a separate dimension', () => {
  assert.equal(classifyEvidence({ present: true, integrity: 'verified', reproduced: true }).reproducibility, 'REPRODUZIDO');
  assert.equal(classifyEvidence({ present: true, integrity: 'verified', reproduced: false }).reproducibility, 'NÃO REPRODUZIDO');
  assert.equal(classifyEvidence({ present: true, integrity: 'verified' }).reproducibility, 'NÃO TENTADO');
});

test('no evidence state is PASS', () => {
  assert.ok(EVIDENCE_STATES.every((state) => state !== 'PASS'));
});

test('invalid dimensions are refused', () => {
  assert.throws(() => classifyEvidence({ present: 'yes' }), (e) => e.code === 'invalid_present');
  assert.throws(() => classifyEvidence({ integrity: 'trusted' }), (e) => e.code === 'invalid_integrity');
  assert.throws(() => classifyEvidence({ completeness: 'full' }), (e) => e.code === 'invalid_completeness');
  assert.throws(() => classifyEvidence({ reproduced: 'maybe' }), (e) => e.code === 'invalid_reproduced');
});

test('toExportableArtifactRef rejects non-opaque IDs and invalid digests', () => {
  const ref = createArtifactRef({ path: 'artifact.json', bytes: 'abc' });
  assert.throws(() => toExportableArtifactRef({ ...ref, artifactId: 'artifact:CANARY-PII' }), (e) => e.code === 'invalid_artifact_id');
  assert.throws(() => toExportableArtifactRef({ ...ref, artifactId: `artifact:${'-'.repeat(36)}` }), (e) => e.code === 'invalid_artifact_id');
  assert.throws(() => toExportableArtifactRef({ ...ref, artifactId: '/home/alice/secret' }), (e) => e.code === 'invalid_artifact_id');
  assert.throws(() => toExportableArtifactRef({ ...ref, digest: { algorithm: 'sha256', value: 'not-a-digest' } }), (e) => e.code === 'invalid_digest');
  assert.throws(() => toExportableArtifactRef({ ...ref, digest: 'CANARY' }), (e) => e.code === 'invalid_digest');
});

test('artifact paths and names never appear in the internal or exportable manifest', () => {
  const full = '/data/data/com.termux/files/home/LIVRO-CAIXA/artifacts/shot.png';
  const ref = createArtifactRef({ path: full, bytes: 'abc' });
  const text = JSON.stringify(ref);
  assert.ok(!text.includes('/data/data/com.termux'));
  assert.ok(!text.includes('shot.png'));
  const exported = toExportableArtifactRef(ref);
  assert.deepEqual(Object.keys(exported).sort(), ['artifactId', 'digest']);
  assert.ok(!JSON.stringify(exported).includes('shot.png'));
});
