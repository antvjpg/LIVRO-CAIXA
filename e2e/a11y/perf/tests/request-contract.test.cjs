'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateRequest } = require('../core/request-contract.cjs');
const { validRequest } = require('./support/valid-request.cjs');

function codes(result) {
  return result.errors.map((error) => error.code);
}

test('accepts the minimal valid request', () => {
  assert.deepEqual(validateRequest(validRequest()), { ok: true });
});

test('accepts performance scope and configuration', () => {
  const result = validateRequest(validRequest({
    capability: { id: 'cdp' },
    configuration: { values: { reducedMotion: 'reduce', sampleIntervalMs: 16, cpuThrottlingRate: 4 } },
    performanceScope: {
      dimensions: ['component', 'animation', 'longtask', 'paint', 'resource', 'trace', 'memory'],
      targets: [{ panelId: 'panelNovo' }, { selector: '#dashboard' }],
      thresholds: { maxComponentMs: 50, maxLongTaskMs: 50 },
    },
  }));

  assert.deepEqual(result, { ok: true });
});

test('rejects non-object request', () => {
  assert.equal(validateRequest(null).ok, false);
  assert.ok(codes(validateRequest(null)).includes('request_not_object'));
});

test('rejects unknown contract version and unknown capability', () => {
  const result = validateRequest(validRequest({ contractVersion: '2.0.0', capability: { id: 'axe' } }));

  assert.equal(result.ok, false);
  assert.ok(codes(result).includes('contract_version_unknown'));
  assert.ok(codes(result).includes('capability_not_allowed'));
});

test('rejects unknown top-level field', () => {
  const result = validateRequest(validRequest({ accessibilityScope: {} }));

  assert.equal(result.ok, false);
  assert.ok(codes(result).includes('field_unknown'));
});

test('authenticated profile requires opt-in, session and fail policy', () => {
  const result = validateRequest(validRequest({ profile: { mode: 'authenticated' } }));

  assert.equal(result.ok, false);
  assert.ok(codes(result).includes('authenticated_requires_opt_in'));
  assert.ok(codes(result).includes('authenticated_requires_session_ref'));
  assert.ok(codes(result).includes('authenticated_requires_session_owner'));
  assert.ok(codes(result).includes('authenticated_requires_source'));
  assert.ok(codes(result).includes('authenticated_requires_invalid_session_fail'));
});

test('rejects sensitive configuration key and disallowed configuration key', () => {
  const result = validateRequest(validRequest({
    configuration: { values: { password: 'x', unknownFlag: true } },
  }));

  assert.equal(result.ok, false);
  assert.ok(codes(result).includes('configuration_value_sensitive_key'));
  assert.ok(codes(result).includes('configuration_value_key_not_allowed'));
});

test('rejects invalid reducedMotion, sampleIntervalMs and cpuThrottlingRate', () => {
  const result = validateRequest(validRequest({
    configuration: { values: { reducedMotion: 'maybe', sampleIntervalMs: -1, cpuThrottlingRate: 25 } },
  }));

  assert.equal(result.ok, false);
  assert.ok(codes(result).includes('reduced_motion_invalid'));
  assert.ok(codes(result).includes('sample_interval_invalid'));
  assert.ok(codes(result).includes('cpu_throttling_invalid'));
});

test('rejects invalid performance scope dimensions', () => {
  const result = validateRequest(validRequest({
    performanceScope: { dimensions: ['component', 'component', 'network'] },
  }));

  assert.equal(result.ok, false);
  assert.ok(codes(result).includes('dimension_duplicated'));
  assert.ok(codes(result).includes('dimension_not_allowed'));
});

test('rejects target without selector or panelId and unknown threshold', () => {
  const result = validateRequest(validRequest({
    performanceScope: { targets: [{}], thresholds: { score: 1 } },
  }));

  assert.equal(result.ok, false);
  assert.ok(codes(result).includes('target_selector_or_panel_required'));
  assert.ok(codes(result).includes('threshold_not_allowed'));
});

test('rejects cross-origin target url and url with query', () => {
  const mismatch = validateRequest(validRequest({ target: { kind: 'page', origin: 'https://example.test', url: 'https://other.test/dashboard' } }));
  const query = validateRequest(validRequest({ target: { kind: 'page', origin: 'https://example.test', url: 'https://example.test/dashboard?x=1' } }));

  assert.ok(codes(mismatch).includes('target_origin_mismatch'));
  assert.ok(codes(query).includes('target_url_has_query_or_fragment'));
});

test('rejects invalid viewport', () => {
  const result = validateRequest(validRequest({ viewport: { width: 0, height: '800', orientation: 'diagonal' } }));

  assert.equal(result.ok, false);
  assert.ok(codes(result).includes('viewport_width_invalid'));
  assert.ok(codes(result).includes('viewport_height_invalid'));
  assert.ok(codes(result).includes('orientation_invalid'));
});

test('rejects unauthorized extension namespace', () => {
  const result = validateRequest(validRequest({ extensions: { 'perf.extra': {} } }));

  assert.equal(result.ok, false);
  assert.ok(codes(result).includes('extension_namespace_not_authorized'));
});

test('rejects target.kind route until reference resolution exists', () => {
  const result = validateRequest(validRequest({
    target: { kind: 'route', origin: 'https://example.test', reference: 'inicio' },
  }));

  assert.equal(result.ok, false);
  assert.ok(codes(result).includes('target_route_not_supported'));
});
