'use strict';

const { isObject } = require('./shared.cjs');
const { CLASSES, DESTINATIONS, PURPOSES, DESTINATION_POLICY, CAPABILITY_POLICIES, capabilityPolicy } = require('../../helpers/policy-vocabulary.cjs');

const CLASS_RANK = Object.freeze({ C0: 0, C1: 1, C2: 2, C3: 3, C4: 4, C5: 5 });
const REDACTED_PATTERNS = Object.freeze([
  /^\[REDACTED(?::[^\]]+)?\]$/,
  /^\[(?:circular|depth-limit|items-truncated|omitted|unreadable|invalid-date|local-path)\]$/,
  /^\*\*\*$/,
  /^(?:[A-Za-z0-9_.-]+\s*[:=]\s*)?["']?\*\*\*["']?$/,
  /^Bearer\s+\*\*\*$/i,
  /^[A-Za-z0-9+/]{1,10}…\[(?:base64|jwt|key)\]$/,
]);

const PURPOSE_DESTINATION_POLICY = Object.freeze({
  record: Object.freeze({ 'memory-only': 'allowed', 'local-private': 'allowed', 'ci-cache': 'denied', log: 'denied', attachment: 'denied', export: 'denied', public: 'denied' }),
  'error-summary': Object.freeze({ 'memory-only': 'allowed', 'local-private': 'allowed', 'ci-cache': 'denied', log: 'conditional', attachment: 'denied', export: 'denied', public: 'denied' }),
  'console-event': Object.freeze({ 'memory-only': 'allowed', 'local-private': 'allowed', 'ci-cache': 'denied', log: 'conditional', attachment: 'denied', export: 'denied', public: 'denied' }),
  report: Object.freeze({ 'memory-only': 'denied', 'local-private': 'allowed', 'ci-cache': 'denied', log: 'denied', attachment: 'conditional', export: 'conditional', public: 'conditional' }),
  'evidence-manifest': Object.freeze({ 'memory-only': 'allowed', 'local-private': 'allowed', 'ci-cache': 'conditional', log: 'denied', attachment: 'conditional', export: 'conditional', public: 'denied' }),
  export: Object.freeze({ 'memory-only': 'denied', 'local-private': 'denied', 'ci-cache': 'denied', log: 'denied', attachment: 'denied', export: 'conditional', public: 'conditional' }),
});

const PURPOSE_DESTINATION_CONDITIONS = Object.freeze({
  'error-summary:log': Object.freeze(['classification-C0-C1-C2-sanitized', 'no-free-text-PII-stack-URL']),
  'console-event:log': Object.freeze(['normalized-event']),
  'report:attachment': Object.freeze(['derived-validated-minimized']),
  'report:export': Object.freeze(['classification', 'sanitization', 'schema', 'audience', 'reviewer', 'owner']),
  'report:public': Object.freeze(['classification-C0', 'reviewer', 'owner']),
  'evidence-manifest:ci-cache': Object.freeze(['minimal-metadata', 'no-absolute-path-session', 'retention-proven']),
  'evidence-manifest:attachment': Object.freeze(['opaque-references']),
  'evidence-manifest:export': Object.freeze(['opaque-references']),
  'export:export': Object.freeze(['publication-gate-B6-C16']),
  'export:public': Object.freeze(['publication-gate-B6-C16', 'classification-C0']),
});

class ClassificationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ClassificationError';
    this.code = code;
  }
}

function combine(classes) {
  return classes.reduce((max, value) => (CLASS_RANK[value] > CLASS_RANK[max] ? value : max), 'C0');
}

function normalizePath(path) {
  return String(path).replace(/^\$\.?/, '').replace(/\[\d+\]/g, '[]');
}

function isRedacted(value) {
  return typeof value === 'string' && REDACTED_PATTERNS.some((pattern) => pattern.test(value));
}

const RULES = Object.freeze([
  { id: 'secret.key', match: /(password|senha|passwd|secret|token|api_?key|authorization|cookie|credential|private_?key|client_?secret|session)/i, field: '$.<chave-sensível>', classification: 'C4', treatment: 'never-persist' },
  { id: 'personal.reviewer-owner', match: /(^|\.)(reviewer|owner)\.id$/i, field: '$.authorization.<papel>.id', classification: 'C3', treatment: 'minimize' },
  { id: 'personal.identity', match: /(^|\.)(email|e-mail|uid|user_?id|account_?id|owner_?id|reviewer_?id|cpf|phone|telefone)$/i, field: '$.<identificador-pessoal>', classification: 'C3', treatment: 'minimize' },
  { id: 'requestId.pseudonym', match: /(^|\.)(capability_?)?request_?id$/i, field: '$.requestId', classification: 'C1', treatment: 'pseudonymize', correlation: 'execution-environment' },
  { id: 'execution.operational', match: /(^|\.)(run_?id|run_?attempt|workflow_?id)$/i, field: '$.execution.runId', classification: 'C1', treatment: 'allow-minimal', correlation: 'execution-environment' },
  { id: 'version.status', match: /(^|\.)(contract_?version|schema_?version|execution_?status)$/i, field: '$.contractVersion', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'error.safe-token', match: /^(operation|cleanup)Error\.(kind|name|code|operation|omitted)$/i, field: '$.operationError.name', classification: 'C1', treatment: 'safe-token' },
  { id: 'error.message', match: /^(operation|cleanup)Error\.(message|reason|reason_?full)$/i, field: '$.operationError.message', classification: 'C2', treatment: 'sanitize-text' },
  { id: 'error.stack', match: /^(operation|cleanup)Error\.stack$/i, field: '$.operationError.stack', classification: 'C3', treatment: 'minimize-stack' },
  { id: 'capability.id', match: /^capability\.id$/i, field: '$.capability.id', classification: 'C1', treatment: 'safe-token' },
  { id: 'result.experimental', match: /^experimental$/i, field: '$.experimental', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'cleanup.warning', match: /^cleanupWarning$/i, field: '$.cleanupWarning', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'target.kind', match: /^target\.kind$/i, field: '$.target.kind', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'target.origin', match: /(^|\.)(target\.)?origin$/i, field: '$.target.origin', classification: 'C2', treatment: 'origin-only', correlation: 'execution-environment' },
  { id: 'target.route', match: /(^|\.)(target\.)?(url|route)$/i, field: '$.target.route', classification: 'C3', treatment: 'path-only', correlation: 'execution-environment' },
  { id: 'target.reference', match: /(^|\.)(target\.)?reference$/i, field: '$.target.reference', classification: 'C3', treatment: 'opaque-reference' },
  { id: 'target.scope', match: /^target\.scope(\.|$)/i, field: '$.target.scope', classification: 'C5', treatment: 'quarantine' },
  { id: 'scenario.operational', match: /^scenario\.id$/i, field: '$.scenario.id', classification: 'C1', treatment: 'safe-token', correlation: 'execution-environment' },
  { id: 'scenario.free', match: /^scenario\./i, field: '$.scenario.description', classification: 'C5', treatment: 'quarantine' },
  { id: 'profile.mode', match: /^profile\.mode$/i, field: '$.profile.mode', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'profile.operational', match: /^profile\.(optIn|invalidSession)$/i, field: '$.profile.optIn', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'profile.source', match: /^profile\.source$/i, field: '$.profile.source', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'viewport.operational', match: /^viewport\./i, field: '$.viewport.width', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'accessibility.state', match: /^accessibility\.state$/i, field: '$.accessibility.state', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'accessibility.free', match: /^accessibility\./i, field: '$.accessibility.reason', classification: 'C5', treatment: 'quarantine' },
  { id: 'provenance.source', match: /^provenance\.source$/i, field: '$.provenance.source', classification: 'C1', treatment: 'safe-token' },
  { id: 'provenance.free', match: /^provenance\./i, field: '$.provenance.meta', classification: 'C5', treatment: 'quarantine' },
  { id: 'configuration.values', match: /^configuration\.values\./i, field: '$.configuration.values.<chave>', classification: 'C5', treatment: 'quarantine' },
  { id: 'configuration.metadata', match: /^configuration\.(source|resolution|effectiveConfigRef)$/i, field: '$.configuration.source', classification: 'C2', treatment: 'minimize' },
  { id: 'theme.mode', match: /^theme\.mode$/i, field: '$.theme.mode', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'theme.ref', match: /^theme\.ref$/i, field: '$.theme.ref', classification: 'C2', treatment: 'minimize' },
  { id: 'accessibility-scope', match: /^accessibilityScope(\.|$)/i, field: '$.accessibilityScope.tags', classification: 'C5', treatment: 'quarantine' },
  { id: 'extensions', match: /^extensions(\.|$)/i, field: '$.extensions', classification: 'C5', treatment: 'quarantine' },
  { id: 'artifact.ref', match: /^artifacts\[\]\.(artifact_?id|media_?type|bytes)$/i, field: '$.artifacts[].artifactId', classification: 'C1', treatment: 'allow-minimal' },
  { id: 'artifact.digest', match: /^artifacts\[\]\.digest(\.|$)/i, field: '$.artifacts[].digest', classification: 'C2', treatment: 'correlation-metadata' },
  { id: 'warnings.free', match: /^warnings\[\]$/i, field: '$.warnings[]', classification: 'C5', treatment: 'quarantine' },
  { id: 'cleanup.free', match: /^cleanup(\.|$)/i, field: '$.cleanup', classification: 'C5', treatment: 'quarantine' },
  { id: 'original-cause', match: /(^|\.)original_?cause(\.|$)/i, field: '$.operationError.originalCause', classification: 'C5', treatment: 'quarantine' },
  { id: 'secondary.item', match: /(^|\.)secondary\[\]/i, field: '$.operationError.secondary[]', classification: 'C5', treatment: 'quarantine' },
  { id: 'context.validation-field', match: /context\.validationErrors\[\]\.(path|code)$/i, field: '$.operationError.context.validationErrors[].path', classification: 'C2', treatment: 'minimize-field' },
  { id: 'container.validation-errors', match: /context\.validationErrors(\[\])?$/i, field: '$.operationError.context.validationErrors', classification: null, treatment: 'aggregate-children' },
  { id: 'context.technical', match: /context\.(stage|executionRef|capabilityId|declared|provided|errorType)$/i, field: '$.operationError.context.executionRef', classification: 'C2', treatment: 'correlation-metadata' },
  { id: 'context.free', match: /(^|\.)context\./i, field: '$.operationError.context.<chave>', classification: 'C5', treatment: 'quarantine' },
  { id: 'path.local', match: /(^|\.)(file|path)$/i, field: '$.file', classification: 'C2', treatment: 'minimize-path' },
  { id: 'title.free', match: /(^|\.)(title|suite)$/i, field: '$.title', classification: 'C2', treatment: 'sanitize-text' },
  { id: 'container.capability', match: /^capability$/i, field: '$.capability', classification: null, treatment: 'aggregate-children' },
  { id: 'container.configuration', match: /^configuration$/i, field: '$.configuration', classification: null, treatment: 'aggregate-children' },
  { id: 'container.configuration-values', match: /^configuration\.values$/i, field: '$.configuration.values', classification: null, treatment: 'aggregate-children' },
  { id: 'container.theme', match: /^theme$/i, field: '$.theme', classification: null, treatment: 'aggregate-children' },
  { id: 'container.execution', match: /^execution$/i, field: '$.execution', classification: null, treatment: 'aggregate-children' },
  { id: 'container.target', match: /^target$/i, field: '$.target', classification: null, treatment: 'aggregate-children' },
  { id: 'container.scenario', match: /^scenario$/i, field: '$.scenario', classification: null, treatment: 'aggregate-children' },
  { id: 'container.viewport', match: /^viewport$/i, field: '$.viewport', classification: null, treatment: 'aggregate-children' },
  { id: 'container.profile', match: /^profile$/i, field: '$.profile', classification: null, treatment: 'aggregate-children' },
  { id: 'container.accessibility', match: /^accessibility$/i, field: '$.accessibility', classification: null, treatment: 'aggregate-children' },
  { id: 'container.provenance', match: /^provenance$/i, field: '$.provenance', classification: null, treatment: 'aggregate-children' },
  { id: 'container.operation-error', match: /^(operation|cleanup)Error$/i, field: '$.operationError', classification: null, treatment: 'aggregate-children' },
  { id: 'container.error-context', match: /^(operation|cleanup)Error\.context$/i, field: '$.operationError.context', classification: null, treatment: 'aggregate-children' },
  { id: 'container.secondary', match: /^(operation|cleanup)Error\.secondary$/i, field: '$.operationError.secondary', classification: null, treatment: 'aggregate-children' },
  { id: 'container.warnings', match: /^warnings$/i, field: '$.warnings', classification: null, treatment: 'aggregate-children' },
  { id: 'container.artifacts', match: /^artifacts(\[\])?$/i, field: '$.artifacts', classification: null, treatment: 'aggregate-children' },
]);

const RULE_GROUPS = Object.freeze({
  'requestId.pseudonym': 'execution',
  'execution.operational': 'execution',
  'target.origin': 'execution',
  'target.route': 'execution',
  'target.reference': 'execution',
  'scenario.operational': 'execution',
  'artifact.digest': 'execution',
  'personal.identity': 'personal',
  'personal.reviewer-owner': 'personal',
  'secret.key': 'secret',
  'error.message': 'private-content',
  'error.stack': 'private-content',
  'accessibility.free': 'private-content',
  'provenance.free': 'private-content',
  'configuration.values': 'private-content',
  'accessibility-scope': 'private-content',
  extensions: 'private-content',
  'warnings.free': 'private-content',
  'cleanup.free': 'private-content',
  'original-cause': 'private-content',
  'secondary.item': 'private-content',
  'context.free': 'private-content',
  'target.scope': 'private-content',
  'scenario.free': 'private-content',
  'path.local': 'private-content',
  'title.free': 'private-content',
});

const COMBINATION_RULES = Object.freeze([
  Object.freeze({ id: 'correlation.execution-environment', group: 'execution', minimum: 2, requires: [], classification: 'C2', treatment: 'elevate-on-combination' }),
  Object.freeze({ id: 'correlation.execution-private', group: 'execution', minimum: 1, requires: ['private-content'], classification: 'C3', treatment: 'elevate-on-combination' }),
  Object.freeze({ id: 'correlation.personal-private', group: 'personal', minimum: 1, requires: ['private-content'], classification: 'C3', treatment: 'elevate-on-combination' }),
  Object.freeze({ id: 'correlation.secret', group: 'secret', minimum: 1, requires: [], classification: 'C4', treatment: 'elevate-on-combination' }),
]);

function assertContext({ capability, purpose = 'record', destination = 'local-private' } = {}) {
  if (!PURPOSES.includes(purpose)) throw new ClassificationError('invalid_purpose', `unknown purpose: ${String(purpose)}`);
  if (!DESTINATIONS.includes(destination)) throw new ClassificationError('invalid_destination', `unknown destination: ${String(destination)}`);
  if (typeof capability !== 'string' || capability.trim() === '' || capability === '*') {
    throw new ClassificationError('invalid_capability', 'capability must be a registered non-wildcard string');
  }
  return { capability, purpose, destination };
}

function capabilityPolicyDecision({ capability, purpose, destination, classification } = {}) {
  const policy = capabilityPolicy(capability);
  const base = {
    capability: typeof capability === 'string' ? capability : null,
    purpose: typeof purpose === 'string' ? purpose : null,
    destination: typeof destination === 'string' ? destination : null,
    classification: typeof classification === 'string' ? classification : null,
  };
  if (!policy) return Object.freeze({ ...base, allowed: false, reason: 'capability_not_allowed' });
  if (!policy.purposes.includes(base.purpose)) return Object.freeze({ ...base, allowed: false, reason: 'purpose_not_allowed' });
  const destinations = policy.destinationsByPurpose[base.purpose] || [];
  if (!destinations.includes(base.destination)) return Object.freeze({ ...base, allowed: false, reason: 'capability_destination_not_allowed' });
  if (!CLASSES.includes(base.classification)) return Object.freeze({ ...base, allowed: false, reason: 'unknown_classification' });
  if (CLASS_RANK[base.classification] > CLASS_RANK[policy.maximumClassification]) {
    return Object.freeze({ ...base, allowed: false, reason: 'capability_classification_exceeded' });
  }
  return Object.freeze({ ...base, allowed: true, reason: null });
}

function classifyField(path, context = {}) {
  const ctx = assertContext(context);
  const normalized = normalizePath(path);
  const rule = RULES.find((item) => item.match.test(normalized));
  if (!rule) {
    return Object.freeze({ path: normalized, classification: 'C5', treatment: 'quarantine', ruleId: 'unknown.field', capability: ctx.capability, purpose: ctx.purpose, destination: ctx.destination });
  }
  return Object.freeze({
    path: normalized,
    classification: rule.classification,
    treatment: rule.treatment,
    ruleId: rule.id,
    correlation: rule.correlation || null,
    capability: ctx.capability,
    purpose: ctx.purpose,
    destination: ctx.destination,
  });
}

function contentClass(value) {
  if (typeof value !== 'string') return 'C1';
  if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/i.test(value)) return 'C4';
  if (/\b(bearer)\s+\S+/i.test(value)) return 'C4';
  if (/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/.test(value)) return 'C4';
  if (/\bAIza[0-9A-Za-z_-]{30,}\b/.test(value)) return 'C4';
  if (/(password|senha|passwd|secret|token|api_?key|authorization|cookie|private_?key|client_?secret)\s*[:=]\s*[^\s,;&)]+/i.test(value)) return 'C4';
  if (/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/u.test(value)) return 'C3';
  if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(value) || /\b\d{4}[ -]\d{4}[ -]\d{4}[ -]\d{4}\b/.test(value)) return 'C3';
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      if (url.username || url.password) return 'C4';
      if ([...url.searchParams.keys()].some((key) => /token|secret|password|key|auth|session|cookie/i.test(key))) return 'C4';
      if (url.search || url.hash || url.pathname !== '/') return 'C2';
      return 'C2';
    } catch {
      return 'C2';
    }
  }
  if (/(^|\s)at\s+\S+:\d+:\d+/.test(value) || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value)) return 'C2';
  if (/\/(home|Users)\/[^/\s]+|\/data\/data\/com\.termux\/files\/home/i.test(value)) return 'C3';
  return 'C1';
}

function classifyValue(value, context = {}, options = {}) {
  const ctx = assertContext(context);
  const maxDepth = options.maxDepth ?? 6;
  const maxItems = options.maxItems ?? 50;
  const entries = [];

  function walk(current, path, depth) {
    if (depth > maxDepth) {
      entries.push({ path, classification: 'C5', treatment: 'quarantine-limit' });
      return 'C5';
    }
    const rule = path === '$'
      ? { path: '$', classification: null, treatment: 'aggregate-children', ruleId: 'container.root', capability: ctx.capability, purpose: ctx.purpose, destination: ctx.destination }
      : classifyField(path, ctx);
    if (current === null || current === undefined) {
      entries.push({ path, classification: 'C1', treatment: 'absence-metadata', ruleId: rule.ruleId });
      return 'C1';
    }
    if (typeof current !== 'object') {
      const redacted = isRedacted(current);
      const classification = redacted && rule.ruleId !== 'unknown.field'
        ? 'C1'
        : combine([rule.classification || 'C5', contentClass(current)]);
      entries.push({ path, classification, treatment: redacted ? 'redacted-metadata' : rule.treatment, ruleId: rule.ruleId });
      return classification;
    }
    if (Array.isArray(current)) {
      const classification = rule.classification === null ? null : rule.classification;
      if (classification) entries.push({ path, classification, treatment: rule.treatment, ruleId: rule.ruleId });
      let result = classification || 'C1';
      if (current.length > maxItems) {
        entries.push({ path: `${path}[]`, classification: 'C5', treatment: 'quarantine-limit' });
        result = combine([result, 'C5']);
      }
      current.slice(0, maxItems).forEach((item) => {
        result = combine([result, walk(item, `${path}[]`, depth + 1)]);
      });
      return result;
    }
    if (isObject(current)) {
      const classification = rule.classification === null ? null : rule.classification;
      if (classification) entries.push({ path, classification, treatment: rule.treatment, ruleId: rule.ruleId });
      let result = classification || 'C1';
      let keys;
      try { keys = Object.keys(current); } catch {
        entries.push({ path, classification: 'C5', treatment: 'unreadable', ruleId: 'unreadable.container' });
        return combine([result, 'C5']);
      }
      if (keys.length > maxItems) {
        entries.push({ path, classification: 'C5', treatment: 'quarantine-limit' });
        result = combine([result, 'C5']);
      }
      for (const key of keys.slice(0, maxItems)) {
        let item;
        try { item = current[key]; } catch {
          entries.push({ path: `${path}.${key}`, classification: 'C5', treatment: 'unreadable', ruleId: 'unreadable.field' });
          result = combine([result, 'C5']);
          continue;
        }
        result = combine([result, walk(item, `${path}.${key}`, depth + 1)]);
      }
      return result;
    }
    entries.push({ path, classification: 'C5', treatment: 'quarantine' });
    return 'C5';
  }

  let classification = walk(value, '$', 0);
  const groupPaths = new Map();
  for (const entry of entries) {
    if (entry.treatment === 'redacted-metadata') continue;
    const group = RULE_GROUPS[entry.ruleId];
    if (!group) continue;
    const paths = groupPaths.get(group) || new Set();
    paths.add(entry.path);
    groupPaths.set(group, paths);
  }
  for (const rule of COMBINATION_RULES) {
    const group = groupPaths.get(rule.group) || new Set();
    if (group.size < rule.minimum) continue;
    if (!rule.requires.every((required) => (groupPaths.get(required) || new Set()).size > 0)) continue;
    entries.push({ path: `$combination:${rule.id}`, classification: rule.classification, treatment: rule.treatment, ruleId: rule.id });
    classification = combine([classification, rule.classification]);
  }
  return Object.freeze({
    classification,
    entries: Object.freeze(entries.map((entry) => Object.freeze(entry))),
    context: Object.freeze(ctx),
  });
}

function destinationDecision(classification, destination) {
  if (!CLASSES.includes(classification)) throw new ClassificationError('invalid_classification', `unknown classification: ${String(classification)}`);
  if (!DESTINATIONS.includes(destination)) throw new ClassificationError('invalid_destination', `unknown destination: ${String(destination)}`);
  const decision = DESTINATION_POLICY[classification][destination];
  return Object.freeze({ classification, destination, decision, allowed: decision === 'allowed' });
}

function evaluatePurposeDestination({ purpose, destination, classification = 'C5', capability } = {}) {
  const base = {
    purpose: typeof purpose === 'string' ? purpose : 'unknown',
    destination: typeof destination === 'string' ? destination : 'unknown',
    classification: typeof classification === 'string' ? classification : 'C5',
  };
  if (!PURPOSES.includes(base.purpose)) {
    return Object.freeze({ ...base, matrixDecision: null, classDecision: null, capabilityDecision: null, decision: 'denied', allowed: false, reason: 'unknown_purpose', requirements: Object.freeze([]) });
  }
  if (!DESTINATIONS.includes(base.destination)) {
    return Object.freeze({ ...base, matrixDecision: null, classDecision: null, capabilityDecision: null, decision: 'denied', allowed: false, reason: 'unknown_destination', requirements: Object.freeze([]) });
  }
  if (!CLASSES.includes(base.classification)) {
    return Object.freeze({ ...base, matrixDecision: null, classDecision: null, capabilityDecision: null, decision: 'denied', allowed: false, reason: 'unknown_classification', requirements: Object.freeze([]) });
  }

  const matrixDecision = PURPOSE_DESTINATION_POLICY[base.purpose][base.destination];
  const requirements = [...(PURPOSE_DESTINATION_CONDITIONS[`${base.purpose}:${base.destination}`] || [])];
  const classPolicy = destinationDecision(base.classification, base.destination);
  const classDecision = classPolicy.decision;
  if (classDecision === 'conditional') {
    if (base.classification === 'C4' || base.classification === 'C5') {
      requirements.push(base.classification === 'C4' ? 'transient-use-only' : 'quarantine-inspection-only');
    } else if (base.classification === 'C3') {
      requirements.push('explicit-purpose-authorization', 'access-control', 'retention-defined');
    }
  }

  const rank = { allowed: 0, conditional: 1, denied: 2 };
  if (!Object.hasOwn(rank, matrixDecision) || !Object.hasOwn(rank, classDecision)) {
    return Object.freeze({
      ...base,
      matrixDecision,
      classDecision,
      capabilityDecision: null,
      decision: 'denied',
      allowed: false,
      reason: 'invalid_matrix_decision',
      requirements: Object.freeze([...new Set(requirements)]),
    });
  }
  let decision = rank[matrixDecision] >= rank[classDecision] ? matrixDecision : classDecision;
  let reason = decision === 'denied'
    ? (classDecision === 'denied' ? 'classification_destination_denied' : 'purpose_destination_denied')
    : decision === 'conditional'
      ? 'conditional_requirements_not_proven'
      : null;
  const capabilityDecision = capability === undefined
    ? null
    : capabilityPolicyDecision({ capability, purpose: base.purpose, destination: base.destination, classification: base.classification });
  if (capabilityDecision && !capabilityDecision.allowed) {
    decision = 'denied';
    reason = capabilityDecision.reason;
  }
  return Object.freeze({
    ...base,
    matrixDecision,
    classDecision,
    capabilityDecision,
    decision,
    allowed: decision === 'allowed',
    reason,
    requirements: Object.freeze([...new Set(requirements)]),
  });
}

function evaluateDestination(value, context = {}) {
  const ctx = assertContext(context);
  const classified = classifyValue(value, ctx);
  const decision = destinationDecision(classified.classification, ctx.destination);
  return Object.freeze({
    ...classified,
    destination: ctx.destination,
    destinationDecision: decision,
    allowed: decision.allowed,
    blocked: decision.decision === 'denied',
  });
}

function matrix(context = {}) {
  const ctx = assertContext(context);
  const rows = RULES.map((rule) => {
    const classification = rule.classification;
    return Object.freeze({
      field: rule.field,
      ruleId: rule.id,
      classification,
      capability: ctx.capability,
      purpose: ctx.purpose,
      destination: ctx.destination,
      treatment: rule.treatment,
      destinationDecision: classification === null ? null : destinationDecision(classification, ctx.destination).decision,
    });
  });
  for (const rule of COMBINATION_RULES) {
    rows.push(Object.freeze({
      field: `$.combination:${rule.id}`,
      ruleId: rule.id,
      classification: rule.classification,
      capability: ctx.capability,
      purpose: ctx.purpose,
      destination: ctx.destination,
      treatment: rule.treatment,
      destinationDecision: destinationDecision(rule.classification, ctx.destination).decision,
    }));
  }
  return Object.freeze(rows);
}

module.exports = {
  CLASSES,
  CLASS_RANK,
  DESTINATIONS,
  PURPOSES,
  DESTINATION_POLICY,
  PURPOSE_DESTINATION_POLICY,
  PURPOSE_DESTINATION_CONDITIONS,
  CAPABILITY_POLICIES,
  ClassificationError,
  combine,
  classifyField,
  classifyValue,
  destinationDecision,
  capabilityPolicyDecision,
  evaluatePurposeDestination,
  evaluateDestination,
  matrix,
};
