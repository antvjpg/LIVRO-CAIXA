'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { secureSessionFile, discardSessionFile } = require('./session-state.cjs');

function tempFile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'code-session-'));
  const file = path.join(dir, 'qa-session.json');
  fs.writeFileSync(file, '{}');
  return { dir, file };
}

test('secureSessionFile enforces 0600 on a regular file', () => {
  const { dir, file } = tempFile();
  try {
    fs.chmodSync(file, 0o644);
    assert.equal(secureSessionFile(file), 0o600);
    assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('secureSessionFile reports missing paths and refuses directories/symlinks', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'code-session-'));
  try {
    assert.equal(secureSessionFile(path.join(dir, 'absent.json')), 'AUSENTE');
    assert.throws(() => secureSessionFile(dir), /regular file/);
    const target = path.join(dir, 'target.json');
    const link = path.join(dir, 'link.json');
    fs.writeFileSync(target, '{}');
    fs.symlinkSync(target, link);
    assert.throws(() => secureSessionFile(link), /symbolic link/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('discardSessionFile reports absence, verified discard and failure', () => {
  const { dir, file } = tempFile();
  try {
    assert.equal(discardSessionFile(file), 'REMOVIDO');
    assert.equal(fs.existsSync(file), false);
    assert.equal(discardSessionFile(file), 'AUSENTE');
    assert.equal(discardSessionFile(dir), 'FALHA');
    assert.equal(fs.existsSync(dir), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('discardSessionFile refuses symlinks without removing the target', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'code-session-'));
  try {
    const target = path.join(dir, 'target.json');
    const link = path.join(dir, 'link.json');
    fs.writeFileSync(target, '{}');
    fs.symlinkSync(target, link);
    assert.equal(discardSessionFile(link), 'FALHA');
    assert.equal(fs.existsSync(link), true);
    assert.equal(fs.existsSync(target), true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
