'use strict';

/* C.O.D.E. — reset do ambiente QA (uid da conta autenticada): apaga apenas
 * livrocaixa/{uid} das coleções conhecidas. */

const { COLLECTIONS, readFirebaseWebConfig, fetchWithQuotaRetry, listCollection, deleteDoc, assertScoped } = require('./firestore-client.cjs');
const { signIn } = require('./firestore-auth.cjs');

async function probeQuota() {
  const { projectId } = readFirebaseWebConfig();
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/livrocaixa/probe-cota/entries?pageSize=1`;
  const res = await fetch(url).catch(() => null);
  return res ? res.status : 0;
}

async function resetWithSession(session) {
  const { uid, idToken, projectId } = session || {};
  if (!uid || !idToken || !projectId) {
    throw new Error('Recusado: sessão sem uid/idToken/projectId para cleanup');
  }
  const summary = { uid, deleted: 0, perCollection: {} };
  for (const col of COLLECTIONS) {
    const docs = await listCollection(uid, idToken, projectId, col);
    let n = 0;
    for (const doc of docs) {
      if (await deleteDoc(uid, idToken, projectId, doc.path)) n++;
    }
    summary.perCollection[col] = n;
    summary.deleted += n;
  }
  /* documento raiz (formato legado) — opcional, 404 é normal */
  const root = `livrocaixa/${uid}`;
  assertScoped(uid, root);
  const res = await fetchWithQuotaRetry(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${root}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.ok) summary.deleted += 1;
  return summary;
}

async function resetUser(creds) {
  const session = await signIn(creds.email, creds.password);
  return resetWithSession(session);
}

module.exports = {
  probeQuota,
  resetWithSession,
  resetUser,
};
