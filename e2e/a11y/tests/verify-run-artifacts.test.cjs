'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { POLICY_REGISTRY, POLICY_VERSION } = require('../../helpers/policy-vocabulary.cjs');
const { VerifyError, verifyBaseDir, verifyRunDir } = require('../runtime/verify-run-artifacts.cjs');

const PERMITIDOS = POLICY_REGISTRY[POLICY_VERSION].ciArtifactException.files;
const RUN_ID = 'local-00000000-0000-4000-8000-000000000000';

function runDirCom(arquivos) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'a11y-verify-'));
  const runDir = path.join(base, RUN_ID);
  for (const arquivo of arquivos) {
    const destino = path.join(runDir, arquivo);
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, '{}\n');
  }
  fs.mkdirSync(runDir, { recursive: true });
  return { base, runDir };
}

test('B6/C07-C10 verifier accepts exactly the authorized files', () => {
  const { base, runDir } = runDirCom([...PERMITIDOS]);
  try {
    const [verificado] = verifyBaseDir(base);
    assert.equal(verificado.runId, RUN_ID);
    assert.deepEqual([...verificado.files], [...PERMITIDOS].sort());
    assert.deepEqual([...PERMITIDOS], ['proveniencia/minimization-manifest.json', 'axe-summary.json']);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('B6/C07-C10 verifier rejects any extra file in the run directory', () => {
  const { base, runDir } = runDirCom([...PERMITIDOS, 'debug-dump.json']);
  try {
    assert.throws(() => verifyRunDir(runDir, PERMITIDOS), (error) => error instanceof VerifyError && error.code === 'unexpected_artifact');
    assert.throws(() => verifyBaseDir(base), (error) => error.code === 'unexpected_artifact');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('B6/C07-C10 verifier rejects a missing required file', () => {
  const { base, runDir } = runDirCom([PERMITIDOS[0]]);
  try {
    assert.throws(() => verifyRunDir(runDir, PERMITIDOS), (error) => error.code === 'missing_artifact');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('B6/C07-C10 verifier refuses unsafe run directory names', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'a11y-verify-'));
  try {
    const inseguro = path.join(base, 'run com espaço');
    fs.mkdirSync(inseguro, { recursive: true });
    assert.throws(() => verifyRunDir(inseguro, PERMITIDOS), (error) => error.code === 'invalid_run_id');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('B6/C07-C10 workflow publishes only the authorized paths after verification', () => {
  const wf = fs.readFileSync(path.join(__dirname, '..', '..', '..', '.github', 'workflows', 'a11y.yml'), 'utf8');
  assert.ok(wf.includes('node e2e/a11y/runtime/verify-run-artifacts.cjs e2e/.artifacts/a11y'), 'verificação antes da publicação');
  for (const arquivo of PERMITIDOS) {
    assert.ok(wf.includes(`e2e/.artifacts/a11y/*/${arquivo}`), `caminho autorizado ausente: ${arquivo}`);
  }
  assert.equal(/path:\s*e2e\/\.artifacts\/a11y\/\s*$/m.test(wf), false, 'diretório inteiro não pode ser publicado');
  assert.ok(wf.indexOf('verify-run-artifacts.cjs') < wf.indexOf('uses: actions/upload-artifact'), 'a verificação precisa vir antes do upload');
});


test('B6/C07-C10 verifier rejects symbolic links in artifact files', () => {
  const { base, runDir } = runDirCom([...PERMITIDOS]);
  try {
    const externalBase = fs.mkdtempSync(path.join(os.tmpdir(), 'a11y-verify-outside-'));
    const external = path.join(externalBase, 'outside.json');
    fs.writeFileSync(external, '{}\\n');
    fs.unlinkSync(path.join(runDir, 'axe-summary.json'));
    fs.symlinkSync(external, path.join(runDir, 'axe-summary.json'));
    assert.throws(() => verifyRunDir(runDir, PERMITIDOS), (error) => error instanceof VerifyError && error.code === 'symlink_not_allowed');
    assert.throws(() => verifyBaseDir(base), (error) => error instanceof VerifyError && error.code === 'symlink_not_allowed');
    fs.rmSync(externalBase, { recursive: true, force: true });
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
});

test('B6/C07-C10 verifier rejects a symbolic-link run directory', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'a11y-verify-link-'));
  const target = runDirCom([...PERMITIDOS]);
  try {
    fs.symlinkSync(target.runDir, path.join(base, RUN_ID), 'dir');
    assert.throws(() => verifyBaseDir(base), (error) => error instanceof VerifyError && error.code === 'symlink_not_allowed');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
    fs.rmSync(target.base, { recursive: true, force: true });
  }
});
