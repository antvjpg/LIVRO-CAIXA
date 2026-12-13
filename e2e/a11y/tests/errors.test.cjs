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

  assert.deepEqual(Object.keys(normalized).sort(), ['code', 'context', 'kind', 'message', 'name', 'omitted', 'operation', 'originalCause', 'requestId', 'secondary', 'stack']);
  assert.match(normalized.requestId, /^req_[0-9a-f]{20}$/);
  assert.notEqual(normalized.requestId, 'run-id');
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
  assert.match(contextWithCapabilityRequestId('string', 'cap').capabilityRequestId, /^req_[0-9a-f]{20}$/);
  assert.notEqual(contextWithCapabilityRequestId('string', 'cap').capabilityRequestId, 'cap');
  assert.equal(contextWithCapabilityRequestId('string', ''), null);
  assert.deepEqual(Object.keys(contextWithCapabilityRequestId({ a: 1 }, 'cap')), ['a', 'capabilityRequestId']);
  assert.match(contextWithCapabilityRequestId({ a: 1 }, 'cap').capabilityRequestId, /^req_[0-9a-f]{20}$/);
  assert.notEqual(contextWithCapabilityRequestId({ capabilityRequestId: 'existing' }, 'cap').capabilityRequestId, 'existing');
  assert.deepEqual(contextWithCapabilityRequestId({ a: 1 }, ''), { a: 1 });
});

test('errorOperationError preserves cause precedence and stable shape', () => {
  const error = new Error('boom');
  error.cause = { root: 'cause' };
  error.secondary = 'single';
  error.secret = 'hidden';

  const normalized = errorOperationError(error, 'run-id', 'collect');
  assert.match(normalized.requestId, /^req_[0-9a-f]{20}$/);
  assert.notEqual(normalized.requestId, 'run-id');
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

test('Q6: kind/code preservados só quando seguros e campos desconhecidos listados em omitted', () => {
  const normalized = normalizeOperationError(
    { name: 'X', kind: 'validation', code: 'E_INVALID', operation: 'coleta ruim!', extra: 1, 'chave estranha': 2 },
    'n',
    'm',
    'r'
  );
  assert.equal(normalized.kind, 'validation');
  assert.equal(normalized.code, 'E_INVALID');
  assert.equal(normalized.operation, null);
  assert.deepEqual(normalized.omitted, ['extra']);
});

test('Q6: stack mantém frames do projeto e descarta node_modules/internos', () => {
  const normalized = normalizeOperationError(
    {
      stack:
        'Error: x\n    at app (js/00-bootstrap.js:1:1)\n    at y (node_modules/x/y.js:2:2)\n    at z (node:internal/process:3:3)',
    },
    'n',
    'm',
    'r'
  );
  assert.match(normalized.stack, /js\/00-bootstrap\.js/);
  assert.doesNotMatch(normalized.stack, /node_modules|node:internal/);
});

test('Q6: stack removes local temp and Termux paths', () => {
  const normalized = normalizeOperationError(
    { stack: 'Error: x\n at a (/tmp/alice/secret.js:1:1)\n at b (/data/data/com.termux/files/usr/tmp/x.js:2:2)' },
    'n',
    'm',
    'r'
  );
  assert.doesNotMatch(normalized.stack, /\/tmp\/alice|\/usr\/tmp/);
  assert.match(normalized.stack, /\[local-path\]/);
});

test('Q6: causa Error vira objeto diagnosticável (não desaparece)', () => {
  const causa = new Error('falha original');
  const normalized = normalizeOperationError({ originalCause: causa }, 'n', 'm', 'r');
  assert.equal(normalized.originalCause.name, 'Error');
  assert.equal(normalized.originalCause.message, 'falha original');
});

test('F01: o requestId original não sobrevive em message, causa nem stack', () => {
  const bruto = 'a11y-runtime-1765600000000';
  const erro = new Error(`falhou para ${bruto}`);
  erro.stack = `Error: falhou para ${bruto}\n    at x (e2e/a11y/runtime/run-axe.cjs:1:1)`;
  const causa = new Error(`causa de ${bruto}`);
  const normalized = normalizeOperationError(
    { name: 'Op', message: erro.message, stack: erro.stack, originalCause: causa, secondary: [`secundario ${bruto}`] },
    'n',
    'm',
    bruto
  );
  const texto = JSON.stringify(normalized);
  assert.ok(!texto.includes(bruto), 'requestId original vazou');
  assert.match(normalized.requestId, /^req_[0-9a-f]{20}$/);
  assert.match(normalized.message, /req_[0-9a-f]{20}/);
  assert.match(normalized.originalCause.message, /req_[0-9a-f]{20}/);
  assert.match(normalized.stack, /req_[0-9a-f]{20}/);
  assert.match(normalized.secondary[0], /req_[0-9a-f]{20}/);
});

test('F01: IDs curtos não são substituídos globalmente em texto', () => {
  const normalized = normalizeOperationError({ message: 'r na posição r' }, 'n', 'm', 'r');
  assert.equal(normalized.message, 'r na posição r');
});
