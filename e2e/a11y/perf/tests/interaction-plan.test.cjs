'use strict';

/* C.O.D.E. PERF/SIM — testes das regras puras da varredura de interações. */

const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyTarget, buildPlan, percentil, aggregateResults } = require('../core/interaction-plan.cjs');

const alvo = (extra = {}) => ({ tab: 'viewInicio', selector: '#x', tag: 'button', label: 'Ação', ...extra });

test('classificação: nega ações destrutivas e campos proibidos', () => {
  assert.equal(classifyTarget(alvo({ id: 'btnLogout', label: 'Sair' })).categoria, 'IGNORAR');
  assert.equal(classifyTarget(alvo({ tag: 'input', type: 'file' })).categoria, 'IGNORAR');
  assert.equal(classifyTarget(alvo({ tag: 'input', type: 'password' })).categoria, 'IGNORAR');
  assert.equal(classifyTarget(alvo({ tag: 'a', href: 'https://externo.example/x' })).categoria, 'IGNORAR');
  assert.equal(classifyTarget(alvo({ disabled: true })).categoria, 'IGNORAR');
});

test('classificação: painel, toggle e mutação', () => {
  assert.equal(classifyTarget(alvo({ label: 'Abrir filtros' })).categoria, 'PAINEL');
  assert.equal(classifyTarget(alvo({ ariaHasPopup: 'dialog' })).categoria, 'PAINEL');
  assert.equal(classifyTarget(alvo({ ariaPressed: 'true' })).categoria, 'TOGGLE');
  assert.equal(classifyTarget(alvo({ label: 'Salvar' })).categoria, 'MUTACAO');
});

test('plano: deduplica por aba+seletor e respeita o limite', () => {
  const p = buildPlan([alvo({ selector: '#a' }), alvo({ selector: '#a' }), alvo({ selector: '#b', label: 'Salvar' })], { maxTargets: 1 });
  assert.equal(p.resumo.total, 2);
  assert.equal(p.alvos.length, 1);
  assert.equal(p.excedentes.length, 1);
  assert.equal(p.excedentes[0].status, 'NOT RUN');
});

test('plano: mantém ignorados apenas com a opção explícita', () => {
  const t = alvo({ id: 'btnLogout', label: 'Sair' });
  assert.equal(buildPlan([t]).resumo.total, 0);
  assert.equal(buildPlan([t], { incluirIgnorados: true }).resumo.total, 1);
});

test('percentil: p50/p95 simples e lista vazia', () => {
  assert.equal(percentil([10, 20, 30, 40], 50), 20);
  assert.equal(percentil([10, 20, 30, 40], 95), 40);
  assert.equal(percentil([], 50), null);
});

test('agregação: p50/p95, long tasks e ofensores', () => {
  const r = aggregateResults([
    { tab: 'a', selector: '#1', categoria: 'PAINEL', status: 'MEASURED', ms: 10, renderMs: 5, longTasks: 0, layoutShift: 0 },
    { tab: 'a', selector: '#2', categoria: 'MUTACAO', status: 'MEASURED', ms: 120, renderMs: 90, longTasks: 1, layoutShift: 0.05 },
    { tab: 'a', selector: '#3', categoria: 'MUTACAO', status: 'NOT RUN' },
  ]);
  assert.equal(r.total, 3);
  assert.equal(r.medidos, 2);
  assert.equal(r.naoExecutados, 1);
  assert.equal(r.p95, 120);
  assert.equal(r.comLongTask, 1);
  assert.equal(r.comLayoutShift, 1);
  assert.equal(r.ofensores[0].selector, '#2');
});
