'use strict';

/* B6/B7 (11/12/2026) — verificação antes da publicação do artifact A11Y.
 *
 * A exceção C07/C10 autoriza somente os arquivos declarados no registry. Este
 * verificador recusa qualquer arquivo extra, arquivo obrigatório ausente ou
 * diretório de execução com nome inseguro. A allowlist é lida do registry:
 * não há segunda lista. O upload do workflow usa os mesmos caminhos.
 */

const fs = require('node:fs');
const path = require('node:path');
const { POLICY_REGISTRY, POLICY_VERSION } = require('../../helpers/policy-vocabulary.cjs');
const { assertRunId } = require('./artifact-store.cjs');

class VerifyError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'VerifyError';
    this.code = code;
  }
}

function arquivosRelativos(dir, prefixo = '') {
  const saida = [];
  for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefixo ? `${prefixo}/${entrada.name}` : entrada.name;
    if (entrada.isDirectory()) saida.push(...arquivosRelativos(path.join(dir, entrada.name), rel));
    else saida.push(rel);
  }
  return saida.sort();
}

function verifyRunDir(runDir, permitidos) {
  const runId = path.basename(runDir);
  assertRunId(runId);
  if (!fs.statSync(runDir).isDirectory()) throw new VerifyError('invalid_run_dir', 'run path is not a directory');
  const arquivos = arquivosRelativos(runDir);
  const extras = arquivos.filter((arquivo) => !permitidos.includes(arquivo));
  const faltando = permitidos.filter((arquivo) => !arquivos.includes(arquivo));
  if (extras.length) throw new VerifyError('unexpected_artifact', `arquivos não autorizados: ${extras.join(',')}`);
  if (faltando.length) throw new VerifyError('missing_artifact', `arquivos obrigatórios ausentes: ${faltando.join(',')}`);
  return Object.freeze({ runId, files: Object.freeze(arquivos) });
}

function verifyBaseDir(baseDir, permitidos = POLICY_REGISTRY[POLICY_VERSION].ciArtifactException.files) {
  if (!fs.existsSync(baseDir)) throw new VerifyError('missing_base', 'diretório de execução ausente');
  const dirs = fs.readdirSync(baseDir, { withFileTypes: true })
    .filter((entrada) => entrada.isDirectory())
    .map((entrada) => path.join(baseDir, entrada.name));
  if (!dirs.length) throw new VerifyError('missing_run', 'nenhum diretório de execução');
  return Object.freeze(dirs.map((dir) => verifyRunDir(dir, [...permitidos])));
}

if (require.main === module) {
  const base = process.argv[2] || path.join(__dirname, '..', '..', '..', 'e2e', '.artifacts', 'a11y');
  try {
    const verificados = verifyBaseDir(base);
    console.log(`OK: ${verificados.length} execução(ões) com apenas os arquivos autorizados`);
  } catch (error) {
    console.error(`FALHA: ${error.code || 'verify_error'}: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { VerifyError, arquivosRelativos, verifyRunDir, verifyBaseDir };
