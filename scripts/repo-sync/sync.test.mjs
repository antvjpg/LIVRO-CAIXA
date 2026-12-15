/* LIVRO-CAIXA · scripts/repo-sync/sync.test.mjs
   Testes do sincronizador com repositórios Git locais temporários:
   nenhuma rede, nenhuma credencial real. Cobrem transferência nos dois
   sentidos, fast-forward, divergência, branch protegida, allowlist, loop,
   idempotência e dry-run. */
'use strict';

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  parseAllowlist,
  matchesAllowlist,
  isProtectedBranch,
  isValidBranchName,
  sanitizeRemote,
  classify,
  activationPolicy,
  remoteKey,
} from './sync.mjs';

const SCRIPT = fileURLToPath(new URL('./sync.mjs', import.meta.url));

/* Política que autoriza transferência efetiva: usada por padrão nos cenários
   de comportamento; os testes de política passam env próprio. */
const TRANSFER = { REPO_SYNC_ENABLED: 'true', REPO_SYNC_DRY_RUN: 'false' };

/* ---------- funções puras ---------- */

test('parseAllowlist ignora comentários e linhas vazias', () => {
  assert.deepEqual(parseAllowlist('# c\n\npilot/a\n  pilot/b  # inline\n'), ['pilot/a', 'pilot/b']);
});

test('matchesAllowlist aceita nome exato e prefixo/*', () => {
  const patterns = ['pilot/*', 'release/1.0'];
  assert.equal(matchesAllowlist('pilot/x', patterns), true);
  assert.equal(matchesAllowlist('release/1.0', patterns), true);
  assert.equal(matchesAllowlist('release/2.0', patterns), false);
  assert.equal(matchesAllowlist('main', patterns), false);
});

test('isProtectedBranch cobre main e master', () => {
  assert.equal(isProtectedBranch('main'), true);
  assert.equal(isProtectedBranch('master'), true);
  assert.equal(isProtectedBranch('pilot/x'), false);
});

test('isValidBranchName rejeita refspec/opção maliciosos', () => {
  assert.equal(isValidBranchName('pilot/ok'), true);
  assert.equal(isValidBranchName('feat/x-1.2'), true);
  for (const bad of ['', '-x', '../x', 'a..b', 'a b', 'a:b', 'a?b', 'a*b', 'a[b', 'a//b', '/a', 'a/', 'a/.hidden', 'a.lock', 'refs/heads/main']) {
    assert.equal(isValidBranchName(bad), false, `deveria rejeitar ${JSON.stringify(bad)}`);
  }
});

test('allowlist "*" não é curinga global (fail-safe)', () => {
  assert.equal(matchesAllowlist('qualquer/branch', ['*']), false);
});

test('sanitizeRemote esconde credenciais da URL', () => {
  assert.equal(sanitizeRemote('https://oauth2:segredo@gitlab.com/g/p.git'), 'https://***@gitlab.com/g/p.git');
  assert.equal(sanitizeRemote('https://user:s3nh4@github.com/o/r.git'), 'https://***@github.com/o/r.git');
  assert.equal(sanitizeRemote('https://user:pa%2Fss@host/x'), 'https://***@host/x');
  assert.equal(sanitizeRemote('git@github.com:o/r.git'), 'git@github.com:o/r.git');
});

test('classify decide a ação a partir dos SHAs e da ancestralidade', () => {
  assert.deepEqual(classify({ srcSha: null, dstSha: 'a' }), { action: 'stop', reason: 'source branch not found' });
  assert.equal(classify({ srcSha: 'a', dstSha: 'a' }).action, 'skip');
  assert.equal(classify({ srcSha: 'b', dstSha: null }).action, 'push');
  assert.equal(classify({ srcSha: 'b', dstSha: 'a', dstIsAncestorOfSrc: true }).action, 'push');
  assert.equal(classify({ srcSha: 'a', dstSha: 'b', srcIsAncestorOfDst: true }).action, 'skip');
  assert.equal(classify({ srcSha: 'a', dstSha: 'b' }).action, 'stop');
});

/* ---------- cenários com repositórios reais ---------- */

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function config(w) {
  git(w, 'config', 'user.email', 'repo-sync@test.invalid');
  git(w, 'config', 'user.name', 'Repo Sync Test');
}

const RASTREIO = [];

function setup() {
  const root = mkdtempSync(path.join(tmpdir(), 'repo-sync-test-'));
  RASTREIO.push(root);
  const seed = path.join(root, 'seed');
  mkdirSync(seed);
  git(seed, 'init', '-q', '-b', 'main');
  config(seed);
  writeFileSync(path.join(seed, 'README.md'), 'seed\n');
  git(seed, 'add', '-A');
  git(seed, 'commit', '-q', '-m', 'commit inicial');

  const hub = path.join(root, 'hub.git');
  const lab = path.join(root, 'lab.git');
  git(root, 'clone', '-q', '--bare', seed, hub);
  git(root, 'clone', '-q', '--bare', seed, lab);

  const allowlist = path.join(root, 'allowlist.txt');
  writeFileSync(allowlist, 'pilot/*\nmain\n');

  return {
    root,
    hub,
    lab,
    allowlist,
    workHub: cloneWork(root, hub, 'work-hub'),
    workLab: cloneWork(root, lab, 'work-lab'),
  };
}

function cloneWork(root, bare, name) {
  const w = path.join(root, name);
  git(root, 'clone', '-q', bare, w);
  config(w);
  return w;
}

/* Cria/avança a branch no clone de trabalho e publica no remoto bare. */
function commitOn(work, branch, mensagem) {
  const exists = spawnSync('git', ['rev-parse', '--verify', '--quiet', `refs/remotes/origin/${branch}`], { cwd: work }).status === 0;
  if (exists) git(work, 'checkout', '-q', '-B', branch, `origin/${branch}`);
  else git(work, 'checkout', '-q', '-B', branch);
  writeFileSync(path.join(work, `${branch.replace(/\W+/g, '_')}.txt`), `${mensagem}\n${Date.now()}\n`);
  git(work, 'add', '-A');
  git(work, 'commit', '-q', '-m', mensagem);
  const sha = git(work, 'rev-parse', 'HEAD');
  git(work, 'push', '-q', 'origin', `HEAD:refs/heads/${branch}`);
  return sha;
}

function head(bare, branch) {
  const res = spawnSync('git', ['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`], { cwd: bare, encoding: 'utf8' });
  return res.status === 0 ? (res.stdout || '').trim() : null;
}

function runSync({ source, dest, branch, allowlist, extra = [], cwd, env = TRANSFER }) {
  const args = [SCRIPT, '--source', source, '--dest', dest, '--branch', branch, '--allowlist', allowlist, ...extra];
  /* Isola a política do processo pai/CI: variáveis globais do projeto não
     podem contaminar cenários que testam explicitamente o modo desativado. */
  const childEnv = { ...process.env };
  delete childEnv.REPO_SYNC_ENABLED;
  delete childEnv.REPO_SYNC_DRY_RUN;
  Object.assign(childEnv, env);
  const res = spawnSync(process.execPath, args, { encoding: 'utf8', cwd, env: childEnv });
  const linhas = (res.stdout || '').trim().split('\n').filter(Boolean);
  const record = linhas.length ? JSON.parse(linhas[linhas.length - 1]) : null;
  return { status: res.status, record, stderr: res.stderr || '' };
}

test.after(() => {
  for (const dir of RASTREIO) rmSync(dir, { recursive: true, force: true });
});

test('GitHub -> GitLab: cria a branch ausente no destino', () => {
  const { hub, lab, allowlist, workHub } = setup();
  const sha = commitOn(workHub, 'pilot/nova', 'primeira');
  git(workHub, 'tag', 'v-smoke');
  git(workHub, 'push', '-q', 'origin', 'v-smoke');
  const r = runSync({ source: hub, dest: lab, branch: 'pilot/nova', allowlist });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.record.result, 'synced');
  assert.equal(r.record.destShaBefore, null);
  assert.equal(r.record.destShaAfter, sha);
  assert.equal(head(lab, 'pilot/nova'), sha);
  /* tags ficam fora da sincronização (Etapa B) */
  assert.equal(spawnSync('git', ['tag'], { cwd: lab, encoding: 'utf8' }).stdout.trim(), '');
});

test('--source relativo (.) resolve contra o cwd da invocação', () => {
  const { lab, allowlist, workHub } = setup();
  const sha = commitOn(workHub, 'pilot/relativo', 'x');
  const r = runSync({ source: '.', dest: lab, branch: 'pilot/relativo', allowlist, cwd: workHub });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(head(lab, 'pilot/relativo'), sha);
});

test('GitLab -> GitHub: sentido inverso também transfere', () => {
  const { hub, lab, allowlist, workLab } = setup();
  const sha = commitOn(workLab, 'pilot/reversa', 'vinda do lab');
  const r = runSync({ source: lab, dest: hub, branch: 'pilot/reversa', allowlist, extra: ['--direction', 'gitlab-to-github'] });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.record.direction, 'gitlab-to-github');
  assert.equal(head(hub, 'pilot/reversa'), sha);
});

test('fast-forward: destino atrás da origem é atualizado', () => {
  const { hub, lab, allowlist, workHub } = setup();
  const base = commitOn(workHub, 'pilot/ff', 'base');
  runSync({ source: hub, dest: lab, branch: 'pilot/ff', allowlist });
  const novo = commitOn(workHub, 'pilot/ff', 'avanca');
  const r = runSync({ source: hub, dest: lab, branch: 'pilot/ff', allowlist });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.record.destShaBefore, base);
  assert.equal(head(lab, 'pilot/ff'), novo);
});

test('idempotência: SHAs iguais viram no-op', () => {
  const { hub, lab, allowlist, workHub } = setup();
  commitOn(workHub, 'pilot/idem', 'x');
  runSync({ source: hub, dest: lab, branch: 'pilot/idem', allowlist });
  const antes = head(lab, 'pilot/idem');
  const r = runSync({ source: hub, dest: lab, branch: 'pilot/idem', allowlist });
  assert.equal(r.status, 2);
  assert.equal(r.record.result, 'skipped');
  assert.match(r.record.reason, /already in sync/);
  assert.equal(head(lab, 'pilot/idem'), antes);
});

test('divergência: interrompe e não altera nenhum dos lados', () => {
  const { hub, lab, allowlist, workHub, workLab } = setup();
  const base = commitOn(workHub, 'pilot/div', 'base');
  runSync({ source: hub, dest: lab, branch: 'pilot/div', allowlist });
  git(workLab, 'fetch', '-q', 'origin');
  git(workLab, 'checkout', '-q', '-B', 'pilot/div', 'origin/pilot/div');
  config(workLab);
  writeFileSync(path.join(workLab, 'lab.txt'), 'lab\n');
  git(workLab, 'add', '-A');
  git(workLab, 'commit', '-q', '-m', 'lado lab');
  git(workLab, 'push', '-q', 'origin', 'HEAD:refs/heads/pilot/div');
  const hubSha = commitOn(workHub, 'pilot/div', 'lado hub');
  const labSha = head(lab, 'pilot/div');

  const r = runSync({ source: hub, dest: lab, branch: 'pilot/div', allowlist });
  assert.equal(r.status, 3, r.stderr);
  assert.equal(r.record.result, 'stopped');
  assert.match(r.record.reason, /diverged/);
  assert.equal(head(hub, 'pilot/div'), hubSha);
  assert.equal(head(lab, 'pilot/div'), labSha);
  assert.notEqual(hubSha, labSha);
  assert.notEqual(base, labSha);
});

test('destino à frente: nunca move a branch para trás', () => {
  const { hub, lab, allowlist, workHub, workLab } = setup();
  commitOn(workHub, 'pilot/atras', 'base');
  runSync({ source: hub, dest: lab, branch: 'pilot/atras', allowlist });
  git(workLab, 'fetch', '-q', 'origin');
  git(workLab, 'checkout', '-q', '-B', 'pilot/atras', 'origin/pilot/atras');
  config(workLab);
  writeFileSync(path.join(workLab, 'novo.txt'), 'novo\n');
  git(workLab, 'add', '-A');
  git(workLab, 'commit', '-q', '-m', 'destino avanca');
  git(workLab, 'push', '-q', 'origin', 'HEAD:refs/heads/pilot/atras');
  const labSha = head(lab, 'pilot/atras');

  const r = runSync({ source: hub, dest: lab, branch: 'pilot/atras', allowlist });
  assert.equal(r.status, 2, r.stderr);
  assert.equal(r.record.result, 'skipped');
  assert.match(r.record.reason, /destination ahead/);
  assert.equal(head(lab, 'pilot/atras'), labSha);
});

test('main é bloqueada mesmo estando na allowlist', () => {
  const { hub, lab, allowlist, workHub } = setup();
  commitOn(workHub, 'main', 'muda main');
  const antes = head(lab, 'main');
  const r = runSync({ source: hub, dest: lab, branch: 'main', allowlist });
  assert.equal(r.status, 2, r.stderr);
  assert.equal(r.record.result, 'skipped');
  assert.match(r.record.reason, /protected/);
  assert.equal(head(lab, 'main'), antes);
});

test('branch fora da allowlist não é sincronizada', () => {
  const { hub, lab, allowlist, workHub } = setup();
  commitOn(workHub, 'outra/branch', 'x');
  const r = runSync({ source: hub, dest: lab, branch: 'outra/branch', allowlist });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.record.reason, /allowlist/);
  assert.equal(head(lab, 'outra/branch'), null);
});

test('dry-run: valida e reporta sem transferir', () => {
  const { hub, lab, allowlist, workHub } = setup();
  commitOn(workHub, 'pilot/seco', 'x');
  const r = runSync({ source: hub, dest: lab, branch: 'pilot/seco', allowlist, extra: ['--dry-run'] });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.record.result, 'would-sync');
  assert.equal(r.record.dryRun, true);
  assert.equal(head(lab, 'pilot/seco'), null);
});

test('marcador de loop interrompe a sincronização', () => {
  const { hub, lab, allowlist, workHub } = setup();
  commitOn(workHub, 'pilot/loop', 'normal');
  runSync({ source: hub, dest: lab, branch: 'pilot/loop', allowlist });
  const marcado = commitOn(workHub, 'pilot/loop', 'espelho [repo-sync-skip]');
  const antes = head(lab, 'pilot/loop');
  const r = runSync({ source: hub, dest: lab, branch: 'pilot/loop', allowlist });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.record.reason, /loop marker/);
  assert.equal(head(lab, 'pilot/loop'), antes);
  assert.notEqual(head(lab, 'pilot/loop'), marcado);
});

test('branch de origem ausente interrompe com diagnóstico', () => {
  const { hub, lab, allowlist } = setup();
  const r = runSync({ source: hub, dest: lab, branch: 'pilot/inexistente', allowlist });
  assert.equal(r.status, 3, r.stderr);
  assert.match(r.record.reason, /source branch ref not found/);
});

test('nome de branch inválido é rejeitado antes de qualquer git', () => {
  const { hub, lab, allowlist } = setup();
  const r = runSync({ source: hub, dest: lab, branch: '../main', allowlist });
  assert.equal(r.status, 3, r.stderr);
  assert.match(r.record.reason, /invalid branch name/);
});

test('credencial embutida na URL nunca aparece nos logs', () => {
  const { hub, allowlist, workHub } = setup();
  commitOn(workHub, 'pilot/segredo', 'x');
  const segredo = 'SEGREDO-SUPER-SECRETO';
  const r = runSync({
    source: hub,
    dest: `https://user:${segredo}@127.0.0.1:1/nao-existe.git`,
    branch: 'pilot/segredo',
    allowlist,
  });
  assert.notEqual(r.status, 0);
  assert.equal(r.record.result, 'error');
  assert.equal(`${JSON.stringify(r.record)}\n${r.stderr}`.includes(segredo), false);
});

test('proteção de main é case-insensitive (Main também bloqueada)', () => {
  const { hub, lab, workHub } = setup();
  const root = path.dirname(hub);
  const allow = path.join(root, 'allow-main.txt');
  writeFileSync(allow, 'Main\n');
  commitOn(workHub, 'Main', 'x');
  const antes = head(lab, 'Main');
  const r = runSync({ source: hub, dest: lab, branch: 'Main', allowlist: allow });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.record.reason, /protected/);
  assert.equal(head(lab, 'Main'), antes);
});

test('--dest iniciando com - é rejeitado', () => {
  const { hub, allowlist } = setup();
  const r = runSync({ source: hub, dest: '-x', branch: 'pilot/x', allowlist });
  assert.equal(r.status, 4, r.stderr);
  assert.match(r.record.reason, /não pode começar/);
});

test('origem e destino iguais são recusados', () => {
  const { hub, allowlist } = setup();
  const r = runSync({ source: hub, dest: hub, branch: 'pilot/x', allowlist });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.record.reason, /same repository/);
});

/* ---------- política de ativação (Problema B) ---------- */

test('política de ativação: desativado por padrão, simula por padrão, transfere só com autorização explícita', () => {
  assert.equal(activationPolicy({}).mode, 'disabled');
  assert.equal(activationPolicy({ enabled: 'false', dryRunEnv: 'false' }).mode, 'disabled');
  assert.equal(activationPolicy({ enabled: 'true' }).mode, 'dry-run');
  assert.equal(activationPolicy({ enabled: 'true', dryRunEnv: 'true' }).mode, 'dry-run');
  assert.equal(activationPolicy({ enabled: 'true', dryRunEnv: 'false' }).mode, 'transfer');
  assert.equal(activationPolicy({ enabled: 'true', dryRunEnv: 'false', dryRunFlag: true }).mode, 'dry-run');
});

test('desativado: nenhuma transferência e destino intacto', () => {
  const { hub, lab, allowlist, workHub } = setup();
  commitOn(workHub, 'pilot/off', 'x');
  const r = runSync({ source: hub, dest: lab, branch: 'pilot/off', allowlist, env: {} });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.record.reason, /disabled/);
  assert.equal(r.record.dryRun, true);
  assert.equal(head(lab, 'pilot/off'), null);
});

test('habilitado sem REPO_SYNC_DRY_RUN=false: apenas simula', () => {
  const { hub, lab, allowlist, workHub } = setup();
  commitOn(workHub, 'pilot/dry', 'x');
  const r = runSync({ source: hub, dest: lab, branch: 'pilot/dry', allowlist, env: { REPO_SYNC_ENABLED: 'true' } });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.record.result, 'would-sync');
  assert.equal(head(lab, 'pilot/dry'), null);
});

/* ---------- resolução comprovada da origem (Problema A) ---------- */

test('checkout destacado: sem ref comprovada para; após fetch explícito sincroniza', () => {
  const { lab, allowlist, workHub } = setup();
  const sha = commitOn(workHub, 'pilot/detached', 'x');
  const root = path.dirname(lab);
  const det = path.join(root, 'detached');
  git(root, 'clone', '-q', workHub, det);
  config(det);
  git(det, 'checkout', '-q', '--detach', sha);
  git(det, 'branch', '-q', '-D', 'pilot/detached');
  git(det, 'update-ref', '-d', 'refs/remotes/origin/pilot/detached');

  const semRef = runSync({ source: '.', dest: lab, branch: 'pilot/detached', allowlist, cwd: det, extra: ['--source-sha', sha] });
  assert.equal(semRef.status, 3, semRef.stderr);
  assert.match(semRef.record.reason, /source branch ref not found/);
  assert.equal(head(lab, 'pilot/detached'), null);

  git(det, 'fetch', '-q', 'origin', '+refs/heads/pilot/detached:refs/remotes/origin/pilot/detached');
  const comRef = runSync({ source: '.', dest: lab, branch: 'pilot/detached', allowlist, cwd: det, extra: ['--source-sha', sha] });
  assert.equal(comRef.status, 0, comRef.stderr);
  assert.equal(head(lab, 'pilot/detached'), sha);
});

test('disparo manual: sincroniza a branch pedida, não o HEAD do checkout', () => {
  const { lab, allowlist, workHub } = setup();
  const a = commitOn(workHub, 'pilot/a', 'a');
  const b = commitOn(workHub, 'pilot/b', 'b');
  git(workHub, 'checkout', '-q', 'pilot/a');
  assert.notEqual(a, b);
  const r = runSync({ source: '.', dest: lab, branch: 'pilot/b', allowlist, cwd: workHub });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(head(lab, 'pilot/b'), b);
  assert.equal(head(lab, 'pilot/a'), null);
});

test('SHA do evento inválido ou inexistente para sem alterar o destino', () => {
  const { hub, lab, allowlist, workHub } = setup();
  commitOn(workHub, 'pilot/sha', 'x');
  for (const sha of ['nao-e-sha', '0'.repeat(40)]) {
    const r = runSync({ source: hub, dest: lab, branch: 'pilot/sha', allowlist, extra: ['--source-sha', sha] });
    assert.equal(r.status, 3, r.stderr);
    assert.equal(head(lab, 'pilot/sha'), null);
  }
});

test('SHA do evento que não corresponde à branch declarada para', () => {
  const { hub, lab, allowlist, workHub } = setup();
  commitOn(workHub, 'pilot/m1', 'x');
  const outro = commitOn(workHub, 'pilot/m2', 'y');
  const r = runSync({ source: hub, dest: lab, branch: 'pilot/m1', allowlist, extra: ['--source-sha', outro] });
  assert.equal(r.status, 3, r.stderr);
  assert.match(r.record.reason, /does not match/);
  assert.equal(head(lab, 'pilot/m1'), null);
});

/* ---------- concorrência e integridade (Problema C) ---------- */

test('o refspec usado nunca sobrescreve: push não fast-forward é recusado pelo git', () => {
  const { hub, lab, allowlist, workHub, workLab } = setup();
  commitOn(workHub, 'pilot/nff', 'hub');
  runSync({ source: hub, dest: lab, branch: 'pilot/nff', allowlist });
  git(workLab, 'fetch', '-q', 'origin');
  git(workLab, 'checkout', '-q', '-B', 'pilot/nff', 'origin/pilot/nff');
  config(workLab);
  writeFileSync(path.join(workLab, 'lab.txt'), 'lab\n');
  git(workLab, 'add', '-A');
  git(workLab, 'commit', '-q', '-m', 'lado lab');
  git(workLab, 'push', '-q', 'origin', 'HEAD:refs/heads/pilot/nff');
  const labSha = head(lab, 'pilot/nff');
  const srcSha = head(hub, 'pilot/nff');
  const push = spawnSync('git', ['push', lab, `${srcSha}:refs/heads/pilot/nff`], { cwd: hub, encoding: 'utf8' });
  assert.notEqual(push.status, 0);
  assert.match(`${push.stdout}${push.stderr}`, /non-fast-forward|fetch first|rejected/i);
  assert.equal(head(lab, 'pilot/nff'), labSha);
});

/* ---------- mesmo repositório por identidade remota (P2) ---------- */

test('remoteKey equipara https/ssh/scp do mesmo repositório', () => {
  assert.equal(remoteKey('https://github.com/antvjpg/LIVRO-CAIXA.git'), remoteKey('git@github.com:antvjpg/LIVRO-CAIXA.git'));
  assert.equal(remoteKey('https://oauth2:tok@gitlab.com/antvjpg/LIVRO-CAIXA.git'), remoteKey('ssh://git@gitlab.com/antvjpg/LIVRO-CAIXA'));
  assert.notEqual(remoteKey('https://github.com/a/b.git'), remoteKey('https://github.com/a/c.git'));
});

test('destino igual a um remoto configurado do checkout é recusado', () => {
  const { allowlist, workHub } = setup();
  git(workHub, 'remote', 'set-url', 'origin', 'https://example.invalid/livro.git');
  const r = runSync({ source: workHub, dest: 'https://example.invalid/livro.git', branch: 'pilot/x', allowlist });
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.record.reason, /same repository/);
});

/* ---------- contexto confiável (P1) ---------- */

test('origem não local é recusada: não há como comprovar a origem', () => {
  const { lab, allowlist } = setup();
  const r = runSync({ source: 'https://example.invalid/repo.git', dest: lab, branch: 'pilot/x', allowlist });
  assert.equal(r.status, 3, r.stderr);
  assert.match(r.record.reason, /local repository/);
  assert.equal(head(lab, 'pilot/x'), null);
});

test('workflows: segredo só no job de contexto confiável e política única', () => {
  const gh = readFileSync(new URL('../../.github/workflows/repository-sync.yml', import.meta.url), 'utf8');
  const gl = readFileSync(new URL('../../.gitlab-ci.yml', import.meta.url), 'utf8');

  /* GitHub: ativação + branch padrão no job que tem o segredo. */
  assert.match(gh, /vars\.REPO_SYNC_ENABLED == 'true' && github\.ref_name == github\.event\.repository\.default_branch/);
  assert.match(gh, /ref: \$\{\{ github\.event\.repository\.default_branch \}\}/);
  const testes = gh.slice(gh.indexOf('\n  tests:'), gh.indexOf('\n  sync-to-gitlab:'));
  assert.ok(testes.length > 0, 'job de testes presente');
  assert.equal(/secrets\./.test(testes), false, 'job de testes não pode receber segredos');

  /* GitLab: token protegido só no job de transferência; dry-run manual sem segredo. */
  assert.match(gl, /CI_COMMIT_REF_PROTECTED == "true"/);
  assert.match(gl, /repo-sync-tests:/);
  const dryRun = gl.slice(gl.indexOf("repo-sync-dry-run-to-github:"), gl.indexOf("repo-sync-to-github:"));
  assert.ok(dryRun.length > 0, "job de dry-run presente");
  assert.match(dryRun, /when: manual/);
  assert.match(dryRun, /REPO_SYNC_ENABLED: "true"/);
  assert.match(dryRun, /REPO_SYNC_DRY_RUN: "true"/);
  assert.match(dryRun, /--dry-run/);
  assert.equal(/GITHUB_SYNC_TOKEN|CI_COMMIT_REF_PROTECTED/.test(dryRun), false, "dry-run não pode exigir segredo ou branch protegida");

  /* Nenhum token literal versionado. */
  assert.equal(/(glpat-|ghp_|github_pat_)/.test(gh + gl), false);
});
