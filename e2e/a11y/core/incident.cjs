'use strict';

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
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) throw new IncidentError(`invalid_${field}`, `${field} must be an ISO instant`);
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

function advanceIncident(incident, { step, actor, at, evidenceRef, revokedRef, reviewerId } = {}) {
  if (!incident || incident.state === 'closed') throw new IncidentError('incident_closed', 'incident is already closed');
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

function requestException({
  id, requester, reviewer, approver, justification, scope, purpose, destination,
  classification, expiresAt, evidenceRef, rollbackPlan,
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
  if (new Set([requester, reviewer, approver]).size !== 3) throw new IncidentError('roles_not_independent', 'requester, reviewer and approver must be distinct');
  if (EXCEPTION_DENIED_CLASSES.has(classification)) throw new IncidentError('exception_class_denied', 'exception never allows C4/C5');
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
    evidenceRef,
    rollbackPlan,
    decision: null,
  });
}

function decideException(exception, { decision, actor, at, reason, rule, evidenceRef } = {}) {
  if (!exception || !EXCEPTION_STATUSES.includes(exception.status)) throw new IncidentError('invalid_exception', 'invalid exception');
  if (exception.status === 'rejected' || exception.status === 'conflict') {
    throw new IncidentError('terminal_state', 'rejected/conflict cannot be converted into approval');
  }
  nonEmpty(actor, 'actor');
  instant(at, 'at');
  if (decision === 'approved') {
    if (actor !== exception.approver) throw new IncidentError('not_approver', 'only the designated approver can approve');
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
  createIncident,
  advanceIncident,
  requestException,
  decideException,
};
