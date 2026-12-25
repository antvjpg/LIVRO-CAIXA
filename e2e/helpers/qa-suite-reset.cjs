'use strict';

/* C.O.D.E. E2E — isolamento de estado da conta QA efêmera por suíte.
   O reset roda uma vez antes da suíte (não por teste, para não estourar a
   cota do Firestore) e converte BLOCKED de infraestrutura em skip bloqueante
   do Playwright, em vez de FAIL de teste. */
const { test } = require('@playwright/test');
const qa = require('./qa-account.cjs');

function resetQaAntesDaSuite() {
  test.beforeAll(async () => {
    try {
      await qa.reset();
    } catch (err) {
      if (err.code === 'CODE_BLOCKED') {
        test.skip(true, `BLOCKED: reset do ambiente QA — ${err.message}`);
      }
      throw err;
    }
  });
}

module.exports = { resetQaAntesDaSuite };
