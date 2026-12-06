'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  secondaryList,
  contextWithCapabilityRequestId,
  normalizeOperationError,
  errorOperationError,
  composeErrors,
} = require('../core/errors.cjs');

test('normalizeOperationError keeps only the stable fields', () => {
  const normalized = normalizeOperationError(
    {
      name: 'X',
      message: 'm',
      requestId: 'capability-id',
      operation: 'op',
      context: { a: 1 },
      originalCause: { root: true },
      secondary: ['s1', 's2'],
      token: 'secret-token',
      password: 'secret',
      stack: 'at ...',
      extra: 'dropped',
    },
    'fallback',
    'fallback message',
    'run-id'
  );

  assert.deepEqual(Object.keys(normalized).sort(), ['context', 'message', 'name', 'operation', 'originalCause', 'requestId', 'secondary']);
  assert.equal(normalized.requestId, 'run-id');
  assert.equal(JSON.stringify(normalized).includes('secret'), false);
});

test('originalCause takes precedence over cause', () => {
  const both = normalizeOperationError({ originalCause: 'original', cause: 'cause' }, 'n', 'm', 'r');
  const onlyCause = normalizeOperationError({ cause: 'cause' }, 'n', 'm', 'r');
  assert.equal(both.originalCause, 'original');
  assert.equal(onlyCause.originalCause, 'cause');
});

test('secondary is normalized to an ordered array', () => {
  assert.deepEqual(secondaryList(undefined), []);
  assert.deepEqual(secondaryList('one'), ['one']);
  assert.deepEqual(secondaryList(['a', 'b']), ['a', 'b']);
  const normalized = normalizeOperationError({ secondary: ['first', 'second'] }, 'n', 'm', 'r');
  assert.deepEqual(normalized.secondary, ['first', 'second']);
});

test('context is preserved only when object and capabilityRequestId never overwrites', () => {
  assert.deepEqual(contextWithCapabilityRequestId('string', 'cap'), { capabilityRequestId: 'cap' });
  assert.equal(contextWithCapabilityRequestId('string', ''), null);
  assert.deepEqual(contextWithCapabilityRequestId({ a: 1 }, 'cap'), { a: 1, capabilityRequestId: 'cap' });
  assert.deepEqual(contextWithCapabilityRequestId({ capabilityRequestId: 'existing' }, 'cap'), { capabilityRequestId: 'existing' });
  assert.deepEqual(contextWithCapabilityRequestId({ a: 1 }, ''), { a: 1 });
});

test('errorOperationError preserves cause precedence and stable shape', () => {
  const error = new Error('boom');
  error.cause = { root: 'cause' };
  error.secondary = 'single';
  error.secret = 'hidden';

  const normalized = errorOperationError(error, 'run-id', 'collect');
  assert.equal(normalized.requestId, 'run-id');
  assert.equal(normalized.operation, 'collect');
  assert.deepEqual(normalized.originalCause, { root: 'cause' });
  assert.deepEqual(normalized.secondary, ['single']);
  assert.equal(Object.prototype.hasOwnProperty.call(normalized, 'secret'), false);
});

test('errorOperationError handles primitives without inventing fields', () => {
  const normalized = errorOperationError('plain failure', 'run-id', 'collect');
  assert.equal(normalized.name, 'UnknownOperationError');
  assert.equal(normalized.message, 'plain failure');
  assert.equal(normalized.originalCause, 'plain failure');
});

test('composeErrors keeps operation and cleanup errors independent', () => {
  const operationError = { name: 'Op', message: 'op failed' };
  const cleanupError = { name: 'Cleanup', message: 'detach failed' };
  const composed = composeErrors({ operationError, cleanupError });

  assert.deepEqual(composed.operationError, operationError);
  assert.deepEqual(composed.cleanupError, cleanupError);
  assert.equal(composed.cleanupWarning, 'CLEANUP_WARNING');
  assert.equal(composed.operationError.message, 'op failed');

  const cleanupOnly = composeErrors({ cleanupError });
  assert.equal(cleanupOnly.operationError, null);
  assert.equal(cleanupOnly.cleanupWarning, 'CLEANUP_WARNING');

  const none = composeErrors({});
  assert.equal(none.cleanupWarning, null);
});
