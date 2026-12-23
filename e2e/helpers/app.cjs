'use strict';

/* C.O.D.E. — página-objeto do LIVRO-CAIXA (fachada).
 * Implementação dividida em app-dialogs, app-navigation, app-read e app-actions.
 * Mantém exatamente a API pública anterior. */

const dialogs = require('./app-dialogs.cjs');
const navigation = require('./app-navigation.cjs');
const read = require('./app-read.cjs');
const actions = require('./app-actions.cjs');

module.exports = {
  attachDialogHandler: dialogs.attachDialogHandler,
  openApp: navigation.openApp,
  authOverlayHidden: navigation.authOverlayHidden,
  waitForAuthResolved: navigation.waitForAuthResolved,
  isLoggedIn: navigation.isLoggedIn,
  waitForDataReady: navigation.waitForDataReady,
  openTab: navigation.openTab,
  parseCurrency: read.parseCurrency,
  readPatrimonio: read.readPatrimonio,
  readBankBalance: read.readBankBalance,
  readCardAmount: read.readCardAmount,
  ledgerCount: read.ledgerCount,
  ledgerRows: read.ledgerRows,
  findLedgerRow: read.findLedgerRow,
  ensureBankExists: actions.ensureBankExists,
  openNewEntry: actions.openNewEntry,
  addEntry: actions.addEntry,
  budgetInput: actions.budgetInput,
  esperaTravaAntiDuplo: actions.esperaTravaAntiDuplo,
};
