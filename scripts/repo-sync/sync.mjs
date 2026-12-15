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

/* Checkout da CI pode ter a branch só como ref remota (refs/remotes/origin/x):
   resolve o primeiro ref disponível para saber o que buscar. */
function resolveSourceRef(url, branch, cwd) {
  const head = lsRemote(url, branch, cwd);
  if (head) return { sha: head, ref: `refs/heads/${branch}` };
  const res = git(['ls-remote', url, `refs/remotes/origin/${branch}`], { cwd, allowFailure: true });
  const line = res.status === 0 ? res.stdout.split('\n').find((l) => l.endsWith(`\trefs/remotes/origin/${branch}`)) : null;
  return line ? { sha: line.split('\t')[0], ref: `refs/remotes/origin/${branch}` } : null;
}

function isAncestor(ancestor, descendant, cwd) {
  const res = git(['merge-base', '--is-ancestor', ancestor, descendant], { cwd, allowFailure: true });
  if (res.status === 0) return true;
  if (res.status === 1) return false;
  const err = new Error(`merge-base --is-ancestor falhou (status ${res.status}): ${sanitizeRemote(res.stderr).slice(0, 300)}`);
  err.code = 'ANCESTRY_UNKNOWN';
  throw err;
}

function sameRemote(a, b) {
  const asPath = existsSync(a) ? realpathSync(a) : null;
  const bsPath = existsSync(b) ? realpathSync(b) : null;
  if (asPath && bsPath) return asPath === bsPath;
  return sanitizeRemote(a).toLowerCase() === sanitizeRemote(b).toLowerCase();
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
  --dest <url|caminho>  repositório de destino (URL pode conter credencial da CI)
  --branch <nome>       branch a sincronizar (precisa estar na allowlist)
  --allowlist <arquivo> allowlist (padrão: scripts/repo-sync/allowlist.txt)
  --direction <texto>   rótulo no log (ex.: github-to-gitlab)
  --dry-run             valida e reporta sem transferir`;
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

  const record = {
    ts: new Date().toISOString(),
    direction: opts.direction || 'source-to-dest',
    branch: opts.branch,
    dryRun: opts.dryRun,
    result: 'error',
    reason: '',
    sourceSha: null,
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

  const work = mkdtempSync(path.join(tmpdir(), 'repo-sync-'));
  try {
    git(['init', '-q', '--bare'], { cwd: work });

    const src = resolveSourceRef(opts.source, opts.branch, work);
    const srcSha = src?.sha || null;
    record.sourceSha = srcSha;
    if (!srcSha) return finish('stopped', 'source branch not found', EXIT.stop);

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

    if (opts.dryRun) {
      record.wouldSetTo = srcSha;
      return finish('would-sync', `dry-run: ${decision.reason}`, EXIT.sync);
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
