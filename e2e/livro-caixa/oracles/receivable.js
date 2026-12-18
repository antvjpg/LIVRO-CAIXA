/* C.O.D.E. — oracle de valores a receber (independente do aplicativo).
   Nenhuma função do LIVRO-CAIXA é importada aqui (regra dos oracles §9).

   Regras de domínio para Receivables (espelham a normalização defensiva da UI):
   - status: 'pendente' | 'recebido' | 'cancelado'; desconhecido → 'pendente'
   - valores negativos e abaixo de 1 centavo são tratados como 0
   - total a receber = soma dos amount com status 'pendente'
   - total recebido = soma dos amount com status 'recebido'
   - total cancelado = soma dos amount com status 'cancelado'
   - cada receivable individual: recebido se status normalizado === 'recebido' */
'use strict';

const { round2 } = require('./money');

const RECEIVABLE_STATUSES = ['pendente', 'recebido', 'cancelado'];

function normalizeReceivableStatus(status) {
  const v = String(status || 'pendente').toLowerCase();
  return RECEIVABLE_STATUSES.includes(v) ? v : 'pendente';
}

function receivableAmount(receivable = {}) {
  if (receivable == null) return 0;
  const v = Number(receivable.amount);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.abs(v) < 0.005 ? 0 : v);
}

function receivableIsPending(receivable = {}) {
  return normalizeReceivableStatus(receivable.status) === 'pendente';
}

function receivableIsReceived(receivable = {}) {
  return normalizeReceivableStatus(receivable.status) === 'recebido';
}

function receivableIsCancelled(receivable = {}) {
  return normalizeReceivableStatus(receivable.status) === 'cancelado';
}

function totalPending(receivables = []) {
  return round2(
    (Array.isArray(receivables) ? receivables : [])
      .filter(receivableIsPending)
      .reduce((sum, r) => sum + receivableAmount(r), 0)
  );
}

function totalReceived(receivables = []) {
  return round2(
    (Array.isArray(receivables) ? receivables : [])
      .filter(receivableIsReceived)
      .reduce((sum, r) => sum + receivableAmount(r), 0)
  );
}

function totalCancelled(receivables = []) {
  return round2(
    (Array.isArray(receivables) ? receivables : [])
      .filter(receivableIsCancelled)
      .reduce((sum, r) => sum + receivableAmount(r), 0)
  );
}

function totalAll(receivables = []) {
  return round2(
    (Array.isArray(receivables) ? receivables : [])
      .reduce((sum, r) => sum + receivableAmount(r), 0)
  );
}

function pendingCount(receivables = []) {
  return (Array.isArray(receivables) ? receivables : [])
    .filter(receivableIsPending).length;
}

function receivedCount(receivables = []) {
  return (Array.isArray(receivables) ? receivables : [])
    .filter(receivableIsReceived).length;
}

function cancelledCount(receivables = []) {
  return (Array.isArray(receivables) ? receivables : [])
    .filter(receivableIsCancelled).length;
}

module.exports = {
  normalizeReceivableStatus,
  receivableAmount,
  receivableIsPending,
  receivableIsReceived,
  receivableIsCancelled,
  totalPending,
  totalReceived,
  totalCancelled,
  totalAll,
  pendingCount,
  receivedCount,
  cancelledCount,
};
