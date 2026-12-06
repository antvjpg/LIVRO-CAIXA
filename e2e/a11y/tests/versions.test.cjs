'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CONTRACT_VERSION,
  SCHEMA_VERSION,
  VersionError,
  isSupportedContractVersion,
  isSupportedSchemaVersion,
  assertSupportedContractVersion,
  assertSupportedSchemaVersion,
  classifyChange,
} = require('../core/versions.cjs');

test('contract and schema versions are distinct and explicit', () => {
  assert.equal(CONTRACT_VERSION, '1.0.0');
  assert.equal(SCHEMA_VERSION, 'a11y-result/1.0');
  assert.notEqual(CONTRACT_VERSION, SCHEMA_VERSION);
  assert.notEqual(SCHEMA_VERSION, 'coded-e2e/last-run-meta/1.0');
});

test('supported versions are accepted and unknown ones rejected', () => {
  assert.equal(isSupportedContractVersion('1.0.0'), true);
  assert.equal(isSupportedContractVersion('9.9.9'), false);
  assert.equal(isSupportedContractVersion(undefined), false);
  assert.equal(isSupportedSchemaVersion('a11y-result/1.0'), true);
  assert.equal(isSupportedSchemaVersion('a11y-result/2.0'), false);

  assert.throws(() => assertSupportedContractVersion('2.0.0'), (e) => e instanceof VersionError && e.code === 'contract_version_unsupported');
  assert.throws(() => assertSupportedSchemaVersion(''), (e) => e.code === 'schema_version_unsupported');
  assert.equal(assertSupportedContractVersion('1.0.0'), '1.0.0');
});

test('compatibility matrix classifies changes without inventing versions', () => {
  assert.equal(classifyChange('editorial'), 'no-new-version');
  assert.equal(classifyChange('optional_field'), 'additive');
  for (const kind of ['required_field', 'removed_field', 'renamed_field', 'type_change', 'enum_removed', 'semantics_change', 'invariant_weakened']) {
    assert.equal(classifyChange(kind), 'incompatible', kind);
  }
  assert.equal(classifyChange('new_persisted_schema'), 'schema-version');
  assert.throws(() => classifyChange('unknown_kind'), (e) => e.code === 'unknown_change_kind');
});
