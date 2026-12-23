'use strict';

/* C.O.D.E. — política de cleanup da identidade QA (FASE 4/6/7/11).
   Funções puras: decidem o que pode ser apagado e como; não executam I/O. */

/* Exclusão de conta só com prova de que ESTA run a criou e que a sessão
   corresponde exatamente à identidade registrada. Nenhuma heurística. */
function canDeleteIdentity(identity, session) {
  if (!identity || !identity.email) {
    return { ok: false, reason: 'sem metadado de identidade desta run' };
  }
  if (identity.createdByCode !== true) {
    return { ok: false, reason: 'conta preexistente — não criada por esta run' };
  }
  if (!session || !session.uid) {
    return { ok: false, reason: 'UID da sessão ausente' };
  }
  const mail = String(session.email || '').toLowerCase();
  if (mail !== String(identity.email).toLowerCase()) {
    return { ok: false, reason: 'e-mail da sessão não corresponde à identidade da run' };
  }
  if (identity.uid && String(identity.uid) !== String(session.uid)) {
    return { ok: false, reason: 'UID da sessão não corresponde ao registrado na run' };
  }
  return { ok: true, reason: 'conta criada por esta run e sessão confirmada' };
}

/* Plano de cleanup (puro, testável sem rede). */
function planCleanup(identity, session) {
  const base = { firestore: 'SKIP', auth: 'SKIP', severity: null, reason: '' };

  if (!identity) {
    return { ...base, reason: 'sem identidade QA nesta run' };
  }
  if (!session || session.ok === false) {
    const why = (session && session.reason) || 'sessão indisponível';
    if (identity.createdByCode === true) {
      /* a conta foi criada e agora não há como autenticar: sobras possíveis */
      return {
        ...base,
        severity: 'BLOCKED',
        reason: `conta criada por esta run mas sessão indisponível (${why}) — Auth e Firestore não puderam ser limpos`,
      };
    }
    return { ...base, reason: `conta não criada nesta run (${why})` };
  }

  const own = canDeleteIdentity(identity, session);
  if (own.ok) {
    return { firestore: 'RUN', auth: 'RUN', severity: null, reason: own.reason };
  }
  if (identity.createdByCode === true) {
    /* diz ter criado a conta, mas a sessão não confere: inconsistência —
       não se toca em nada e o bloqueio fica visível. */
    return { firestore: 'SKIP', auth: 'SKIP', severity: 'BLOCKED', reason: own.reason };
  }
  return { firestore: 'RUN', auth: 'SKIP', severity: null, reason: own.reason };
}

module.exports = { canDeleteIdentity, planCleanup };
