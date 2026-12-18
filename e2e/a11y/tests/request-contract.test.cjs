'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validRequest } = require('./support/valid-request.cjs');
const {
  validateRequest,
  SUPPORTED_CONTRACT_VERSIONS,
  AUTHORIZED_EXTENSION_NAMESPACES,
  CAPABILITY_POLICIES,
} = require('../core/request-contract.cjs');
const { POLICY_REGISTRY, POLICY_VERSION, DESTINATIONS } = require('../../helpers/policy-vocabulary.cjs');

const base = validRequest;

const codes = (result) => result.errors.map((e) => e.code);
const paths = (result) => result.errors.map((e) => e.path);

test('minimal valid request is accepted', () => {
  const result = validateRequest(base());
  assert.deepEqual(result, { ok: true });
});

test('CI runId and optional fields are accepted', () => {
  const result = validateRequest(base({
    execution: { runId: '12345', runAttempt: 2, workflowId: 'code-e2e' },
    target: { kind: 'route', origin: 'https://example.test', reference: '/dashboard', scope: { scopeSelector: 'main' } },
    scenario: { id: 's', description: 'd', interactions: [{ id: 'i1', ref: 'ref-1' }], setupRef: 'setup', teardownRef: 'td', evidenceRef: 'ev' },
    viewport: { width: 1, height: 1, deviceScaleFactor: 1.5, isMobile: true, hasTouch: false, orientation: 'portrait' },
    profile: { mode: 'authenticated', optIn: true, sessionRef: 'session-1', sessionOwner: 'qa', source: 'provider', invalidSession: 'fail' },
    configuration: { values: {}, source: 'runner', resolution: 'explicit', effectiveConfigRef: 'cfg-1' },
    theme: { mode: 'custom', ref: 'theme-1' },
    accessibilityScope: { rulesRef: 'rules-1', tags: ['wcag2a'], include: ['#main'], exclude: ['.skip'] },
    extensions: {},
  }));
  assert.deepEqual(result, { ok: true });
  assert.ok(SUPPORTED_CONTRACT_VERSIONS.has('1.0.0'));
  assert.equal(AUTHORIZED_EXTENSION_NAMESPACES.size, 0);
});

test('non-object request is rejected', () => {
  for (const value of [null, undefined, 'x', 1, []]) {
    const result = validateRequest(value);
    assert.equal(result.ok, false);
    assert.deepEqual(codes(result), ['request_not_object']);
  }
});

test('contractVersion is required and must be known', () => {
  const missing = validateRequest(base({ contractVersion: undefined }));
  assert.ok(codes(missing).includes('contract_version_missing'));
  const empty = validateRequest(base({ contractVersion: '  ' }));
  assert.ok(codes(empty).includes('contract_version_missing'));
  const unknown = validateRequest(base({ contractVersion: '9.9.9' }));
  assert.deepEqual(codes(unknown), ['contract_version_unknown']);
});

test('requestId must be a non-empty string', () => {
  for (const requestId of [undefined, '', '   ', 42]) {
    const result = validateRequest(base({ requestId }));
    assert.ok(codes(result).includes('request_id_invalid'), String(requestId));
  }
});

test('execution identity is required and validated', () => {
  assert.ok(codes(validateRequest(base({ execution: undefined }))).includes('execution_missing'));
  assert.deepEqual(codes(validateRequest(base({ execution: { runId: 'abc', runAttempt: 1, workflowId: 'w' } }))), ['run_id_invalid']);
  assert.deepEqual(codes(validateRequest(base({ execution: { runId: 'local-bad', runAttempt: 1, workflowId: 'w' } }))), ['run_id_invalid']);
  assert.deepEqual(codes(validateRequest(base({ execution: { runId: '1', runAttempt: 0, workflowId: 'w' } }))), ['run_attempt_invalid']);
  assert.deepEqual(codes(validateRequest(base({ execution: { runId: '1', runAttempt: 1.5, workflowId: 'w' } }))), ['run_attempt_invalid']);
  assert.deepEqual(codes(validateRequest(base({ execution: { runId: '1', runAttempt: 1, workflowId: '' } }))), ['workflow_id_invalid']);
  assert.deepEqual(codes(validateRequest(base({ execution: { runId: '1', runAttempt: 1, workflowId: 'w', extra: 1 } }))), ['field_unknown']);
});

test('target kind, origin and url are validated', () => {
  assert.deepEqual(codes(validateRequest(base({ target: { kind: 'other', origin: 'https://example.test', url: 'https://example.test/' } }))), ['target_kind_invalid']);
  assert.deepEqual(codes(validateRequest(base({ target: { kind: 'page', origin: 'https://user:pass@example.test', url: 'https://example.test/' } }))), ['url_has_credentials']);
  assert.deepEqual(codes(validateRequest(base({ target: { kind: 'page', origin: 'ftp://example.test', url: 'ftp://example.test/' } }))), ['url_protocol_invalid', 'url_protocol_invalid']);
  assert.deepEqual(codes(validateRequest(base({ target: { kind: 'page', origin: 'https://example.test/path', url: 'https://example.test/' } }))), ['origin_has_path']);
  assert.deepEqual(codes(validateRequest(base({ target: { kind: 'page', origin: 'https://example.test', url: 'https://other.test/' } }))), ['target_origin_mismatch']);
  assert.deepEqual(codes(validateRequest(base({ target: { kind: 'page', origin: 'https://example.test' } }))), ['target_url_missing']);
});

test('route target requires reference and rejects url', () => {
  assert.deepEqual(codes(validateRequest(base({ target: { kind: 'route', origin: 'https://example.test' } }))), ['target_reference_missing']);
  assert.deepEqual(codes(validateRequest(base({ target: { kind: 'route', origin: 'https://example.test', reference: '/x', url: 'https://example.test/x' } }))), ['target_url_not_allowed']);
});

test('target.scope is optional and validated', () => {
  assert.deepEqual(codes(validateRequest(base({ target: { kind: 'page', origin: 'https://example.test', url: 'https://example.test/', scope: { scopeSelector: '' } } }))), ['scope_selector_invalid']);
  assert.deepEqual(codes(validateRequest(base({ target: { kind: 'page', origin: 'https://example.test', url: 'https://example.test/', scope: { other: 1 } } }))), ['field_unknown']);
});

test('scenario id and interactions are validated', () => {
  assert.deepEqual(codes(validateRequest(base({ scenario: undefined }))), ['scenario_missing']);
  assert.deepEqual(codes(validateRequest(base({ scenario: {} }))), ['scenario_id_missing']);
  assert.deepEqual(codes(validateRequest(base({ scenario: { id: 's', interactions: 'x' } }))), ['interactions_invalid']);
  assert.deepEqual(codes(validateRequest(base({ scenario: { id: 's', interactions: [{ id: 'i' }] } }))), ['interaction_invalid']);
});

test('viewport requires positive integer width and height', () => {
  assert.deepEqual(codes(validateRequest(base({ viewport: undefined }))), ['viewport_missing']);
  assert.deepEqual(codes(validateRequest(base({ viewport: { width: 0, height: 800 } }))), ['viewport_width_invalid']);
  assert.deepEqual(codes(validateRequest(base({ viewport: { width: 1280, height: 1.2 } }))), ['viewport_height_invalid']);
  assert.deepEqual(codes(validateRequest(base({ viewport: { width: 1280, height: 800, orientation: 'x' } }))), ['orientation_invalid']);
});

test('authenticated profile requires opt-in and session reference', () => {
  assert.deepEqual(codes(validateRequest(base({ profile: { mode: 'other' } }))), ['profile_mode_invalid']);
  assert.deepEqual(codes(validateRequest(base({ profile: { mode: 'authenticated' } }))), ['authenticated_requires_opt_in', 'authenticated_requires_session_ref', 'authenticated_requires_session_owner', 'authenticated_requires_source', 'authenticated_requires_invalid_session_fail']);
  assert.deepEqual(codes(validateRequest(base({ profile: { mode: 'authenticated', optIn: true } }))), ['authenticated_requires_session_ref', 'authenticated_requires_session_owner', 'authenticated_requires_source', 'authenticated_requires_invalid_session_fail']);
});

test('authenticated session context fields are validated when present', () => {
  assert.deepEqual(codes(validateRequest(base({ profile: { mode: 'authenticated', optIn: true, sessionRef: 's', invalidSession: 'ignore' } }))), ['invalid_session_policy_not_fail', 'authenticated_requires_session_owner', 'authenticated_requires_source', 'authenticated_requires_invalid_session_fail']);
  assert.deepEqual(codes(validateRequest(base({ profile: { mode: 'authenticated', optIn: true, sessionRef: 's', sessionOwner: '', source: 'provider' } }))), ['profile_sessionOwner_invalid', 'authenticated_requires_session_owner', 'authenticated_requires_invalid_session_fail']);
  assert.deepEqual(codes(validateRequest(base({ profile: { mode: 'authenticated', optIn: true, sessionRef: 's', sessionOwner: 'qa', source: 42 } }))), ['profile_source_invalid', 'authenticated_requires_source', 'authenticated_requires_invalid_session_fail']);
  assert.equal(validateRequest(base({ profile: { mode: 'authenticated', optIn: true, sessionRef: 's', sessionOwner: 'qa', source: 'provider', invalidSession: 'fail' } })).ok, true);
  assert.deepEqual(codes(validateRequest(base({ profile: { mode: 'authenticated', optIn: true, sessionRef: 's' } }))), ['authenticated_requires_session_owner', 'authenticated_requires_source', 'authenticated_requires_invalid_session_fail']);
});

test('capability id is required', () => {
  assert.deepEqual(codes(validateRequest(base({ capability: undefined }))), ['capability_id_invalid']);
  assert.deepEqual(codes(validateRequest(base({ capability: { id: '' } }))), ['capability_id_invalid']);
});

test('capability policy is explicit and configuration values are allowlisted', () => {
  assert.deepEqual(codes(validateRequest(base({ capability: { id: 'otherCapability' } }))), ['capability_not_allowed']);
  assert.deepEqual(codes(validateRequest(base({ configuration: { values: { tags: ['wcag2a'] } } }))), ['configuration_value_key_not_allowed']);
  assert.equal(validateRequest(base({ configuration: { values: {} } })).ok, true);
  assert.deepEqual(CAPABILITY_POLICIES.collectAccessibility.configurationValues, []);
  assert.deepEqual(CAPABILITY_POLICIES.collectAccessibility.extensionNamespaces, []);
});

test('C07 approved capability policy stays restricted', () => {
  const policy = CAPABILITY_POLICIES.collectAccessibility;
  assert.deepEqual(policy.purposes, ['record', 'error-summary', 'evidence-manifest', 'report']);
  assert.deepEqual(policy.destinationsByPurpose.record, ['memory-only', 'local-private']);
  assert.deepEqual(policy.destinationsByPurpose.report, ['local-private']);
  assert.equal(policy.maximumClassification, 'C2');
  assert.equal(policy.routePolicyEnabled, false);
  assert.deepEqual(policy.outputTypes, { record: 'a11y-record', 'error-summary': 'error-summary', 'evidence-manifest': 'evidence-manifest', report: 'derived-report' });
  assert.equal(Object.keys(CAPABILITY_POLICIES).length, 1);
  const registry = POLICY_REGISTRY[POLICY_VERSION];
  assert.equal(registry.status, 'active');
  assert.deepEqual(registry.capabilities, ['collectAccessibility']);
  assert.equal(registry.routePolicyEnabled, false);
  assert.ok(registry.deniedDestinations.includes('public'));
  assert.ok(registry.deniedDestinations.includes('export'));
  /* Exceção delimitada de 11/12/2026: só as evidências minimizadas da execução
     A11Y, com retenção limitada. Não é destino geral nem publicação. */
  const excecao = registry.ciArtifactException;
  assert.equal(excecao.destination, 'github-actions-artifact');
  assert.equal(excecao.scope, 'a11y-runtime-evidence');
  assert.deepEqual(excecao.files, ['proveniencia/minimization-manifest.json', 'axe-summary.json']);
  assert.ok(excecao.maxRetentionDays <= 30);
  assert.equal(excecao.workflow, '.github/workflows/a11y.yml');
  assert.equal(excecao.authorizedAt, '2026-12-11');
  assert.equal(DESTINATIONS.includes('github-actions-artifact'), false, 'a exceção não pode virar destino geral');
  assert.deepEqual(policy.destinationsByPurpose.report, ['local-private'], 'publicação geral continua restrita');
});

test('configuration, theme and accessibilityScope are validated when present', () => {
  assert.deepEqual(codes(validateRequest(base({ configuration: { values: 'x' } }))), ['configuration_values_invalid']);
  assert.deepEqual(codes(validateRequest(base({ theme: { mode: 'custom' } }))), ['theme_ref_required']);
  assert.deepEqual(codes(validateRequest(base({ theme: { mode: 'neon' } }))), ['theme_mode_invalid']);
  assert.deepEqual(codes(validateRequest(base({ accessibilityScope: { tags: 'wcag2a' } }))), ['tags_invalid']);
});

test('extensions require a namespaced key and an authorized namespace', () => {
  assert.deepEqual(codes(validateRequest(base({ extensions: { bare: {} } }))), ['extension_namespace_invalid']);
  assert.deepEqual(codes(validateRequest(base({ extensions: { 'x-test.feature': {} } }))), ['extension_namespace_not_authorized']);
});

test('unknown top-level field is rejected', () => {
  const result = validateRequest(base({ extra: true }));
  assert.deepEqual(codes(result), ['field_unknown']);
  assert.deepEqual(paths(result), ['$.extra']);
});

test('errors are accumulated, not fail-fast', () => {
  const result = validateRequest({ contractVersion: '9', requestId: '', execution: {}, target: {}, scenario: {}, viewport: {}, profile: {}, capability: {} });
  assert.equal(result.ok, false);
  assert.ok(result.errors.length > 5);
  assert.equal(new Set(paths(result)).size, result.errors.length);
});

test('configuration values are validated without echoing their content', () => {
  const canary = 'CANARY-config-value';
  const check = (values) => {
    const result = validateRequest(base({ configuration: { values } }));
    assert.ok(!JSON.stringify(result).includes(canary));
    return result.errors.map((e) => e.code);
  };
  assert.ok(check({ endpoint: 'https://user:pass@example.test/x' }).includes('url_has_credentials'));
  assert.ok(check({ endpoint: `https://example.test/x?token=${canary}` }).includes('configuration_url_has_query_or_fragment'));
  assert.ok(check({ nested: { apiToken: canary } }).includes('configuration_value_sensitive_key'));
  assert.ok(check({ text: 'x'.repeat(201) }).includes('configuration_value_too_long'));
  assert.ok(check({ a: { b: { c: { d: { e: 1 } } } } }).includes('configuration_value_too_deep'));
  assert.ok(check({ fn: undefined }).includes('configuration_value_type_invalid'));
});
