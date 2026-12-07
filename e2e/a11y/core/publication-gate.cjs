'use strict';

const { isObject, isNonEmptyString } = require('./shared.cjs');

const PUBLIC_CLASS = 'C0';
const CLASSES = Object.freeze(['C0', 'C1', 'C2', 'C3', 'C4', 'C5']);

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

function evaluatePublication({ classification, sanitized, validated, approved, destination } = {}) {
  if (!CLASSES.includes(classification)) {
    throw new PublicationError('invalid_classification', `unknown classification: ${String(classification)}`);
  }
  if (!isNonEmptyString(destination)) return deny('destination_missing');
  if (!isObject(sanitized) || sanitized.ok !== true) return deny('not_sanitized');
  if (!isObject(validated) || validated.ok !== true) return deny('not_validated');
  if (classification !== PUBLIC_CLASS) return deny('classification_not_public');
  if (approved !== true) return deny('not_approved');
  return Object.freeze({ allowed: true, reason: null, destination, classification });
}

module.exports = { PUBLIC_CLASS, CLASSES, PublicationError, evaluatePublication };
