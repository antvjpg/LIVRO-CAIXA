'use strict';

const CLASSES = Object.freeze(['C0', 'C1', 'C2', 'C3', 'C4', 'C5']);
const DESTINATIONS = Object.freeze(['memory-only', 'local-private', 'ci-cache', 'log', 'attachment', 'export', 'public']);
const PURPOSES = Object.freeze(['record', 'error-summary', 'console-event', 'report', 'evidence-manifest', 'export']);
const POLICY_VERSION = 'b6/1';
const SUPPORTED_POLICY_VERSIONS = new Set([POLICY_VERSION]);

const DESTINATION_POLICY = Object.freeze({
  C0: Object.freeze({ 'memory-only': 'allowed', 'local-private': 'allowed', 'ci-cache': 'allowed', log: 'allowed', attachment: 'allowed', export: 'allowed', public: 'allowed' }),
  C1: Object.freeze({ 'memory-only': 'allowed', 'local-private': 'conditional', 'ci-cache': 'conditional', log: 'conditional', attachment: 'conditional', export: 'conditional', public: 'conditional' }),
  C2: Object.freeze({ 'memory-only': 'allowed', 'local-private': 'conditional', 'ci-cache': 'conditional', log: 'conditional', attachment: 'conditional', export: 'conditional', public: 'denied' }),
  C3: Object.freeze({ 'memory-only': 'conditional', 'local-private': 'conditional', 'ci-cache': 'denied', log: 'denied', attachment: 'denied', export: 'denied', public: 'denied' }),
  C4: Object.freeze({ 'memory-only': 'conditional', 'local-private': 'denied', 'ci-cache': 'denied', log: 'denied', attachment: 'denied', export: 'denied', public: 'denied' }),
  C5: Object.freeze({ 'memory-only': 'conditional', 'local-private': 'denied', 'ci-cache': 'denied', log: 'denied', attachment: 'denied', export: 'denied', public: 'denied' }),
});

function isSupportedPolicyVersion(value) {
  return typeof value === 'string' && SUPPORTED_POLICY_VERSIONS.has(value);
}

module.exports = {
  CLASSES,
  DESTINATIONS,
  PURPOSES,
  POLICY_VERSION,
  SUPPORTED_POLICY_VERSIONS,
  DESTINATION_POLICY,
  isSupportedPolicyVersion,
};
