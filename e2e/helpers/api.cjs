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
const artifactPolicy = require('./artifact-policy.cjs');
const cleanup = require('./cleanup.cjs');
const consoleWatch = require('./console-watch.cjs');
const env = require('./env.cjs');
const firestoreRest = require('./firestore-rest.cjs');
const identity = require('./identity.cjs');
const policyVocabulary = require('./policy-vocabulary.cjs');
const qaAccount = require('./qa-account.cjs');
const retentionAsync = require('./retention-async.cjs');
const retentionGithub = require('./retention-github.cjs');
const retention = require('./retention.cjs');
const sanitize = require('./sanitize.cjs');
const sessionState = require('./session-state.cjs');

/*
 * Namespaces evitam colisões entre funções com nomes iguais e deixam explícita
 * a origem de cada recurso. Hooks do Playwright (global-setup/global-teardown)
 * ficam fora da API: são pontos de ciclo de vida da configuração, não helpers
 * de uso geral.
 */
module.exports = Object.freeze({
  app,
  artifactPolicy,
  cleanup,
  consoleWatch,
  env,
  firestoreRest,
  identity,
  policyVocabulary,
  qaAccount,
  retentionAsync,
  retentionGithub,
  retention,
  sanitize,
  sessionState,
});
