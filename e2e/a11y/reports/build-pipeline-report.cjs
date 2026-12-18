'use strict';

/* Relatório consolidado A11Y + B7 + PERF para artefato único do GitLab.
 * Só apresenta PASS quando existe evidência positiva; ausência vira NÃO EXECUTADO.
 * Não depende de serviços externos nem injeta conteúdo de artefatos como HTML. */
const fs = require('node:fs');
const path = require('node:path');

const ROOT = process.cwd();
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
const walk = (dir, suffix, out = []) => {
  if (!fs.existsSync(dir)) return out;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) walk(full, suffix, out);
    else if (item.name.endsWith(suffix)) out.push(full);
  }
  return out;
};
const pill = (status) => '<span class="pill ' + (status === 'PASS' ? 'pass' : status === 'FAIL' ? 'fail' : 'na') + '">' + esc(status) + '</span>';
const sections = [];
function section(title, status, detail, rows = []) {
  sections.push({ title, status, detail, rows });
}

const contract = readJson('e2e/.artifacts/contract/result.json');
if (contract?.status === 'PASS') section('Contrato A11Y + PERF', 'PASS', contract.scope || 'Suítes de contrato concluídas.');
else section('Contrato A11Y + PERF', 'NÃO EXECUTADO', 'Não há marcador de conclusão das suítes de contrato.');

const axe = readJson('a11y-runtime.json');
if (axe) {
  const counts = axe.accessibility?.counts || axe.counts || {};
  const violations = Number(counts.violations ?? axe.violations?.length ?? 0);
  const incomplete = Number(counts.incomplete ?? axe.accessibility?.incomplete?.length ?? 0);
  const complete = axe.executionStatus === 'completed' || axe.execution?.status === 'completed';
  const status = !complete || violations > 0 ? 'FAIL' : incomplete > 0 ? 'REVISÃO NECESSÁRIA' : 'PASS';
  const incompleteRules = Array.isArray(axe.accessibility?.incomplete) ? axe.accessibility.incomplete : [];
  section('Runtime A11Y público', status,
    incomplete > 0 ? 'Há regras axe inconclusivas; exigem inspeção manual antes de considerar a varredura encerrada.' : 'Evidência runtime axe-core', [
    ['Execução', axe.executionStatus || axe.execution?.status || 'não informado'],
    ['Violações', violations],
    ['Incompletos', incomplete],
    ...incompleteRules.map((rule) => ['Regra incompleta', String(rule.id || 'unknown') + (rule.impact ? ':' + rule.impact : '') + '(' + String(rule.count ?? 0) + ')']),
    ['Estado', axe.accessibility?.state || axe.accessibilityState || 'não informado'],
  ]);
} else section('Runtime A11Y público', 'NÃO EXECUTADO', 'Artefato a11y-runtime.json ausente.');

const pw = readJson('e2e/.artifacts/raw/results.json');
function collectSpecs(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((v) => collectSpecs(v, out)); return out; }
  if (Array.isArray(node.specs)) {
    for (const spec of node.specs) {
      const results = (spec.tests || []).flatMap((t) => t.results || []);
      const statuses = results.map((r) => r.status);
      const failed = statuses.some((s) => ['failed','timedOut','interrupted'].includes(s));
      const passed = statuses.some((s) => s === 'passed');
      out.push({ title: spec.title, status: failed ? 'FAIL' : passed ? 'PASS' : 'NÃO EXECUTADO' });
    }
  }
  for (const [k,v] of Object.entries(node)) if (k !== 'specs' && v && typeof v === 'object') collectSpecs(v, out);
  return out;
}
if (pw) {
  const specs = collectSpecs(pw);
  const b7 = specs.filter((x) => /B7|CAN-0[1-7]/i.test(x.title));
  const failed = b7.filter((x) => x.status === 'FAIL').length;
  const pass = b7.filter((x) => x.status === 'PASS').length;
  section('Runtime A11Y autenticado / B7', failed ? 'FAIL' : b7.length && pass === b7.length ? 'PASS' : 'NÃO EXECUTADO',
    b7.length ? pass + ' aprovados · ' + failed + ' falhos · ' + (b7.length-pass-failed) + ' sem resultado' : 'Nenhum cenário B7 encontrado no JSON.',
    b7.map((x) => [x.title, x.status]));
} else section('Runtime A11Y autenticado / B7', 'NÃO EXECUTADO', 'JSON Playwright ausente.');

const perfFiles = walk('e2e/.artifacts/performance', '.json');
if (perfFiles.length) {
  const rows = [];
  let failed = false;
  for (const file of perfFiles) {
    const data = readJson(file);
    if (!data) { failed = true; rows.push([path.basename(file), 'JSON inválido']); continue; }
    const status = data.executionStatus || 'unknown';
    if (status !== 'completed') failed = true;
    const perf = data.performance || {};
    const vitals = perf.paint?.vitals || {};
    rows.push([path.basename(file), status, 'TTFB ' + (vitals.ttfbMs ?? '—') + ' ms · FCP ' + (vitals.fcpMs ?? '—') + ' ms · LCP ' + (vitals.lcpMs ?? '—') + ' ms · CLS ' + (vitals.cls ?? '—')]);
    if (perf.animation?.summary) rows.push(['Animação', 'frames perdidos: ' + (perf.animation.summary.withJank ?? '—')]);
  }
  section('Performance (PERF)', failed ? 'FAIL' : 'PASS', perfFiles.length + ' artefatos encontrados. Métricas são observacionais, não um PASS de UX.', rows);
} else section('Performance (PERF)', 'NÃO EXECUTADO', 'Nenhum JSON PERF encontrado.');

const allPass = sections.length > 0 && sections.every((s) => s.status === 'PASS');
const anyFail = sections.some((s) => s.status === 'FAIL');
const overall = anyFail ? 'EXECUÇÃO COM FALHAS' : allPass ? 'TODAS AS ETAPAS COM EVIDÊNCIA PASS' : 'RELATÓRIO PARCIAL';
const cards = sections.map((s) => '<section><header><h2>' + esc(s.title) + '</h2>' + pill(s.status) + '</header><p>' + esc(s.detail) + '</p>' +
  (s.rows.length ? '<table>' + s.rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</table>' : '') + '</section>').join('');
const html = '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relatório A11Y · LIVRO-CAIXA</title><style>' +
  'body{font:15px system-ui,sans-serif;max-width:1000px;margin:32px auto;padding:0 18px;background:#f5f6f8;color:#20242a}h1{margin-bottom:6px}h2{font-size:18px;margin:0}header{display:flex;justify-content:space-between;gap:12px;align-items:center}section{background:white;border:1px solid #dfe3e8;border-radius:12px;padding:18px;margin:14px 0}p{color:#5c6672}table{border-collapse:collapse;width:100%;margin-top:12px}td{border-top:1px solid #e8ebef;padding:8px;text-align:left;overflow-wrap:anywhere}.pill{font-weight:700;border-radius:20px;padding:5px 10px;font-size:12px}.pass{background:#d9f5e4;color:#14532d}.fail{background:#fee2e2;color:#991b1b}.na{background:#e8edf3;color:#334155}.summary{font-size:20px;font-weight:700}</style><body><h1>LIVRO-CAIXA · Relatório A11Y + PERF</h1><div class="summary">' + esc(overall) + '</div><p>Branch: ' + esc(process.env.CI_COMMIT_REF_NAME || 'local') + ' · Commit: ' + esc(process.env.CI_COMMIT_SHORT_SHA || 'local') + ' · Pipeline: ' + esc(process.env.CI_PIPELINE_URL || 'execução local') + '</p>' + cards +
  '<section><h2>Como interpretar</h2><p>PASS significa que a evidência disponível concluiu sem falhas no escopo executado. NÃO EXECUTADO indica ausência de artefato; não equivale a aprovação. Métricas PERF são observacionais e não constituem limites de conformidade. Este relatório não declara conformidade WCAG global nem encerramento contratual da B7.</p></section></body></html>';

/* JUnit nativo: resultados visíveis na aba Tests da pipeline. */
const xmlEsc = (v) => String(v ?? '').replace(/[&<>\"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&apos;'}[c]));
const cases = [];
const mkdirp = 'e2e/.artifacts/pipeline-report';
fs.mkdirSync(mkdirp, { recursive: true });
const rowStatus = (row, fallback) => {
  const explicit = [...row].reverse().map((v) => String(v ?? '').trim().toUpperCase())
    .find((v) => ['PASS', 'FAIL', 'REVISÃO NECESSÁRIA', 'NÃO EXECUTADO', 'SKIPPED'].includes(v));
  return explicit === 'SKIPPED' ? 'NÃO EXECUTADO' : explicit || fallback;
};
for (const s of sections) {
  if (s.rows.length) {
    for (const row of s.rows) {
      const label = String(row[0] ?? s.title);
      const detail = row.slice(1).join(' · ');
      cases.push({ name: s.title + ' — ' + label, status: rowStatus(row, s.status), detail });
    }
  } else cases.push({ name: s.title, status: s.status, detail: s.detail });
}
const failures = cases.filter((c) => c.status === 'FAIL');
const reviewRequired = cases.filter((c) => c.status === 'REVISÃO NECESSÁRIA');
const notExecuted = cases.filter((c) => c.status === 'NÃO EXECUTADO');
/* JUnit só oferece skipped para estados sem aprovação automática: inclui
   revisão manual pendente, sem classificá-la como falha nem como PASS. */
const skipped = [...reviewRequired, ...notExecuted];
const junit = '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<testsuites tests="' + cases.length + '" failures="' + failures.length + '" skipped="' + skipped.length + '">' +
  '<testsuite name="LIVRO-CAIXA A11Y + B7 + PERF" tests="' + cases.length + '" failures="' + failures.length + '" skipped="' + skipped.length + '">' +
  cases.map((c) => '<testcase classname="' + xmlEsc(c.name.split(' — ')[0]) + '" name="' + xmlEsc(c.name) + '">' +
    (c.status === 'FAIL' ? '<failure message="' + xmlEsc(c.detail || 'Falha reportada') + '">' + xmlEsc(c.detail) + '</failure>' :
      ['NÃO EXECUTADO', 'REVISÃO NECESSÁRIA'].includes(c.status) ? '<skipped message="' + xmlEsc(c.detail || 'Sem evidência') + '"/>' : '') +
    '</testcase>').join('') +
  '</testsuite></testsuites>';
fs.writeFileSync(path.join(mkdirp, 'junit.xml'), junit);
console.log('========== RESUMO A11Y + B7 + PERF ==========');
console.log('RESULTADO GERAL: ' + overall);
for (const s of sections) {
  console.log('[' + s.status + '] ' + s.title + ' — ' + s.detail);
  for (const row of s.rows) console.log('  • ' + row.map((v) => String(v ?? '')).join(' | '));
}
console.log('JUnit: ' + cases.length + ' casos · ' + failures.length + ' falhas · ' + reviewRequired.length + ' exigem revisão manual · ' + notExecuted.length + ' não executados');
console.log('=============================================');

fs.writeFileSync('e2e/.artifacts/pipeline-report/index.html', html);
fs.writeFileSync('e2e/.artifacts/pipeline-report/summary.json', JSON.stringify({ overall, sections }, null, 2));
console.log('Relatório consolidado gerado: e2e/.artifacts/pipeline-report/index.html');
