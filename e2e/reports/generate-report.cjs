/* C.O.D.E. — gerador de relatório (FASE: mecanismo de relatório).
   Lê e2e/reports/results.json (JSON reporter do Playwright) e emite
   e2e/reports/CODE-relatorio-<data>.md com classificação
   PASS / FAIL / BLOCKED / SKIPPED / FLAKY.
   Uso: npm run code:report   (após uma execução) */
'use strict';

const fs = require('fs');
const path = require('path');
const { config } = require('../helpers/api.cjs').env;
const { sanitizeText } = require('../helpers/api.cjs').sanitize;
const { isCollectableArtifact, validateCollectableArtifact } = require('../helpers/api.cjs').artifactPolicy;
const { maskEmail, maskUid } = require('../helpers/api.cjs').identity;

const rawResultsPath = path.join(config.root, 'e2e', '.artifacts', 'raw', 'results.json');
const sanitizedResultsPath = path.join(config.reportsDir, 'results.json');
const resultsPath = fs.existsSync(rawResultsPath) ? rawResultsPath : sanitizedResultsPath;
if (!fs.existsSync(resultsPath)) {
  console.error('BLOCKED: e2e/reports/results.json não existe — rode os testes antes (npm run code:test).');
  process.exit(2);
}

let raw = JSON.parse(fs.readFileSync(resultsPath, 'utf8'));

/* Corpos de anexo text/* chegam em base64 no JSON reporter. Decodifica ANTES da
   sanitização e percorre suítes aninhadas; anexo ilegível bloqueia a geração. */
function decodeTextBodies(node) {
  const walkSuites = (suites) => {
    for (const suite of suites || []) {
      if (suite.title != null) suite.title = sanitizeText(suite.title);
      walkSuites(suite.suites || []);
      for (const spec of suite.specs || []) {
        if (spec.title != null) spec.title = sanitizeText(spec.title);
        if (spec.file != null) spec.file = repoRelativeOrMasked(spec.file);
        for (const t of spec.tests || []) {
          for (const r of t.results || []) {
            if (Array.isArray(r.attachments)) r.attachments = r.attachments.filter(isCollectableArtifact);
            for (const a of r.attachments || []) {
              if (a.name != null) a.name = sanitizeText(a.name);
              if (a.path != null && a.path !== '') a.path = repoRelativeOrMasked(a.path);
              const rawType = String(a.contentType || '').toLowerCase().split(';')[0].trim();
              const textual = rawType.startsWith('text/') || rawType === 'application/json' || rawType.endsWith('+json');
              a.contentType = textual ? rawType : 'application/octet-stream';
              if (!a.body || typeof a.body !== 'string') continue;
              if (!textual) {
                a.body = '[REDACTED:non-text]';
                a.bodyFormat = 'redacted';
                continue;
              }
              if (a.bodyFormat === 'text') continue;
              if (!/^[A-Za-z0-9+/=\s]+$/.test(a.body)) {
                throw new Error('anexo de texto ilegivel: geracao do relatorio bloqueada');
              }
              const b64 = a.body.replace(/\s+/g, '');
              if (b64.length % 4 !== 0) {
                throw new Error('anexo de texto ilegivel: geracao do relatorio bloqueada');
              }
              const bytes = Buffer.from(b64, 'base64');
              if (!bytes.length || bytes.toString('base64').replace(/=+$/, '') !== b64.replace(/=+$/, '')) {
                throw new Error('anexo de texto ilegivel: geracao do relatorio bloqueada');
              }
              const texto = bytes.toString('utf8');
              if (!texto || texto.includes('\uFFFD') || texto.includes('\u0000')) {
                throw new Error('anexo de texto ilegivel: geracao do relatorio bloqueada');
              }
              a.body = texto;
              a.bodyFormat = 'text';
            }
            if (Array.isArray(r.attachments)) {
              let recusados = 0;
              r.attachments = r.attachments.filter((a) => {
                const validated = validateCollectableArtifact(a);
                if (!validated.ok) { recusados += 1; return false; }
                a.body = JSON.stringify(validated.value);
                a.bodyFormat = 'text';
                a.contentType = 'application/json';
                return true;
              });
              if (recusados > 0) console.warn(`[C.O.D.E.] anexos recusados pela política: ${recusados}`);
            }
          }
        }
      }
    }
  };
  walkSuites(node?.suites || []);
}

function repoRelativeOrMasked(value) {
  if (value === null || value === undefined || value === '') return value;
  try {
    const raw = String(value);
    const absolute = path.isAbsolute(raw) ? raw : path.resolve(config.root, raw);
    const relative = path.relative(config.root, absolute);
    if (relative && !relative.startsWith('..') && !path.isAbsolute(relative)) return sanitizeText(relative);
    if (relative === '') return sanitizeText(raw);
    return '[REDACTED]';
  } catch {
    return '[REDACTED]';
  }
}
decodeTextBodies(raw);

/* O results.json recebe sanitização de e-mail, senha e token; falha bloqueia. */
try {
  const bruto = JSON.stringify(raw);
  const limpo = sanitizeText(bruto);
  raw = JSON.parse(limpo);
  fs.writeFileSync(sanitizedResultsPath, JSON.stringify(raw, null, 2) + '\n');
} catch (error) {
  throw new Error(`sanitizacao do results.json falhou; geracao bloqueada: ${error.message}`);
}

const stripAnsi = (s) => String(s).replace(/\u001b\[[0-9;]*m/g, '');

/* Duração legível a partir de milissegundos: "45s", "5m 32s", "1h 02m 03s". */
function formatDuration(ms) {
  const total = Math.max(0, Math.round(Number(ms) || 0));
  const h = Math.floor(total / 3_600_000);
  const m = Math.floor((total % 3_600_000) / 60_000);
  const s = Math.floor((total % 60_000) / 1000);
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

function formatInstant(iso) {
  if (!iso) return 'n/d';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'n/d';
  return `${d.toISOString().slice(0, 19).replace('T', ' ')} UTC`;
}

/* stats do JSON reporter: startTime (ISO) + duration (ms) da execução
   completa — é o tempo que a tarefa E2E levou para ser concluída. */
const stats = raw.stats || null;
const execDurationMs = Number(stats?.duration) || 0;
const execStartIso = stats?.startTime || null;
const execEndIso = execStartIso
  ? new Date(new Date(execStartIso).getTime() + execDurationMs).toISOString()
  : null;


function annotationsOf(test, result) {
  return [...(test.annotations || []), ...(result?.annotations || [])];
}

/* Motivo de falha: primeira linha do erro + última linha (resumo), sem ANSI. */
function errorReason(message) {
  const lines = stripAnsi(message || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return 'erro sem mensagem';
  const text = lines.length > 1 ? `${lines[0]} … ${lines[lines.length - 1]}` : lines[0];
  return text.slice(0, 300);
}

/* Motivo completo (seção de falhas): todas as linhas do erro — o resumo curto
   acima corta em 300 caracteres e esconderia evidências (diálogos/console). */
function errorReasonFull(message) {
  const lines = stripAnsi(message || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return 'erro sem mensagem';
  return lines.join(' | ').slice(0, 4000);
}

/* Motivo de skip: anotação "skip" com descrição quando existir. */
function skipAnnotation(test, result) {
  return annotationsOf(test, result).find((x) => x.type === 'skip');
}

function skipReason(test, result) {
  const a = skipAnnotation(test, result);
  if (a) return a.description || '';
  return '';
}

function walk(suite, titles, out) {
  const chain = suite.title ? [...titles, suite.title] : titles;
  for (const spec of suite.specs || []) {
    for (const t of spec.tests || []) {
      const results = t.results || [];
      const failedResult = results.find((r) => r?.status === 'failed' || r?.status === 'timedOut');
      const passedResult = results.find((r) => r?.status === 'passed');
      const result = failedResult || results[results.length - 1] || null;
      const statuses = results.map((r) => r?.status);
      const status = t.status || result?.status || 'unknown';
      const skipped = status === 'skipped' || statuses.includes('skipped');
      const hadFailure = statuses.some((s) => s === 'failed' || s === 'timedOut');
      const hadPass = statuses.includes('passed');
      const failureMessage = failedResult?.error?.message || '';
      const blockedFailure = hadFailure && /(?:^|\n)\s*(?:Error:\s*)?BLOCKED:/m.test(failureMessage);
      let cls;
      let reason = '';
      if (blockedFailure) {
        cls = 'BLOCKED';
        reason = errorReason(failureMessage);
      } else if (status === 'flaky' || (hadFailure && hadPass)) cls = 'FLAKY';
      else if (status === 'expected' || status === 'passed') cls = hadFailure ? 'FAIL' : 'PASS';
      else if (status === 'unexpected' || status === 'failed' || status === 'timedOut') cls = 'FAIL';
      else if (skipped) {
        /* Sem anotação de skip registrada => o teste não rodou por falha de
           ambiente/execução (ex.: Playwright abortado). Tratar como BLOCKED,
           nunca como pulo benigno. */
        const ann = skipAnnotation(t, result);
        reason = ann ? ann.description || '' : '';
        if (!ann) {
          cls = 'BLOCKED';
          reason = 'pulado sem motivo registrado — falha de ambiente/execução (tratar como bloqueio)';
        } else {
          cls = reason.startsWith('BLOCKED') ? 'BLOCKED' : 'SKIPPED';
        }
      } else cls = 'FAIL';

      const attachments = (result?.attachments || []).map((a) => {
        const corpo =
          typeof a.body === 'string' &&
          /^text\//.test(a.contentType || '') &&
          (a.bodyFormat === 'text' || /\s/.test(a.body))
            ? a.body
            : '';
        return { name: a.name, path: a.path || '', corpo };
      });
      /* soma todas as tentativas (retries): é o tempo real gasto no teste */
      const duration = (t.results || []).reduce((sum, r) => sum + (Number(r?.duration) || 0), 0);
      const attempts = (t.results || []).map((r) => ({
        status: r?.status || 'unknown',
        duration: Number(r?.duration) || 0,
      }));
      out.push({
        suite: chain.join(' › ') || '(sem suíte)',
        title: spec.title,
        cls,
        reason: sanitizeText(cls === 'FAIL' ? errorReason(result?.error?.message) : reason),
        reasonFull: cls === 'FAIL' ? sanitizeText(errorReasonFull(result?.error?.message)) : '',
        duration,
        attempts,
        attachments,
        file: spec.file || '',
      });
    }
  }
  for (const child of suite.suites || []) walk(child, chain, out);
}

const tests = [];
for (const s of raw.suites || []) walk(s, [], tests);

const counts = { PASS: 0, FAIL: 0, BLOCKED: 0, SKIPPED: 0, FLAKY: 0 };
for (const t of tests) counts[t.cls] = (counts[t.cls] || 0) + 1;

const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
const lines = [];
const w = (s = '') => lines.push(s);

const requestedExecutionMode = process.env.CODE_E2E_MODE;
const normalizedExecutionMode = String(requestedExecutionMode || '').trim().toUpperCase();

const executionMode = ['FULL', 'LAST-FAILED'].includes(normalizedExecutionMode)
  ? normalizedExecutionMode
  : 'UNKNOWN';

if (executionMode === 'UNKNOWN') {
  console.warn(
    `CODE_E2E_MODE ausente ou inválido (${requestedExecutionMode || 'undefined'}). Relatório identificado como UNKNOWN.`
  );
}

w('# C.O.D.E. — RELATÓRIO');
w("Modo de execução: " + executionMode);
w('');
w(`Gerado: ${now} · Specs: ${tests.length}`);
w('');
w(`Duração da execução (E2E): **${formatDuration(execDurationMs)}**`);
w(`Início: ${formatInstant(execStartIso)} → Fim: ${formatInstant(execEndIso)}`);
w('');
w('| PASS | FAIL | BLOCKED | SKIPPED | FLAKY |');
w('|---:|---:|---:|---:|---:|');
w(`| ${counts.PASS} | ${counts.FAIL} | ${counts.BLOCKED} | ${counts.SKIPPED} | ${counts.FLAKY} |`);
w('');

/* ---- QA ENVIRONMENT (FASE 12): estado do ambiente desta run ---- */
const summaryPath = path.join(config.root, 'e2e', '.state', 'qa-summary.json');
const identityPath = path.join(config.root, 'e2e', '.state', 'qa-identity.json');
function readJsonSafe(p) {
  try {
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
  } catch (e) {
    return { unreadable: e.message };
  }
}
const summary = readJsonSafe(summaryPath);
const identityLeftover = fs.existsSync(identityPath);
const row = (k, v) => w(`- ${k}: ${v}`);
w('## QA ENVIRONMENT');
w('');
if (!summary) {
  w('- Resumo do ambiente não encontrado — o globalTeardown não rodou (run abortada?).');
} else {
  row('Modo da identidade', summary.mode || 'n/d');
  /* re-mascara defensivamente: nem um arquivo de estado adulterado expõe */
  row('Conta QA (mascarada)', summary.email ? maskEmail(summary.email) : 'n/d');
  row('UID (mascarado)', summary.uid ? maskUid(summary.uid) : 'n/d');
  row('Criada pelo C.O.D.E.', summary.createdByCode ? 'SIM' : 'NÃO');
  row(
    'Limpeza Firestore',
    `${summary.firestoreCleanup || 'SKIP'}${summary.deletedDocs != null ? ` (${summary.deletedDocs} doc(s))` : ''}`
  );
  row('Exclusão da conta Auth', summary.authCleanup || 'SKIP');
  row('Run', summary.runId || 'n/d');
  row('Concluído em', summary.finishedAt || 'n/d');
  if (summary.severity) row('Atenção', summary.severity);
  if ((summary.notes || []).length) {
    w('- Observações:');
    for (const n of summary.notes) w(`  - ${n}`);
  }
}
row('Arquivo de identidade remanescente', identityLeftover ? 'SIM (possível run abortada)' : 'NÃO');
w('');
w('---');
w('');
w('| Classe | Suíte | Teste | Tempo | Detalhe |');
w('|---|---|---|---:|---|');
for (const t of tests) {
  const detail = (t.reason || '').replace(/\|/g, '\\|');
  w(`| **${t.cls}** | ${t.suite} | ${t.title} | ${formatDuration(t.duration)} | ${detail} |`);
}
w('');

/* ---- Resumo por suíte ---- */
const porSuite = new Map();
for (const t of tests) {
  if (!porSuite.has(t.suite)) {
    porSuite.set(t.suite, { PASS: 0, FAIL: 0, BLOCKED: 0, SKIPPED: 0, FLAKY: 0, duration: 0, total: 0 });
  }
  const g = porSuite.get(t.suite);
  g[t.cls] = (g[t.cls] || 0) + 1;
  g.duration += t.duration;
  g.total += 1;
}
w('## Resumo por suíte');
w('');
w('| Suíte | PASS | FAIL | BLOCKED | SKIPPED | FLAKY | Tempo |');
w('|---|---:|---:|---:|---:|---:|---:|');
for (const [suite, g] of [...porSuite.entries()].sort((a, b) => b[1].duration - a[1].duration)) {
  w(`| ${suite.replace(/\|/g, '\\|')} | ${g.PASS} | ${g.FAIL} | ${g.BLOCKED} | ${g.SKIPPED} | ${g.FLAKY} | ${formatDuration(g.duration)} |`);
}
w('');

/* ---- Testes mais lentos ---- */
const lentos = [...tests].sort((a, b) => b.duration - a.duration).slice(0, 10);
if (lentos.length) {
  w('## Testes mais lentos (top 10)');
  w('');
  for (const t of lentos) {
    const tent = t.attempts?.length > 1 ? ` · ${t.attempts.length} tentativa(s)` : '';
    w(`- **${t.cls}** ${t.title} — ${formatDuration(t.duration)}${tent}`);
  }
  w('');
}

/* ---- Histórico entre runs (delta) ---- */
const historyPath = path.join(config.reportsDir, 'history.jsonl');
let historico = [];
if (fs.existsSync(historyPath)) {
  try {
    historico = fs
      .readFileSync(historyPath, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l));
  } catch {
    historico = [];
  }
}
const entradaAtual = {
  date: new Date().toISOString().slice(0, 10),
  pass: counts.PASS,
  fail: counts.FAIL,
  blocked: counts.BLOCKED,
  skipped: counts.SKIPPED,
  flaky: counts.FLAKY,
};
const anterior = historico.length ? historico[historico.length - 1] : null;
const jaRegistrado =
  anterior &&
  anterior.date === entradaAtual.date &&
  anterior.pass === entradaAtual.pass &&
  anterior.fail === entradaAtual.fail &&
  anterior.blocked === entradaAtual.blocked &&
  anterior.skipped === entradaAtual.skipped &&
  anterior.flaky === entradaAtual.flaky;
if (!jaRegistrado) {
  try {
    fs.appendFileSync(historyPath, JSON.stringify(entradaAtual) + '\n');
    historico.push(entradaAtual);
  } catch {
    /* histórico é auxiliar: nunca quebra a geração do relatório */
  }
}
w('## Histórico de runs');
w('');
if (!anterior) {
  w('- Sem run anterior registrada — esta é a primeira entrada do histórico.');
} else {
  const delta = (k) => {
    const d = (entradaAtual[k] ?? 0) - (anterior[k] ?? 0);
    return d === 0 ? '±0' : `${d > 0 ? '+' : ''}${d}`;
  };
  w(`- Run anterior (${anterior.date}): PASS=${anterior.pass} FAIL=${anterior.fail} BLOCKED=${anterior.blocked} SKIPPED=${anterior.skipped ?? 0} FLAKY=${anterior.flaky ?? 0}`);
  w(`- Delta: PASS ${delta('pass')} · FAIL ${delta('fail')} · BLOCKED ${delta('blocked')} · SKIPPED ${delta('skipped')} · FLAKY ${delta('flaky')}`);
}
w('');

const failures = tests.filter((t) => t.cls === 'FAIL' || t.cls === 'FLAKY');
if (failures.length) {
  w('## Falhas e evidências');
  w('');
  for (const t of failures) {
    w(`### ${t.cls} — ${t.title}`);
    w('');
    w(`- Suíte: ${t.suite}`);
    w(`- Arquivo: \`${t.file}\``);
    w(`- Tempo: ${formatDuration(t.duration)}`);
    w(`- Motivo: ${t.reasonFull || t.reason || 'não informado'}`);
    if (t.attempts?.length > 1) {
      const seq = t.attempts
        .map((a, i) => `${i + 1}ª ${a.status === 'passed' ? 'passou' : a.status === 'failed' ? 'falhou' : a.status} (${formatDuration(a.duration)})`)
        .join(' · ');
      w(`- Tentativas: ${seq}`);
    }
    if (t.attachments.length) {
      w('- Evidências:');
      for (const a of t.attachments) w(`  - ${a.name}${a.path ? `: \`${a.path}\`` : ' (corpo embutido)'}`);
      for (const a of t.attachments.filter((x) => x.corpo)) {
        w('');
        w(`**${a.name}:**`);
        w('');
        w('```');
        w(a.corpo.split('\n').slice(0, 120).join('\n'));
        w('```');
      }
    }
    /* forense gravada pela própria suíte em falha: e2e/reports/evidencia/<spec>.txt
       (arquivo puro — não depende do corpo base64 dos anexos) */
    const evidFile = path.join(config.reportsDir, 'evidencia', `${path.basename(t.file, '.js')}.txt`);
    if (t.file && fs.existsSync(evidFile)) {
      w('');
      w('**Forense da suíte (`e2e/reports/evidencia/`):**');
      w('');
      w('```');
      w(fs.readFileSync(evidFile, 'utf8').trim().split('\n').slice(0, 150).join('\n'));
      w('```');
    }
    w('');
  }
}

const blocked = tests.filter((t) => t.cls === 'BLOCKED');
if (blocked.length) {
  w('## BLOCKED (não escondidos)');
  w('');
  for (const t of blocked) w(`- **${t.title}** — ${t.reason}`);
  w('');
}

w('---');
w('');
w('Classificação: PASS (ok) · FAIL (divergência/erro) · BLOCKED (não executou por');
w('condição de ambiente/credenciais) · SKIPPED (pulado intencionalmente) · FLAKY');
w('(falhou e passou na repetição — investigar estabilidade).');

/* Apresentação do escopo */
w('## Escopo da execução');
w('');

if (executionMode === 'LAST-FAILED') {
  w('Modo: LAST-FAILED');
  w('Escopo: somente testes selecionados pelo estado nativo de falhas anterior (última run).');
  w('Atenção: estes totais não equivalem aos totais de uma execução FULL.');
} else if (executionMode === 'FULL') {
  w('Modo: FULL');
  w('Escopo: suíte completo.');
} else {
  w('Modo: UNKNOWN');
  w('Escopo: não foi possível confirmar o modo efetivo de execução.');
}

w('');

const outPath = path.join(config.reportsDir, `CODE-relatorio-${new Date().toISOString().slice(0, 10)}.md`);
fs.writeFileSync(outPath, sanitizeText(lines.join('\n')) + '\n');
console.log(`Relatório: ${outPath}`);
console.log(`PASS=${counts.PASS} FAIL=${counts.FAIL} BLOCKED=${counts.BLOCKED} SKIPPED=${counts.SKIPPED} FLAKY=${counts.FLAKY}`);
console.log(`Duração da execução: ${formatDuration(execDurationMs)} (${formatInstant(execStartIso)} → ${formatInstant(execEndIso)})`);

/* ----- Metadado de pers Last-run (para --last-failed na execução seguinte) ----- */
const metaPath = path.join(config.root, 'e2e', '.artifacts', 'last-run-meta.json');
const meta = {
  schemaVersion: 'coded-e2e/last-run-meta/1.0',
  mode: executionMode,
  branch: process.env.GITHUB_REF || 'unknown',
  sha: process.env.GITHUB_SHA || 'unknown',
  runId: process.env.GITHUB_RUN_ID || 'unknown',
  date: new Date().toISOString().slice(0, 10),
  pass: counts.PASS,
  fail: counts.FAIL,
  blocked: counts.BLOCKED,
  skipped: counts.SKIPPED,
  flaky: counts.FLAKY,
};
fs.mkdirSync(path.dirname(metaPath), { recursive: true });
fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');
console.log(`Metadado last-run: ${metaPath} (mode=${meta.mode})`);

/* --strict (usado no CI): nenhuma falha pode passar em silêncio.
   Reprova: FAIL, BLOCKED, FLAKY (falhou e passou na repetição), relatório sem
   nenhum spec, cleanup BLOCKED e identidade efêmera que sobrou na run. */
if (process.argv.includes('--strict')) {
  const problemas = counts.FAIL + counts.BLOCKED + counts.FLAKY;
  const semSpecs = tests.length === 0;
  const cleanupBloqueado = !!summary && (summary.severity === 'BLOCKED' || summary.severity === 'CLEANUP_WARNING');
  const identidadeOrfa = identityLeftover;
  if (problemas > 0 || semSpecs || cleanupBloqueado || identidadeOrfa) {
    const motivos = [
      `${counts.FAIL} falha(s)`,
      `${counts.BLOCKED} bloqueio(s)`,
      `${counts.FLAKY} instável(eis)`,
      semSpecs ? 'nenhum teste no results.json' : '',
      cleanupBloqueado ? `cleanup ${summary.severity} (sobras possíveis)` : '',
      identidadeOrfa ? 'identidade efêmera não excluída (e2e/.state/qa-identity.json)' : '',
    ].filter(Boolean);
    console.error(`C.O.D.E.: ${motivos.join(', ')} — ver relatório.`);
    process.exit(1);
  }
}
