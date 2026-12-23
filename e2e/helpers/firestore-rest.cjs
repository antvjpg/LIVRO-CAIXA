'use strict';

/* C.O.D.E. — acesso REST ao Firebase da conta QA (fachada).
 * Implementação: firestore-client (transporte/dados), firestore-auth
 * (autenticação/sondas) e firestore-qa-reset (reset do ambiente).
 * Mantém exatamente a API pública anterior. */

const cliente = require('./firestore-client.cjs');
const auth = require('./firestore-auth.cjs');
const reset = require('./firestore-qa-reset.cjs');

module.exports = {
  COLLECTIONS: cliente.COLLECTIONS,
  probeQuota: reset.probeQuota,
  probeAuthProvider: auth.probeAuthProvider,
  signIn: auth.signIn,
  signUpOrCreate: auth.signUpOrCreate,
  probeCrossAccount: auth.probeCrossAccount,
  listCollection: cliente.listCollection,
  fetchCollectionPage: cliente.fetchCollectionPage,
  isTransientNetworkError: cliente.isTransientNetworkError,
  deleteDoc: cliente.deleteDoc,
  resetUser: reset.resetUser,
  resetWithSession: reset.resetWithSession,
  deleteOwnAccount: auth.deleteOwnAccount,
  assertScoped: cliente.assertScoped,
  assertCollection: cliente.assertCollection,
  docPathOf: cliente.docPathOf,
  decodeFields: cliente.decodeFields,
};
