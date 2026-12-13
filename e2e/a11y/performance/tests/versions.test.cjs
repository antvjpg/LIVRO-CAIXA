'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CONTRACT_VERSION, SCHEMA_VERSION, CHANGE_CLASSIFICATION, VersionError,
  isSupportedContractVersion, isSupportedSchemaVersion,
  assertSupportedContractVersion, assertSupportedSchemaVersion, classifyChange,
} = require('../core/versions.cjs');

test('contract and schema versions are distinct opaque identifiers', () => {
  assert.equal(CONTRACT_VERSION, '1.0.0');
  assert.equal(SCHEMA_VERSION, 'perf-result/1.0');
  assert.notEqual(CONTRACT_VERSION, SCHEMA_VERSION);
});

test('supported versions are allowlisted', () => {
  assert.equal(isSupportedContractVersion(CONTRACT_VERSION), true);
  assert.equal(isSupportedContractVersion('2.0.0'), false);
  assert.equal(isSupportedSchemaVersion(SCHEMA_VERSION), true);
  assert.equal(isSupportedSchemaVersion('a11y-result/1.0'), false);
});

test('assert helpers throw VersionError with stable codes', () => {
  assert.equal(assertSupportedContractVersion(CONTRACT_VERSION), CONTRACT_VERSION);
  assert.equal(assertSupportedSchemaVersion(SCHEMA_VERSION), SCHEMA_VERSION);
  assert.throws(() => assertSupportedContractVersion('x'), (error) => error instanceof VersionError && error.code === 'contract_version_unsupported');
  assert.throws(() => assertSupportedSchemaVersion('x'), (error) => error instanceof VersionError && error.code === 'schema_version_unsupported');
});

test('change classification distinguishes additive, incompatible and schema-version', () => {
  assert.equal(classifyChange('editorial'), 'no-new-version');
  assert.equal(classifyChange('optional_field'), 'additive');
  assert.equal(classifyChange('required_field'), 'incompatible');
  assert.equal(classifyChange('new_persisted_schema'), 'schema-version');
  assert.equal(Object.keys(CHANGE_CLASSIFICATION).length, 10);
});

test('unknown change kind is a VersionError, never a default', () => {
  assert.throws(() => classifyChange('mystery'), (error) => error instanceof VersionError && error.code === 'unknown_change_kind');
});
