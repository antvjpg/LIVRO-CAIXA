'use strict';

/* C.O.D.E. — classificação única de resultados do JSON reporter do Playwright.
   Compartilhada pelo gerador de relatório (e2e/reports/generate-report.cjs)
   e pelo metadado do cache seletivo (e2e/scripts/cache-meta.cjs), para que
   BLOCKED/SKIPPED contados no cache sejam exatamente os do relatório. */

function annotationsOf(test, result) {
  return [...(test.annotations || []), ...(result?.annotations || [])];
}

function skipAnnotation(test, result) {
  return annotationsOf(test, result).find((x) => x.type === 'skip');
}

/* Classifica um entry `tests[]` do JSON reporter.
   `formatErrorReason` é opcional (usado pelo relatório para o texto do motivo). */
function classifyTest(t, { formatErrorReason = () => 'BLOCKED' } = {}) {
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
    reason = formatErrorReason(failureMessage);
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

  return { cls, reason, result, failedResult };
}

function countClassifications(results) {
  const counts = { PASS: 0, FAIL: 0, BLOCKED: 0, SKIPPED: 0, FLAKY: 0 };
  const walk = (suite) => {
    for (const spec of suite.specs || []) {
      for (const t of spec.tests || []) counts[classifyTest(t).cls] += 1;
    }
    for (const child of suite.suites || []) walk(child);
  };
  for (const suite of results?.suites || []) walk(suite);
  return counts;
}

module.exports = { classifyTest, countClassifications, annotationsOf, skipAnnotation };
