/* LIVRO-CAIXA · js/09-ops.js — estado de operações/init (extraído de 99-init.js). */
var pendingOperations = {};
window.pendingOperations = pendingOperations;
window.initialisationComplete = false;
window.initialisationState = 'loading';

function trackOperation(operationId) {
  pendingOperations[operationId] = { startedAt: Date.now(), userId: currentUser?.uid };
}
function finishOperation(operationId) {
  delete pendingOperations[operationId];
}
function invalidateUserOperations(uid) {
  Object.keys(pendingOperations).forEach(id => {
    if (pendingOperations[id].userId && pendingOperations[id].userId !== uid) {
      delete pendingOperations[id];
    }
  });
}
