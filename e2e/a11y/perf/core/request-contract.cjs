'use strict';

/* C.O.D.E. PERF Alpha-01 — contrato do request.
 *
 * Valida o request antes de qualquer coleta. Regras herdadas do padrão A11Y:
 * campos desconhecidos são recusados, URLs são http(s) sem credenciais e sem
 * query/fragmento, configuration nunca aceita chave sensível, e capability
 * fora da allowlist nunca chega em collect.
 *
 * A allowlist de capability é local ao módulo ('fake', 'cdp') porque o
 * vocabulário de policy compartilhado (e2e/helpers/policy-vocabulary.cjs)
 * ainda não possui entrada de performance. Nenhuma métrica é interpretada
 * aqui: thresholds são apenas validados como números; o adapter os avalia
 * descritivamente (core/thresholds.cjs) sem classificar PASS/FAIL.
 *
 * `target.kind: 'route'` é recusado neste contrato (target_route_not_supported)
 * enquanto não existir resolução de `reference` para URL: o adapter CDP navega
 * por `target.url` e aceitar route aqui faria o pedido falhar só na coleta.
 */

const { SUPPORTED_CONTRACT_VERSIONS } = require('./versions.cjs');
const { isObject, isNonEmptyString } = require('./shared.cjs');
const { isSensitiveKey } = require('../../../helpers/api.cjs').sanitize;

const RUN_ID_CI = /^\d+$/;
const RUN_ID_LOCAL = /^local-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const EXTENSION_NAMESPACE = /^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$/;
const AUTHORIZED_EXTENSION_NAMESPACES = new Set();

/* Dimensões que o shape de performance sabe representar.
   'longtask' popula component.longTasks; 'resource' popula performance.resource
   (Resource Timing, extensão aditiva); 'trace' popula performance.trace
   (agregação incremental do Tracing, nunca o trace cru); 'memory' popula o
   campo opcional performance.memory (extensão aditiva,
   CHANGE_CLASSIFICATION optional_field). */
const PERFORMANCE_DIMENSIONS = Object.freeze(['component', 'animation', 'longtask', 'paint', 'resource', 'trace', 'memory']);

const PERF_CAPABILITY_POLICIES = Object.freeze({
  fake: Object.freeze({
    configurationValues: Object.freeze(['reducedMotion', 'sampleIntervalMs', 'cpuThrottlingRate']),
    extensionNamespaces: Object.freeze([]),
  }),
  cdp: Object.freeze({
    configurationValues: Object.freeze(['reducedMotion', 'sampleIntervalMs', 'cpuThrottlingRate']),
    extensionNamespaces: Object.freeze([]),
  }),
});

const TOP_LEVEL_FIELDS = [
  'contractVersion', 'requestId', 'execution', 'target', 'scenario', 'viewport',
  'profile', 'capability', 'configuration', 'theme', 'performanceScope', 'extensions',
];

const THRESHOLD_KEYS = Object.freeze([
  'maxComponentMs', 'maxLongTaskMs', 'maxDroppedFrames', 'minFps', 'maxFrameMs',
]);

function isPositiveInteger(value) {
  return Number.isInteger(value) && value > 0;
}

function isPositiveNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function unknownKeys(object, allowed, path, add) {
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) add(`${path}.${key}`, 'field_unknown');
  }
}

function parseHttpUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, code: 'url_invalid' };
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { ok: false, code: 'url_protocol_invalid' };
  if (url.username || url.password) return { ok: false, code: 'url_has_credentials' };
  return { ok: true, origin: url.origin };
}

const CONFIG_VALUE_MAX_STRING = 200;
const CONFIG_VALUE_MAX_DEPTH = 4;
const CONFIG_VALUE_MAX_KEYS = 20;

function validateConfigurationValues(values, add, allowedKeys = []) {
  const allowed = new Set(allowedKeys);
  const walk = (value, path, depth) => {
    if (depth > CONFIG_VALUE_MAX_DEPTH) { add(path, 'configuration_value_too_deep'); return; }
    if (typeof value === 'string') {
      if (value.length > CONFIG_VALUE_MAX_STRING) add(path, 'configuration_value_too_long');
      if (/^https?:\/\//i.test(value)) {
        const parsed = parseHttpUrl(value);
        if (!parsed.ok) add(path, parsed.code);
        else {
          const url = new URL(value);
          if (url.search || url.hash) add(path, 'configuration_url_has_query_or_fragment');
        }
      }
      return;
    }
    if (typeof value === 'number' || typeof value === 'boolean' || value === null) return;
    if (Array.isArray(value)) { value.forEach((item, index) => walk(item, `${path}[${index}]`, depth + 1)); return; }
    if (isObject(value)) {
      const keys = Object.keys(value);
      if (keys.length > CONFIG_VALUE_MAX_KEYS) add(path, 'configuration_value_too_many_keys');
      for (const key of keys) {
        if (isSensitiveKey(key)) {
          add(`${path}.${key}`, 'configuration_value_sensitive_key');
          continue;
        }
        if (!allowed.has(key)) add(`${path}.${key}`, 'configuration_value_key_not_allowed');
        walk(value[key], `${path}.${key}`, depth + 1);
      }
      return;
    }
    add(path, 'configuration_value_type_invalid');
  };
  walk(values, 'configuration.values', 0);

  if (!isObject(values)) return;
  if (values.reducedMotion !== undefined
    && ![true, false, 'reduce', 'no-preference'].includes(values.reducedMotion)) {
    add('configuration.values.reducedMotion', 'reduced_motion_invalid');
  }
  if (values.sampleIntervalMs !== undefined && !isPositiveNumber(values.sampleIntervalMs)) {
    add('configuration.values.sampleIntervalMs', 'sample_interval_invalid');
  }
  if (values.cpuThrottlingRate !== undefined
    && !(isPositiveNumber(values.cpuThrottlingRate) && values.cpuThrottlingRate >= 1 && values.cpuThrottlingRate <= 20)) {
    add('configuration.values.cpuThrottlingRate', 'cpu_throttling_invalid');
  }
}

function validateTarget(target, add) {
  if (!isObject(target)) {
    add('target', 'target_missing');
    return;
  }
  const kinds = ['page', 'route', 'state'];
  if (!kinds.includes(target.kind)) add('target.kind', 'target_kind_invalid');

  let origin = null;
  if (!isNonEmptyString(target.origin)) {
    add('target.origin', 'origin_missing');
  } else {
    const parsed = parseHttpUrl(target.origin);
    if (!parsed.ok) {
      add('target.origin', parsed.code);
    } else {
      const raw = new URL(target.origin);
      if (raw.pathname !== '/' || raw.search !== '' || raw.hash !== '') add('target.origin', 'origin_has_path');
      else origin = parsed.origin;
    }
  }

  if (target.kind === 'route') {
    /* O adapter CDP exige target.url para navegar; enquanto não houver
       resolução de `reference` para URL, `route` é recusada no contrato em
       vez de passar na validação e falhar somente durante a coleta. */
    add('target.kind', 'target_route_not_supported');
    if (!isNonEmptyString(target.reference)) add('target.reference', 'target_reference_missing');
    if (target.url !== undefined) add('target.url', 'target_url_not_allowed');
  } else if (kinds.includes(target.kind)) {
    if (!isNonEmptyString(target.url)) {
      add('target.url', 'target_url_missing');
    } else {
      const parsed = parseHttpUrl(target.url);
      if (!parsed.ok) {
        add('target.url', parsed.code);
      } else {
        if (origin !== null && parsed.origin !== origin) add('target.url', 'target_origin_mismatch');
        const url = new URL(target.url);
        if (url.search || url.hash) add('target.url', 'target_url_has_query_or_fragment');
      }
    }
  }

  if (target.scope !== undefined) {
    if (!isObject(target.scope)) {
      add('target.scope', 'target_scope_invalid');
    } else {
      if (target.scope.scopeSelector !== undefined && !isNonEmptyString(target.scope.scopeSelector)) {
        add('target.scope.scopeSelector', 'scope_selector_invalid');
      }
      unknownKeys(target.scope, ['scopeSelector'], 'target.scope', add);
    }
  }
  unknownKeys(target, ['kind', 'origin', 'url', 'reference', 'scope'], 'target', add);
}

function validateScenario(scenario, add) {
  if (!isObject(scenario)) {
    add('scenario', 'scenario_missing');
    return;
  }
  if (!isNonEmptyString(scenario.id)) add('scenario.id', 'scenario_id_missing');
  if (scenario.description !== undefined && typeof scenario.description !== 'string') {
    add('scenario.description', 'scenario_description_invalid');
  }
  for (const key of ['setupRef', 'teardownRef', 'evidenceRef']) {
    if (scenario[key] !== undefined && !isNonEmptyString(scenario[key])) add(`scenario.${key}`, `${key}_invalid`);
  }
  if (scenario.interactions !== undefined) {
    if (!Array.isArray(scenario.interactions)) {
      add('scenario.interactions', 'interactions_invalid');
    } else {
      scenario.interactions.forEach((item, i) => {
        if (!isObject(item) || !isNonEmptyString(item.id) || !isNonEmptyString(item.ref)) {
          add(`scenario.interactions[${i}]`, 'interaction_invalid');
        }
      });
    }
  }
  unknownKeys(scenario, ['id', 'description', 'interactions', 'setupRef', 'teardownRef', 'evidenceRef'], 'scenario', add);
}

function validateViewport(viewport, add) {
  if (!isObject(viewport)) {
    add('viewport', 'viewport_missing');
    return;
  }
  if (!isPositiveInteger(viewport.width)) add('viewport.width', 'viewport_width_invalid');
  if (!isPositiveInteger(viewport.height)) add('viewport.height', 'viewport_height_invalid');
  if (viewport.deviceScaleFactor !== undefined && !isPositiveNumber(viewport.deviceScaleFactor)) {
    add('viewport.deviceScaleFactor', 'device_scale_factor_invalid');
  }
  for (const key of ['isMobile', 'hasTouch']) {
    if (viewport[key] !== undefined && typeof viewport[key] !== 'boolean') add(`viewport.${key}`, `${key}_invalid`);
  }
  if (viewport.orientation !== undefined && !['portrait', 'landscape'].includes(viewport.orientation)) {
    add('viewport.orientation', 'orientation_invalid');
  }
  unknownKeys(viewport, ['width', 'height', 'deviceScaleFactor', 'isMobile', 'hasTouch', 'orientation'], 'viewport', add);
}

function validateProfile(profile, add) {
  if (!isObject(profile)) {
    add('profile', 'profile_missing');
    return;
  }
  if (!['public', 'authenticated'].includes(profile.mode)) add('profile.mode', 'profile_mode_invalid');
  if (profile.optIn !== undefined && typeof profile.optIn !== 'boolean') add('profile.optIn', 'profile_opt_in_invalid');
  if (profile.sessionRef !== undefined && !isNonEmptyString(profile.sessionRef)) {
    add('profile.sessionRef', 'profile_session_ref_invalid');
  }
  for (const key of ['sessionOwner', 'source']) {
    if (profile[key] !== undefined && !isNonEmptyString(profile[key])) add(`profile.${key}`, `profile_${key}_invalid`);
  }
  if (profile.invalidSession !== undefined && profile.invalidSession !== 'fail') {
    add('profile.invalidSession', 'invalid_session_policy_not_fail');
  }
  if (profile.mode === 'authenticated') {
    if (profile.optIn !== true) add('profile.optIn', 'authenticated_requires_opt_in');
    if (!isNonEmptyString(profile.sessionRef)) add('profile.sessionRef', 'authenticated_requires_session_ref');
    if (!isNonEmptyString(profile.sessionOwner)) add('profile.sessionOwner', 'authenticated_requires_session_owner');
    if (!isNonEmptyString(profile.source)) add('profile.source', 'authenticated_requires_source');
    if (profile.invalidSession !== 'fail') add('profile.invalidSession', 'authenticated_requires_invalid_session_fail');
  }
  unknownKeys(profile, ['mode', 'optIn', 'sessionRef', 'sessionOwner', 'source', 'invalidSession'], 'profile', add);
}

/* performanceScope pede o que medir e onde; thresholds orientam o relatório
   e nunca são copiados para o shape de performance. */
function validatePerformanceScope(scope, add) {
  if (!isObject(scope)) {
    add('performanceScope', 'performance_scope_invalid');
    return;
  }
  if (scope.dimensions !== undefined) {
    if (!Array.isArray(scope.dimensions) || scope.dimensions.length === 0) {
      add('performanceScope.dimensions', 'dimensions_invalid');
    } else {
      const seen = new Set();
      scope.dimensions.forEach((dimension, i) => {
        if (!PERFORMANCE_DIMENSIONS.includes(dimension)) add(`performanceScope.dimensions[${i}]`, 'dimension_not_allowed');
        else if (seen.has(dimension)) add(`performanceScope.dimensions[${i}]`, 'dimension_duplicated');
        else seen.add(dimension);
      });
    }
  }
  if (scope.targets !== undefined) {
    if (!Array.isArray(scope.targets) || scope.targets.length === 0) {
      add('performanceScope.targets', 'targets_invalid');
    } else {
      scope.targets.forEach((target, i) => {
        if (!isObject(target)) {
          add(`performanceScope.targets[${i}]`, 'target_invalid');
          return;
        }
        const hasSelector = isNonEmptyString(target.selector);
        const hasPanelId = isNonEmptyString(target.panelId);
        if (!hasSelector && !hasPanelId) add(`performanceScope.targets[${i}]`, 'target_selector_or_panel_required');
        if (target.selector !== undefined && !hasSelector) add(`performanceScope.targets[${i}].selector`, 'selector_invalid');
        if (target.panelId !== undefined && !hasPanelId) add(`performanceScope.targets[${i}].panelId`, 'panel_id_invalid');
        unknownKeys(target, ['selector', 'panelId'], `performanceScope.targets[${i}]`, add);
      });
    }
  }
  if (scope.thresholds !== undefined) {
    if (!isObject(scope.thresholds)) {
      add('performanceScope.thresholds', 'thresholds_invalid');
    } else {
      for (const [key, value] of Object.entries(scope.thresholds)) {
        if (!THRESHOLD_KEYS.includes(key)) add(`performanceScope.thresholds.${key}`, 'threshold_not_allowed');
        else if (!isPositiveNumber(value)) add(`performanceScope.thresholds.${key}`, 'threshold_invalid');
      }
    }
  }
  unknownKeys(scope, ['dimensions', 'targets', 'thresholds'], 'performanceScope', add);
}

function validateRequest(request) {
  const errors = [];
  const add = (path, code) => errors.push({ path, code });
  let capabilityPolicy = null;

  if (!isObject(request)) {
    add('$', 'request_not_object');
    return { ok: false, errors };
  }

  unknownKeys(request, TOP_LEVEL_FIELDS, '$', add);

  if (!isNonEmptyString(request.contractVersion)) add('contractVersion', 'contract_version_missing');
  else if (!SUPPORTED_CONTRACT_VERSIONS.has(request.contractVersion)) add('contractVersion', 'contract_version_unknown');

  if (!isNonEmptyString(request.requestId)) add('requestId', 'request_id_invalid');

  if (!isObject(request.execution)) {
    add('execution', 'execution_missing');
  } else {
    const { runId, runAttempt, workflowId } = request.execution;
    if (!isNonEmptyString(runId) || !(RUN_ID_CI.test(runId) || RUN_ID_LOCAL.test(runId))) add('execution.runId', 'run_id_invalid');
    if (!isPositiveInteger(runAttempt)) add('execution.runAttempt', 'run_attempt_invalid');
    if (!isNonEmptyString(workflowId)) add('execution.workflowId', 'workflow_id_invalid');
    unknownKeys(request.execution, ['runId', 'runAttempt', 'workflowId'], 'execution', add);
  }

  validateTarget(request.target, add);
  validateScenario(request.scenario, add);
  validateViewport(request.viewport, add);
  validateProfile(request.profile, add);

  if (!isObject(request.capability) || !isNonEmptyString(request.capability.id)) {
    add('capability.id', 'capability_id_invalid');
  } else {
    unknownKeys(request.capability, ['id'], 'capability', add);
    capabilityPolicy = PERF_CAPABILITY_POLICIES[request.capability.id] || null;
    if (!capabilityPolicy) add('capability.id', 'capability_not_allowed');
  }

  if (request.configuration !== undefined) {
    const config = request.configuration;
    if (!isObject(config)) {
      add('configuration', 'configuration_invalid');
    } else {
      if (config.values !== undefined && !isObject(config.values)) add('configuration.values', 'configuration_values_invalid');
      else if (isObject(config.values)) validateConfigurationValues(config.values, add, capabilityPolicy ? capabilityPolicy.configurationValues : []);
      for (const key of ['source', 'resolution', 'effectiveConfigRef']) {
        if (config[key] !== undefined && !isNonEmptyString(config[key])) add(`configuration.${key}`, `configuration_${key}_invalid`);
      }
      unknownKeys(config, ['values', 'source', 'resolution', 'effectiveConfigRef'], 'configuration', add);
    }
  }

  if (request.theme !== undefined) {
    const theme = request.theme;
    if (!isObject(theme)) {
      add('theme', 'theme_invalid');
    } else {
      if (!['light', 'dark', 'system', 'custom'].includes(theme.mode)) add('theme.mode', 'theme_mode_invalid');
      if (theme.mode === 'custom' && !isNonEmptyString(theme.ref)) add('theme.ref', 'theme_ref_required');
      unknownKeys(theme, ['mode', 'ref'], 'theme', add);
    }
  }

  if (request.performanceScope !== undefined) {
    validatePerformanceScope(request.performanceScope, add);
  }

  if (request.extensions !== undefined) {
    if (!isObject(request.extensions)) {
      add('extensions', 'extensions_invalid');
    } else {
      for (const key of Object.keys(request.extensions)) {
        if (!EXTENSION_NAMESPACE.test(key)) add(`extensions.${key}`, 'extension_namespace_invalid');
        else {
          const namespace = key.split('.')[0];
          if (!AUTHORIZED_EXTENSION_NAMESPACES.has(namespace) || !capabilityPolicy || !capabilityPolicy.extensionNamespaces.includes(namespace)) {
            add(`extensions.${key}`, 'extension_namespace_not_authorized');
          }
        }
      }
    }
  }

  return errors.length ? { ok: false, errors } : { ok: true };
}

module.exports = {
  validateRequest,
  SUPPORTED_CONTRACT_VERSIONS,
  AUTHORIZED_EXTENSION_NAMESPACES,
  PERF_CAPABILITY_POLICIES,
  PERFORMANCE_DIMENSIONS,
  THRESHOLD_KEYS,
};
