'use strict';

/* C.O.D.E. CDP — contrato dos núcleos do harness C.4/R2.6.
 *
 * Garante que:
 *  - todos mantêm a API base;
 *  - cada revisão preserva o seu delta (a responsabilidade própria);
 *  - o núcleo "atual"/lib é equivalente ao R266-AUD-C;
 *  - núcleos históricos são carregados por caminho próprio (isolamento).
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const CORES = path.resolve(__dirname, '../../c4/r26/cores');
const core = (rev, nome) => require(path.join(CORES, rev, nome));

const R25_6 = core('r2-5-6', 'c4-v05-b-r2-5-6-core.cjs');
const R26 = core('r2-6', 'c4-v05-b-r2-6-core.cjs');
const R266 = core('r2-6-6', 'c4-v05-b-r2-6-6-core.cjs');
const A01 = core('r2-6-6-a01', 'c4-v05-b-r2-6-6-a01-core.cjs');
const A01B = core('r2-6-6-a01b', 'c4-v05-b-r2-6-6-a01b-core.cjs');
const AUD = core('r2-6-6-r266-aud', 'c4-v05-b-r2-6-6-r266-aud-core.cjs');
const AUD_B = core('r2-6-6-r266-aud-b', 'c4-v05-b-r2-6-6-r266-aud-b-core.cjs');
const AUD_C = core('r2-6-6-r266-aud-c', 'c4-v05-b-r2-6-6-r266-aud-c-core.cjs');
const ATUAL = core('atual', 'c4-v05-b-atual-core.cjs');

const BASE = [
  'getWinningRule', 'captureWinningRules', 'probeState', 'traverseAncestorChain', 'resolveNodeIdResult',
  'createSampleIdRegistry', 'parseColor', 'lum', 'ratio', 'comp', 'measure', 'rectFromBorder',
  'makeSampleId', 'hash', 'sleep', 'classifyCDPError', 'makeCDPErrorRecord',
];

const api = (mod) => Object.keys(mod.createCDPAuditCore({}));
const delta = (mod, base) => api(mod).filter((k) => !base.includes(k)).sort();

test('todos os núcleos expõem a API base e o módulo exportado', () => {
  const todos = [R25_6, R26, R266, A01, A01B, AUD, AUD_B, AUD_C, ATUAL];
  for (const mod of todos) {
    for (const chave of BASE) assert.ok(api(mod).includes(chave), 'API sem ' + chave);
    for (const chave of ['createCDPAuditCore', 'parseColor', 'hash', 'sleep']) {
      assert.equal(typeof mod[chave], 'function', 'export sem ' + chave);
    }
  }
});

test('cada revisão preserva o seu delta (responsabilidade própria)', () => {
  assert.deepEqual(delta(AUD, BASE), ['analyzeSelectorSyntax', 'cascadeLimitations', 'inheritanceProvider', 'ruleSpecificity', 'specificityFromSelector']);
  assert.deepEqual(delta(AUD_B, api(AUD)), ['avaliarLimitacoes', 'normalizeCdpIdentity']);
  assert.deepEqual(delta(AUD_C, api(AUD_B)), ['originRank', 'readImportance']);
  for (const mod of [R25_6, R26, R266, A01, A01B]) assert.deepEqual(delta(mod, BASE), [], 'revisão base com delta inesperado');
});

test('núcleo atual/lib é equivalente ao R266-AUD-C', () => {
  assert.deepEqual(api(ATUAL).sort(), api(AUD_C).sort());
  for (const chave of Object.keys(AUD_C)) {
    if (typeof AUD_C[chave] === 'function') assert.equal(String(ATUAL[chave]), String(AUD_C[chave]), 'export ' + chave);
  }
  const a = AUD_C.createCDPAuditCore({});
  const b = ATUAL.createCDPAuditCore({});
  for (const chave of Object.keys(a)) assert.equal(String(a[chave]), String(b[chave]), 'api ' + chave);
});

test('funções puras compartilhadas produzem os mesmos resultados', () => {
  assert.equal(ATUAL.hash('abc'), AUD_C.hash('abc'));
  assert.deepEqual(ATUAL.parseColor('rgb(10, 20, 30)'), AUD_C.parseColor('rgb(10, 20, 30)'));
  assert.deepEqual(ATUAL.parseColor('rgba(1,2,3,0.5)'), AUD_C.parseColor('rgba(1,2,3,0.5)'));
  assert.equal(ATUAL.ratio(ATUAL.parseColor('#000'), ATUAL.parseColor('#fff')), AUD_C.ratio(AUD_C.parseColor('#000'), AUD_C.parseColor('#fff')));
  assert.equal(ATUAL.lum(ATUAL.parseColor('#5F7A43')), AUD_C.lum(AUD_C.parseColor('#5F7A43')));
});
