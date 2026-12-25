/* C.O.D.E. — global setup (FASE 3, 4, 7, 10).
   Roda uma única vez, no processo principal, ANTES dos workers:
     1. detecta identidade órfã de run anterior abortada (aviso, sem segredo);
     2. gera a identidade QA EFÊMERA desta run (e-mail + senha) e a injeta em
        process.env — a senha vive só na memória, nunca em arquivo;
     3. prepara storageState mínimo e diretório de relatórios.
   Nenhum segredo é impresso (apenas e-mail mascarado).

   Fases (CODE_PHASE):
     - full (padrão): comportamento original (setup+testes no mesmo ciclo).
     - setup: gera identidade e persiste handoff sensível em e2e/.state
       (0600, gitignored) para a fase tests em step separado; sem teardown.
     - tests: reutiliza identidade/storageState existentes e carrega o handoff
       para process.env; não regenera credenciais. */
'use strict';

const fs = require('fs');
const path = require('path');
const identity = require('./identity.cjs');
const { secureSessionFile } = require('./session-state.cjs');
const { config, env } = require('./env.cjs');

const SECRET_PATH = path.join(config.root, 'e2e', '.state', 'qa-secret.json');

function writeEmptyState() {
  fs.mkdirSync(path.dirname(config.statePath), { recursive: true });
  fs.writeFileSync(config.statePath, JSON.stringify({ cookies: [], origins: [] }));
  secureSessionFile(config.statePath);
}

function writeSecretHandoff(payload) {
  fs.mkdirSync(path.dirname(SECRET_PATH), { recursive: true });
  fs.writeFileSync(SECRET_PATH, JSON.stringify(payload), { mode: 0o600 });
  try { fs.chmodSync(SECRET_PATH, 0o600); } catch { /* best-effort */ }
}

function readSecretHandoff() {
  try {
    if (!fs.existsSync(SECRET_PATH)) return null;
    return JSON.parse(fs.readFileSync(SECRET_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function clearSecretHandoff() {
  try { if (fs.existsSync(SECRET_PATH)) fs.unlinkSync(SECRET_PATH); } catch { /* noop */ }
}

module.exports = async () => {
  const phase = String(process.env.CODE_PHASE || 'full').trim().toLowerCase();
  const artifactsDir = path.join(config.root, 'e2e', '.artifacts');
  for (const dir of [path.dirname(config.statePath), artifactsDir, path.join(artifactsDir, 'raw'), config.reportsDir]) {
    fs.mkdirSync(dir, { recursive: true });
    fs.chmodSync(dir, 0o700);
  }

  /* Fase tests: reutiliza identidade/sessão já criadas na fase setup. */
  if (phase === 'tests') {
    const current = identity.load();
    const secret = readSecretHandoff();
    const explicit = env('CODE_TEST_EMAIL') && env('CODE_TEST_PASSWORD');
    if (explicit) {
      console.log(`[C.O.D.E.] fase tests — modo explícito (credenciais vindas do ambiente)`);
      return;
    }
    if (!current || !secret || !secret.password || !secret.email) {
      console.warn('[C.O.D.E.] fase tests — handoff QA ausente/incompleto; testes dependerão do storageState existente');
      return;
    }
    process.env.CODE_TEST_EMAIL = secret.email;
    process.env.CODE_TEST_PASSWORD = secret.password;
    process.env.CODE_TEST_MODE = current.mode || 'ephemeral';
    console.log(`[C.O.D.E.] fase tests — identidade QA reutilizada: ${identity.maskEmail(secret.email)} (run ${current.runId || 'desconhecida'})`);
    return;
  }

  /* 1) run anterior que abortou após criar conta: registrar aviso (sem senha;
        sem ela não há como excluir — fica visível no relatório). */
  const stale = identity.load();
  const staleWarning =
    stale && stale.createdByCode === true
      ? {
          runId: stale.runId || 'desconhecida',
          email: identity.maskEmail(stale.email),
          uid: identity.maskUid(stale.uid),
          createdAt: stale.createdAt || 'desconhecido',
        }
      : null;

  /* 2) credenciais explícitas (fallback manual) desativam a geração efêmera */
  const explicit = env('CODE_TEST_EMAIL') && env('CODE_TEST_PASSWORD');
  const provisionDisabled = env('CODE_TEST_AUTO_PROVISION') === '0';

  if (explicit) {
    identity.save({
      runId: identity.newRunId(),
      runAttempt: identity.newRunAttempt(),
      mode: 'explicit',
      email: env('CODE_TEST_EMAIL'),
      createdByCode: false,
      state: 'explicit-credentials',
      createdAt: new Date().toISOString(),
      ...(staleWarning ? { staleAccounts: [staleWarning] } : {}),
    });
    console.log(`[C.O.D.E.] modo explícito — conta QA declarada ${identity.maskEmail(env('CODE_TEST_EMAIL'))} (não será excluída)`);
  } else if (!provisionDisabled) {
    const id = identity.generate();
    process.env.CODE_TEST_EMAIL = id.email;
    process.env.CODE_TEST_PASSWORD = id.password;
    process.env.CODE_TEST_MODE = 'ephemeral';
    identity.save({
      runId: id.runId,
      runAttempt: identity.newRunAttempt(),
      mode: 'ephemeral',
      email: id.email,
      uid: null,
      createdByCode: false,
      state: 'generated',
      createdAt: new Date().toISOString(),
      ...(staleWarning ? { staleAccounts: [staleWarning] } : {}),
    });
    /* Handoff protegido (0600, .state gitignored) só para separar steps da
       mesma run (fase setup -> fase tests). Teardown descarta. Nunca logar. */
    if (phase === 'setup') {
      writeSecretHandoff({ email: id.email, password: id.password, runId: id.runId });
    } else {
      clearSecretHandoff();
    }
    console.log(`[C.O.D.E.] identidade QA efêmera: ${identity.maskEmail(id.email)} (run ${id.runId})`);
  } else {
    identity.save({
      runId: identity.newRunId(),
      runAttempt: identity.newRunAttempt(),
      mode: 'disabled',
      email: null,
      createdByCode: false,
      state: 'provision-disabled',
      createdAt: new Date().toISOString(),
      ...(staleWarning ? { staleAccounts: [staleWarning] } : {}),
    });
    console.warn('[C.O.D.E.] autoprovisionamento desligado (CODE_TEST_AUTO_PROVISION=0) — suítes ficarão BLOCKED');
  }

  /* 3) storageState mínimo para o projeto "setup": sempre reseta o arquivo
      de sessão para evitar reutilizar credenciais expiradas de runs anteriores
      (o arquivo qa-session.json pode ter sido deixado por uma run abortada). */
  writeEmptyState();
};

module.exports.SECRET_PATH = SECRET_PATH;
module.exports.clearSecretHandoff = clearSecretHandoff;
