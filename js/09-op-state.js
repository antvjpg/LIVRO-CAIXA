/* LIVRO-CAIXA · js/09-op-state.js — estado de operações/init (extraído de 99-init.js). */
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

function initErrorCapture() {
  if (window.__lcGlobalLogInstalled) return;
  window.__lcGlobalLogInstalled = true;
  window.addEventListener('error', (ev) => {
    try { simpleLog?.error?.('app.error', 'Erro global não tratado.', ev?.error || ev?.message || 'erro', { origem: ev?.filename ? String(ev.filename).split('/').pop() : undefined, linha: ev?.lineno || undefined }); } catch {}
  });
  window.addEventListener('unhandledrejection', (ev) => {
    try { const r = ev?.reason; simpleLog?.error?.('app.promise', 'Promise rejeitada sem tratamento.', r, { tipo: r?.name || typeof r }); } catch {}
  });
}
window.initErrorCapture = initErrorCapture;
