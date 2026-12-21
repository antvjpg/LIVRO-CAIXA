'use strict';

/* C.O.D.E. CDP — testes de estabilidade visual e movimento (sem navegador). */

const test = require('node:test');
const assert = require('node:assert/strict');
const { sessionWindowCls, classifyMotion, summarizeMotion } = require('../core/motion-stability.cjs');

test('CLS: soma dentro da janela de sessão', () => {
  const cls = sessionWindowCls([{ startTime: 100, value: 0.05 }, { startTime: 500, value: 0.02 }]);
  assert.equal(cls, 0.07);
});

test('CLS: nova janela após 1s de intervalo', () => {
  const cls = sessionWindowCls([
    { startTime: 0, value: 0.2 },
    { startTime: 3000, value: 0.05 },
  ]);
  assert.equal(cls, 0.2);
});

test('CLS: janela limitada a 5s mesmo com gaps curtos', () => {
  const cls = sessionWindowCls([0, 900, 1800, 2700, 3600, 4500, 5400].map((t) => ({ startTime: t, value: 0.1 })));
  assert.equal(cls, 0.6);
});

test('CLS: entradas inválidas são ignoradas e lista vazia dá 0', () => {
  assert.equal(sessionWindowCls([]), 0);
  assert.equal(sessionWindowCls([null, { startTime: 'x', value: 1 }, { startTime: 1, value: 0.1 }]), 0.1);
});

test('classificação: CLS baixo e redução respeitada passa', () => {
  const r = classifyMotion({ cls: 0.05, reducaoRespeitada: true, animacoesRelevantesReduzidas: [] });
  assert.equal(r.status, 'PASS');
  assert.equal(r.severidade, 'NENHUMA');
});

test('classificação: CLS alto ou animação relevante sob redução gera atenção', () => {
  const a = classifyMotion({ cls: 0.3, reducaoRespeitada: true });
  assert.equal(a.status, 'ATENCAO');
  assert.equal(a.severidade, 'ALTA');
  const b = classifyMotion({ cls: 0.05, reducaoRespeitada: false, animacoesRelevantesReduzidas: ['chart'] });
  assert.equal(b.status, 'ATENCAO');
  assert.equal(b.severidade, 'MEDIA');
});

test('resumo: agrega abas com atenção e maior CLS', () => {
  const s = summarizeMotion([{ tab: 'inicio', cls: 0.02, status: 'PASS' }, { tab: 'caixa', cls: 0.4, status: 'ATENCAO' }]);
  assert.equal(s.status, 'ATENCAO');
  assert.equal(s.attention, 1);
  assert.equal(s.maiorCls, 0.4);
  assert.deepEqual(s.attentionTabs, ['caixa']);
});

test('CLS: entradas fora de ordem são ordenadas antes da janela', () => {
  assert.equal(sessionWindowCls([{ startTime: 500, value: 0.02 }, { startTime: 100, value: 0.05 }]), 0.07);
});

test('CLS: valores negativos são ignorados', () => {
  assert.equal(sessionWindowCls([{ startTime: 0, value: -1 }, { startTime: 100, value: 0.1 }]), 0.1);
});

test('classificação: métricas ausentes não geram atenção', () => {
  assert.equal(classifyMotion({}).status, 'PASS');
});

test('resumo: lista vazia é PASS com maior CLS 0', () => {
  const s = summarizeMotion([]);
  assert.equal(s.status, 'PASS');
  assert.equal(s.maiorCls, 0);
});
