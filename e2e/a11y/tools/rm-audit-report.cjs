#!/usr/bin/env node
/* Confronta a evidência runtime de Reduced Motion com as classificações do
 * relatório Markdown. Falha se o estado medido não aparecer no relatório para
 * o item correspondente. Não altera arquivos. */
'use strict';

const fs = require('fs');
const path = require('path');

const [evidencePath, reportPath] = process.argv.slice(2);
if (!evidencePath || !reportPath) {
  console.error('Uso: node e2e/a11y/tools/rm-audit-report.cjs <runtime.json> <relatorio.md>');
  process.exit(2);
}

const evidence = JSON.parse(fs.readFileSync(evidencePath, 'utf8'));
const markdown = fs.readFileSync(reportPath, 'utf8');
const lines = markdown.split(/\r?\n/);
const STATES = ['CONFORME', 'ACHADO', 'INCONCLUSIVO', 'NOT OBSERVED', 'NOT RUN', 'BLOCKED'];

const TARGETS = {
  chartjs: ['Chart.js'],
  syncSpinner: ['.sync-spinner', 'sync-spin'],
  periodBar: ['periodBarBody', 'barra de período'],
  carousel: ['Carrossel', 'carrossel'],
  modalOverlay: ['#modalOverlay'],
  quickActionColor: ['.toolbar .quick-action'],
  diagPulse: ['diag-pulse'],
  skeletons: ['skeleton'],
  toast: ['toast'],
  dashSlideDown: ['dashSlideDown'],
  valueRefresh: ['.value-refresh'],
};

function latestStatuses(patterns) {
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i];
    if (!patterns.some((p) => line.includes(p))) continue;
    const found = STATES.filter((state) => line.includes(state));
    if (found.length) return { line: i + 1, statuses: found, text: line.trim().slice(0, 240) };
  }
  return { line: null, statuses: [], text: null };
}

const results = [];
let failed = 0;
for (const [key, patterns] of Object.entries(TARGETS)) {
  const item = evidence.items && evidence.items[key];
  const measured = item && item.status ? item.status : 'AUSENTE';
  const latest = latestStatuses(patterns);
  const ok = measured === 'BLOCKED' || measured === 'INCONCLUSIVO'
    ? null
    : measured !== 'AUSENTE' && latest.statuses.includes(measured);
  if (ok === false) failed += 1;
  results.push({ item: key, measured, inReport: latest.statuses, reportLine: latest.line, reportText: latest.text, ok, skipped: ok === null });
}

const summary = { evidence: path.basename(evidencePath), report: path.basename(reportPath), harnessFailure: evidence.harnessFailure || null, results };
console.log(JSON.stringify(summary, null, 2));
if (failed) process.exit(1);
