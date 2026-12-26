'use strict';

/* C.O.D.E. CDP — sessão QA para validação do app inteiro no Termux.
 *
 * Login/cadastro pela INTERFACE REAL do app através do CDP, e cleanup em
 * camadas reutilizando a infraestrutura existente:
 *   Firestore/Auth REST -> e2e/helpers/firestore-rest.cjs
 *   guarda de conta QA   -> e2e/helpers/env.cjs (isQaEmail)
 *
 * Regras:
 * - nunca usa conta Google nem conta real;
 * - senha só em memória, nunca impressa/gravada;
 * - a conta Auth só é excluída quando ESTA execução a criou (createdByCode);
 * - Firestore é resetado apenas no escopo livrocaixa/{uid} da conta QA.
 */

const crypto = require('crypto');
const { evaluate } = require('./cdp-protocol.cjs');
const { isQaEmail, resolveCredentials } = require('../../helpers/api.cjs').env;
const rest = require('../../helpers/api.cjs').firestoreRest;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function generateIdentity() {
  const run = Date.now().toString(36);
  const sufixo = crypto.randomBytes(3).toString('hex');
  const senha = 'Qa!' + crypto.randomBytes(12).toString('base64url');
  return { email: `code-qa-termux-${run}-${sufixo}@livrocaixa.test`, password: senha, source: 'gerada-em-memoria' };
}

function resolveIdentity() {
  const creds = resolveCredentials();
  return creds ? { ...creds } : generateIdentity();
}

function maskEmail(email) {
  const [local, dominio] = String(email || '').split('@');
  if (!dominio) return '***';
  return `${String(local).slice(0, 8)}***@${dominio}`;
}

async function esperar(client, expressao, { timeoutMs = 45_000, intervaloMs = 300, descricao = 'condição' } = {}) {
  const limite = Date.now() + timeoutMs;
  for (;;) {
    const r = await evaluate(client, expressao);
    if (r.error) throw new Error(`${descricao}: avaliação falhou: ${r.error}`);
    if (r.value) return r.value;
    if (Date.now() > limite) throw new Error(`${descricao}: timeout de ${timeoutMs}ms`);
    await sleep(intervaloMs);
  }
}

function estadoAuth(client) {
  return evaluate(client, `(() => {
    const overlay = document.getElementById('authOverlay');
    const erro = document.getElementById('authError');
    const titulo = document.getElementById('authTitle');
    return {
      overlayPresente: !!overlay,
      loggedIn: !!overlay && overlay.classList.contains('hidden'),
      formPresente: !!document.getElementById('authSubmit'),
      titulo: (titulo?.textContent || '').trim(),
      erro: (erro?.textContent || '').trim(),
    };
  })()`).then((r) => {
    if (r.error) throw new Error(`estadoAuth: ${r.error}`);
    return r.value;
  });
}

function preencher(client, creds) {
  return evaluate(client, `(() => {
    const set = (id, valor) => {
      const el = document.getElementById(id);
      if (!el) return false;
      el.value = valor;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    };
    const okEmail = set('authEmail', ${JSON.stringify(creds.email)});
    const okSenha = set('authPass', ${JSON.stringify(creds.password)});
    return okEmail && okSenha;
  })()`);
}

async function alternarModo(client) {
  await evaluate(client, `document.querySelector('#authToggleLink, #authToggleLinkAlt')?.click()`);
  return esperar(
    client,
    `(() => {
      const t = (document.getElementById('authTitle')?.textContent || '').trim();
      return (t === 'Criar conta' || t === 'Bem Vindo de volta') ? t : null;
    })()`,
    { descricao: 'alternância do modo de autenticação' }
  );
}

async function enviar(client, creds) {
  await esperar(client, `!!document.getElementById('authSubmit')`, { descricao: 'formulário de autenticação' });
  const preenchido = await preencher(client, creds);
  if (!preenchido || preenchido.error) {
    throw new Error(`enviar: não foi possível preencher o formulário (${preenchido?.error || 'campo ausente'})`);
  }
  await evaluate(client, `document.getElementById('authSubmit').click()`);
  return esperar(
    client,
    `(() => {
      const o = document.getElementById('authOverlay');
      if (o && o.classList.contains('hidden')) return { loggedIn: true };
      const e = document.getElementById('authError');
      const texto = (e?.textContent || '').trim();
      return texto ? { loggedIn: false, erro: texto } : null;
    })()`,
    { descricao: 'resultado da autenticação' }
  );
}

function lerSessao(client) {
  return esperar(
    client,
    `(() => {
      try {
        const u = window.firebase && window.firebase.auth ? window.firebase.auth().currentUser : null;
        if (u && u.uid) return { uid: String(u.uid), email: String(u.email || '') };
        const chave = Object.keys(localStorage).find((k) => k.indexOf('firebase:authUser:') === 0);
        if (!chave) return null;
        const raw = JSON.parse(localStorage.getItem(chave) || 'null');
        return raw && raw.uid ? { uid: String(raw.uid), email: String(raw.email || '') } : null;
      } catch (e) { return null; }
    })()`,
    { timeoutMs: 10_000, descricao: 'sessão autenticada' }
  );
}

/* Login → (se falhar) cadastro → (se já existir) login de novo.
 * Retorno: { status, how, uid? } | { status:'blocked', error }. */
async function loginOuCriar(client, creds) {
  if (!creds || !isQaEmail(creds.email)) {
    return { status: 'blocked', error: 'e-mail não é conta QA (code-qa-* ou domínio de CODE_TEST_EMAIL_DOMAINS)' };
  }
  await esperar(client, `!!document.getElementById('authSubmit') || document.getElementById('authOverlay')?.classList.contains('hidden')`, { descricao: 'app pronto para autenticação' });
  let estado = await estadoAuth(client);
  if (estado.loggedIn) return { status: 'ok', how: 'sessao-ja-ativa', uid: (await lerSessao(client)).uid };

  let r = await enviar(client, creds);
  if (r.loggedIn) return finalizar(client, 'login');

  if (estado.titulo !== 'Criar conta') await alternarModo(client);
  r = await enviar(client, creds);
  if (r.loggedIn) return finalizar(client, 'signup');

  if (String(r.erro).includes('Já existe uma conta')) {
    await alternarModo(client);
    r = await enviar(client, creds);
    if (r.loggedIn) return finalizar(client, 'login-apos-colisao');
  }
  return { status: 'blocked', error: r.erro || 'sem mensagem de erro' };
}

async function finalizar(client, how) {
  let uid;
  try {
    const sessao = await lerSessao(client);
    uid = sessao.uid;
  } catch {
    /* leitura da sessão é diagnóstico: não converte login bem-sucedido em falha */
  }
  return { status: 'ok', how, uid };
}

/* Limpa o campo de senha do DOM imediatamente após o login. */
async function limparSenhaDoFormulario(client) {
  await evaluate(client, `(() => {
    const campo = document.getElementById('authPass');
    if (campo) campo.value = '';
  })()`);
}

/* Cleanup em camadas. createdByCode=true somente quando o cadastro desta
 * execução criou a conta. Retorno sanitizado (sem tokens). */
async function cleanup({ email, password, createdByCode }) {
  const resultado = { firestore: 'SKIP', auth: 'SKIP', uid: null, deletedDocs: 0, notes: [] };
  if (!isQaEmail(email)) {
    resultado.notes.push('e-mail não é QA: cleanup recusado');
    return resultado;
  }
  let sessao;
  try {
    sessao = await rest.signIn(email, password);
  } catch (e) {
    resultado.notes.push(`signIn: ${e.reason || e.message}`);
    return resultado;
  }
  resultado.uid = sessao.uid;
  try {
    const r = await rest.resetWithSession(sessao);
    resultado.firestore = 'PASS';
    resultado.deletedDocs = r.deleted;
  } catch (e) {
    resultado.firestore = 'FAIL';
    resultado.notes.push(`Firestore: ${e.message}`);
  }
  if (createdByCode) {
    try {
      await rest.deleteOwnAccount(sessao.idToken);
      resultado.auth = 'PASS';
    } catch (e) {
      resultado.auth = 'FAIL';
      resultado.notes.push(`Auth: ${e.message}`);
    }
  } else {
    resultado.auth = 'SKIP-PREEXISTENTE';
  }
  return resultado;
}

module.exports = {
  generateIdentity,
  resolveIdentity,
  maskEmail,
  estadoAuth,
  loginOuCriar,
  limparSenhaDoFormulario,
  cleanup,
};
