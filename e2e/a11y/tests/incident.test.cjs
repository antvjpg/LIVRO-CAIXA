'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  INCIDENT_STEPS,
  IncidentError,
  createIncident,
  advanceIncident,
  requestException,
  registerReview,
  decideException,
  isExceptionExpired,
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

const exceptionBase = (overrides = {}) => ({
  id: 'ex-1', requester: 'ana', reviewer: 'bia', approver: 'caio',
  justification: 'teste controlado', scope: 'um artefato', purpose: 'error-summary',
  destination: 'local-private', classification: 'C2', expiresAt: '2099-01-01T12:00:00Z',
  validityJustification: 'exceção de teste com validade longa',
  evidenceRef: 'ev:1', rollbackPlan: 'apagar artefato',
  agora: Date.parse(AT),
  ...overrides,
});

test('C14 exception requires distinct requester, reviewer and approver', () => {
  assert.throws(() => requestException(exceptionBase({ reviewer: 'ana' })), (error) => error.code === 'roles_not_independent');
  assert.throws(() => requestException(exceptionBase({ approver: 'bia' })), (error) => error.code === 'roles_not_independent');
  assert.throws(() => requestException(exceptionBase({ approver: 'ana' })), (error) => error.code === 'roles_not_independent');
  assert.throws(() => requestException(exceptionBase({ classification: 'C4' })), (error) => error.code === 'exception_class_denied');
  assert.throws(() => requestException(exceptionBase({ classification: 'C5' })), (error) => error.code === 'exception_class_denied');
  assert.equal(requestException(exceptionBase()).status, 'requested');
});

test('C14 exception rejects invalid or expired validity at request time', () => {
  assert.throws(() => requestException(exceptionBase({ expiresAt: '10/12/2026' })), (error) => error.code === 'invalid_expiresAt');
  assert.throws(() => requestException(exceptionBase({ expiresAt: '2026-12-09T12:00:00Z' })), (error) => error.code === 'exception_expired');
});

test('C14 exception expiring between request and approval is definitively invalid', () => {
  const exception = requestException(exceptionBase({ expiresAt: '2026-12-10T12:05:00Z' }));
  const reviewed = registerReview(exception, { reviewer: 'bia', decision: 'approved', at: AT });
  assert.equal(isExceptionExpired(reviewed, '2026-12-10T12:04:59Z'), false);
  assert.equal(isExceptionExpired(reviewed, '2026-12-10T12:05:00Z'), true);
  const deny = (at) => decideException(reviewed, { decision: 'approved', actor: 'caio', at, evidenceRef: 'ev:2' });
  assert.throws(() => deny('2026-12-10T12:05:00Z'), (error) => error.code === 'exception_expired');
  assert.throws(() => deny('2026-12-10T12:30:00Z'), (error) => error.code === 'exception_expired');
  assert.equal(reviewed.status, 'requested');
  assert.equal(decideException(reviewed, { decision: 'approved', actor: 'caio', at: '2026-12-10T12:04:00Z', evidenceRef: 'ev:2' }).status, 'approved');
});

test('C14 reviewer opinion is formal, immutable and required before approval', () => {
  const exception = requestException(exceptionBase());
  assert.throws(() => decideException(exception, { decision: 'approved', actor: 'caio', at: AT, evidenceRef: 'ev:2' }), (error) => error.code === 'review_missing');
  assert.throws(() => registerReview(exception, { reviewer: 'ana', decision: 'approved', at: AT }), (error) => error.code === 'not_reviewer');
  assert.throws(() => registerReview(exception, { reviewer: 'bia', decision: 'maybe', at: AT }), (error) => error.code === 'invalid_review');

  const reviewed = registerReview(exception, { reviewer: 'bia', decision: 'approved', at: AT });
  assert.equal(reviewed.review.reviewer, 'bia');
  assert.equal(reviewed.review.decision, 'approved');
  assert.equal(reviewed.review.at, AT);
  assert.throws(() => registerReview(reviewed, { reviewer: 'bia', decision: 'rejected', at: AT, reason: 'mudou' }), (error) => error.code === 'review_already_recorded');

  assert.throws(() => decideException(reviewed, { decision: 'approved', actor: 'caio', at: '2026-12-10T11:00:00Z', evidenceRef: 'ev:2' }), (error) => error.code === 'review_after_decision');
  assert.throws(() => decideException(reviewed, { decision: 'approved', actor: 'caio', at: AT }), (error) => error.code === 'invalid_evidenceRef');
  const approved = decideException(reviewed, { decision: 'approved', actor: 'caio', at: AT, evidenceRef: 'ev:2' });
  assert.equal(approved.status, 'approved');
  assert.equal(approved.decision.actor, 'caio');
  assert.throws(() => registerReview(approved, { reviewer: 'bia', decision: 'rejected', at: AT, reason: 'retroativo' }), (error) => error.code === 'review_already_recorded');
});

test('C14 unfavorable or conflicting review never becomes approval', () => {
  const rejectedReview = registerReview(requestException(exceptionBase()), { reviewer: 'bia', decision: 'rejected', at: AT, reason: 'risco' });
  assert.equal(rejectedReview.status, 'rejected');
  assert.throws(() => decideException(rejectedReview, { decision: 'approved', actor: 'caio', at: AT, evidenceRef: 'ev:2' }), (error) => error.code === 'terminal_state');

  const conflictReview = registerReview(requestException(exceptionBase()), { reviewer: 'bia', decision: 'conflict', at: AT, reason: 'evidência divergente' });
  assert.equal(conflictReview.status, 'conflict');
  assert.throws(() => decideException(conflictReview, { decision: 'approved', actor: 'caio', at: AT, evidenceRef: 'ev:2' }), (error) => error.code === 'terminal_state');
});

test('C14 exception rejection and conflict are terminal and cannot become approval', () => {
  const exception = requestException(exceptionBase());
  const rejected = decideException(exception, { decision: 'rejected', actor: 'bia', at: AT, reason: 'risco', rule: 'C14' });
  assert.equal(rejected.status, 'rejected');
  assert.throws(() => decideException(rejected, { decision: 'approved', actor: 'caio', at: AT, evidenceRef: 'ev:2' }), (error) => error.code === 'terminal_state');
  const conflict = decideException(exception, { decision: 'conflict', actor: 'bia', at: AT, reason: 'evidência divergente' });
  assert.equal(conflict.status, 'conflict');
  assert.throws(() => decideException(conflict, { decision: 'approved', actor: 'caio', at: AT, evidenceRef: 'ev:2' }), (error) => error.code === 'terminal_state');
});

test('F07: validade acima de 30 dias exige justificativa registrada', () => {
  const agora = Date.parse(AT);
  const em30Dias = new Date(agora + 30 * 24 * 60 * 60 * 1000).toISOString();
  const ex30 = requestException(exceptionBase({ expiresAt: em30Dias, validityJustification: undefined }));
  assert.equal(ex30.validityDays, 30);
  assert.equal(ex30.validityJustification, null);

  const acima = new Date(agora + 30 * 24 * 60 * 60 * 1000 + 1).toISOString();
  assert.throws(
    () => requestException(exceptionBase({ expiresAt: acima, validityJustification: undefined })),
    (error) => error.code === 'validity_justification_required'
  );
  const exLonga = requestException(exceptionBase({ expiresAt: acima, validityJustification: 'necessidade operacional documentada' }));
  assert.equal(exLonga.validityDays, 31);
  assert.equal(exLonga.validityJustification, 'necessidade operacional documentada');
});

test('F07: substituto do approver só aprova se predesignado e independente', () => {
  const base = exceptionBase({ substituteApprover: 'dora' });
  const ex = requestException(base);
  assert.equal(ex.substituteApprover, 'dora');
  const reviewed = registerReview(ex, { reviewer: 'bia', decision: 'approved', at: new Date(Date.parse(AT) + 1000).toISOString() });
  const aprovada = decideException(reviewed, {
    decision: 'approved', actor: 'dora', at: new Date(Date.parse(AT) + 2000).toISOString(), evidenceRef: 'ev:2',
  });
  assert.equal(aprovada.status, 'approved');

  assert.throws(() => requestException(exceptionBase({ substituteApprover: 'ana' })), (e) => e.code === 'substitute_not_independent');
  const semSubstituto = requestException(exceptionBase());
  const revisada = registerReview(semSubstituto, { reviewer: 'bia', decision: 'approved', at: new Date(Date.parse(AT) + 1000).toISOString() });
  assert.throws(() => decideException(revisada, {
    decision: 'approved', actor: 'dora', at: new Date(Date.parse(AT) + 2000).toISOString(), evidenceRef: 'ev:3',
  }), (e) => e.code === 'not_approver');
});


test('C14 rejects unsupported classifications and non-finite clocks', () => {
  assert.throws(() => requestException(exceptionBase({ classification: 'C9' })), (error) => error.code === 'invalid_classification');
  assert.throws(() => requestException(exceptionBase({ classification: undefined })), (error) => error.code === 'invalid_classification');
  assert.throws(() => requestException(exceptionBase({ agora: Number.NaN })), (error) => error.code === 'invalid_now');
  assert.throws(() => requestException(exceptionBase({ agora: Infinity })), (error) => error.code === 'invalid_now');
  assert.throws(() => requestException(exceptionBase({ agora: '2026-12-10T12:00:00Z' })), (error) => error.code === 'invalid_now');
});


test('C14 rejects malformed incident objects before reading their state', () => {
  for (const incident of [null, undefined, false, {}, { state: 'open', steps: [], history: [] }, { state: 'closed', blocked: false, steps: ['detected'], history: [] }]) {
    assert.throws(() => advanceIncident(incident, { step: 'blocked', actor: 'operator', at: AT }), (error) => error.code === 'invalid_incident');
  }
});

test('C14 exception expiry helper validates the observation instant', () => {
  const exception = requestException(exceptionBase());
  assert.throws(() => isExceptionExpired(exception, 'invalid'), (error) => error.code === 'invalid_at');
  assert.throws(() => isExceptionExpired({ expiresAt: 'invalid' }, AT), (error) => error.code === 'invalid_expiresAt');
});
