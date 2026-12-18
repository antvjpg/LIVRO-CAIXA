'use strict';

/* API de relatórios. O gerador existente é CLI com efeitos de arquivo no
 * carregamento; por isso só é iniciado quando generate() é chamado. */
const path = require('path');
const { spawnSync } = require('child_process');
const SCRIPT = path.join(__dirname, 'generate-report.cjs');

function generate({ strict = false, node = process.execPath, env = process.env } = {}) {
  if (typeof strict !== 'boolean') throw new TypeError('generate: strict deve ser boolean');
  const result = spawnSync(node, [SCRIPT, ...(strict ? ['--strict'] : [])], {
    cwd: path.resolve(__dirname, '..', '..'),
    env,
    encoding: 'utf8',
  });
  return {
    status: result.status,
    signal: result.signal,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    error: result.error || null,
  };
}

module.exports = Object.freeze({
  scriptPath: SCRIPT,
  generate,
});
