'use strict';

const CLASSES = Object.freeze(['C0', 'C1', 'C2', 'C3', 'C4', 'C5']);
const DESTINATIONS = Object.freeze(['memory-only', 'local-private', 'ci-cache', 'log', 'attachment', 'export', 'public']);
const PURPOSES = Object.freeze(['record', 'error-summary', 'console-event', 'report', 'evidence-manifest', 'export']);
const POLICY_VERSION = 'b6/1';
const SUPPORTED_POLICY_VERSIONS = new Set([POLICY_VERSION]);
const RETENTION_POLICY_VERSION = 'B6-RETENTION-1.0.0';

const DESTINATION_POLICY = Object.freeze({
  C0: Object.freeze({ 'memory-only': 'allowed', 'local-private': 'allowed', 'ci-cache': 'allowed', log: 'allowed', attachment: 'allowed', export: 'allowed', public: 'allowed' }),
  C1: Object.freeze({ 'memory-only': 'allowed', 'local-private': 'conditional', 'ci-cache': 'conditional', log: 'conditional', attachment: 'conditional', export: 'conditional', public: 'conditional' }),
  C2: Object.freeze({ 'memory-only': 'allowed', 'local-private': 'conditional', 'ci-cache': 'conditional', log: 'conditional', attachment: 'conditional', export: 'conditional', public: 'denied' }),
  C3: Object.freeze({ 'memory-only': 'conditional', 'local-private': 'conditional', 'ci-cache': 'denied', log: 'denied', attachment: 'denied', export: 'denied', public: 'denied' }),
  C4: Object.freeze({ 'memory-only': 'conditional', 'local-private': 'denied', 'ci-cache': 'denied', log: 'denied', attachment: 'denied', export: 'denied', public: 'denied' }),
  C5: Object.freeze({ 'memory-only': 'conditional', 'local-private': 'denied', 'ci-cache': 'denied', log: 'denied', attachment: 'denied', export: 'denied', public: 'denied' }),
});

/* C07 aprovado em 10/12/2026: única capability autorizada nesta versão.
   Finalidades, destinos por finalidade, teto de classificação e política de
   rota vêm da aprovação registrada na página B6 do Notion. */
const CAPABILITY_POLICIES = Object.freeze({
  collectAccessibility: Object.freeze({
    configurationValues: Object.freeze([]),
    extensionNamespaces: Object.freeze([]),
    purposes: Object.freeze(['record', 'error-summary', 'evidence-manifest', 'report']),
    destinationsByPurpose: Object.freeze({
      record: Object.freeze(['memory-only', 'local-private']),
      'error-summary': Object.freeze(['memory-only', 'local-private']),
      'evidence-manifest': Object.freeze(['memory-only', 'local-private']),
      report: Object.freeze(['local-private']),
    }),
    maximumClassification: 'C2',
    routePolicyEnabled: false,
  }),
});

/* C16 aprovado em 10/12/2026: registry inicial contém somente a política C07
   acima. Versão imutável, sem capability adicional e sem publicação habilitada. */
const POLICY_REGISTRY = Object.freeze({
  [POLICY_VERSION]: Object.freeze({
    version: POLICY_VERSION,
    status: 'active',
    owner: 'proprietário do projeto LIVRO-CAIXA',
    justification: 'Aprovação C07 de 10/12/2026 sob delegação explícita do proprietário; escopo restrito à collectAccessibility, sem publicação/exportação.',
    effectiveAt: '2026-12-10',
    capabilities: Object.freeze(Object.keys(CAPABILITY_POLICIES)),
    destinations: Object.freeze(['memory-only', 'local-private']),
    deniedDestinations: Object.freeze(['ci-cache', 'log', 'attachment', 'export', 'public']),
    classes: Object.freeze(['C0', 'C1', 'C2']),
    maximumClassification: 'C2',
    routePolicyEnabled: false,
    reviewEvidence: Object.freeze(['página B6 do Notion, decisões de 10/12/2026', 'revisão independente pendente', 'aceite final pendente']),
  }),
});

function isSupportedPolicyVersion(value) {
  return typeof value === 'string' && SUPPORTED_POLICY_VERSIONS.has(value);
}

function capabilityPolicy(capability) {
  if (typeof capability !== 'string' || capability === '') return null;
  return Object.prototype.hasOwnProperty.call(CAPABILITY_POLICIES, capability) ? CAPABILITY_POLICIES[capability] : null;
}

function policyRegistryEntry(version = POLICY_VERSION) {
  return Object.prototype.hasOwnProperty.call(POLICY_REGISTRY, version) ? POLICY_REGISTRY[version] : null;
}

module.exports = {
  CLASSES,
  DESTINATIONS,
  PURPOSES,
  POLICY_VERSION,
  SUPPORTED_POLICY_VERSIONS,
  RETENTION_POLICY_VERSION,
  DESTINATION_POLICY,
  CAPABILITY_POLICIES,
  POLICY_REGISTRY,
  isSupportedPolicyVersion,
  capabilityPolicy,
  policyRegistryEntry,
};
