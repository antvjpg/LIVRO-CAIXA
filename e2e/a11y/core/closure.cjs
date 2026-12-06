'use strict';

const CLOSURE_QUESTIONS = Object.freeze([
  'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10', 'Q11', 'Q12',
]);

const CLOSURE_STATUSES = Object.freeze(['DECIDIDA', 'PARCIAL', 'PENDENTE', 'ENCAMINHADA']);

class ClosureError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ClosureError';
    this.code = code;
  }
}

function evaluateClosure(statusByQuestion = {}) {
  const blockers = [];
  const forwarded = [];

  for (const question of CLOSURE_QUESTIONS) {
    const status = statusByQuestion[question];
    if (status === undefined) throw new ClosureError('missing_status', `missing status for ${question}`);
    if (!CLOSURE_STATUSES.includes(status)) throw new ClosureError('invalid_status', `invalid status for ${question}: ${status}`);
    if (status === 'DECIDIDA') continue;
    if (status === 'ENCAMINHADA') forwarded.push(Object.freeze({ question, status }));
    else blockers.push(Object.freeze({ question, status }));
  }

  return Object.freeze({
    ready: blockers.length === 0,
    blockers: Object.freeze(blockers),
    forwarded: Object.freeze(forwarded),
  });
}

module.exports = { CLOSURE_QUESTIONS, CLOSURE_STATUSES, ClosureError, evaluateClosure };
