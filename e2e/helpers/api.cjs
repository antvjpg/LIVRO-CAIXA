/**
 * C.O.D.E. — API pública dos helpers E2E.
 *
 * Consumidores devem importar este arquivo como ponto único de entrada.
 * Cada domínio permanece implementado em seu próprio módulo; esta API apenas
 * organiza e expõe os módulos existentes, sem alterar seus contratos.
 *
 * A integração dos consumidores é deliberadamente separada desta criação.
 */
'use strict';

const app = require('./app.cjs');
const appActions = require('./app-actions.cjs');
const appDialogs = require('./app-dialogs.cjs');
const appNavigation = require('./app-navigation.cjs');
const appRead = require('./app-read.cjs');
const artifactPolicy = require('./artifact-policy.cjs');
const classification = require('./classification.cjs');
const cleanup = require('./cleanup.cjs');
const cleanupPlan = require('./cleanup-plan.cjs');
const consoleWatch = require('./console-watch.cjs');
const env = require('./env.cjs');
const firestoreAuth = require('./firestore-auth.cjs');
const firestoreClient = require('./firestore-client.cjs');
const firestoreQaReset = require('./firestore-qa-reset.cjs');
const firestoreRest = require('./firestore-rest.cjs');
const identity = require('./identity.cjs');
const policyVocabulary = require('./policy-vocabulary.cjs');
const qaAccount = require('./qa-account.cjs');
const qaMask = require('./qa-mask.cjs');
const qaSummary = require('./qa-summary.cjs');
const retentionAsync = require('./retention-async.cjs');
const retentionGithub = require('./retention-github.cjs');
const retention = require('./retention.cjs');
const retentionDaily = require('./retention-daily.cjs');
const retentionExecutor = require('./retention-executor.cjs');
const retentionLock = require('./retention-lock.cjs');
const retentionPolicy = require('./retention-policy.cjs');
const sanitize = require('./sanitize.cjs');
const scrub = require('./scrub.cjs');
const sessionState = require('./session-state.cjs');

/*
 * Namespaces evitam colisões entre funções com nomes iguais e deixam explícita
 * a origem de cada recurso. Hooks do Playwright (global-setup/global-teardown)
 * ficam fora da API: são pontos de ciclo de vida da configuração, não helpers
 * de uso geral.
 */
module.exports = Object.freeze({
  app,
  appActions,
  appDialogs,
  appNavigation,
  appRead,
  artifactPolicy,
  classification,
  cleanup,
  cleanupPlan,
  consoleWatch,
  env,
  firestoreAuth,
  firestoreClient,
  firestoreQaReset,
  firestoreRest,
  identity,
  policyVocabulary,
  qaAccount,
  qaMask,
  qaSummary,
  retentionAsync,
  retentionGithub,
  retention,
  retentionDaily,
  retentionExecutor,
  retentionLock,
  retentionPolicy,
  sanitize,
  scrub,
  sessionState,
});
