'use strict';

class OwnershipError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'OwnershipError';
    this.code = code;
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function assertActor(actor, path) {
  if (!isObject(actor) || !isNonEmptyString(actor.type) || !isNonEmptyString(actor.id)) {
    throw new OwnershipError('invalid_actor', `${path} must be { type, id } with non-empty strings`);
  }
}

function assertResource(resource) {
  if (!isNonEmptyString(resource)) {
    throw new OwnershipError('invalid_resource', 'resource must be a non-empty reference string');
  }
}

function createOwnership({ resource, owner }) {
  assertResource(resource);
  assertActor(owner, 'owner');
  return Object.freeze({
    resource,
    owner: Object.freeze({ type: owner.type, id: owner.id }),
    state: 'OWNED',
    handoff: null,
    release: null,
  });
}

function proposeHandoff(current, { to, evidenceRef }) {
  if (!isObject(current) || current.state !== 'OWNED') {
    throw new OwnershipError('invalid_state', 'handoff can only be proposed from OWNED');
  }
  assertActor(to, 'to');
  if (!isNonEmptyString(evidenceRef)) {
    throw new OwnershipError('missing_evidence', 'handoff requires evidenceRef');
  }
  if (to.type === current.owner.type && to.id === current.owner.id) {
    throw new OwnershipError('same_owner', 'handoff target is the current owner');
  }
  return Object.freeze({
    ...current,
    state: 'HANDOFF_PROPOSED',
    handoff: Object.freeze({
      from: current.owner,
      to: Object.freeze({ type: to.type, id: to.id }),
      evidenceRef,
      state: 'PROPOSED',
    }),
  });
}

function acceptHandoff(current, { by }) {
  if (!isObject(current) || current.state !== 'HANDOFF_PROPOSED' || !current.handoff) {
    throw new OwnershipError('invalid_state', 'no handoff to accept');
  }
  assertActor(by, 'by');
  const { to } = current.handoff;
  if (by.type !== to.type || by.id !== to.id) {
    throw new OwnershipError('not_target_owner', 'only the proposed target can accept the handoff');
  }
  return Object.freeze({
    resource: current.resource,
    owner: current.handoff.to,
    state: 'OWNED',
    handoff: Object.freeze({ ...current.handoff, state: 'ACCEPTED' }),
    release: null,
  });
}

function rejectHandoff(current, { by }) {
  if (!isObject(current) || current.state !== 'HANDOFF_PROPOSED' || !current.handoff) {
    throw new OwnershipError('invalid_state', 'no handoff to reject');
  }
  assertActor(by, 'by');
  const { from, to } = current.handoff;
  const isParty = (a) => (a.type === by.type && a.id === by.id);
  if (!isParty(from) && !isParty(to)) {
    throw new OwnershipError('not_handoff_party', 'only the current owner or the target can reject');
  }
  return Object.freeze({
    resource: current.resource,
    owner: current.owner,
    state: 'OWNED',
    handoff: Object.freeze({ ...current.handoff, state: 'REJECTED' }),
    release: null,
  });
}

function release(current, { by, confirmationRef }) {
  if (!isObject(current) || current.state !== 'OWNED') {
    throw new OwnershipError('invalid_state', 'only an OWNED resource can be released');
  }
  assertActor(by, 'by');
  if (by.type !== current.owner.type || by.id !== current.owner.id) {
    throw new OwnershipError('not_owner', 'only the effective owner can release');
  }
  if (!isNonEmptyString(confirmationRef)) {
    throw new OwnershipError('missing_confirmation', 'release requires a verifiable confirmationRef');
  }
  return Object.freeze({
    ...current,
    state: 'RELEASED',
    release: Object.freeze({ by: current.owner, confirmationRef }),
  });
}

module.exports = {
  OwnershipError,
  createOwnership,
  proposeHandoff,
  acceptHandoff,
  rejectHandoff,
  release,
};
