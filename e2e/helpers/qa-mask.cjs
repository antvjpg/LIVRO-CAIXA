'use strict';

/* C.O.D.E. — mascaramento de identidade para relatórios.
   Nenhum consumidor deve receber e-mail/UID completos. */

function maskEmail(email) {
  const e = String(email || '');
  const at = e.indexOf('@');
  if (at < 0) return '***';
  const local = e.slice(0, at);
  const domain = e.slice(at);
  const keep = local.slice(0, Math.min(8, Math.max(3, local.length - 6)));
  return `${keep}***${domain}`;
}

function maskUid(uid) {
  const u = String(uid || '');
  if (!u) return 'n/d';
  if (u.length <= 8) return `${u.slice(0, 2)}***`;
  return `${u.slice(0, 4)}…${u.slice(-4)}`;
}

module.exports = { maskEmail, maskUid };
