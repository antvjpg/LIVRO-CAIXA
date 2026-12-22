'use strict';
/* API central do harness C4 R2.6.
 *
 * Ponto único para resolver caminhos das três áreas do harness:
 *   cores/      – núcleos de auditoria
 *   execucoes/  – validadores, testes, casos e fixtures
 *   evidencias/ – resultados, matrizes, relatórios e logs
 *
 * A API é única e se conecta diretamente a todos os arquivos (sem APIs
 * intermediárias por pasta). `file()` continua disponível para caminhos
 * relativos à raiz do harness.
 */
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const DIR = path.join(ROOT, 'e2e/c4/r26');

const AREAS = Object.freeze({
  cores: 'cores',
  execucoes: 'execucoes',
  evidencias: 'evidencias',
});

/* Resolve caminhos sem permitir saída da raiz autorizada.
 * A comparação por prefixo textual é insegura: "cores-escape" começa com "cores".
 */
function resolveWithin(base, partes, label) {
  const raiz = path.resolve(base);
  const destino = path.resolve(raiz, ...partes);
  const relativo = path.relative(raiz, destino);
  const fora = relativo === '..' || relativo.startsWith(`..${path.sep}`) || path.isAbsolute(relativo);
  if (fora) throw new Error(`caminho fora de ${label}: ${partes.join('/')}`);
  return destino;
}

/* Caminho relativo à raiz do harness (compatibilidade com o runner). */
const file = (relative) => resolveWithin(DIR, [relative], 'da raiz do harness');

/* Caminho dentro de uma área, validando a fronteira real do diretório. */
function area(nome, ...partes) {
  const sub = AREAS[nome];
  if (!sub) throw new Error(`área desconhecida: ${nome} (use ${Object.keys(AREAS).join(', ')})`);
  return resolveWithin(path.join(DIR, sub), partes, `da área ${nome}`);
}

const cores = (...partes) => area('cores', ...partes);
const execucoes = (...partes) => area('execucoes', ...partes);
const evidencias = (...partes) => area('evidencias', ...partes);

module.exports = { ROOT, DIR, AREAS, file, area, cores, execucoes, evidencias };
