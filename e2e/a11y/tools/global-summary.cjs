#!/usr/bin/env node
'use strict';

/* Gera o sumário global do A11Y a partir dos artefatos baixados no job de consolidação. */

const fs = require('fs');
const path = require('path');

const [rootArg, outArg, manifestArg] = process.argv.slice(2);
if (!rootArg || !outArg) {
  console.error('Uso: node e2e/a11y/tools/global-summary.cjs <artefatos-dir> <saida.md> [manifest.json]');
  process.exit(2);
}
const root = path.resolve(rootArg);
const out = path.resolve(outArg);

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}

const files = walk(root).sort();
const groups = new Map();
for (const file of files) {
  const rel = path.relative(root, file).split(path.sep);
  const group = rel.length > 1 ? rel[0] : '(raiz)';
  if (!groups.has(group)) groups.set(group, []);
  groups.get(group).push({ rel: rel.slice(1).join('/') || rel[0], bytes: fs.statSync(file).size });
}

const lines = [
  '# A11Y global',
  '',
  `- Gerado em: ${new Date().toISOString()}`,
  `- SHA: ${process.env.CURRENT_SHA || 'n/a'}`,
  `- REF: ${process.env.CURRENT_REF || 'n/a'}`,
  `- RUN: ${process.env.RUN_ID || 'n/a'} / tentativa ${process.env.RUN_ATTEMPT || 'n/a'}`,
  `- EVENTO: ${process.env.EVENT_NAME || 'n/a'}`,
  `- Arquivos consolidados: ${files.length}`,
  '',
  '## Resultado dos jobs',
  '',
  '| Job | Resultado |',
  '|---|---|',
  ...[['Contrato A11Y', process.env.JOB_CONTRACT], ['Runtime A11Y', process.env.JOB_RUNTIME], ['Authenticated A11Y', process.env.JOB_AUTHENTICATED], ['PERF runtime', process.env.JOB_PERF], ['RM Audit', process.env.JOB_RM_AUDIT], ['Varredura de interações', process.env.JOB_SWEEP]].map(([name, status]) => `| ${name} | ${status || 'n/a'} |`),
  '',
  '## Artefatos consolidados',
  '',
  '| Grupo | Arquivos | Bytes |',
  '|---|---:|---:|',
  ...[...groups.entries()].map(([group, list]) => `| ${group} | ${list.length} | ${list.reduce((n, f) => n + f.bytes, 0)} |`),
  '',
];

const confront = files.find((f) => path.basename(f) === 'confront.json');
if (confront) {
  const data = readJson(confront);
  lines.push('## Confronto RM Audit', '');
  if (data && Array.isArray(data.results)) {
    lines.push('| Item | Medido | Documentado | Resultado |', '|---|---|---|---|');
    for (const r of data.results) lines.push(`| ${r.item} | ${r.measured} | ${r.documented || 'AUSENTE'} | ${r.ok === null ? 'SKIP' : r.ok ? 'OK' : 'DIVERGENTE'} |`);
  } else {
    lines.push('`confront.json` presente, mas ilegível.');
  }
  lines.push('');
}

const medidas = files.find((f) => path.basename(f) === 'medidas-estendidas-a11y.json');
if (medidas) {
  const data = readJson(medidas);
  lines.push('## Medidas estendidas (incompletos do axe)', '');
  if (data && data.gradientText && data.nameVisible) {
    const g = data.gradientText.summary || {};
    const n = data.nameVisible.summary || {};
    const num = (v) => (v === undefined || v === null ? '—' : v);
    lines.push('| Medida | Total | Conforme | Achado | Inconclusivo | Pior razão |', '|---|---:|---:|---:|---:|---:|');
    lines.push(`| Contraste de texto sobre gradiente | ${num(g.total)} | ${num(g.conforme)} | ${num(g.achado)} | ${num(g.inconclusivo)} | ${num(g.minRatio)} |`);
    lines.push(`| Nome acessível × texto visível | ${num(n.total)} | ${num(n.conforme)} | ${num(n.achado)} | ${num(n.inconclusivo)} | — |`);
    const nt = data.nonTextContrast && data.nonTextContrast.summary ? data.nonTextContrast.summary : null;
    if (nt) lines.push(`| Contraste não textual (1.4.11) | ${num(nt.total)} | ${num(nt.conforme)} | ${num(nt.achado)} | ${num(nt.inconclusivo)} | ${num(nt.minRatio)} |`);
    lines.push('');
    for (const f of (g.findings || [])) lines.push(`- ACHADO gradiente: \`${String(f.selector || '').replace(/\|/g, '\\|')}\` razão=${f.ratio} fg=${f.fg}`);
    for (const f of (n.findings || [])) lines.push(`- ACHADO nome: \`${String(f.selector || '').replace(/\|/g, '\\|')}\` nome="${String(f.accessibleName || '').replace(/\|/g, '\\|')}" visível="${String(f.visibleText || '').replace(/\|/g, '\\|')}"`);
    if (nt) for (const f of (nt.findings || [])) lines.push(`- ACHADO não-textual: ${f.kind} \`${String(f.selector || '').replace(/\|/g, '\\|')}\` razão=${f.ratio} fg=${f.fg} bg=${f.bg || '—'}`);
    lines.push('');
  } else {
    lines.push('`medidas-estendidas-a11y.json` presente, mas ilegível.', '');
  }
}

const sweepReport = files.find((f) => path.basename(f) === 'interaction-sweep-cdp.json');
if (sweepReport) {
  const data = readJson(sweepReport);
  lines.push('## Varredura de interações (PERF)', '');
  if (data && data.summary) {
    const s = data.summary;
    const num = (v) => (v === undefined || v === null ? '—' : v);
    lines.push(`- Alvos: total=${num(s.total)} medidos=${num(s.medidos)} não executados=${num(s.naoExecutados)}`);
    lines.push(`- Interação (ms): p50=${num(s.p50)} p95=${num(s.p95)} máx=${num(s.max)}`);
    lines.push(`- Alvos com long task: ${num(s.comLongTask)}; com layout shift: ${num(s.comLayoutShift)}`);
    for (const o of (s.ofensores || []).slice(0, 5)) lines.push(`- mais lenta: ${o.tab} \`${String(o.selector || '').replace(/\|/g, '\\|')}\` ${num(o.ms)}ms`);
    lines.push('');
  } else {
    lines.push('`interaction-sweep-cdp.json` presente, mas ilegível.', '');
  }
}

for (const name of ['runtime.json', 'all.json']) {
  const file = files.find((f) => path.basename(f) === name);
  if (!file) continue;
  const data = readJson(file);
  if (!data || !data.items) continue;
  lines.push(`## RM Audit items (${name})`, '');
  lines.push('| Item | Status | Descrição da evidência |', '|---|---|---|');
  for (const [key, value] of Object.entries(data.items)) {
    if (!value || typeof value !== 'object' || !value.status) continue;
    const detail = Object.entries(value)
      .filter(([field, item]) => field !== 'status' && item !== null && !Array.isArray(item) && typeof item !== 'object')
      .slice(0, 8)
      .map(([field, item]) => field + '=' + String(item))
      .join('; ') || 'detalhes completos no JSON de evidência';
    lines.push('| ' + key + ' | ' + value.status + ' | ' + detail.replace(/\|/g, '\\|').replace(/\s+/g, ' ') + ' |');
  }
  lines.push('');
  const errors = Array.isArray(data.errors) ? data.errors : [];
  const invalidRows = Array.isArray(data.matrix?.invalidRows) ? data.matrix.invalidRows : [];
  if (errors.length || invalidRows.length || data.harnessFailure || data.cleanup?.error) {
    lines.push('### Erros detectados — ' + name, '');
    lines.push('| Tipo | Severidade | Descrição | Contexto |', '|---|---|---|---|');
    for (const error of errors) {
      const context = error.context ? JSON.stringify(error.context) : '—';
      const message = String(error.message || 'sem descrição').replace(/\|/g, '\\|').replace(/\s+/g, ' ');
      lines.push('| ' + (error.type || 'erro') + ' | ' + (error.severity || 'n/d') + ' | ' + message + ' | ' + context.replace(/\|/g, '\\|') + ' |');
    }
    if (!errors.length && data.harnessFailure) lines.push('| harness-failure | operational | ' + String(data.harnessFailure).split('\n')[0] + ' | — |');
    if (!errors.length && data.cleanup?.error) lines.push('| cleanup-failure | operational | ' + data.cleanup.error + ' | — |');
    for (const row of invalidRows) lines.push('| matrix-row-invalid | operational | ' + (row.reason || 'linha inválida') + ' | ' + row.layer + '/' + row.viewport + ' ' + row.width + 'x' + row.height + '; tema=' + row.mode + '; paleta=' + row.palette + ' |');
    lines.push('');
  }
}

lines.push('## Arquivos', '');
for (const file of files) lines.push(`- \`${path.relative(root, file)}\``);
lines.push('');

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, lines.join('\n'));
if (manifestArg) {
  const manifest = {
    schema: 1,
    generatedAt: new Date().toISOString(),
    sha: process.env.CURRENT_SHA || null,
    ref: process.env.CURRENT_REF || null,
    runId: process.env.RUN_ID || null,
    runAttempt: process.env.RUN_ATTEMPT || null,
    jobs: { contract: process.env.JOB_CONTRACT || 'unknown', runtime: process.env.JOB_RUNTIME || 'unknown', authenticated: process.env.JOB_AUTHENTICATED || 'unknown', perf: process.env.JOB_PERF || 'unknown', rmAudit: process.env.JOB_RM_AUDIT || 'unknown', sweep: process.env.JOB_SWEEP || 'unknown' },
    fileCount: files.length,
    files: files.map((file) => ({ path: path.relative(root, file).split(path.sep).join('/'), bytes: fs.statSync(file).size })),
  };
  fs.writeFileSync(path.resolve(manifestArg), JSON.stringify(manifest, null, 2) + '\n');
}
console.log(lines.join('\n'));
