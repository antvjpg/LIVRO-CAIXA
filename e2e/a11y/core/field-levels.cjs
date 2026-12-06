'use strict';

const FIELD_LEVELS = Object.freeze({
  MUST: Object.freeze([
    'contractVersion',
    'requestId',
    'execution',
    'target',
    'scenario.id',
    'viewport.width',
    'viewport.height',
    'profile.mode',
    'capability.id',
  ]),
  SHOULD: Object.freeze([
    'target.scope',
    'scenario.description',
    'scenario.interactions',
    'viewport.deviceScaleFactor',
    'theme',
    'accessibilityScope',
    'configuration',
    'startedAt',
    'endedAt',
    'duration',
    'owner',
  ]),
  FUTURE: Object.freeze([
    'executionId',
    'evidenceId',
    'multi-target',
    'generic-setup-teardown',
    'browser-object-persistence',
    'telemetry',
    'extensions',
  ]),
});

const EXTENSION_REQUIREMENTS = Object.freeze([
  'useCase',
  'consumer',
  'producer',
  'source',
  'doesNotDuplicate',
  'semanticsDefined',
  'ignorable',
  'hasExample',
  'hasTestCriterion',
  'noSecondInfrastructure',
]);

function levelOf(field) {
  for (const level of ['MUST', 'SHOULD', 'FUTURE']) {
    if (FIELD_LEVELS[level].includes(field)) return level;
  }
  return null;
}

function evaluateExtension(criteria = {}) {
  const missing = EXTENSION_REQUIREMENTS.filter((key) => criteria[key] !== true);
  const weakensInvariants = criteria.weakensInvariants === true;
  const accepted = missing.length === 0 && !weakensInvariants;
  const reasons = missing.map((key) => `missing:${key}`);
  if (weakensInvariants) reasons.push('weakens_invariants');
  return Object.freeze({ accepted, reasons: Object.freeze(reasons) });
}

module.exports = { FIELD_LEVELS, EXTENSION_REQUIREMENTS, levelOf, evaluateExtension };
