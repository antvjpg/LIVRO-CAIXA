'use strict';

/* C.O.D.E. CDP — testes das métricas de conforto visual (sem navegador). */

const test = require('node:test');
const assert = require('node:assert/strict');
const { summarizeTypography, summarizeSpacing, summarizeOversized, summarizeHeadings, coverageRatio, classifyComfort, summarizeTabs } = require('../core/visual-comfort.cjs');

test('tipografia: conta tamanhos, mínimos e proporções de line-height', () => {
  const r = summarizeTypography([
    { fontSize: 10, lineHeight: 15, width: 100, area: 150, textLength: 20 },
    { fontSize: 9, lineHeight: 9, width: 50, area: 45, textLength: 8 },
    { fontSize: 16, lineHeight: 'normal', width: 200, area: 320, textLength: 40 },
  ]);
  assert.equal(r.count, 3);
  assert.equal(r.minFontSize, 9);
  assert.equal(r.maxFontSize, 16);
  assert.equal(r.belowCritical, 1);
  assert.equal(r.belowSmall, 2);
  assert.equal(r.normalLineHeight, 1);
  assert.equal(r.outsideComfortable, 1);
  assert.equal(r.textArea, 515);
});

test('tipografia: ignora amostras inválidas', () => {
  const r = summarizeTypography([null, { fontSize: 0 }, { fontSize: 'x' }, { fontSize: 12, lineHeight: 18, width: 10 }]);
  assert.equal(r.count, 1);
});

test('cobertura: retângulo cheio cobre 100% e metade cobre ~50%', () => {
  assert.equal(coverageRatio([[0, 0, 100, 100]], { width: 100, height: 100 }), 1);
  const metade = coverageRatio([[0, 0, 100, 50]], { width: 100, height: 100 }, 4);
  assert.ok(metade > 0.45 && metade < 0.55, String(metade));
});

test('cobertura: sobreposição não soma duas vezes', () => {
  const um = coverageRatio([[0, 0, 100, 100]], { width: 100, height: 100 });
  const dois = coverageRatio([[0, 0, 100, 100], [0, 0, 100, 100]], { width: 100, height: 100 });
  assert.equal(um, dois);
});

test('cobertura: recorta fora do viewport', () => {
  const r = coverageRatio([[-50, -50, 150, 150]], { width: 100, height: 100 });
  assert.equal(r, 1);
});

test('classificação: aponta atenção para fonte pequena, linha longa e baixa densidade', () => {
  assert.equal(classifyComfort({ minFontSize: 12, maxCh: 60, contentCoverage: 0.4, whitespace: 0.6 }).status, 'PASS');
  const r = classifyComfort({ minFontSize: 8, maxCh: 120, contentCoverage: 0.1, whitespace: 0.9 });
  assert.equal(r.status, 'ATENCAO');
  assert.equal(r.issues.length, 4);
});

test('resumo: agrega abas com atenção', () => {
  const s = summarizeTabs([{ tab: 'inicio', status: 'PASS' }, { tab: 'caixa', status: 'ATENCAO' }]);
  assert.equal(s.status, 'ATENCAO');
  assert.equal(s.attention, 1);
  assert.deepEqual(s.attentionTabs, ['caixa']);
});

test('tipografia: lista vazia não inventa extremos', () => {
  const r = summarizeTypography([]);
  assert.equal(r.count, 0);
  assert.equal(r.minFontSize, null);
  assert.equal(r.maxCh, 0);
});

test('cobertura: viewport inválido ou lista vazia dá 0', () => {
  assert.equal(coverageRatio([], { width: 100, height: 100 }), 0);
  assert.equal(coverageRatio([[0, 0, 10, 10]], { width: 0, height: 100 }), 0);
  assert.equal(coverageRatio([[0, 0, 10, 10]], null), 0);
});

test('cobertura: retângulos inválidos são ignorados', () => {
  assert.equal(coverageRatio([[0, 0, 100, 100], null, ['x', 0, 1, 1]], { width: 100, height: 100 }), 1);
});

test('resumo: lista vazia é PASS', () => {
  const s = summarizeTabs([]);
  assert.equal(s.status, 'PASS');
  assert.equal(s.total, 0);
});

test('tipografia: tamanhos inválidos são descartados e line-height curto é sinalizado', () => {
  const r = summarizeTypography([{ fontSize: NaN }, { fontSize: -3 }, { fontSize: Infinity }, { fontSize: 12, lineHeight: 6, width: 10 }]);
  assert.equal(r.count, 1);
  assert.equal(r.outsideComfortable, 1);
});

test('cobertura: retângulos totalmente fora do viewport não cobrem nada', () => {
  assert.equal(coverageRatio([[200, 200, 300, 300]], { width: 100, height: 100 }), 0);
});

test('classificação: métricas ausentes não geram atenção', () => {
  assert.equal(classifyComfort({}).status, 'PASS');
});

test('classificação: limites personalizados', () => {
  assert.equal(classifyComfort({ minFontSize: 11 }, { minFont: 12 }).status, 'ATENCAO');
});

test('espaçamento: agrega valores acima do limite e máximos', () => {
  const r = summarizeSpacing([
    { el: 'card', pt: 44, pr: 12, pb: 44, pl: 12, mt: 0, mr: 0, mb: 0, ml: 0, gap: 8, gapCol: 8 },
    { el: 'row', pt: 0, pr: 0, pb: 0, pl: 0, mt: 0, mr: 0, mb: 0, ml: 0, gap: 40, gapCol: 40 },
  ]);
  assert.equal(r.elementos, 2);
  assert.equal(r.acimaDoLimite, 4); /* pt 44, pb 44, gap 40, gapCol 40 */
  assert.equal(r.maxPadding, 44);
  assert.equal(r.maxGap, 40);
  assert.ok(r.principais.some((x) => x.valor === 'pt=44'));
});

test('espaçamento: lista vazia zera tudo', () => {
  const r = summarizeSpacing([]);
  assert.equal(r.acimaDoLimite, 0);
  assert.equal(r.maxPadding, 0);
  assert.deepEqual(r.principais, []);
});

test('tamanho: separa elementos mais largos que o viewport dos mais altos', () => {
  const r = summarizeOversized([
    { el: 'largo', h: 100, w: 500 },
    { el: 'alto', h: 2000, w: 300 },
    { el: 'normal', h: 100, w: 100 },
  ], { width: 390, height: 844 });
  assert.equal(r.largos.length, 1);
  assert.equal(r.largos[0].el, 'largo');
  assert.equal(r.maiores[0].el, 'alto');
  assert.equal(r.total, 2);
});

test('classificação: espaçamento excessivo e largura > viewport geram atenção', () => {
  const r = classifyComfort({ minFontSize: 12, maxCh: 40, contentCoverage: 0.5, whitespace: 0.5, spacingAcima: 4, overflowWidth: 1 });
  assert.equal(r.status, 'ATENCAO');
  assert.equal(r.issues.length, 2);
});

test('títulos: aponta recuo acima da tolerância com seletor', () => {
  const r = summarizeHeadings([
    { el: '#a h2.sec', tag: 'h2', text: 'Desempenho', left: 14 },
    { el: '#b h2.sec', tag: 'h2', text: 'Despesas', left: 76 },
  ], { safeInline: 14, tolerancia: 48 });
  assert.equal(r.total, 2);
  assert.equal(r.atencao, 1);
  assert.equal(r.titulos[0].el, '#b h2.sec');
  assert.equal(r.titulos[0].desvio, 62);
});

test('títulos: dentro da tolerância não gera atenção; lista vazia', () => {
  assert.equal(summarizeHeadings([{ el: 'h2', left: 40 }], { safeInline: 14, tolerancia: 48 }).atencao, 0);
  const vazio = summarizeHeadings([]);
  assert.equal(vazio.total, 0);
  assert.equal(vazio.atencao, 0);
});

test('títulos: entradas inválidas são ignoradas', () => {
  const r = summarizeHeadings([null, { el: 'x', left: 'a' }, { el: 'ok', left: 20 }]);
  assert.equal(r.total, 1);
});
