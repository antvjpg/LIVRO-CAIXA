/* C.O.D.E. — identidade QA efêmera por execução (FASE 1, 4, 10, 11).
   Regras:
     - cada run gera e-mail/senha próprios (nunca conta compartilhada);
     - a senha existe SOMENTE em process.env (memória dos processos da run)
       — este arquivo nunca grava nem lê senha;
     - o arquivo de metadados guarda runId, e-mail, UID e propriedade
       (createdByCode) — sem segredo algum;
     - só conta com createdByCode === true pode ser excluída (FASE 6).

   Este módulo guarda o ciclo de vida da identidade. Resumo da run, máscaras
   e política de cleanup vivem em módulos próprios e são reexportados aqui
   para compatibilidade dos consumidores. */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { config } = require('./env.cjs');
const { scrub } = require('./scrub.cjs');
const qaSummary = require('./qa-summary.cjs');
const qaMask = require('./qa-mask.cjs');
const cleanupPlan = require('./cleanup-plan.cjs');

const IDENTITY_PATH = path.join(config.root, 'e2e', '.state', 'qa-identity.json');

function ensureDir(p) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
}

/* Identificador rastreável da run, sem segredo (GitHub run id ou local). */
function newRunId() {
  const shared = typeof process.env.CODE_EXECUTION_RUN_ID === 'string' ? process.env.CODE_EXECUTION_RUN_ID.trim() : '';
  if (shared) {
    return shared;
  }
  if (process.env.GITHUB_RUN_ID) {
    const attempt = process.env.GITHUB_RUN_ATTEMPT ? `-a${process.env.GITHUB_RUN_ATTEMPT}` : '';
    return `gh${process.env.GITHUB_RUN_ID}${attempt}`;
  }
  return `loc${Date.now().toString(36)}`;
}

/* Tentativa da execução: wrapper/CI compartilham o valor validado;
   invocação direta cai no legado GitHub ou em 1. */
function newRunAttempt() {
  const positive = (value) => {
    const raw = typeof value === 'string' ? value.trim() : '';
    return /^[1-9]\d*$/.test(raw) ? Number(raw) : null;
  };
  const shared = positive(process.env.CODE_EXECUTION_RUN_ATTEMPT);
  if (shared) return shared;
  const gh = positive(process.env.GITHUB_RUN_ATTEMPT);
  if (gh) return gh;
  return 1;
}

/* Credenciais efêmeras: devolvidas em memória; o chamador injeta em
   process.env. Senha forte e aleatória (18 bytes ~ 24 caracteres). */
function generate() {
  const runId = newRunId();
  const suffix = crypto.randomBytes(3).toString('hex');
  const email = `code-qa-${runId}-${suffix}@livrocaixa.test`;
  const password = `Q${crypto.randomBytes(18).toString('base64url')}`;
  return { runId, email, password, mode: 'ephemeral' };
}

function load() {
  try {
    if (!fs.existsSync(IDENTITY_PATH)) return null;
    return JSON.parse(fs.readFileSync(IDENTITY_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function save(meta) {
  ensureDir(IDENTITY_PATH);
  const safe = scrub(meta);
  fs.writeFileSync(IDENTITY_PATH, JSON.stringify(safe, null, 2) + '\n', { mode: 0o600 });
  return safe;
}

/* Mescla campos na identidade atual (cria base mínima se não houver). */
function patch(partial) {
  const current =
    load() || {
      runId: newRunId(),
      mode: process.env.CODE_TEST_MODE || 'unknown',
      email: process.env.CODE_TEST_EMAIL || null,
      createdByCode: false,
      state: 'unknown',
      createdAt: new Date().toISOString(),
    };
  const next = { ...current, ...partial, updatedAt: new Date().toISOString() };
  return save(next);
}

/* Conta secundária criada por teste desta run (só o e-mail — a senha é a da
   run e nunca vai ao disco). Nunca sobrescreve a identidade principal:
   a lista extraAccounts é lida pelo cleanup para resetar o Firestore e
   excluir cada conta extra no teardown. */
function addExtraAccount(email) {
  if (!email) return load();
  const current = patch({}); /* cria base mínima se ainda não houver identidade */
  const list = Array.isArray(current.extraAccounts) ? current.extraAccounts : [];
  if (list.some((a) => a && a.email === email)) return current;
  list.push({ email, createdByCode: true, createdAt: new Date().toISOString() });
  return save({ ...current, extraAccounts: list, updatedAt: new Date().toISOString() });
}

function clear() {
  try {
    if (fs.existsSync(IDENTITY_PATH)) fs.unlinkSync(IDENTITY_PATH);
  } catch {
    /* falha ao remover metadados não pode derrubar a run */
  }
}

module.exports = {
  /* identidade (este módulo) */
  IDENTITY_PATH,
  newRunId,
  newRunAttempt,
  generate,
  load,
  save,
  patch,
  addExtraAccount,
  clear,
  /* resumo da run */
  SUMMARY_PATH: qaSummary.SUMMARY_PATH,
  writeSummary: qaSummary.writeSummary,
  readSummary: qaSummary.readSummary,
  /* máscaras */
  maskEmail: qaMask.maskEmail,
  maskUid: qaMask.maskUid,
  /* política de cleanup */
  canDeleteIdentity: cleanupPlan.canDeleteIdentity,
  planCleanup: cleanupPlan.planCleanup,
};
