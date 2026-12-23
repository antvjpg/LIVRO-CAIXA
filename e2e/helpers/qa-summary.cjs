'use strict';

/* C.O.D.E. — arquivo de resumo da run (e2e/.state/qa-summary.json).
   Somente I/O do resumo sanitizado; a política de cleanup é outro módulo. */

const fs = require('fs');
const path = require('path');
const { config } = require('./env.cjs');
const { scrub } = require('./scrub.cjs');

const SUMMARY_PATH = path.join(config.root, 'e2e', '.state', 'qa-summary.json');

function writeSummary(summary) {
  fs.mkdirSync(path.dirname(SUMMARY_PATH), { recursive: true });
  const safe = scrub(summary);
  fs.writeFileSync(SUMMARY_PATH, JSON.stringify(safe, null, 2) + '\n', { mode: 0o600 });
  return safe;
}

function readSummary() {
  try {
    if (!fs.existsSync(SUMMARY_PATH)) return null;
    return JSON.parse(fs.readFileSync(SUMMARY_PATH, 'utf8'));
  } catch {
    return null;
  }
}

module.exports = { SUMMARY_PATH, writeSummary, readSummary };
