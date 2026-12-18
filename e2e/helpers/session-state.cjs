'use strict';

const fs = require('node:fs');

function secureSessionFile(file) {
  if (typeof file !== 'string' || file === '') throw new Error('session file path is required');
  let linkStat;
  try {
    linkStat = fs.lstatSync(file);
  } catch (error) {
    if (error && error.code === 'ENOENT') return 'AUSENTE';
    throw error;
  }
  if (linkStat.isSymbolicLink()) throw new Error('session path must not be a symbolic link');
  if (!linkStat.isFile()) throw new Error('session path is not a regular file');
  fs.chmodSync(file, 0o600);
  const mode = fs.statSync(file).mode & 0o777;
  if (mode !== 0o600) throw new Error(`session file mode is ${mode.toString(8)}, expected 600`);
  return mode;
}

function discardSessionFile(file) {
  try {
    let stat;
    try {
      stat = fs.lstatSync(file);
    } catch (error) {
      if (error && error.code === 'ENOENT') return 'AUSENTE';
      return 'FALHA';
    }
    if (stat.isSymbolicLink() || !stat.isFile()) return 'FALHA';
    fs.unlinkSync(file);
    return fs.existsSync(file) ? 'FALHA' : 'REMOVIDO';
  } catch {
    return 'FALHA';
  }
}

module.exports = { secureSessionFile, discardSessionFile };
