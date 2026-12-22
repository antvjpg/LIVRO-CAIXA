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

/* Caminho relativo à raiz do harness (compatibilidade com o runner). */
const file = (relative) => path.join(DIR, relative);

/* Caminho dentro de uma área, validando o nome para não escapar da pasta. */
function area(nome, ...partes) {
  const sub = AREAS[nome];
  if (!sub) throw new Error(`área desconhecida: ${nome} (use ${Object.keys(AREAS).join(', ')})`);
  const destino = path.join(DIR, sub, ...partes);
  if (!destino.startsWith(path.join(DIR, sub))) throw new Error(`caminho fora da área ${nome}: ${partes.join('/')}`);
  return destino;
}

const cores = (...partes) => area('cores', ...partes);
const execucoes = (...partes) => area('execucoes', ...partes);
const evidencias = (...partes) => area('evidencias', ...partes);

module.exports = { ROOT, DIR, AREAS, file, area, cores, execucoes, evidencias };
