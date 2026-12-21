'use strict';

/* C.O.D.E. CDP — testes da simulação de deficiência visual de cor (sem navegador). */

const test = require('node:test');
const assert = require('node:assert/strict');
const { TIPOS, simulateColor, contrastRatio, auditPairs, summarizeAudit } = require('../core/vision-deficiency.cjs');

test('simulação: acromatopsia gera cinza (r = g = b)', () => {
  for (const cor of [[95, 122, 67], [232, 80, 2], [0, 0, 255]]) {
    const [r, g, b] = simulateColor(cor, 'achromatopsia');
    assert.equal(r, g);
    assert.equal(g, b);
  }
});

test('simulação: tipo desconhecido devolve a cor original', () => {
  assert.deepEqual(simulateColor([10, 20, 30], 'none'), [10, 20, 30]);
  assert.deepEqual(simulateColor([10, 20, 30], 'xyz'), [10, 20, 30]);
});

test('simulação: cada tipo deixa a cor dentro de 0-255', () => {
  for (const tipo of TIPOS) {
    for (const canal of simulateColor([95, 122, 67], tipo)) {
      assert.ok(Number.isInteger(canal) && canal >= 0 && canal <= 255, `${tipo}: ${canal}`);
    }
  }
});

test('contraste: preto × branco = 21 e mesma cor = 1', () => {
  assert.equal(Math.round(contrastRatio([0, 0, 0], [255, 255, 255])), 21);
  assert.equal(contrastRatio([95, 122, 67], [95, 122, 67]), 1);
});

test('auditoria: só marca regressão quando passava e a simulação cai abaixo do limite', () => {
  const pares = [
    { label: 'tinta sobre papel', fg: [26, 36, 23], bg: [247, 245, 239], kind: 'text' },
    { label: 'sucesso sobre subtle', fg: [31, 111, 69], bg: [231, 243, 234], kind: 'text' },
    { label: 'vermelho sobre verde', fg: [211, 47, 47], bg: [56, 142, 60], kind: 'text' },
    { label: 'accent sobre surface', fg: [95, 122, 67], bg: [255, 254, 250], kind: 'ui' },
  ];
  const resultados = auditPairs(pares);
  assert.equal(resultados.length, pares.length);
  for (const r of resultados) {
    if (r.base >= r.limite) {
      assert.equal(r.status, r.regressoes.length ? 'ATENCAO' : 'PASS', r.label);
      for (const tipo of r.regressoes) assert.ok(r.simulacoes[tipo] < r.limite, `${r.label}/${tipo}`);
    } else {
      assert.equal(r.status, 'PASS', `${r.label} já falha no contraste normal: não é regressão`);
    }
  }
});

test('auditoria: resumo agrega por tipo de deficiência', () => {
  const resultados = [
    { status: 'ATENCAO', regressoes: ['deuteranopia'] },
    { status: 'ATENCAO', regressoes: ['deuteranopia', 'protanopia'] },
    { status: 'PASS', regressoes: [] },
  ];
  const s = summarizeAudit(resultados);
  assert.equal(s.status, 'ATENCAO');
  assert.equal(s.attention, 2);
  assert.equal(s.porTipo.deuteranopia, 2);
  assert.equal(s.porTipo.protanopia, 1);
  assert.equal(s.porTipo.tritanopia, 0);
});

test('simulação: rgb inválido lança TypeError', () => {
  assert.throws(() => simulateColor([1, 2], 'protanopia'), TypeError);
});

test('auditoria: lista vazia e resumo vazio', () => {
  assert.deepEqual(auditPairs([]), []);
  const s = summarizeAudit([]);
  assert.equal(s.status, 'PASS');
  assert.equal(s.total, 0);
});

test('auditoria: limite de UI personalizado é respeitado', () => {
  const [r] = auditPairs([{ label: 'x', fg: [95, 122, 67], bg: [255, 254, 250], kind: 'ui' }], { ui: 6 });
  assert.equal(r.limite, 6);
});

test('simulação: valores fora de 0-255 são normalizados na saída', () => {
  for (const tipo of TIPOS) {
    for (const canal of simulateColor([300, -10, 128], tipo)) assert.ok(canal >= 0 && canal <= 255, `${tipo}: ${canal}`);
  }
});

test('auditoria: par que já falha no contraste normal não é regressão', () => {
  const [r] = auditPairs([{ label: 'iguais', fg: [10, 10, 10], bg: [10, 10, 10] }]);
  assert.equal(r.base, 1);
  assert.equal(r.status, 'PASS');
});

test('auditoria: kind ui usa o limite 3 por padrão', () => {
  const [r] = auditPairs([{ label: 'x', fg: [95, 122, 67], bg: [255, 254, 250], kind: 'ui' }]);
  assert.equal(r.limite, 3);
});
