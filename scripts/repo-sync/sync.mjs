#!/usr/bin/env node
/* LIVRO-CAIXA · scripts/repo-sync/sync.mjs
   Sincronização unidirecional por execução (o par de pipelines cobre os dois
   sentidos) entre dois repositórios Git, restrita a uma allowlist de branches.

   Regras de segurança (ver docs/infra/REPOSITORY_SYNC_ARCHITECTURE.md):
   - nunca sincroniza main/master, mesmo que estejam na allowlist;
   - nunca usa force-push: só aceita fast-forward (destino é ancestral da origem);
   - nunca move uma branch para trás;
   - divergência de histórico interrompe a sincronização;
   - idempotente: SHAs iguais viram no-op (quebra natural de loops);
   - marcador [repo-sync-skip] no commit de topo interrompe a sincronização;
   - política única de ativação: só transfere com REPO_SYNC_ENABLED=true
     (nem execução manual contorna); o padrão é desativado e em modo simulação
     (REPO_SYNC_DRY_RUN diferente de 'false');
   - a origem precisa ser um repositório local com a referência da branch
     comprovada (ou o SHA do evento conferido); nunca usa HEAD por conta própria;
   - credenciais vêm da URL injetada pela CI e nunca são logadas.

   Saída: uma linha JSON com branch, SHA de origem/destino, direção e resultado.

   Códigos de saída:
     0 = transferido (ou would-sync em dry-run);
     2 = ignorado (fora da allowlist, branch protegida, loop, SHAs iguais,
         destino à frente);
     3 = interrompido (divergência, origem ausente, nome inválido, push
         rejeitado);
     4 = falha de infraestrutura/autenticação/verificação. */

'use strict';

import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PROTECTED_BRANCHES = new Set(['main', 'master']);
export const LOOP_MARKER = '[repo-sync-skip]';

const EXIT = { sync: 0, skip: 2, stop: 3, error: 4 };
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ALLOWLIST = path.join(SCRIPT_DIR, 'allowlist.txt');

/* ---------- funções puras (testáveis) ---------- */

/* Allowlist: uma entrada por linha; '#' inicia comentário; 'prefixo/*' casa
   qualquer branch sob o prefixo. */
export function parseAllowlist(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter(Boolean);
}

export function matchesAllowlist(branch, patterns) {
  return (patterns || []).some(
    (pattern) => pattern === branch || (pattern.endsWith('/*') && branch.startsWith(pattern.slice(0, -1)))
  );
}

export function isProtectedBranch(branch) {
  return PROTECTED_BRANCHES.has(String(branch || '').trim().toLowerCase());
}

/* Rejeita nomes que possam injetar opções ou refspecs no git. */
export function isValidBranchName(branch) {
  const name = String(branch || '');
  if (!name || name.length > 200) return false;
  if (name.startsWith('-') || name.startsWith('/') || name.startsWith('refs/') || name.endsWith('/') || name.endsWith('.')) return false;
  if (name.includes('..') || name.includes('//') || name.includes('@{')) return false;
  if (/[\s~^:?*[\\\x00-\x1f\x7f]/.test(name)) return false;
  return name.split('/').every((part) => part && !part.startsWith('.') && !part.endsWith('.lock'));
}

/* Remove credenciais embutidas na URL antes de qualquer log. */
export function sanitizeRemote(url) {
  const value = String(url == null ? '' : url);
  try {
    const parsed = new URL(value);
    if (parsed.username || parsed.password) {
      parsed.username = '***';
      parsed.password = '';
      return parsed.toString();
    }
    return value;
  } catch {
    /* URL não parseável (ex.: scp-like git@host:path): sem senha embutida. */
    return value.replace(/\/\/[^/@]*@/, '//***@');
  }
}

/* Decide a ação a partir apenas dos SHAs e da ancestralidade. */
export function classify({ srcSha, dstSha, dstIsAncestorOfSrc, srcIsAncestorOfDst }) {
  if (!srcSha) return { action: 'stop', reason: 'source branch not found' };
  if (dstSha === srcSha) return { action: 'skip', reason: 'already in sync' };
  if (!dstSha) return { action: 'push', reason: 'destination branch absent' };
  if (dstIsAncestorOfSrc) return { action: 'push', reason: 'fast-forward' };
  if (srcIsAncestorOfDst) return { action: 'skip', reason: 'destination ahead; refusing to move backwards' };
  return { action: 'stop', reason: 'diverged histories' };
}

/* Política única de execução (igual nos dois provedores):
   - REPO_SYNC_ENABLED diferente de 'true' => desativado (nem execução manual);
   - habilitado e REPO_SYNC_DRY_RUN diferente de 'false' (ou --dry-run) => simula;
   - habilitado e REPO_SYNC_DRY_RUN=false => transfere.
   O padrão (variáveis ausentes) é desativado + simulação. */
export function activationPolicy({ enabled, dryRunFlag = false, dryRunEnv } = {}) {
  if (String(enabled ?? '').trim().toLowerCase() !== 'true') return { mode: 'disabled' };
  const env = String(dryRunEnv ?? '').trim().toLowerCase();
  const dryRun = dryRunFlag === true || env !== 'false';
  return { mode: dryRun ? 'dry-run' : 'transfer' };
}

/* ---------- git ---------- */

function git(args, { cwd, allowFailure = false } = {}) {
  const res = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  });
  const out = { status: res.status, stdout: (res.stdout || '').trim(), stderr: (res.stderr || '').trim() };
  if (out.status !== 0 && !allowFailure) {
    const err = new Error(`git ${args[0]} falhou (status ${out.status}): ${sanitizeRemote(out.stderr).slice(0, 400)}`);
    err.status = out.status;
    throw err;
  }
  return out;
}

function lsRemote(url, branch, cwd) {
  const res = git(['ls-remote', '--heads', url, `refs/heads/${branch}`], { cwd, allowFailure: true });
  if (res.status !== 0) {
    const err = new Error(`não foi possível ler ${sanitizeRemote(url)}: ${sanitizeRemote(res.stderr).slice(0, 300)}`);
    err.code = 'REMOTE_UNREADABLE';
    throw err;
  }
  const line = res.stdout.split('\n').find((l) => l.endsWith(`\trefs/heads/${branch}`));
  return line ? line.split('\t')[0] : null;
}

/* Comprova a origem: só aceita um ref local real da branch pedida (local ou
   origin/<branch>) e, se a CI informar o SHA do evento, exige que ele seja
   exatamente esse. Nunca usa HEAD do checkout como substituto. */
function resolveSourceCommit(repo, branch, expectedSha) {
  if (!existsSync(repo)) return { error: 'source must be a local repository to prove the origin' };
  if (expectedSha && !/^[0-9a-f]{40,64}$/i.test(String(expectedSha))) {
    return { error: `invalid source SHA: ${String(expectedSha).slice(0, 80)}` };
  }
  const candidates = [`refs/heads/${branch}`, `refs/remotes/origin/${branch}`];
  const found = [];
  for (const ref of candidates) {
    const res = git(['rev-parse', '--verify', '--quiet', `${ref}^{commit}`], { cwd: repo, allowFailure: true });
    if (res.status === 0 && res.stdout) found.push({ ref, sha: res.stdout });
  }
  if (!found.length) return { error: `source branch ref not found for ${branch} (fetch it explicitly)` };
  let chosen;
  if (expectedSha) {
    chosen = found.find((f) => f.sha.toLowerCase() === String(expectedSha).toLowerCase());
    if (!chosen) return { error: `event SHA ${expectedSha} does not match any local ref of ${branch}` };
  } else {
    chosen = found[0];
  }
  const tipo = git(['cat-file', '-t', chosen.sha], { cwd: repo, allowFailure: true });
  if (tipo.status !== 0 || tipo.stdout !== 'commit') return { error: `source object ${chosen.sha} is not a commit` };
  return chosen;
}

function isAncestor(ancestor, descendant, cwd) {
  const res = git(['merge-base', '--is-ancestor', ancestor, descendant], { cwd, allowFailure: true });
  if (res.status === 0) return true;
  if (res.status === 1) return false;
  const err = new Error(`merge-base --is-ancestor falhou (status ${res.status}): ${sanitizeRemote(res.stderr).slice(0, 300)}`);
  err.code = 'ANCESTRY_UNKNOWN';
  throw err;
}

/* Chave comparável de um endpoint: host + caminho, ignorando esquema,
   credenciais e sufixo .git (https, ssh e scp-like do mesmo repo coincidem). */
export function remoteKey(url) {
  const value = String(url == null ? '' : url).trim();
  try {
    const parsed = new URL(value);
    const caminho = parsed.pathname.replace(/^\/+|\/+$/g, '').replace(/\.git$/i, '');
    return `${parsed.hostname.toLowerCase()}/${caminho}`.replace(/\/+$/, '');
  } catch {
    const scp = /^(?:[^@/]+@)?([^:/]+)[:/](.+)$/.exec(value);
    if (scp) return `${scp[1].toLowerCase()}/${scp[2].replace(/\.git$/i, '').replace(/\/+$/, '')}`;
    return value.toLowerCase();
  }
}

function configuredRemotes(repoDir) {
  const nomes = git(['remote'], { cwd: repoDir, allowFailure: true });
  if (nomes.status !== 0) return [];
  return nomes.stdout
    .split('\n')
    .filter(Boolean)
    .flatMap((nome) => {
      const url = git(['remote', 'get-url', nome], { cwd: repoDir, allowFailure: true });
      return url.status === 0 && url.stdout ? [url.stdout] : [];
    });
}

function sameRemote(a, b) {
  const asPath = existsSync(a) ? realpathSync(a) : null;
  const bsPath = existsSync(b) ? realpathSync(b) : null;
  if (asPath && bsPath) return asPath === bsPath;
  const chaveA = remoteKey(a);
  const chaveB = remoteKey(b);
  if (chaveA === chaveB) return true;
  /* Origem é um checkout: compara o destino com os remotos configurados nele
     (ex.: --dest igual ao origin do checkout). */
  if (asPath) return configuredRemotes(asPath).some((url) => remoteKey(url) === chaveB);
  if (bsPath) return configuredRemotes(bsPath).some((url) => remoteKey(url) === chaveA);
  return false;
}

/* ---------- argumentos ---------- */

function parseArgs(argv) {
  const opts = { dryRun: false, direction: '', allowlist: DEFAULT_ALLOWLIST };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const value = argv[++i];
      if (value === undefined) throw new Error(`valor ausente para ${arg}`);
      return value;
    };
    if (arg === '--source') opts.source = next();
    else if (arg === '--source-sha') opts.sourceSha = next();
    else if (arg === '--dest') opts.dest = next();
    else if (arg === '--branch') opts.branch = next();
    else if (arg === '--allowlist') opts.allowlist = next();
    else if (arg === '--direction') opts.direction = next();
    else if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else throw new Error(`argumento desconhecido: ${arg}`);
  }
  return opts;
}

/* Um endpoint local relativo (--source .) resolveria dentro do diretório
   temporário onde o git roda; fixa contra o cwd da invocação. URLs e formas
   scp-like (git@host:path) passam intactas. */
function resolveEndpoint(value) {
  const text = String(value);
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(text) || /^[^/]+@[^:]+:/.test(text)) return text;
  return path.resolve(process.cwd(), text);
}

function usage() {
  return `Uso: node scripts/repo-sync/sync.mjs --source <repo-local> --dest <url-ou-caminho> --branch <nome> [opções]

  --source <repo>       repositório de origem (checkout local da CI)
  --source-sha <sha>    SHA do evento (opcional): precisa corresponder à branch
  --dest <url|caminho>  repositório de destino (URL pode conter credencial da CI)
  --branch <nome>       branch a sincronizar (precisa estar na allowlist)
  --allowlist <arquivo> allowlist (padrão: scripts/repo-sync/allowlist.txt)
  --direction <texto>   rótulo no log (ex.: github-to-gitlab)
  --dry-run             força simulação (nunca transfere)

Política: só transfere com REPO_SYNC_ENABLED=true e REPO_SYNC_DRY_RUN=false;
com as variáveis ausentes, fica desativado e em simulação.`;
}

/* ---------- execução ---------- */

function main(argv) {
  const opts = parseArgs(argv);
  if (opts.help) {
    process.stderr.write(usage() + '\n');
    return EXIT.sync;
  }
  if (!opts.source || !opts.dest || !opts.branch) throw new Error('--source, --dest e --branch são obrigatórios');
  for (const [nome, valor] of [['--source', opts.source], ['--dest', opts.dest]]) {
    if (String(valor).startsWith('-')) throw new Error(`${nome} não pode começar com '-'`);
  }
  opts.source = resolveEndpoint(opts.source);
  opts.dest = resolveEndpoint(opts.dest);

  const policy = activationPolicy({
    enabled: process.env.REPO_SYNC_ENABLED,
    dryRunFlag: opts.dryRun,
    dryRunEnv: process.env.REPO_SYNC_DRY_RUN,
  });

  const record = {
    ts: new Date().toISOString(),
    direction: opts.direction || 'source-to-dest',
    branch: opts.branch,
    dryRun: policy.mode !== 'transfer',
    result: 'error',
    reason: '',
    sourceSha: null,
    sourceRef: null,
    destShaBefore: null,
    destShaAfter: null,
  };
  const finish = (result, reason, code) => {
    record.result = result;
    record.reason = reason;
    process.stdout.write(JSON.stringify(record) + '\n');
    process.stderr.write(`[repo-sync] ${record.direction} ${record.branch}: ${result} (${reason})\n`);
    return code;
  };

  if (!isValidBranchName(opts.branch)) return finish('stopped', 'invalid branch name', EXIT.stop);
  if (isProtectedBranch(opts.branch)) return finish('skipped', 'protected branch (main/master) is never synced', EXIT.skip);
  if (sameRemote(opts.source, opts.dest)) return finish('skipped', 'source and destination are the same repository', EXIT.skip);

  const patterns = parseAllowlist(readFileSync(opts.allowlist, 'utf8'));
  if (!matchesAllowlist(opts.branch, patterns)) return finish('skipped', 'branch is not in the allowlist', EXIT.skip);
  /* Nem execução manual contorna a ativação: desativado é desativado. */
  if (policy.mode === 'disabled') return finish('skipped', 'sync disabled (REPO_SYNC_ENABLED is not true)', EXIT.skip);

  const work = mkdtempSync(path.join(tmpdir(), 'repo-sync-'));
  try {
    git(['init', '-q', '--bare'], { cwd: work });

    const src = resolveSourceCommit(opts.source, opts.branch, opts.sourceSha);
    if (src.error) return finish('stopped', src.error, EXIT.stop);
    const srcSha = src.sha;
    record.sourceSha = srcSha;
    record.sourceRef = src.ref;

    const dstSha = lsRemote(opts.dest, opts.branch, work);
    record.destShaBefore = dstSha;
    record.destShaAfter = dstSha;

    git(['fetch', '--no-tags', '--quiet', opts.source, `+${src.ref}:refs/sync/src`], { cwd: work });

    if (dstSha) {
      const dstFetch = git(['fetch', '--no-tags', '--quiet', opts.dest, `+refs/heads/${opts.branch}:refs/sync/dst`], { cwd: work, allowFailure: true });
      if (dstFetch.status !== 0) {
        const err = new Error(`fetch do destino falhou: ${sanitizeRemote(dstFetch.stderr).slice(0, 300)}`);
        err.code = 'DEST_FETCH_FAILED';
        throw err;
      }
    }

    const decision = classify({
      srcSha,
      dstSha,
      dstIsAncestorOfSrc: dstSha ? isAncestor(dstSha, srcSha, work) : false,
      srcIsAncestorOfDst: dstSha ? isAncestor(srcSha, dstSha, work) : false,
    });

    if (decision.action === 'skip') return finish('skipped', decision.reason, EXIT.skip);
    if (decision.action === 'stop') return finish('stopped', decision.reason, EXIT.stop);

    const tipMessage = git(['log', '-1', '--format=%B', srcSha], { cwd: work }).stdout;
    if (tipMessage.includes(LOOP_MARKER)) return finish('skipped', `loop marker ${LOOP_MARKER} present`, EXIT.skip);

    if (policy.mode === 'dry-run') {
      record.wouldSetTo = srcSha;
      return finish('would-sync', `dry-run: ${decision.reason}`, EXIT.sync);
    }

    /* Revalida o destino imediatamente antes do push: se outra execução mudou
       a branch nesse intervalo, aborta sem tentar sobrescrever. */
    const dstNow = lsRemote(opts.dest, opts.branch, work);
    if (dstNow !== dstSha) {
      return finish('stopped', `destination changed during validation (${dstSha} -> ${dstNow})`, EXIT.stop);
    }

    const push = git(['push', '--porcelain', opts.dest, `${srcSha}:refs/heads/${opts.branch}`], { cwd: work, allowFailure: true });
    if (push.status !== 0) {
      const saida = sanitizeRemote(`${push.stdout}\n${push.stderr}`);
      const conflito = /non-fast-forward|fetch first|rejected|stale info/i.test(saida);
      const err = new Error(`push recusado: ${saida.slice(0, 300)}`);
      err.code = conflito ? 'PUSH_REJECTED' : 'PUSH_FAILED';
      throw err;
    }

    const confirmed = lsRemote(opts.dest, opts.branch, work);
    record.destShaAfter = confirmed;
    if (confirmed !== srcSha) return finish('error', `verification failed: destination at ${confirmed}`, EXIT.error);

    return finish('synced', decision.reason, EXIT.sync);
  } catch (err) {
    const code = err.code === 'PUSH_REJECTED' || err.code === 'ANCESTRY_UNKNOWN' ? EXIT.stop : EXIT.error;
    return finish(code === EXIT.stop ? 'stopped' : 'error', String(err.message || err), code);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (err) {
    /* Erros de argumento/allowlist ocorrem antes do registro: ainda assim
       emite a linha JSON padronizada em vez de um stack trace. */
    process.stdout.write(JSON.stringify({ ts: new Date().toISOString(), result: 'error', reason: String(err?.message || err) }) + '\n');
    process.stderr.write(`[repo-sync] error (${String(err?.message || err)})\n`);
    process.exitCode = EXIT.error;
  }
}
