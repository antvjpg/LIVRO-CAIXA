'use strict';

/* Fachada dos comandos C.O.D.E. Não executa scripts ao importar.
 * Apenas comandos explicitamente invocados criam processos. */
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');

const COMMANDS = Object.freeze({
  runCode: path.join(__dirname, 'run-code.cjs'),
  listTests: path.join(__dirname, 'list-tests.cjs'),
  syntaxCheck: path.join(__dirname, 'syntax-check.cjs'),
  runC4R26: path.join(__dirname, 'run-c4-r26.cjs'),
});

function execute(command, args = [], options = {}) {
  const script = COMMANDS[command];
  if (!script) throw new RangeError(`comando desconhecido: ${command}`);
  if (!Array.isArray(args) || args.some((arg) => typeof arg !== 'string')) {
    throw new TypeError('execute: args deve ser um array de strings');
  }
  const result = spawnSync(options.node || process.execPath, [script, ...args], {
    cwd: options.cwd || ROOT,
    env: options.env || process.env,
    encoding: 'utf8',
    timeout: options.timeout,
    maxBuffer: options.maxBuffer,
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
  root: ROOT,
  commands: COMMANDS,
  execute,
  runCode: (args, options) => execute('runCode', args, options),
  listTests: (args, options) => execute('listTests', args, options),
  checkSyntax: (args, options) => execute('syntaxCheck', args, options),
  runC4R26: (args, options) => execute('runC4R26', args, options),
});
