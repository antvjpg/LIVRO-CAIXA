'use strict';

/* B7 (11/12/2026) — relatório A11Y derivado, minimizado.
 *
 * O relatório é montado SOMENTE a partir do registro canônico (já projetado e
 * sanitizado) e de uma allowlist de campos operacionais do resultado. Nunca
 * inclui HTML, texto de nó, seletor, URL, caminho, stack ou payload bruto.
 * Antes de retornar, o texto final é sanitizado e classificado no contexto
 * aprovado (collectAccessibility / report / local-private); acima de C2 a
 * emissão é recusada. Sem violações NÃO é aprovação. */

const { isObject, isSafeToken } = require('./shared.cjs');
const { sanitizeText } = require('../../helpers/api.cjs').sanitize;
const { combine, contentClass, CLASS_RANK } = require('./classification.cjs');
const { toA11yRecord } = require('./record.cjs');

const MAX_RULES = 20;

class ReportError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ReportError';
    this.code = code;
  }
}

function inteiro(value) {
  return Number.isInteger(value) && value >= 0 ? value : 0;
}

function regra(item) {
  if (!isObject(item)) return null;
  const id = isSafeToken(item.id) ? item.id.trim() : 'unknown';
  const impact = typeof item.impact === 'string' && /^[a-z-]{1,20}$/.test(item.impact) ? item.impact : null;
  return Object.freeze({ id, impact, count: inteiro(item.count) });
}

function regras(items) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, MAX_RULES).map(regra).filter(Boolean);
}

/* Garante que o texto final não excede o teto aprovado. */
function assertReportSafe(markdown) {
  const sanitized = sanitizeText(String(markdown));
  const classification = combine(['C1', contentClass(sanitized)]);
  if (CLASS_RANK[classification] > CLASS_RANK.C2) {
    throw new ReportError('report_classification_exceeded', `relatório recusado: classificação ${classification}`);
  }
  return sanitized;
}

function renderA11yReport({ request, result } = {}) {
  if (!isObject(request) || !isObject(result)) {
    throw new ReportError('invalid_input', 'renderA11yReport requires the request and the Core result');
  }
  const record = toA11yRecord(request, result);
  const a = isObject(result.accessibility) ? result.accessibility : {};
  const counts = isObject(a.counts) ? a.counts : {};
  const violations = regras(a.violations);
  const incomplete = regras(a.incomplete);
  const error = isObject(result.operationError) ? result.operationError : null;

  const linhas = [
    '# Relatório A11Y',
    '',
    `- Status de execução: \`${record.executionStatus}\``,
    `- Estado da acessibilidade: \`${isSafeToken(a.state) ? a.state : 'unknown'}\``,
    `- Contagem: violações ${inteiro(counts.violations)} | incompletos ${inteiro(counts.incomplete)} | inaplicáveis ${inteiro(counts.inapplicable)} | passes ${inteiro(counts.passes)}`,
    `- Correlação: \`${record.requestId}\``,
    `- Versões: contrato ${record.contractVersion} | schema ${record.schemaVersion}`,
    '',
    '## Violações (por regra)',
    '',
  ];
  if (violations.length) {
    linhas.push('| Regra | Impacto | Nós |', '| --- | --- | --- |');
    for (const v of violations) linhas.push(`| \`${v.id}\` | ${v.impact || '-'} | ${v.count} |`);
  } else {
    linhas.push('Nenhuma violação retornada. Isso não é aprovação: cobre apenas as regras executadas no escopo declarado.');
  }
  if (incomplete.length) {
    linhas.push('', '## Incompletos (exigem inspeção)', '', '| Regra | Impacto | Nós |', '| --- | --- | --- |');
    for (const v of incomplete) linhas.push(`| \`${v.id}\` | ${v.impact || '-'} | ${v.count} |`);
  }
  linhas.push('', '## Erro operacional', '');
  if (error) {
    const name = isSafeToken(error.name) ? error.name.trim() : 'Error';
    const code = isSafeToken(error.code) ? error.code.trim() : 'unknown';
    const message = typeof error.message === 'string' ? sanitizeText(error.message).slice(0, 300) : '';
    linhas.push(`- Nome: \`${name}\` | Código: \`${code}\``, `- Mensagem: ${message || '(sem mensagem)'}`);
  } else {
    linhas.push('Nenhum erro operacional registrado.');
  }
  linhas.push(
    '',
    '> Limites: axe cobre apenas as regras executadas no escopo; ausência de violações não prova acessibilidade nem conformidade WCAG. Runtime no Termux é indisponível; cobertura atual restrita à tela inicial pública.'
  );

  return Object.freeze({ markdown: assertReportSafe(linhas.join('\n')), executionStatus: record.executionStatus });
}

module.exports = { ReportError, assertReportSafe, renderA11yReport };
