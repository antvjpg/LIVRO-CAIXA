#!/usr/bin/env node
/* Confronta os estados medidos no runtime com a matriz canônica do relatório.
 * Usa somente o marcador estruturado RM-AUDIT-STATUS; texto histórico e
 * menções livres nunca são aceitos como prova de classificação atual.
 * Divergências e achados são reportados para documentação/revisão; não devem
 * derrubar a run por si só. Apenas erros de contrato do marcador ou falha de
 * harness tornam o resultado bloqueante.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const [evidencePath, reportPath] = process.argv.slice(2);
if (!evidencePath || !reportPath) {
  console.error('Uso: node e2e/a11y/tools/rm-audit-report.cjs <all.json> <relatorio.md>');
  process.exit(2);
}

const evidence = JSON.parse(fs.readFileSync(evidencePath, 'utf8'));
if (!evidence.items || typeof evidence.items !== 'object') throw new Error('all.json inválido: campo items ausente.');
const markdown = fs.readFileSync(reportPath, 'utf8');
const STATES = ['CONFORME', 'ACHADO', 'INCONCLUSIVO', 'NOT OBSERVED', 'NOT RUN', 'BLOCKED'];
const TARGETS = [
  'chartjs', 'syncSpinner', 'periodBar', 'carousel', 'modalOverlay',
  'quickActionColor', 'diagPulse', 'skeletons', 'toast', 'dashSlideDown',
  'valueRefresh', 'matrix', 'themeToggle',
];

function readCanonicalStatuses(source) {
  const matches = [...source.matchAll(/^<!-- RM-AUDIT-STATUS ([^\r\n]*?) -->$/gm)];
  const errors = [];
  if (matches.length !== 1) {
    errors.push(`esperado exatamente 1 marcador RM-AUDIT-STATUS; encontrados ${matches.length}`);
    return { statuses: {}, errors };
  }
  const statuses = {};
  for (const token of matches[0][1].trim().split(/\s+/).filter(Boolean)) {
    const sep = token.indexOf('=');
    if (sep < 1) { errors.push(`token inválido: ${token}`); continue; }
    const key = token.slice(0, sep);
    const status = token.slice(sep + 1).toUpperCase();
    if (!TARGETS.includes(key)) { errors.push(`item desconhecido: ${key}`); continue; }
    if (!STATES.includes(status)) { errors.push(`status inválido para ${key}: ${status}`); continue; }
    if (Object.hasOwn(statuses, key)) { errors.push(`item duplicado: ${key}`); continue; }
    statuses[key] = status;
  }
  for (const key of TARGETS) if (!Object.hasOwn(statuses, key)) errors.push(`classificação canônica ausente: ${key}`);
  return { statuses, errors };
}

const canonical = readCanonicalStatuses(markdown);
const harnessFailure = evidence.harnessFailure || null;
const results = [];
let failed = canonical.errors.length;
for (const key of TARGETS) {
  const item = evidence.items && evidence.items[key];
  const measured = item && typeof item.status === 'string' ? item.status.toUpperCase() : 'AUSENTE';
  const documented = canonical.statuses[key] || null;
  const skipped = ['BLOCKED', 'INCONCLUSIVO'].includes(measured);
  const validMeasured = STATES.includes(measured);
  const ok = skipped ? null : validMeasured && documented === measured;
  if (ok === false) failed += 1;
  results.push({ item: key, measured, documented, ok, skipped });
}
const suggested = {};
for (const r of results) {
  const candidate = r.skipped ? r.documented : r.measured;
  suggested[r.item] = STATES.includes(candidate) ? candidate : (r.documented || 'INCONCLUSIVO');
}
const suggestedMarker = '<!-- RM-AUDIT-STATUS ' + TARGETS.map((key) => `${key}=${suggested[key]}`).join(' ') + ' -->';

const divergences = results.filter((r) => r.ok === false);
const summary = {
  evidence: path.basename(evidencePath),
  report: path.basename(reportPath),
  harnessFailure,
  canonicalMarkerCount: [...markdown.matchAll(/^<!-- RM-AUDIT-STATUS /gm)].length,
  contractErrors: canonical.errors,
  suggestedMarker,
  divergences: divergences.map(({ item, measured, documented }) => ({ item, measured, documented })),
  results,
  ok: canonical.errors.length === 0 && !harnessFailure,
};
console.log(JSON.stringify(summary, null, 2));
if (divergences.length > 0) {
  console.error(`[rm-audit-report] ${divergences.length} divergência(s) medida×documentado (não bloqueante): ` + divergences.map((d) => `${d.item}:${d.measured}!=${d.documented}`).join(', '));
}
if (!summary.ok) process.exit(1);
