'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  INCIDENT_STEPS,
  IncidentError,
  createIncident,
  advanceIncident,
  requestException,
  decideException,
} = require('../core/incident.cjs');

const AT = '2026-12-10T12:00:00Z';

function fullIncident() {
  let incident = createIncident({ id: 'inc-1', detectedAt: AT, actor: 'detector', reason: 'exposição suspeita' });
  for (const step of INCIDENT_STEPS.slice(1)) {
    incident = advanceIncident(incident, {
      step,
      actor: 'operador',
      at: AT,
      evidenceRef: step === 'evidence-preserved' ? 'evidence:1' : undefined,
      revokedRef: step === 'authorization-revoked' ? 'auth:revoked:1' : undefined,
      reviewerId: step === 'revalidated' ? 'revisor' : undefined,
    });
  }
  return incident;
}

test('C14 incident follows every step in order and never closes early', () => {
  const incident = fullIncident();
  assert.deepEqual(incident.steps, INCIDENT_STEPS);
  assert.equal(incident.state, 'closed');
  assert.equal(incident.blocked, false);
  assert.equal(incident.history.length, INCIDENT_STEPS.length);
});

test('C14 incident refuses skipped or out-of-order steps', () => {
  const incident = createIncident({ id: 'inc-2', detectedAt: AT, actor: 'detector', reason: 'falha' });
  assert.throws(
    () => advanceIncident(incident, { step: 'quarantined', actor: 'op', at: AT }),
    (error) => error instanceof IncidentError && error.code === 'step_out_of_order'
  );
  const blocked = advanceIncident(incident, { step: 'blocked', actor: 'op', at: AT });
  assert.deepEqual(blocked.steps, ['detected', 'blocked']);
  assert.throws(
    () => advanceIncident(blocked, { step: 'blocked', actor: 'op', at: AT }),
    (error) => error.code === 'step_out_of_order'
  );
});

test('C14 revalidation requires independent reviewer and preserved evidence', () => {
  let incident = createIncident({ id: 'inc-3', detectedAt: AT, actor: 'detector', reason: 'falha' });
  incident = advanceIncident(incident, { step: 'blocked', actor: 'op', at: AT });
  incident = advanceIncident(incident, { step: 'quarantined', actor: 'op', at: AT });
  assert.throws(
    () => advanceIncident(incident, { step: 'evidence-preserved', actor: 'op', at: AT }),
    (error) => error.code === 'invalid_evidenceRef'
  );
  incident = advanceIncident(incident, { step: 'evidence-preserved', actor: 'op', at: AT, evidenceRef: 'ev:1' });
  incident = advanceIncident(incident, { step: 'authorization-revoked', actor: 'op', at: AT, revokedRef: 'auth:1' });
  incident = advanceIncident(incident, { step: 'corrected', actor: 'op', at: AT });
  assert.throws(
    () => advanceIncident(incident, { step: 'revalidated', actor: 'op', at: AT, reviewerId: 'detector' }),
    (error) => error.code === 'reviewer_not_independent'
  );
  assert.throws(
    () => advanceIncident(incident, { step: 'revalidated', actor: 'op', at: AT, reviewerId: 'op' }),
    (error) => error.code === 'reviewer_not_independent'
  );
  const revalidated = advanceIncident(incident, { step: 'revalidated', actor: 'op', at: AT, reviewerId: 'revisor' });
  assert.deepEqual(revalidated.steps.slice(-1), ['revalidated']);
});

test('C14 exception requires distinct requester, reviewer and approver', () => {
  const base = {
    id: 'ex-1', requester: 'ana', reviewer: 'bia', approver: 'caio',
    justification: 'teste controlado', scope: 'um artefato', purpose: 'error-summary',
    destination: 'local-private', classification: 'C2', expiresAt: '2026-12-11T12:00:00Z',
    evidenceRef: 'ev:1', rollbackPlan: 'apagar artefato',
  };
  assert.throws(() => requestException({ ...base, reviewer: 'ana' }), (error) => error.code === 'roles_not_independent');
  assert.throws(() => requestException({ ...base, approver: 'bia' }), (error) => error.code === 'roles_not_independent');
  assert.throws(() => requestException({ ...base, classification: 'C4' }), (error) => error.code === 'exception_class_denied');
  assert.throws(() => requestException({ ...base, classification: 'C5' }), (error) => error.code === 'exception_class_denied');
  assert.equal(requestException(base).status, 'requested');
});

test('C14 exception rejection and conflict are terminal and cannot become approval', () => {
  const exception = requestException({
    id: 'ex-2', requester: 'ana', reviewer: 'bia', approver: 'caio',
    justification: 'teste', scope: 'um artefato', purpose: 'error-summary',
    destination: 'local-private', classification: 'C2', expiresAt: '2026-12-11T12:00:00Z',
    evidenceRef: 'ev:1', rollbackPlan: 'apagar',
  });
  const rejected = decideException(exception, { decision: 'rejected', actor: 'bia', at: AT, reason: 'risco', rule: 'C14' });
  assert.equal(rejected.status, 'rejected');
  assert.throws(() => decideException(rejected, { decision: 'approved', actor: 'caio', at: AT, evidenceRef: 'ev:2' }), (error) => error.code === 'terminal_state');
  const conflict = decideException(exception, { decision: 'conflict', actor: 'bia', at: AT, reason: 'evidência divergente' });
  assert.equal(conflict.status, 'conflict');
  assert.throws(() => decideException(conflict, { decision: 'approved', actor: 'caio', at: AT, evidenceRef: 'ev:2' }), (error) => error.code === 'terminal_state');
});

test('C14 approval requires designated approver and evidence', () => {
  const exception = requestException({
    id: 'ex-3', requester: 'ana', reviewer: 'bia', approver: 'caio',
    justification: 'teste', scope: 'um artefato', purpose: 'error-summary',
    destination: 'local-private', classification: 'C2', expiresAt: '2026-12-11T12:00:00Z',
    evidenceRef: 'ev:1', rollbackPlan: 'apagar',
  });
  assert.throws(() => decideException(exception, { decision: 'approved', actor: 'bia', at: AT, evidenceRef: 'ev:2' }), (error) => error.code === 'not_approver');
  assert.throws(() => decideException(exception, { decision: 'approved', actor: 'caio', at: AT }), (error) => error.code === 'invalid_evidenceRef');
  const approved = decideException(exception, { decision: 'approved', actor: 'caio', at: AT, evidenceRef: 'ev:2' });
  assert.equal(approved.status, 'approved');
  assert.equal(approved.decision.actor, 'caio');
});
