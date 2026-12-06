'use strict';

function validRequest(overrides = {}) {
  return {
    contractVersion: '1.0.0',
    requestId: 'test-request',
    execution: { runId: 'local-00000000-0000-4000-8000-000000000000', runAttempt: 1, workflowId: 'local' },
    target: { kind: 'page', origin: 'https://example.test', url: 'https://example.test/dashboard' },
    scenario: { id: 'fake' },
    viewport: { width: 1280, height: 800 },
    profile: { mode: 'public' },
    capability: { id: 'collectAccessibility' },
    ...overrides,
  };
}

module.exports = { validRequest };
