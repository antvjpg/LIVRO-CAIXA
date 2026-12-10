'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { teardownArtifacts } = require('./global-teardown.cjs');

test('C12 teardown aplica retenção sem remover estado operacional', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'code-teardown-'));
  try {
    const antigo = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000);
    const velho = path.join(root, 'e2e', '.artifacts', 'derivado', 'velho.txt');
    const cache = path.join(root, 'e2e', '.artifacts', 'last-run.json');
    const html = path.join(root, 'e2e', 'reports', 'html', 'index.html');
    for (const file of [velho, cache, html]) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, 'x');
      fs.utimesSync(file, antigo, antigo);
    }

    const report = teardownArtifacts({ root });
    assert.equal(fs.existsSync(velho), false);
    assert.equal(fs.existsSync(html), false);
    assert.equal(fs.existsSync(cache), true);
    assert.deepEqual(report.avisos, []);
    assert.equal(report.resultados.length, 2);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
