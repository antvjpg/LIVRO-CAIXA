'use strict';

const CLASSES = Object.freeze(['C0', 'C1', 'C2', 'C3', 'C4', 'C5']);
const CLASS_RANK = Object.freeze({ C0: 0, C1: 1, C2: 2, C3: 3, C4: 4, C5: 5 });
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
    outputTypes: Object.freeze({
      record: 'a11y-record',
      'error-summary': 'error-summary',
      'evidence-manifest': 'evidence-manifest',
      report: 'derived-report',
    }),
  }),
});

/* C16 aprovado em 10/12/2026: registry inicial contém somente a política C07
   acima. Versão imutável, sem capability adicional e sem publicação habilitada. */
const POLICY_REGISTRY = Object.freeze({
  [POLICY_VERSION]: Object.freeze({
    version: POLICY_VERSION,
    status: 'active',
    owner: 'proprietário do projeto LIVRO-CAIXA',
    justification: 'Aprovação C07 de 10/12/2026 (registro original: "sob delegação explícita do proprietário"); ressalva de 11/12/2026: não há mensagem literal da delegação nas fontes disponíveis, devendo ser lida como proposta técnica aprovada pelo assistente (registro-correcoes.md:474). Escopo restrito à collectAccessibility, sem publicação/exportação.',
    effectiveAt: '2026-12-10',
    capabilities: Object.freeze(Object.keys(CAPABILITY_POLICIES)),
    destinations: Object.freeze(['memory-only', 'local-private']),
    deniedDestinations: Object.freeze(['ci-cache', 'log', 'attachment', 'export', 'public']),
    classes: Object.freeze(['C0', 'C1', 'C2']),
    maximumClassification: 'C2',
    routePolicyEnabled: false,
    reviewEvidence: Object.freeze(['página B6 do Notion, decisões de 10/12/2026', 'revisão independente pendente', 'aceite final pendente']),
    /* Exceção delimitada autorizada pelo proprietário em 11/12/2026: publica
       somente as evidências minimizadas da execução A11Y no GitHub Actions.
       Não adiciona destino ao vocabulário geral nem habilita export/publicação. */
    ciArtifactException: Object.freeze({
      destination: 'github-actions-artifact',
      scope: 'a11y-runtime-evidence',
      files: Object.freeze(['proveniencia/minimization-manifest.json', 'axe-summary.json']),
      maxRetentionDays: 30,
      workflow: '.github/workflows/a11y.yml',
      authorizedBy: 'proprietário do projeto LIVRO-CAIXA',
      authorizedAt: '2026-12-11',
      note: 'Exceção delimitada; não habilita exportação ou publicação geral.',
    }),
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

function capabilityOutputType(capability, purpose) {
  const policy = capabilityPolicy(capability);
  if (!policy || !Object.prototype.hasOwnProperty.call(policy.outputTypes, purpose)) return null;
  return policy.outputTypes[purpose];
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

module.exports = {
  CLASSES,
  CLASS_RANK,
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
  capabilityOutputType,
  capabilityPolicyDecision,
  policyRegistryEntry,
};
