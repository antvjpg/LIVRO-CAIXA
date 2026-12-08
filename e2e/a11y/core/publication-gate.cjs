'use strict';

const { isObject, isNonEmptyString } = require('./shared.cjs');
const { isSanitizedForDestination } = require('../../helpers/sanitize.cjs');

const PUBLIC_CLASS = 'C0';
const CLASSES = Object.freeze(['C0', 'C1', 'C2', 'C3', 'C4', 'C5']);
const APPROVED = Symbol('publication-approved');

class PublicationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'PublicationError';
    this.code = code;
  }
}

function deny(reason) {
  return Object.freeze({ allowed: false, reason });
}

function validAuthorization(authorization, { destination, policyVersion }) {
  if (!isObject(authorization)) return false;
  if (!isNonEmptyString(authorization.approvedBy)) return false;
  if (!isNonEmptyString(authorization.approvedAt) || Number.isNaN(Date.parse(authorization.approvedAt))) return false;
  return authorization.policyVersion === policyVersion && authorization.destination === destination;
}

function evaluatePublication({ artifact, sanitized, classification, destination, authorization, policyVersion } = {}) {
  if (!CLASSES.includes(classification)) {
    throw new PublicationError('invalid_classification', `unknown classification: ${String(classification)}`);
  }
  if (!isNonEmptyString(policyVersion)) return deny('policy_version_missing');
  if (!isNonEmptyString(destination)) return deny('destination_missing');
  if (artifact === undefined || artifact === null) return deny('artifact_missing');
  if (!isSanitizedForDestination(sanitized)) return deny('not_sanitized');
  if (sanitized.classification !== classification) return deny('classification_mismatch');
  if (sanitized.destination !== destination) return deny('destination_mismatch');
  if (classification !== PUBLIC_CLASS) return deny('classification_not_public');
  if (!validAuthorization(authorization, { destination, policyVersion })) return deny('not_authorized');
  const approval = { allowed: true, reason: null, destination, classification, policyVersion };
  Object.defineProperty(approval, APPROVED, { value: true, enumerable: false });
  return Object.freeze(approval);
}

function isPublicationApproved(value) {
  return Boolean(isObject(value) && value.allowed === true && value[APPROVED] === true);
}

module.exports = { PUBLIC_CLASS, CLASSES, PublicationError, evaluatePublication, isPublicationApproved };
