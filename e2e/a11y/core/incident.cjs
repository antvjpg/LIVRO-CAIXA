'use strict';

const { CLASSES } = require('../../helpers/api.cjs').policyVocabulary;

/* B6/C14 aprovado em 10/12/2026: fluxo de incidente e exceção.
 *
 * Incidente: detectar → bloquear → quarentena → preservar evidência mínima →
 * revogar autorização afetada → corrigir → revalidar independentemente →
 * registrar encerramento. Nenhuma etapa pode ser pulada; estado desconhecido,
 * conflito ou evidência insuficiente mantém bloqueio.
 */

const INCIDENT_STEPS = Object.freeze([
  'detected',
  'blocked',
  'quarantined',
  'evidence-preserved',
  'authorization-revoked',
  'corrected',
  'revalidated',
  'closed',
]);

const EXCEPTION_STATUSES = Object.freeze(['requested', 'approved', 'rejected', 'conflict']);

class IncidentError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'IncidentError';
    this.code = code;
  }
}

function nonEmpty(value, field) {
  if (typeof value !== 'string' || value.trim() === '') throw new IncidentError(`invalid_${field}`, `${field} must be a non-empty string`);
  return value;
}

function instant(value, field) {
  if (typeof value !== 'string'
    || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
    || Number.isNaN(Date.parse(value))) {
    throw new IncidentError(`invalid_${field}`, `${field} must be an ISO instant`);
  }
  return value;
}

function createIncident({ id, detectedAt, actor, reason } = {}) {
  nonEmpty(id, 'id');
  instant(detectedAt, 'detectedAt');
  nonEmpty(actor, 'actor');
  nonEmpty(reason, 'reason');
  return Object.freeze({
    id,
    state: 'open',
    blocked: true,
    detectedAt,
    detector: actor,
    reason,
    steps: Object.freeze(['detected']),
    history: Object.freeze([Object.freeze({ step: 'detected', actor, at: detectedAt, reason })]),
  });
}

function assertIncident(incident) {
  if (!incident || typeof incident !== 'object' || Array.isArray(incident)
    || !Object.prototype.hasOwnProperty.call(incident, 'state')
    || !Array.isArray(incident.steps) || !Array.isArray(incident.history)
    || incident.steps.length === 0 || incident.steps.length !== incident.history.length
    || incident.steps.some((step, index) => step !== INCIDENT_STEPS[index])) {
    throw new IncidentError('invalid_incident', 'incident state and ordered history are required');
  }
  const lastStep = incident.steps[incident.steps.length - 1];
  const expectedState = lastStep === 'detected' ? 'open' : lastStep === 'closed' ? 'closed' : 'contained';
  if (incident.state !== expectedState || incident.blocked !== (lastStep !== 'closed')) {
    throw new IncidentError('invalid_incident', 'incident state does not match its recorded steps');
  }
  return incident;
}

function advanceIncident(incident, { step, actor, at, evidenceRef, revokedRef, reviewerId } = {}) {
  assertIncident(incident);
  if (incident.state === 'closed') throw new IncidentError('incident_closed', 'incident is already closed');
  nonEmpty(step, 'step');
  nonEmpty(actor, 'actor');
  instant(at, 'at');
  const expected = INCIDENT_STEPS[incident.steps.length];
  if (step !== expected) throw new IncidentError('step_out_of_order', `expected ${expected}, received ${step}`);
  if (step === 'evidence-preserved') nonEmpty(evidenceRef, 'evidenceRef');
  if (step === 'authorization-revoked') nonEmpty(revokedRef, 'revokedRef');
  if (step === 'revalidated') {
    nonEmpty(reviewerId, 'reviewerId');
    if (reviewerId === incident.detector || reviewerId === actor) {
      throw new IncidentError('reviewer_not_independent', 'revalidation requires an independent reviewer');
    }
  }
  const entry = Object.freeze({ step, actor, at, evidenceRef: evidenceRef || null, revokedRef: revokedRef || null, reviewerId: reviewerId || null });
  const steps = Object.freeze([...incident.steps, step]);
  const closed = step === 'closed';
  return Object.freeze({
    ...incident,
    state: closed ? 'closed' : 'contained',
    blocked: !closed,
    steps,
    history: Object.freeze([...incident.history, entry]),
  });
}

const EXCEPTION_DENIED_CLASSES = new Set(['C4', 'C5']);

/* Q12 decisão 2 (13/12/2026): validade padrão de até 30 dias; acima disso
 * exige justificativa registrada. Não é teto absoluto. */
const MAX_DEFAULT_VALIDITY_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

function requestException({
  id, requester, reviewer, approver, justification, scope, purpose, destination,
  classification, expiresAt, evidenceRef, rollbackPlan, validityJustification, substituteApprover = null, agora = Date.now(),
} = {}) {
  nonEmpty(id, 'id');
  nonEmpty(requester, 'requester');
  nonEmpty(reviewer, 'reviewer');
  nonEmpty(approver, 'approver');
  nonEmpty(justification, 'justification');
  nonEmpty(scope, 'scope');
  nonEmpty(purpose, 'purpose');
  nonEmpty(destination, 'destination');
  nonEmpty(evidenceRef, 'evidenceRef');
  nonEmpty(rollbackPlan, 'rollbackPlan');
  instant(expiresAt, 'expiresAt');
  if (!CLASSES.includes(classification)) throw new IncidentError('invalid_classification', 'classification must be a supported class');
  if (typeof agora !== 'number' || !Number.isFinite(agora)) throw new IncidentError('invalid_now', 'agora must be a finite timestamp');
  if (new Set([requester, reviewer, approver]).size !== 3) throw new IncidentError('roles_not_independent', 'requester, reviewer and approver must be distinct');
  /* Q12 decisão 4: substituto só vale se predesignado e independente dos demais papéis. */
  if (substituteApprover !== null) {
    nonEmpty(substituteApprover, 'substituteApprover');
    if (new Set([requester, reviewer, approver, substituteApprover]).size !== 4) {
      throw new IncidentError('substitute_not_independent', 'substitute approver must be distinct from the other roles');
    }
  }
  if (EXCEPTION_DENIED_CLASSES.has(classification)) throw new IncidentError('exception_class_denied', 'exception never allows C4/C5');
  if (Date.parse(expiresAt) <= Number(agora)) throw new IncidentError('exception_expired', 'exception is already expired');
  const validityMs = Date.parse(expiresAt) - Number(agora);
  const validityDays = Math.ceil(validityMs / DAY_MS);
  const hasValidityJustification = typeof validityJustification === 'string' && validityJustification.trim() !== '';
  if (validityDays > MAX_DEFAULT_VALIDITY_DAYS && !hasValidityJustification) {
    throw new IncidentError('validity_justification_required', 'validity above 30 days requires a recorded justification');
  }
  return Object.freeze({
    id,
    status: 'requested',
    requester,
    reviewer,
    approver,
    justification,
    scope,
    purpose,
    destination,
    classification,
    expiresAt,
    validityDays,
    validityJustification: hasValidityJustification ? validityJustification : null,
    substituteApprover,
    evidenceRef,
    rollbackPlan,
    review: null,
    decision: null,
  });
}

function registerReview(exception, { reviewer, decision, at, reason } = {}) {
  if (!exception || !EXCEPTION_STATUSES.includes(exception.status)) throw new IncidentError('invalid_exception', 'invalid exception');
  if (exception.review) throw new IncidentError('review_already_recorded', 'reviewer opinion is immutable');
  if (exception.status === 'rejected' || exception.status === 'conflict') throw new IncidentError('terminal_state', 'terminal exception cannot be reviewed for approval');
  nonEmpty(reviewer, 'reviewer');
  instant(at, 'at');
  if (reviewer !== exception.reviewer) throw new IncidentError('not_reviewer', 'only the designated reviewer can issue the opinion');
  if (!['approved', 'rejected', 'conflict'].includes(decision)) throw new IncidentError('invalid_review', 'review must be approved, rejected or conflict');
  if (decision !== 'approved') nonEmpty(reason, 'reason');
  return Object.freeze({
    ...exception,
    status: decision === 'approved' ? exception.status : decision,
    review: Object.freeze({ reviewer, decision, at, reason: reason || null }),
  });
}

function isExceptionExpired(exception, at) {
  if (!exception) return true;
  if (typeof exception !== 'object' || Array.isArray(exception)) {
    throw new IncidentError('invalid_exception', 'exception must be an object');
  }
  instant(exception.expiresAt, 'expiresAt');
  instant(at, 'at');
  return Date.parse(exception.expiresAt) <= Date.parse(at);
}

function decideException(exception, { decision, actor, at, reason, rule, evidenceRef } = {}) {
  if (!exception || !EXCEPTION_STATUSES.includes(exception.status)) throw new IncidentError('invalid_exception', 'invalid exception');
  if (exception.status === 'rejected' || exception.status === 'conflict') {
    throw new IncidentError('terminal_state', 'rejected/conflict cannot be converted into approval');
  }
  nonEmpty(actor, 'actor');
  instant(at, 'at');
  if (decision === 'approved') {
    if (actor !== exception.approver && !(exception.substituteApprover && actor === exception.substituteApprover)) {
      throw new IncidentError('not_approver', 'only the designated approver or a predesignated independent substitute can approve');
    }
    /* Revalidação imediata antes da aprovação: a autorização pode ter vencido
       entre a solicitação e a decisão. Expirada é definitivamente inválida. */
    if (isExceptionExpired(exception, at)) throw new IncidentError('exception_expired', 'exception expired before the decision');
    if (!exception.review) throw new IncidentError('review_missing', 'approval requires a formal reviewer opinion');
    if (exception.review.decision !== 'approved') throw new IncidentError('review_not_approved', 'reviewer opinion is not favorable');
    if (Date.parse(exception.review.at) > Date.parse(at)) throw new IncidentError('review_after_decision', 'review must precede the owner decision');
    nonEmpty(evidenceRef, 'evidenceRef');
  } else if (decision === 'rejected') {
    nonEmpty(reason, 'reason');
    nonEmpty(rule, 'rule');
  } else if (decision === 'conflict') {
    nonEmpty(reason, 'reason');
  } else {
    throw new IncidentError('invalid_decision', 'decision must be approved, rejected or conflict');
  }
  return Object.freeze({
    ...exception,
    status: decision,
    decision: Object.freeze({ actor, at, reason: reason || null, rule: rule || null, evidenceRef: evidenceRef || null }),
  });
}

module.exports = {
  INCIDENT_STEPS,
  EXCEPTION_STATUSES,
  IncidentError,
  MAX_DEFAULT_VALIDITY_DAYS,
  createIncident,
  advanceIncident,
  requestException,
  registerReview,
  decideException,
  isExceptionExpired,
};
