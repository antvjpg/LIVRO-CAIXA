'use strict';

const { runCore } = require('./core/core.cjs');

async function runAlpha02(request, capability) {
  return runCore(request, capability);
}

module.exports = { runAlpha02 };
