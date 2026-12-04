'use strict';

function createFakeAdapter(outcome) {
  return {
    async collect() {
      if (outcome instanceof Error) throw outcome;
      return outcome;
    },
  };
}

module.exports = { createFakeAdapter };
