/* C.O.D.E. — observabilidade de console/rede com classificação documentada.
   Critérios (e2e/README.md §Console):
     ERROR   = uncaught exception, rejection não tratada, console.error, HTTP 5xx
     WARNING = HTTP 4xx, falha de request, console.warn
     INFO    = request abortada/cancelada, demais eventos
   Os testes falham apenas por ERROR de página (pageerror); console.error vira
   evidência visível no relatório (não mascara nem esconde o achado). */
'use strict';

const { sanitizeText } = require('./sanitize.cjs');

function sanitize(text) {
  let s = String(text).slice(0, 800);
  s = s.replace(/\b[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[REDACTED-JWT]');
  s = s.replace(/\b(sk-[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,})\b/g, '[REDACTED-KEY]');
  s = s.replace(/([?&](key|token|access_token)=)[^&\s]+/gi, '$1[REDACTED]');
  return sanitizeText(s);
}

function normalizeUrl(value) {
  try {
    const url = new URL(value);
    url.username = '';
    url.password = '';
    url.search = '';
    url.hash = '';
    return url.origin + url.pathname;
  } catch {
    return sanitize(value);
  }
}

function sanitizeEvent(entry) {
  try {
    return {
      t: new Date().toISOString(),
      category: String(entry.category || 'unknown'),
      level: String(entry.level || 'INFO'),
      code: String(entry.code || 'UNKNOWN'),
      origin: entry.origin ? normalizeUrl(entry.origin) : null,
      message: entry.message == null ? null : sanitize(entry.message),
    };
  } catch {
    return { t: new Date().toISOString(), category: 'sanitization', level: 'WARNING', code: 'sanitization_failed', origin: null, message: null };
  }
}

function watchPage(page) {
  const events = [];
  const push = (e) => events.push(sanitizeEvent(e));

  page.on('console', (msg) => {
    const type = msg.type();
    if (type === 'error') push({ category: 'console', level: 'ERROR', code: 'CONSOLE_ERROR', message: msg.text() });
    else if (type === 'warning') push({ category: 'console', level: 'WARNING', code: 'CONSOLE_WARNING', message: msg.text() });
  });
  page.on('pageerror', (err) => push({ category: 'page', level: 'ERROR', code: 'PAGE_ERROR', message: String(err) }));
  page.on('requestfailed', (req) => {
    const failure = req.failure()?.errorText || '';
    const aborted = /abort|ERR_ABORTED/i.test(failure);
    push({
      category: 'network',
      level: aborted ? 'INFO' : 'WARNING',
      code: aborted ? 'REQUEST_ABORTED' : 'REQUEST_FAILED',
      origin: req.url(),
      message: `${req.method()} ${failure}`,
    });
  });
  page.on('response', (res) => {
    const status = res.status();
    if (status >= 500) push({ category: 'network', level: 'ERROR', code: 'HTTP_ERROR', origin: res.url(), message: `HTTP ${status}` });
    else if (status >= 400) push({ category: 'network', level: 'WARNING', code: 'HTTP_WARNING', origin: res.url(), message: `HTTP ${status}` });
  });

  return {
    events,
    /* erro de página = falha dura do app (sempre reprova o teste) */
    pageErrors: () => events.filter((e) => e.code === 'PAGE_ERROR'),
    byLevel: (level) => events.filter((e) => e.level === level),
    /* resumo curto das últimas mensagens de um nível: entra no motivo de falha
       do relatório quando a evidência anexada não é suficiente */
    summarize(level, n = 3) {
      return events
        .filter((e) => e.level === level)
        .slice(-n)
        .map((e) => `${e.code}: ${e.message ?? ''}`)
        .join(' | ');
    },
    counts() {
      return {
        ERROR: events.filter((e) => e.level === 'ERROR').length,
        WARNING: events.filter((e) => e.level === 'WARNING').length,
        INFO: events.filter((e) => e.level === 'INFO').length,
      };
    },
    attach(testInfo) {
      if (!events.length) return;
      const payload = events.map((e) => `[${e.t}] ${e.level} ${e.code}${e.origin ? ` ${e.origin}` : ''}: ${e.message ?? ''}`).join('\n');
      testInfo.attach('console-evidencia.txt', { body: payload, contentType: 'text/plain' });
    },
  };
}

module.exports = { watchPage, sanitize };
